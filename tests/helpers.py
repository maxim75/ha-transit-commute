"""Builders shared by the tests."""

from __future__ import annotations

from collections.abc import Collection
from dataclasses import replace
from datetime import datetime, timedelta
from pathlib import Path
from typing import TYPE_CHECKING, Any
from zoneinfo import ZoneInfo

from homeassistant.config_entries import ConfigEntry, ConfigSubentryData
from homeassistant.const import CONF_API_KEY
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.transit_commute.const import DOMAIN, SUBENTRY_JOURNEY, SUBENTRY_STOP_BOARD
from custom_components.transit_commute.coordinator import JourneySnapshot
from custom_components.transit_commute.models import (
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
from custom_components.transit_commute.planning import Status

if TYPE_CHECKING:
    from custom_components.transit_commute.coordinator import JourneyCoordinator

SYDNEY = ZoneInfo("Australia/Sydney")


def T(h: int, m: int) -> datetime:  # noqa: N802
    """Aware datetime on 2026-12-09, Sydney time."""
    return datetime(2026, 12, 9, h, m, tzinfo=SYDNEY)


def make_place(id: str = "200060", name: str = "Central") -> Place:
    """Build a place."""
    return Place(id=id, name=name)


def make_leg(
    *,
    mode: Mode = Mode.BUS,
    line: str | None = "440",
    line_id: str | None = "nsw:74440",
    dep: datetime | None = None,
    arr: datetime | None = None,
    dep_est: datetime | None = None,
    arr_est: datetime | None = None,
    realtime: bool | None = None,
    cancelled: bool = False,
    origin: Place | None = None,
    destination: Place | None = None,
) -> Leg:
    """Build a leg; realtime defaults to whether an estimate is set."""
    if realtime is None:
        realtime = dep_est is not None or arr_est is not None
    return Leg(
        mode=mode,
        line=line,
        line_id=line_id,
        headsign=None,
        origin=origin or make_place("o", "Origin"),
        destination=destination or make_place("d", "Destination"),
        departure_planned=dep if dep is not None else T(8, 0),
        departure_estimated=dep_est,
        arrival_planned=arr if arr is not None else T(8, 30),
        arrival_estimated=arr_est,
        is_realtime=realtime,
        is_cancelled=cancelled,
        realtime_trip_id=None,
        occupancy=None,
    )


def make_option(*legs: Leg) -> TripOption:
    """Build a trip option; a single default bus leg when none given."""
    return TripOption(legs=legs or (make_leg(),))


def make_departure(
    *,
    stop: Place | None = None,
    mode: Mode = Mode.BUS,
    line: str | None = "440",
    line_id: str | None = "nsw:74440",
    headsign: str | None = None,
    planned: datetime | None = None,
    estimated: datetime | None = None,
    realtime: bool | None = None,
    cancelled: bool = False,
    occupancy: str | None = None,
    platform: str | None = None,
    realtime_trip_id: str | None = None,
) -> Departure:
    """Build a departure; realtime defaults to whether an estimate is set."""
    return Departure(
        stop=stop or make_place(),
        mode=mode,
        line=line,
        line_id=line_id,
        headsign=headsign,
        planned=planned if planned is not None else T(8, 0),
        estimated=estimated,
        is_realtime=estimated is not None if realtime is None else realtime,
        is_cancelled=cancelled,
        occupancy=occupancy,
        platform=platform,
        realtime_trip_id=realtime_trip_id,
    )


def make_alert(
    id: str = "a1",
    title: str = "Delays",
    priority: str = "normal",
    line_ids: tuple[str, ...] | frozenset[str] = (),
    stop_ids: tuple[str, ...] | frozenset[str] = (),
    periods: tuple[tuple[datetime | None, datetime | None], ...] = (),
    announcement_type: str = "serviceChange",
) -> Alert:
    """Build an alert."""
    return Alert(
        id=id,
        title=title,
        url="",
        priority=priority,
        alert_type="lineInfo",
        announcement_type=announcement_type,
        line_ids=frozenset(line_ids),
        stop_ids=frozenset(stop_ids),
        periods=tuple(periods),
    )


class FakeProvider:
    """A configurable in-memory Provider that records its calls."""

    name = "fake"

    def __init__(self) -> None:
        """Start with every capability and no data."""
        self.capabilities: frozenset[Capability] = frozenset(Capability)
        self.unknown_capabilities: frozenset[Capability] = frozenset()
        self.stops: list[Place] = []
        self.nearby: list[Place] = []
        self.options: list[TripOption] = []
        self.usual_options: list[TripOption] = []
        self.departures: list[Departure] = []
        self.alerts: list[Alert] = []
        self.vehicles: dict[str, list[Vehicle]] = {}
        self.feeds: dict[str, tuple[str, ...]] = {}
        self.bundles: dict[str, str] = {}
        self.outlines: list[RouteOutline] = []
        self.fetch_result: BundleVersion | None | Exception = BundleVersion("e1", None)
        self.raise_on: dict[str, Exception] = {}
        self.calls: list[tuple[str, tuple[Any, ...], dict[str, Any]]] = []

    def _record(self, method: str, args: tuple[Any, ...], kwargs: dict[str, Any]) -> None:
        self.calls.append((method, args, kwargs))
        if method in self.raise_on:
            raise self.raise_on[method]

    async def async_validate(self) -> None:
        self._record("async_validate", (), {})

    async def async_capabilities(self) -> CapabilityCheck:
        self._record("async_capabilities", (), {})
        return CapabilityCheck(
            available=self.capabilities - self.unknown_capabilities,
            unknown=self.unknown_capabilities,
        )

    async def async_search_stops(self, query: str, limit: int = 10) -> list[Place]:
        self._record("async_search_stops", (query,), {"limit": limit})
        return self.stops

    async def async_nearby_stops(self, latitude: float, longitude: float) -> list[Place]:
        self._record("async_nearby_stops", (latitude, longitude), {})
        return self.nearby

    async def async_plan(
        self,
        origin_id: str,
        destination_id: str,
        *,
        when: datetime | None = None,
        arrive_by: bool = False,
        realtime: bool = True,
    ) -> list[TripOption]:
        self._record(
            "async_plan",
            (origin_id, destination_id),
            {"when": when, "arrive_by": arrive_by, "realtime": realtime},
        )
        return self.options if realtime else self.usual_options

    async def async_departures(self, stop_id: str) -> list[Departure]:
        self._record("async_departures", (stop_id,), {})
        return self.departures

    async def async_alerts(self) -> list[Alert]:
        self._record("async_alerts", (), {})
        return self.alerts

    def vehicle_feeds(self, ref: LineRef) -> tuple[str, ...]:
        self._record("vehicle_feeds", (ref,), {})
        return self.feeds.get(ref.line, ())

    def schedule_bundle(self, ref: LineRef) -> str | None:
        self._record("schedule_bundle", (ref,), {})
        return self.bundles.get(ref.line)

    async def async_vehicles(self, feed: str) -> list[Vehicle]:
        self._record("async_vehicles", (feed,), {})
        return self.vehicles.get(feed, [])

    async def async_fetch_bundle(
        self,
        bundle: str,
        dest: Path,
        *,
        version: BundleVersion | None,
        max_bytes: int,
    ) -> BundleVersion | None:
        self._record(
            "async_fetch_bundle", (bundle, dest), {"version": version, "max_bytes": max_bytes}
        )
        if isinstance(self.fetch_result, Exception):
            raise self.fetch_result
        if self.fetch_result is not None:
            dest.write_bytes(b"zip")  # noqa: ASYNC240
        return self.fetch_result

    async def async_read_outlines(
        self, zip_path: Path, refs: Collection[LineRef]
    ) -> list[RouteOutline]:
        self._record("async_read_outlines", (zip_path, tuple(refs)), {})
        return self.outlines


def bus(
    dep: datetime,
    arr: datetime,
    *,
    line_id: str = "nsw:74440",
    cancelled: bool = False,
    dep_est: datetime | None = None,
    arr_est: datetime | None = None,
) -> TripOption:
    """Build a single-leg bus option."""
    return make_option(
        make_leg(
            dep=dep,
            arr=arr,
            line_id=line_id,
            cancelled=cancelled,
            dep_est=dep_est,
            arr_est=arr_est,
        )
    )


JOURNEY_DATA: dict[str, Any] = {
    "name": "Home to work",
    "origin": Place("200812", "Railway Square", -33.8840, 151.2010).to_dict(),
    "destination": Place("202210", "Town Hall", -33.8732, 151.2061).to_dict(),
    "allowed_lines": ["nsw:74440"],
    "journey_lines": ["nsw:74440"],
    "line_refs": [],
    "walk_minutes": 5,
    "min_transfer_minutes": 3,
    "days": ["mon", "tue", "wed", "thu", "fri"],
    "window_start": "07:00:00",
    "window_end": "09:30:00",
    "owner": None,
    "start_zone": "zone.home",
    "direction": "outbound",
    "pair_id": None,
}


BOARD_DATA: dict[str, Any] = {
    "name": "Railway Square",
    "stop": Place("200812", "Railway Square", -33.8840, 151.2010).to_dict(),
    "lines": [],
}


def journey_subentry(data: dict[str, Any] | None = None) -> ConfigSubentryData:
    """Sub-entry data for a journey (JOURNEY_DATA by default)."""
    data = JOURNEY_DATA if data is None else data
    return ConfigSubentryData(
        data=data, subentry_type=SUBENTRY_JOURNEY, title=data["name"], unique_id=None
    )


def board_subentry(data: dict[str, Any] | None = None) -> ConfigSubentryData:
    """Sub-entry data for a stop board (BOARD_DATA by default)."""
    data = BOARD_DATA if data is None else data
    return ConfigSubentryData(
        data=data, subentry_type=SUBENTRY_STOP_BOARD, title=data["name"], unique_id=None
    )


async def setup_entry(hass: HomeAssistant, subentries_data: Any = ()) -> MockConfigEntry:
    """Add and set up an API-key entry with the given sub-entries."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_API_KEY: "abc"},
        subentries_data=subentries_data,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def setup_journey(
    hass: HomeAssistant, provider: FakeProvider, data: dict[str, Any] | None = None
) -> JourneyCoordinator:
    """Set up an entry with one journey and return its coordinator."""
    entry = await setup_entry(hass, [journey_subentry(data)])
    assert entry.runtime_data.provider is provider
    (coordinator,) = entry.runtime_data.journeys.values()
    return coordinator


async def start_flow(hass: HomeAssistant, entry: ConfigEntry, subentry_type: str) -> dict[str, Any]:
    """Start a sub-entry flow as the user."""
    return await hass.config_entries.subentries.async_init(
        (entry.entry_id, subentry_type), context={"source": "user"}
    )


async def start_journey_flow(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    """Start the add-journey flow."""
    return await start_flow(hass, entry, "journey")


async def configure(
    hass: HomeAssistant, result: dict[str, Any], user_input: dict[str, Any]
) -> dict[str, Any]:
    """Submit a sub-entry flow step."""
    return await hass.config_entries.subentries.async_configure(result["flow_id"], user_input)


def details(**overrides: Any) -> dict[str, Any]:
    """Journey details-step input."""
    data: dict[str, Any] = {
        "name": "Home to work",
        "walk_minutes": 5,
        "min_transfer_minutes": 3,
        "days": ["mon", "tue", "wed", "thu", "fri"],
        "window_start": "07:00:00",
        "window_end": "09:30:00",
        "start_zone": "zone.home",
        "add_return": False,
    }
    return data | overrides


def return_details(**overrides: Any) -> dict[str, Any]:
    """Return-trip step input."""
    data: dict[str, Any] = {
        "name": "Work to home",
        "walk_minutes": 5,
        "window_start": "16:30:00",
        "window_end": "19:00:00",
    }
    return data | overrides


def snap(**overrides: Any) -> JourneySnapshot:
    """An active, on-time journey snapshot; override fields as needed."""
    fields: dict[str, Any] = {
        "active": True,
        "next_active": None,
        "status": Status.ON_TIME,
        "options": (),
        "leave_by": None,
        "walk_minutes": 5,
        "walk_source": "configured",
        "next_departure": None,
        "arrival": None,
        "delay_minutes": 0,
        "connection_risk": False,
        "alerts": (),
        "info_alerts": (),
        "impact_minutes": None,
        "updated": T(8, 0),
    }
    return JourneySnapshot(**(fields | overrides))


ORIGIN = Place("o", "Origin", -33.82, 151.0)
DEST = Place("d", "Dest", -33.90, 151.0)


def trip_leg(trip="2618621", dep=None, line="440", **kw):
    dep = dep or T(8, 10)
    leg = make_leg(
        dep=dep, arr=dep + timedelta(minutes=20), line=line, origin=ORIGIN, destination=DEST, **kw
    )
    return replace(leg, realtime_trip_id=trip)


def veh(trip="2618621", lat=-33.805, lon=151.0, updated=None):
    return Vehicle(trip, "2459_422", lat, lon, 90.0, updated or T(8, 0))


def vehicle_calls(provider):
    return [c for c in provider.calls if c[0] == "async_vehicles"]


async def start(hass, provider, *, journeys=1, leg=None, data=None, feeds=("buses",)):
    provider.feeds = {"440": feeds}
    provider.vehicles = {"buses": [veh()]}
    base = data or JOURNEY_DATA
    entry = await setup_entry(hass, [journey_subentry(base) for _ in range(journeys)])
    for coord in entry.runtime_data.journeys.values():
        coord.data = snap(options=(make_option(leg or trip_leg()),))
    provider.calls.clear()
    return entry


def store_outline(entry):
    stops = tuple(
        StopPoint(i, i, lat, 151.0)
        for i, lat in (("a", -33.80), ("b", -33.81), ("o", -33.82), ("d", -33.90))
    )
    entry.runtime_data.timetables._outlines["r"] = RouteOutline(
        "r",
        frozenset({"nsw:74440"}),
        {"s": ((-33.80, 151.0), (-33.90, 151.0))},
        {"2618621": "s"},
        {"s": stops},
    )
