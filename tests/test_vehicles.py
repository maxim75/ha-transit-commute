"""The vehicles coordinator: trip choice, feed calls, outlines, boarded state."""

from dataclasses import replace
from datetime import timedelta

import pytest
from homeassistant.const import CONF_API_KEY
from homeassistant.helpers.update_coordinator import UpdateFailed
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.transit_commute.const import DOMAIN, STALE_AFTER
from custom_components.transit_commute.models import (
    Capability,
    Place,
    RouteOutline,
    StopPoint,
    Vehicle,
)
from custom_components.transit_commute.providers import ProviderConnectionError
from tests.helpers import (
    JOURNEY_DATA,
    T,
    journey_subentry,
    make_leg,
    make_option,
    setup_entry,
    snap,
)

ORIGIN = Place("o", "Origin", -33.82, 151.0)
DEST = Place("d", "Dest", -33.90, 151.0)


@pytest.fixture(autouse=True)
async def sydney_time_zone(hass, freezer):
    await hass.config.async_set_time_zone("Australia/Sydney")
    freezer.move_to("2026-12-09T08:00:00+11:00")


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
        "r", "nsw:74440", {"s": ((-33.80, 151.0), (-33.90, 151.0))}, {"2618621": "s"}, {"s": stops}
    )


async def test_no_calls_without_tracked_trip(hass, fake_provider):
    entry = await start(hass, fake_provider)
    for coord in entry.runtime_data.journeys.values():
        coord.data = snap(active=False)
    await entry.runtime_data.vehicles.async_refresh()
    assert entry.runtime_data.vehicles.data == {}
    assert not vehicle_calls(fake_provider)


async def test_tracks_vehicle_of_best_option(hass, fake_provider):
    entry = await start(hass, fake_provider)
    store_outline(entry)
    vehicles = entry.runtime_data.vehicles
    await vehicles.async_refresh()
    (sid,) = entry.runtime_data.journeys
    tracking = vehicles.data[sid]
    assert tracking.vehicle.trip_id == "2618621"
    assert tracking.outline is not None and not tracking.outline.approximate
    assert tracking.stops_away == 1
    assert tracking.approaching


async def test_one_call_per_feed(hass, fake_provider):
    entry = await start(hass, fake_provider, journeys=2)
    await entry.runtime_data.vehicles.async_refresh()
    assert [c[1] for c in vehicle_calls(fake_provider)] == [("buses",)]
    assert len(entry.runtime_data.vehicles.data) == 2


async def test_hun_trip_matched_across_two_feeds(hass, fake_provider):
    entry = await start(
        hass, fake_provider, leg=trip_leg(line="440"), feeds=("sydneytrains", "nswtrains")
    )
    fake_provider.vehicles = {"sydneytrains": [], "nswtrains": [veh()]}
    await entry.runtime_data.vehicles.async_refresh()
    assert sorted(c[1] for c in vehicle_calls(fake_provider)) == [("nswtrains",), ("sydneytrains",)]
    (tracking,) = entry.runtime_data.vehicles.data.values()
    assert tracking.vehicle is not None and tracking.vehicle.trip_id == "2618621"


async def test_no_vehicle_capability_no_calls(hass, fake_provider):
    fake_provider.capabilities = frozenset(Capability) - {Capability.VEHICLE_POSITIONS}
    entry = await start(hass, fake_provider)
    await entry.runtime_data.vehicles.async_refresh()
    assert not vehicle_calls(fake_provider)
    (tracking,) = entry.runtime_data.vehicles.data.values()
    assert tracking.vehicle is None and tracking.others == ()
    assert tracking.outline is not None and tracking.outline.approximate
    assert tracking.stops_away is None


async def test_feed_failure_keeps_last_tracking(hass, fake_provider, freezer):
    entry = await start(hass, fake_provider)
    vehicles = entry.runtime_data.vehicles
    await vehicles.async_refresh()
    first = vehicles.data
    fake_provider.raise_on["async_vehicles"] = ProviderConnectionError("down")
    freezer.tick(timedelta(seconds=30))
    await vehicles.async_refresh()
    assert vehicles.data is first and vehicles.last_update_success
    freezer.tick(STALE_AFTER + timedelta(seconds=1))
    await vehicles.async_refresh()
    assert not vehicles.last_update_success
    assert isinstance(vehicles.last_exception, UpdateFailed)


