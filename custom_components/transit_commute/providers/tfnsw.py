"""Transport for NSW provider."""

from __future__ import annotations

import asyncio
import contextlib
import csv
import logging
import os
import re
import tempfile
import zipfile
from collections.abc import Awaitable, Callable, Collection
from datetime import datetime
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from tfnsw_trip_planner import TripPlannerClient, read_routes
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

from ..const import NEARBY_RADIUS_M, SHAPE_MAX_POINTS
from ..models import (
    Alert,
    BundleVersion,
    Capability,
    CapabilityCheck,
    Departure,
    Leg,
    LineRef,
    Mode,
    Place,
    RouteOutline,
    StopPoint,
    TripOption,
    Vehicle,
)
from . import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
    ProviderRateLimitError,
    ProviderTooLargeError,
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


_INTERCITY: dict[str, str] = {
    "central coast & newcastle line": "CCN",
    "blue mountains line": "BMT",
    "south coast line": "SCO",
    "southern highlands line": "SHL",
    "hunter line": "HUN",
}
# Lines run by both operators: a trip lives in exactly one of the two feeds.
_SHARED_FEED_LINES = frozenset({"HUN", "SHL", "SCO"})
_LIGHT_RAIL_FEEDS: dict[str, str] = {
    "L1": "lightrail/innerwest",
    "L2": "lightrail/cbdandsoutheast",
    "L3": "lightrail/cbdandsoutheast",
    "LX": "lightrail/cbdandsoutheast",
    "L4": "lightrail/parramatta",
    "NLR": "lightrail/newcastle",
}
_TRAIN_TOKEN = re.compile(r"T\d+", re.IGNORECASE)
_FERRY_TOKEN = re.compile(r"F\d+", re.IGNORECASE)

type _Matcher = Callable[[str], bool]


def _never(_short_name: str) -> bool:
    return False


def _always(_short_name: str) -> bool:
    return True


def _resolve_line(ref: LineRef) -> tuple[_Matcher, tuple[str, ...], str | None]:
    """Map a line ref to (route_short_name matcher, vehicle feeds, schedule bundle).

    Follows the ordered rules in docs/notes/2026-12-timetable-findings.md.
    Unmapped lines (coaches, other regional trains) get no feed and no bundle.
    """
    line = ref.line.strip()
    token = line.split(None, 1)[0] if line else ""

    def short(name: str) -> _Matcher:
        folded = name.casefold()
        return lambda candidate: candidate.casefold() == folded

    if ref.mode in (Mode.BUS, Mode.SCHOOL_BUS):
        return short(line), ("buses",), "buses"
    if ref.mode is Mode.METRO:
        return _always, ("metro",), "metro"
    if ref.mode is Mode.TRAIN:
        if (code := _INTERCITY.get(line.casefold())) is not None:
            feeds = (
                ("sydneytrains", "nswtrains") if code in _SHARED_FEED_LINES else ("sydneytrains",)
            )
            return short(code), feeds, "sydneytrains"
        if _TRAIN_TOKEN.fullmatch(token):
            return short(token), ("sydneytrains",), "sydneytrains"
    elif ref.mode is Mode.FERRY:
        if _FERRY_TOKEN.fullmatch(token):
            return short(token), ("ferries/sydneyferries",), "ferries/sydneyferries"
    elif ref.mode is Mode.LIGHT_RAIL and (path := _LIGHT_RAIL_FEEDS.get(token.upper())):
        return short(token), (path,), path
    return _never, (), None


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


def _stop_modes(product_classes: Collection[int]) -> tuple[Mode, ...]:
    """The modes serving a stop, from its product classes; distinct, in input order."""
    modes = (_MODES.get(TransportMode.from_class(c)) for c in product_classes)
    return tuple(dict.fromkeys(m for m in modes if m is not None and m is not Mode.WALK))


