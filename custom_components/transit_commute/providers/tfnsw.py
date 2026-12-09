"""Transport for NSW provider."""

from __future__ import annotations

import asyncio
import contextlib
import logging
import os
import tempfile
from collections.abc import Awaitable, Callable
from datetime import datetime
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from tfnsw_trip_planner import TripPlannerClient
from tfnsw_trip_planner.exceptions import (
    APIError,
    NetworkError,
    RateLimitError,
    ScheduleTooLargeError,
    TripPlannerError,
)
from tfnsw_trip_planner.models import (
    Journey,
    Location,
    ServiceAlert,
    Stop,
    StopEvent,
    Transport,
    TransportMode,
)

from ..const import NEARBY_RADIUS_M
from ..models import (
    Alert,
    Capability,
    CapabilityCheck,
    Departure,
    Leg,
    Mode,
    Place,
    TripOption,
)
from . import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
    ProviderRateLimitError,
)

_LOGGER = logging.getLogger(__name__)

_MODES: dict[TransportMode, Mode] = {
    TransportMode.TRAIN: Mode.TRAIN,
    TransportMode.METRO: Mode.METRO,
    TransportMode.LIGHT_RAIL: Mode.LIGHT_RAIL,
    TransportMode.BUS: Mode.BUS,
    TransportMode.COACH: Mode.COACH,
    TransportMode.FERRY: Mode.FERRY,
    TransportMode.SCHOOL_BUS: Mode.SCHOOL_BUS,
    TransportMode.ON_DEMAND: Mode.ON_DEMAND,
    TransportMode.WALK: Mode.WALK,
    TransportMode.WALK_ALT: Mode.WALK,
}

_PROBE_PATH = "lightrail/innerwest"
_NEARBY_TYPES = frozenset({"stop", "platform"})


def line_id_of(raw: str) -> str | None:
    """Normalise a TfNSW line id to its first two ':' segments."""
    parts = raw.split(":")
    if len(parts) >= 2:
        return ":".join(parts[:2])
    return raw or None


def _mode_of(t: Transport) -> Mode:
    if t.mode in (TransportMode.WALK, TransportMode.WALK_ALT) or (not t.id and not t.number):
        return Mode.WALK
    return _MODES.get(t.mode, Mode.OTHER)


def _place(stop: Stop | Location) -> Place:
    coord = stop.coord
    return Place(
        id=stop.id,
        name=stop.name,
        latitude=coord.latitude if coord else None,
        longitude=coord.longitude if coord else None,
    )


def _leg(leg: Any) -> Leg:
    t = leg.transportation
    mode = _mode_of(t)
    is_walk = mode is Mode.WALK
    return Leg(
        mode=mode,
        line=None if is_walk else t.number or None,
        line_id=None if is_walk else line_id_of(t.id),
        headsign=t.destination_name or None,
        origin=_place(leg.origin),
        destination=_place(leg.destination),
        departure_planned=leg.origin.departure_planned,
        departure_estimated=leg.origin.departure_estimated,
        arrival_planned=leg.destination.arrival_planned,
        arrival_estimated=leg.destination.arrival_estimated,
        is_realtime=leg.is_realtime,
        is_cancelled=leg.is_cancelled,
        realtime_trip_id=leg.realtime_trip_id,
        occupancy=leg.occupancy,
    )


def _option(journey: Journey) -> TripOption:
    return TripOption(legs=tuple(_leg(leg) for leg in journey.legs))


def _departure(event: StopEvent) -> Departure:
    t = event.transportation
    return Departure(
        stop=_place(event.location),
        mode=_mode_of(t),
        line=t.number or None,
        line_id=line_id_of(t.id),
        headsign=t.destination_name or None,
        planned=event.departure_planned,
        estimated=event.departure_estimated,
        is_realtime=event.is_realtime,
        is_cancelled=event.is_cancelled,
        occupancy=event.occupancy,
        platform=event.location.properties.get("platform"),
        realtime_trip_id=event.realtime_trip_id,
    )


def _alert(alert: ServiceAlert) -> Alert:
    line_ids = {
        lid for line in alert.affected_lines if (lid := line_id_of(str(line.get("id") or "")))
    }
    stop_ids: set[str] = set()
    for stop in alert.affected_stops:
        if stop.get("id"):
            stop_ids.add(str(stop["id"]))
        if sid := (stop.get("properties") or {}).get("stopId"):
            stop_ids.add(str(sid))
    return Alert(
        id=alert.id,
        title=alert.subtitle,
        url=alert.url,
        priority=alert.priority,
        alert_type=alert.alert_type,
        announcement_type=alert.properties.get("announcementType", ""),
        line_ids=frozenset(line_ids),
        stop_ids=frozenset(stop_ids),
        periods=tuple((p.start, p.end) for p in alert.validity),
    )