async def test_failed_cycle_does_not_advance_sticky_state(hass, fake_provider):
    entry = await start(hass, fake_provider)
    vehicles = entry.runtime_data.vehicles
    fake_provider.raise_on["async_vehicles"] = ProviderConnectionError("down")
    await vehicles.async_refresh()
    assert vehicles._trips == {}


async def test_zero_fix_vehicle_ignored(hass, fake_provider):
    entry = await start(hass, fake_provider)
    store_outline(entry)
    fake_provider.vehicles = {"buses": [veh(lat=0.0, lon=0.0)]}
    await entry.runtime_data.vehicles.async_refresh()
    (tracking,) = entry.runtime_data.vehicles.data.values()
    assert tracking.vehicle is None and tracking.stops_away is None


async def test_removed_journey_dropped(hass, fake_provider):
    entry = await start(hass, fake_provider)
    vehicles = entry.runtime_data.vehicles
    await vehicles.async_refresh()
    assert vehicles._trips
    entry.runtime_data.journeys.clear()
    await vehicles.async_refresh()
    assert vehicles._trips == {} and vehicles.data == {}


async def test_boarded_after_departure(hass, fake_provider, freezer):
    data = JOURNEY_DATA | {"owner": "person.max"}
    leg = trip_leg(dep=T(8, 3))
    freezer.move_to("2026-12-09T08:04:00+11:00")
    entry = await start(hass, fake_provider, leg=leg, data=data)
    hass.states.async_set(
        "person.max", "not_home", {"latitude": -33.805, "longitude": 151.0, "gps_accuracy": 10}
    )
    vehicles = entry.runtime_data.vehicles
    fake_provider.vehicles = {"buses": [veh(updated=T(8, 4))]}
    await vehicles.async_refresh()
    assert not next(iter(vehicles.data.values())).boarded
    fake_provider.vehicles = {"buses": [veh(updated=T(8, 4) + timedelta(seconds=20))]}
    freezer.tick(timedelta(seconds=20))
    await vehicles.async_refresh()
    assert next(iter(vehicles.data.values())).boarded


async def test_first_refresh_uses_stored_outline(hass, hass_storage, fake_provider):
    stops = [["a", "a", -33.80, 151.0], ["b", "b", -33.81, 151.0], ["o", "o", -33.82, 151.0]]
    hass_storage["transit_commute.e1.routes"] = {
        "version": 1,
        "key": "transit_commute.e1.routes",
        "data": {
            "bundles": {
                "buses": {
                    "etag": "e",
                    "last_modified": None,
                    "fetched": "2026-12-08T00:00:00+11:00",
                    "lines": ["nsw:74440"],
                }
            },
            "routes": {
                "r": {
                    "line_id": "nsw:74440",
                    "bundle": "buses",
                    "shapes": {"s": [[-33.80, 151.0], [-33.82, 151.0]]},
                    "trip_shapes": {"2618621": "s"},
                    "shape_stops": {"s": stops},
                }
            },
        },
    }
    fake_provider.feeds = {"440": ("buses",)}
    fake_provider.bundles = {"440": "buses"}
    fake_provider.vehicles = {"buses": [veh()]}
    fake_provider.options = [make_option(trip_leg())]
    data = JOURNEY_DATA | {"line_refs": [{"mode": "bus", "line": "440", "line_id": "nsw:74440"}]}
    entry = MockConfigEntry(
        domain=DOMAIN,
        entry_id="e1",
        data={CONF_API_KEY: "abc"},
        subentries_data=[journey_subentry(data)],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    (tracking,) = entry.runtime_data.vehicles.data.values()
    assert tracking.outline is not None and not tracking.outline.approximate
    assert tracking.stops_away == 1