def _place(stop: Stop | Location) -> Place:
    coord = stop.coord
    return Place(
        id=stop.id,
        name=stop.name,
        latitude=coord.latitude if coord else None,
        longitude=coord.longitude if coord else None,
        modes=_stop_modes(getattr(stop, "modes", None) or ()),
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


def _read_outlines(zip_path: Path, matchers: list[tuple[LineRef, _Matcher]]) -> list[RouteOutline]:
    """Scan routes.txt for the refs' routes, then read their geometry (blocking)."""
    owners: dict[str, set[str]] = {}
    with zipfile.ZipFile(zip_path) as zf, zf.open("routes.txt") as raw:
        reader = csv.DictReader(line.decode("utf-8-sig") for line in raw)
        for row in reader:
            short_name = row.get("route_short_name") or ""
            route_id = row["route_id"]
            for ref, matches in matchers:
                if matches(short_name):
                    owners.setdefault(route_id, set()).add(ref.line_id)
    if not owners:
        return []
    geometries = read_routes(zip_path, list(owners), max_points=SHAPE_MAX_POINTS)
    return [
        RouteOutline(
            route_id=route_id,
            line_ids=frozenset(line_ids),
            shapes={
                sid: tuple((c.latitude, c.longitude) for c in coords)
                for sid, coords in geo.shapes.items()
            },
            trip_shapes=dict(geo.trip_shapes),
            shape_stops={
                sid: tuple(
                    StopPoint(sp.stop_id, sp.name, sp.coord.latitude, sp.coord.longitude)
                    for sp in stops
                )
                for sid, stops in geo.shape_stops.items()
            },
        )
        for route_id, line_ids in owners.items()
        if (geo := geometries.get(route_id)) is not None
    ]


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

    def vehicle_feeds(self, ref: LineRef) -> tuple[str, ...]:
        """Return the vehicle feeds that may carry the line's trips."""
        return _resolve_line(ref)[1]

    def schedule_bundle(self, ref: LineRef) -> str | None:
        """Return the timetable bundle holding the line's routes."""
        return _resolve_line(ref)[2]

    async def async_vehicles(self, feed: str) -> list[Vehicle]:
        """Return live vehicle positions from a feed."""
        positions = await self._call(self._client.vehicle_positions, feed)
        return [
            Vehicle(
                trip_id=p.trip_id,
                route_id=p.route_id,
                latitude=p.latitude,
                longitude=p.longitude,
                bearing=p.bearing,
                updated=p.timestamp,
            )
            for p in positions
        ]

    async def async_fetch_bundle(
        self,
        bundle: str,
        dest: Path,
        *,
        version: BundleVersion | None,
        max_bytes: int,
    ) -> BundleVersion | None:
        """Download a bundle without the provider lock; None means not modified."""

        def download() -> BundleVersion | None:
            result = self._client.download_schedule(
                bundle,
                dest,
                etag=version.etag if version else None,
                last_modified=version.last_modified if version else None,
                max_bytes=max_bytes,
            )
            if result is None:
                return None
            return BundleVersion(result.etag, result.last_modified)

        try:
            return await self._hass.async_add_executor_job(download)
        except ScheduleTooLargeError as err:
            raise ProviderTooLargeError(str(err)) from err
        except TripPlannerError as err:
            raise _map_error(err) from err

    async def async_read_outlines(
        self, zip_path: Path, refs: Collection[LineRef]
    ) -> list[RouteOutline]:
        """Read the refs' route outlines from a bundle, without the provider lock.

        Callers pass only refs whose schedule bundle is this zip.
        """
        matchers = [(ref, _resolve_line(ref)[0]) for ref in refs]
        try:
            return await self._hass.async_add_executor_job(_read_outlines, zip_path, matchers)
        except TripPlannerError as err:
            raise _map_error(err) from err
        except (zipfile.BadZipFile, KeyError, ValueError, OSError, csv.Error) as err:
            raise ProviderError("Unreadable timetable bundle") from err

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