def _map_error(err: TripPlannerError) -> ProviderError:
    if isinstance(err, RateLimitError):
        return ProviderRateLimitError(str(err), retry_after=err.retry_after)
    if isinstance(err, APIError) and err.status_code in (401, 403):
        return ProviderAuthError(str(err))
    if isinstance(err, NetworkError):
        return ProviderConnectionError(str(err))
    return ProviderError(str(err))


class TfnswProvider:
    """Provider backed by the TfNSW Trip Planner APIs."""

    name = "tfnsw"

    def __init__(
        self,
        hass: HomeAssistant,
        api_key: str,
        *,
        client: TripPlannerClient | None = None,
    ) -> None:
        """Initialise the provider."""
        self._hass = hass
        self._client = client if client is not None else TripPlannerClient(api_key)
        self._lock = asyncio.Lock()

    async def _call[T](self, func: Callable[..., T], *args: Any, **kwargs: Any) -> T:
        """Run a blocking library call serialised, mapping library errors."""
        async with self._lock:
            try:
                return await self._hass.async_add_executor_job(lambda: func(*args, **kwargs))
            except TripPlannerError as err:
                raise _map_error(err) from err

    async def async_validate(self) -> None:
        """Check the key with a minimal search."""
        await self._call(self._client.find_stop, "Central", max_results=1)

    async def _probe_vehicle_positions(self) -> None:
        await self._call(self._client.vehicle_positions, _PROBE_PATH)

    def _download_probe(self) -> None:
        """Fetch one byte of the probe schedule to a temp file; runs in the executor."""
        dest = Path(tempfile.gettempdir()) / f"transit_commute_probe_{os.getpid()}_{id(self):x}.zip"
        try:
            self._client.download_schedule(_PROBE_PATH, dest, max_bytes=1, chunk_size=1024)
        finally:
            with contextlib.suppress(OSError):
                dest.unlink(missing_ok=True)

    async def _probe_schedule(self) -> None:
        try:
            await self._call(self._download_probe)
        except ProviderError as err:
            # Too large means the key may download it.
            if not isinstance(err.__cause__, ScheduleTooLargeError):
                raise

    async def async_capabilities(self) -> CapabilityCheck:
        """Probe which products the key can use.

        A rejected key (401/403) means the product is missing. Any other
        failure leaves the product unknown: it never fails the caller.
        """
        caps = {
            Capability.TRIP_PLANNER,
            Capability.REALTIME_TIMES,
            Capability.OCCUPANCY,
            Capability.ALERTS,
            Capability.CAR_GUIDANCE,
        }
        unknown: set[Capability] = set()
        probes: tuple[tuple[Capability, Callable[[], Awaitable[None]]], ...] = (
            (Capability.VEHICLE_POSITIONS, self._probe_vehicle_positions),
            (Capability.ROUTE_SHAPES, self._probe_schedule),
        )
        for capability, probe in probes:
            try:
                await probe()
            except ProviderAuthError:
                continue
            except (ProviderError, OSError) as err:
                _LOGGER.warning("Could not check the %s product right now: %s", capability, err)
                unknown.add(capability)
                continue
            caps.add(capability)
        return CapabilityCheck(available=frozenset(caps), unknown=frozenset(unknown))

    async def async_search_stops(self, query: str, limit: int = 10) -> list[Place]:
        """Search stops by name."""
        found = await self._call(
            self._client.find_stop, query, location_type="stop", max_results=limit
        )
        return [_place(loc) for loc in found]

    async def async_nearby_stops(self, latitude: float, longitude: float) -> list[Place]:
        """Find stops near a coordinate (rounded to 3 decimals)."""
        found = await self._call(
            self._client.find_nearby,
            round(latitude, 3),
            round(longitude, 3),
            radius_m=NEARBY_RADIUS_M,
        )
        return [_place(loc) for loc in found if loc.type.value in _NEARBY_TYPES]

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
        journeys = await self._call(
            self._client.plan_trip,
            origin_id,
            destination_id,
            when=when,
            arrive_by=arrive_by,
            realtime=realtime,
        )
        return [_option(j) for j in journeys]

    async def async_departures(self, stop_id: str) -> list[Departure]:
        """Return upcoming departures from a stop."""
        events = await self._call(self._client.get_departures, stop_id)
        return [_departure(e) for e in events]

    async def async_alerts(self) -> list[Alert]:
        """Return current service alerts."""
        alerts = await self._call(self._client.get_alerts)
        return [_alert(a) for a in alerts]
