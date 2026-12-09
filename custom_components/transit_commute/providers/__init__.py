"""Transit data providers."""

from __future__ import annotations

from datetime import datetime
from typing import Protocol

from ..models import Alert, CapabilityCheck, Departure, Place, TripOption


class ProviderError(Exception):
    """Base provider error."""


class ProviderAuthError(ProviderError):
    """The API key was rejected."""


class ProviderConnectionError(ProviderError):
    """The provider could not be reached."""


class ProviderRateLimitError(ProviderError):
    """The provider is rate limiting us."""

    def __init__(self, message: str, retry_after: float | None = None) -> None:
        super().__init__(message)
        self.retry_after = retry_after


class Provider(Protocol):
    """A source of stops, trips, departures and alerts."""

    name: str

    async def async_validate(self) -> None:
        """Raise a ProviderError if the key does not work."""

    async def async_capabilities(self) -> CapabilityCheck:
        """Return what this key can do; optional products that can't be checked are unknown."""

    async def async_search_stops(self, query: str, limit: int = 10) -> list[Place]:
        """Search stops by name."""

    async def async_nearby_stops(self, latitude: float, longitude: float) -> list[Place]:
        """Find stops near a coordinate."""

    async def async_plan(
        self,
        origin_id: str,
        destination_id: str,
        *,
        when: datetime | None = None,
        arrive_by: bool = False,
        realtime: bool = True,
    ) -> list[TripOption]:
        """Plan trips between two stops."""

    async def async_departures(self, stop_id: str) -> list[Departure]:
        """Return upcoming departures from a stop."""

    async def async_alerts(self) -> list[Alert]:
        """Return current service alerts."""
