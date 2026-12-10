"""Stop boards: departures from one stop."""

from __future__ import annotations

from collections.abc import Callable, Iterable
from datetime import datetime

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from ..const import BOARD_INTERVAL, BOARD_WATCH, DOMAIN
from ..journey_config import StopBoardConfig
from ..models import Departure
from ..providers import Provider
from ..runtime import TransitCommuteConfigEntry
from .base import ProviderCoordinator
from .journey import JourneyCoordinator


class BoardCoordinator(ProviderCoordinator[tuple[Departure, ...]]):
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
