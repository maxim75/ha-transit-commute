"""Journeys: plans one commute each minute inside its active window."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Literal, Self

from homeassistant.core import HomeAssistant, State
from homeassistant.util import dt as dt_util

from ..const import DOMAIN, JOURNEY_INTERVAL, USUAL_OPTION_TTL, WINDOW_LEAD
from ..disruption import impact_minutes, journey_keys, split_alerts
from ..journey_config import JourneyConfig
from ..models import Alert, TripOption
from ..planning import (
    Status,
    arrival_delay_minutes,
    catchable_options,
    has_connection_risk,
    journey_status,
    leave_by,
)
from ..position import resolve_walk, suppressed_by_zone
from ..providers import Provider, ProviderAuthError, ProviderError
from ..runtime import TransitCommuteConfigEntry
from ..schedule import is_active, next_start, window_bounds
from .alerts import AlertsCoordinator
from .base import ProviderCoordinator

_LOGGER = logging.getLogger(__package__)


@dataclass(frozen=True, slots=True)
class JourneySnapshot:
    """Everything known about a journey at one moment."""

    active: bool
    next_active: datetime | None
    status: Status
    options: tuple[TripOption, ...]
    leave_by: datetime | None
    walk_minutes: int
    walk_source: Literal["configured", "location"]
    next_departure: datetime | None
    arrival: datetime | None
    delay_minutes: int | None
    connection_risk: bool
    alerts: tuple[Alert, ...]
    info_alerts: tuple[Alert, ...]
    impact_minutes: int | None
    updated: datetime

    @classmethod
    def inactive(cls, next_active: datetime | None, walk_minutes: int, now: datetime) -> Self:
        """A snapshot outside the active window: nothing planned."""
        return cls(
            active=False,
            next_active=next_active,
            status=Status.INACTIVE,
            options=(),
            leave_by=None,
            walk_minutes=walk_minutes,
            walk_source="configured",
            next_departure=None,
            arrival=None,
            delay_minutes=None,
            connection_risk=False,
            alerts=(),
            info_alerts=(),
            impact_minutes=None,
            updated=now,
        )


class JourneyCoordinator(ProviderCoordinator[JourneySnapshot]):
    """Plans one journey each minute, only inside its active window."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        subentry_id: str,
        config: JourneyConfig,
        provider: Provider,
        alerts: AlertsCoordinator,
        partner_zone: str | None,
    ) -> None:
        super().__init__(
            hass,
            entry,
            provider,
            name=f"{DOMAIN} journey {subentry_id}",
            interval=JOURNEY_INTERVAL,
        )
        self.subentry_id = subentry_id
        self.config = config
        self.partner_zone = partner_zone
        self.muted = False
        self._alerts = alerts
        self._usual: tuple[datetime, TripOption | None] | None = None

    def _state(self, entity_id: str | None) -> State | None:
        return self.hass.states.get(entity_id) if entity_id else None

    def _is_active(self, now: datetime) -> bool:
        if not is_active(self.config.window, now):
            return False
        return not suppressed_by_zone(
            self._state(self.config.owner),
            self._state(self.config.start_zone),
            self._state(self.partner_zone),
        )

    def is_active_now(self) -> bool:
        """Whether the journey may poll right now."""
        return self._is_active(dt_util.now())

    def _stale_data(self) -> JourneySnapshot | None:
        if self.data is None or not self.data.active:
            return None  # errors happen only when active; never hold an inactive snapshot
        return self.data if self._recently_succeeded() else None

    async def _async_fetch(self) -> JourneySnapshot:
        now = dt_util.now()
        cfg = self.config
        if not self._is_active(now):
            return JourneySnapshot.inactive(next_start(cfg.window, now), cfg.walk_minutes, now)

        walk, source = resolve_walk(
            self._state(cfg.owner), self._state(cfg.start_zone), cfg.origin, cfg.walk_minutes
        )
        when = now + timedelta(minutes=walk)
        raw = await self.provider.async_plan(cfg.origin.id, cfg.destination.id, when=when)
        options, cancelled_ahead = catchable_options(
            raw, now=now, walk_minutes=walk, allowed_lines=cfg.allowed_lines
        )
        counting, info = await self._async_split_alerts(options, now)
        best = options[0] if options else None
        usual = await self._async_usual(when, now, walk) if counting else None
        delay = arrival_delay_minutes(best) if best else None
        return JourneySnapshot(
            active=True,
            next_active=None,
            status=journey_status(
                active=True,
                options=options,
                cancelled_ahead=cancelled_ahead,
                delay_minutes=delay,
                disrupted=bool(counting),
            ),
            options=options,
            leave_by=leave_by(best, walk) if best else None,
            walk_minutes=walk,
            walk_source=source,
            next_departure=best.departure if best else None,
            arrival=best.arrival if best else None,
            delay_minutes=delay,
            connection_risk=has_connection_risk(best, cfg.min_transfer_minutes) if best else False,
            alerts=counting,
            info_alerts=info,
            impact_minutes=impact_minutes(best, usual),
            updated=now,
        )

    async def _async_split_alerts(
        self, options: tuple[TripOption, ...], now: datetime
    ) -> tuple[tuple[Alert, ...], tuple[Alert, ...]]:
        """This journey's alerts: those that count, and those only for information."""
        cfg = self.config
        line_ids, stop_ids = journey_keys(
            allowed_lines=cfg.allowed_lines,
            journey_lines=cfg.journey_lines,
            origin_id=cfg.origin.id,
            destination_id=cfg.destination.id,
            options=options,
        )
        window_start, window_end = window_bounds(cfg.window, now.date(), now.tzinfo)
        # Alerts kept from an earlier window may be long withdrawn: use only
        # alerts fetched since this journey became active today.
        alerts = await self._alerts.async_alerts_since(window_start - WINDOW_LEAD)
        return split_alerts(
            alerts,
            line_ids=line_ids,
            stop_ids=stop_ids,
            window_start=window_start,
            window_end=window_end,
        )

    async def _async_usual(self, when: datetime, now: datetime, walk: int) -> TripOption | None:
        """The timetabled option, to measure a disruption's impact; cached."""
        utcnow = dt_util.utcnow()
        if self._usual is not None:
            fetched, cached = self._usual
            departure = cached.departure if cached else None
            if utcnow - fetched < USUAL_OPTION_TTL and (departure is None or departure >= when):
                return cached
        cfg = self.config
        try:
            raw = await self.provider.async_plan(
                cfg.origin.id, cfg.destination.id, when=when, realtime=False
            )
        except ProviderAuthError:
            raise
        except ProviderError as err:
            # Impact is a nicety: keep the realtime plan, impact unknown.
            _LOGGER.debug("%s: timetabled plan failed: %s", self.name, err)
            return None
        options, _ = catchable_options(
            raw, now=now, walk_minutes=walk, allowed_lines=cfg.allowed_lines
        )
        usual = options[0] if options else None
        self._usual = (utcnow, usual)
        return usual
