"""Coordinators: journeys, shared alerts and stop boards, all quota-gated."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Literal

from homeassistant.core import HomeAssistant, State, callback
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .const import (
    ALERTS_INTERVAL,
    BOARD_INTERVAL,
    BOARD_WATCH,
    DOMAIN,
    JOURNEY_INTERVAL,
    PORTAL_URL,
    STALE_AFTER,
    TIMETABLE_SETUP_DELAY,
    USUAL_OPTION_TTL,
    VEHICLE_INTERVAL,
    WINDOW_LEAD,
)
from .disruption import impact_minutes, journey_keys, split_alerts
from .geometry import Outline, approximate_outline, pick_outline, stops_away
from .journey_config import JourneyConfig, StopBoardConfig
from .models import Alert, Capability, Departure, Leg, LineRef, TripOption, Vehicle
from .planning import (
    Status,
    arrival_delay_minutes,
    catchable_options,
    has_connection_risk,
    journey_status,
    leave_by,
)
from .position import resolve_walk, suppressed_by_zone
from .providers import Provider, ProviderAuthError, ProviderError, ProviderRateLimitError
from .runtime import TransitCommuteConfigEntry
from .schedule import is_active, next_start, window_bounds
from .tracking import TrackedTrip, Tracking, match_vehicles, observe, select_trip

if TYPE_CHECKING:
    from .timetable import TimetableStore

_LOGGER = logging.getLogger(__name__)

RATE_LIMIT_DEFAULT = timedelta(seconds=60)

# Optional products and the repair issue raised when the key lacks them.
OPTIONAL_PRODUCTS = {
    Capability.VEHICLE_POSITIONS: "missing_vehicle_positions",
    Capability.ROUTE_SHAPES: "missing_route_shapes",
}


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


class _ProviderCoordinator[DataT](DataUpdateCoordinator[DataT]):
    """Maps provider errors and backs off when rate limited."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        provider: Provider,
        *,
        name: str,
        interval: timedelta,
    ) -> None:
        super().__init__(hass, _LOGGER, config_entry=entry, name=name, update_interval=interval)
        self.provider = provider
        self._interval = interval
        self._last_success: datetime | None = None
        self._backoff_until: datetime | None = None

    @property
    def last_success(self) -> datetime | None:
        """When the last update succeeded."""
        return self._last_success

    def backing_off(self) -> bool:
        """Whether the provider asked us to wait, and that wait has not ended."""
        return self._backoff_until is not None and dt_util.utcnow() < self._backoff_until

    async def _async_fetch(self) -> DataT:
        """Return fresh data; provider errors propagate."""
        raise NotImplementedError

    def _stale_data(self) -> DataT | None:
        """Data to keep returning after a transient failure, if any."""
        return None

    def _stale_or_fail(self, failure: UpdateFailed, err: ProviderError) -> DataT:
        """Return the stale data if allowed, else raise the failure."""
        if (stale := self._stale_data()) is not None:
            _LOGGER.debug("%s: keeping the last data after error: %s", self.name, err)
            return stale
        raise failure from err

    async def _async_update_data(self) -> DataT:
        try:
            data = await self._async_fetch()
        except ProviderAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except ProviderRateLimitError as err:
            retry = timedelta(seconds=err.retry_after) if err.retry_after else RATE_LIMIT_DEFAULT
            self.update_interval = max(retry, self._interval)
            self._backoff_until = dt_util.utcnow() + retry
            return self._stale_or_fail(UpdateFailed(f"Rate limited: {err}"), err)
        except ProviderError as err:
            return self._stale_or_fail(UpdateFailed(str(err)), err)
        self._last_success = dt_util.utcnow()
        self._backoff_until = None
        self.update_interval = self._interval
        return data


