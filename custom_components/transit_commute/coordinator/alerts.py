"""Service alerts, shared by every journey of an entry."""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from datetime import datetime

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from ..const import ALERTS_INTERVAL, DOMAIN
from ..models import Alert
from ..providers import Provider
from ..runtime import TransitCommuteConfigEntry
from .base import ProviderCoordinator


class AlertsCoordinator(ProviderCoordinator[tuple[Alert, ...]]):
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