class AlertsCoordinator(_ProviderCoordinator[tuple[Alert, ...]]):
    """Service alerts, fetched only while some journey is active."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        provider: Provider,
        any_active: Callable[[], bool],
    ) -> None:
        super().__init__(hass, entry, provider, name=f"{DOMAIN} alerts", interval=ALERTS_INTERVAL)
        self._any_active = any_active
        self._fetched: datetime | None = None
        self._attempted: datetime | None = None
        self._fresh_lock = asyncio.Lock()

    def _fetched_since(self, since: datetime) -> bool:
        return self._fetched is not None and self._fetched >= since

    async def async_alerts_since(self, since: datetime) -> tuple[Alert, ...]:
        """Return alerts fetched at or after `since`, fetching once if needed.

        Journeys activating together share one fetch. If that fetch fails,
        older alerts are not trusted and no alerts are returned.
        """
        async with self._fresh_lock:
            if not self._fetched_since(since) and (
                self._attempted is None or self._attempted < since
            ):
                self._attempted = dt_util.utcnow()
                await self.async_refresh()
        return (self.data or ()) if self._fetched_since(since) else ()

    async def _async_fetch(self) -> tuple[Alert, ...]:
        if not self._any_active():
            return self.data if self.data is not None else ()
        alerts = tuple(await self.provider.async_alerts())
        self._fetched = dt_util.utcnow()
        return alerts


class JourneyCoordinator(_ProviderCoordinator[JourneySnapshot]):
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
        if self._last_success is None or dt_util.utcnow() - self._last_success > STALE_AFTER:
            return None
        return self.data

    async def _async_fetch(self) -> JourneySnapshot:
        now = dt_util.now()
        cfg = self.config
        if not self._is_active(now):
            return JourneySnapshot(
                active=False,
                next_active=next_start(cfg.window, now),
                status=Status.INACTIVE,
                options=(),
                leave_by=None,
                walk_minutes=cfg.walk_minutes,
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

        walk, source = resolve_walk(
            self._state(cfg.owner), self._state(cfg.start_zone), cfg.origin, cfg.walk_minutes
        )
        when = now + timedelta(minutes=walk)
        raw = await self.provider.async_plan(cfg.origin.id, cfg.destination.id, when=when)
        options, cancelled_ahead = catchable_options(
            raw, now=now, walk_minutes=walk, allowed_lines=cfg.allowed_lines
        )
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
        counting, info = split_alerts(
            alerts,
            line_ids=line_ids,
            stop_ids=stop_ids,
            window_start=window_start,
            window_end=window_end,
        )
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


class BoardCoordinator(_ProviderCoordinator[tuple[Departure, ...]]):
    """Departures from one stop, fetched only while someone is looking."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        subentry_id: str,
        config: StopBoardConfig,
        provider: Provider,
        journeys: Callable[[], Iterable[JourneyCoordinator]],
    ) -> None:
        super().__init__(
            hass,
            entry,
            provider,
            name=f"{DOMAIN} board {subentry_id}",
            interval=BOARD_INTERVAL,
        )
        self.subentry_id = subentry_id
        self.config = config
        self._journeys = journeys
        self._watched_until: datetime | None = None
        self._fetched_at: datetime | None = None

    @property
    def fetched_at(self) -> datetime | None:
        """When the departures now held were fetched; None when holding none."""
        return self._fetched_at

    def mark_watched(self) -> None:
        """Keep polling for BOARD_WATCH from now."""
        self._watched_until = dt_util.utcnow() + BOARD_WATCH

    def _should_poll(self) -> bool:
        if self._watched_until is not None and dt_util.utcnow() < self._watched_until:
            return True
        stop_id = self.config.stop.id
        return any(
            journey.config.origin.id == stop_id and journey.is_active_now()
            for journey in self._journeys()
        )

    async def _async_fetch(self) -> tuple[Departure, ...]:
        if not self._should_poll():
            # Departures kept from an earlier poll would soon be hours old.
            self._fetched_at = None
            return ()
        departures = await self.provider.async_departures(self.config.stop.id)
        self._fetched_at = dt_util.utcnow()
        lines = self.config.lines
        return tuple(d for d in departures if not lines or d.line_id in lines)


def leg_outline(leg: Leg, timetables: TimetableStore, trip_id: str | None) -> Outline | None:
    """The route outline for a leg: its trip's shape, a line match, else a straight line."""
    return pick_outline(
        leg,
        timetables.outline_for_trip(trip_id) if trip_id else None,
        timetables.outlines_for(leg.line_id) if leg.line_id else [],
    ) or approximate_outline(leg)


def leg_route_ids(leg: Leg, timetables: TimetableStore, trip_id: str | None) -> tuple[str, ...]:
    """Timetable route ids of a leg: its trip's route, else every route of its line."""
    by_trip = timetables.outline_for_trip(trip_id) if trip_id else None
    if by_trip is not None:
        return (by_trip[0].route_id,)
    return tuple(o.route_id for o in timetables.outlines_for(leg.line_id)) if leg.line_id else ()


class VehiclesCoordinator(_ProviderCoordinator[dict[str, Tracking]]):
    """Follows each journey's next vehicle, calling a feed only when a trip needs it."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        provider: Provider,
        journeys: Callable[[], Mapping[str, JourneyCoordinator]],
        timetables: TimetableStore,
        capabilities: Callable[[], frozenset[Capability]],
    ) -> None:
        super().__init__(
            hass, entry, provider, name=f"{DOMAIN} vehicles", interval=VEHICLE_INTERVAL
        )
        self._journeys = journeys
        self._timetables = timetables
        self._capabilities = capabilities
        self._trips: dict[str, TrackedTrip] = {}
        # Journeys whose boarded ride has ended: no more tracking until the
        # journey goes inactive, so the next bus from home is not announced
        # mid-ride or after arrival.
        self._done: set[str] = set()

    def _stale_data(self) -> dict[str, Tracking] | None:
        if self.data is None:
            return None
        if self._last_success is None or dt_util.utcnow() - self._last_success > STALE_AFTER:
            return None
        return self.data

    async def _async_fetch(self) -> dict[str, Tracking]:
        now = dt_util.now()
        trips: dict[str, TrackedTrip] = {}
        owners: dict[str, str | None] = {}
        done: set[str] = set()
        for sid, coord in self._journeys().items():
            active = coord.data is not None and coord.data.active
            if not active:
                pass  # the window is over: clear the latch
            elif sid in self._done:
                done.add(sid)
                continue
            prev = self._trips.get(sid)
            trip = select_trip(prev, coord.data, now)
            if prev is not None and prev.boarded and (trip is None or trip.trip_id != prev.trip_id):
                # The ride has ended: done for this window.
                if active:
                    done.add(sid)
                continue
            if trip is not None:
                trips[sid] = trip
                owners[sid] = coord.config.owner
        if not trips:
            self._trips, self._done = {}, done
            return {}

        feeds_of: dict[str, tuple[str, ...]] = {}
        for sid, trip in trips.items():
            ref = LineRef.of_leg(trip.leg)
            feeds_of[sid] = self.provider.vehicle_feeds(ref) if ref is not None else ()
        fetched: dict[str, list[Vehicle]] = {}
        if Capability.VEHICLE_POSITIONS in self._capabilities():
            for feeds in feeds_of.values():
                for feed in feeds:
                    if feed not in fetched:
                        fetched[feed] = await self._async_feed(feed)

        result: dict[str, Tracking] = {}
        new_trips: dict[str, TrackedTrip] = {}
        for sid, trip in trips.items():
            leg = trip.leg
            vehicles = [v for feed in feeds_of[sid] for v in fetched.get(feed, ())]
            vehicle, others = match_vehicles(
                trip.trip_id, vehicles, leg_route_ids(leg, self._timetables, trip.trip_id)
            )
            outline = leg_outline(leg, self._timetables, trip.trip_id)
            away = None
            if vehicle is not None and outline is not None and not outline.approximate:
                away = stops_away(outline.stops, leg.origin, vehicle.latitude, vehicle.longitude)
            owner = owners[sid]
            person = self.hass.states.get(owner) if owner else None
            trip = observe(trip, vehicle, person, away, now)
            new_trips[sid] = trip
            result[sid] = Tracking(
                trip_id=trip.trip_id,
                leg=trip.leg,
                vehicle=vehicle,
                others=others,
                outline=outline,
                stops_away=away,
                approaching=trip.approaching,
                boarded=trip.boarded,
            )
        self._trips, self._done = new_trips, done
        return result

    async def _async_feed(self, feed: str) -> list[Vehicle]:
        """Fetch one feed; an auth error there is not the whole key's.

        A key that loses the vehicle product is caught by the daily product
        re-check, so the error takes the stale path rather than reauth.
        """
        try:
            return await self.provider.async_vehicles(feed)
        except ProviderAuthError as err:
            _LOGGER.warning("Vehicle feed %s refused the API key: %s", feed, err)
            raise ProviderError(str(err)) from err


@callback
def async_update_product_issues(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    unknown: frozenset[Capability] = frozenset(),
) -> None:
    """Raise or clear a repair issue for each optional product.

    Products that could not be checked keep whatever issue state they had.
    """
    capabilities = entry.runtime_data.capabilities
    for capability, key in OPTIONAL_PRODUCTS.items():
        if capability in unknown:
            continue
        issue_id = f"{key}_{entry.entry_id}"
        if capability in capabilities:
            ir.async_delete_issue(hass, DOMAIN, issue_id)
        else:
            ir.async_create_issue(
                hass,
                DOMAIN,
                issue_id,
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key=key,
                learn_more_url=PORTAL_URL,
            )


@callback
def async_delete_product_issues(hass: HomeAssistant, entry_id: str) -> None:
    """Remove the entry's product repair issues."""
    for key in OPTIONAL_PRODUCTS.values():
        ir.async_delete_issue(hass, DOMAIN, f"{key}_{entry_id}")


async def async_check_capabilities(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> None:
    """Re-check the key's products; keep the previous value of any not checked."""
    data = entry.runtime_data
    try:
        check = await data.provider.async_capabilities()
    except ProviderError as err:
        _LOGGER.warning("Could not re-check the API key's products: %s", err)
        return
    before = data.capabilities
    data.capabilities = check.available | (data.capabilities & check.unknown)
    async_update_product_issues(hass, entry, check.unknown)
    if Capability.ROUTE_SHAPES in data.capabilities - before:
        # Outlines can be downloaded now: run the due check (debounced).
        data.refresher.schedule_check(TIMETABLE_SETUP_DELAY)
