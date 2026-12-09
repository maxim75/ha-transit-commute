"""The vehicles coordinator: trip choice, feed calls, outlines, boarded state."""

from datetime import timedelta

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import CONF_API_KEY
from homeassistant.helpers.update_coordinator import UpdateFailed
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.transit_commute.const import DOMAIN, STALE_AFTER
from custom_components.transit_commute.coordinator import JourneyCoordinator
from custom_components.transit_commute.models import (
    Capability,
)
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
)
from tests.helpers import (
    JOURNEY_DATA,
    T,
    journey_subentry,
    make_option,
    snap,
    start,
    store_outline,
    trip_leg,
    veh,
    vehicle_calls,
)


@pytest.fixture(autouse=True)
async def sydney_time_zone(hass, freezer):
    await hass.config.async_set_time_zone("Australia/Sydney")
    freezer.move_to("2026-12-09T08:00:00+11:00")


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
                    "line_ids": ["nsw:74440"],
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


PERSON = {"latitude": -33.805, "longitude": 151.0, "gps_accuracy": 10}


async def _board(hass, fake_provider, freezer):
    """Track the 08:03 bus (arrives 08:23 at DEST) and board it at 08:04:20."""
    freezer.move_to("2026-12-09T08:04:00+11:00")
    data = JOURNEY_DATA | {"owner": "person.max"}
    entry = await start(hass, fake_provider, leg=trip_leg(dep=T(8, 3)), data=data)
    hass.states.async_set("person.max", "not_home", PERSON)
    vehicles = entry.runtime_data.vehicles
    for sec in (0, 20):
        freezer.move_to(T(8, 4) + timedelta(seconds=sec))
        fake_provider.vehicles = {"buses": [veh(updated=T(8, 4) + timedelta(seconds=sec))]}
        await vehicles.async_refresh()
    (sid,) = entry.runtime_data.journeys
    assert vehicles.data[sid].boarded
    # The planner now lists only the next bus.
    entry.runtime_data.journeys[sid].data = snap(
        options=(make_option(trip_leg("t2", dep=T(8, 30))),)
    )
    return entry, sid


async def _at(hass, fake_provider, freezer, vehicles, when, *fleet):
    freezer.move_to(when)
    fake_provider.vehicles = {"buses": [*fleet, veh("t2", lat=-33.81, updated=when)]}
    fake_provider.calls.clear()
    await vehicles.async_refresh()
    return vehicles.data


async def test_late_boarded_bus_tracked_until_it_passes_destination(hass, fake_provider, freezer):
    entry, sid = await _board(hass, fake_provider, freezer)
    vehicles = entry.runtime_data.vehicles
    # 4 min late: well past the frozen 08:23 arrival + grace, still riding.
    data = await _at(
        hass, fake_provider, freezer, vehicles, T(8, 26), veh(lat=-33.85, updated=T(8, 26))
    )
    assert data[sid].trip_id == "2618621" and data[sid].boarded
    data = await _at(
        hass, fake_provider, freezer, vehicles, T(8, 28), veh(lat=-33.90, updated=T(8, 28))
    )
    assert data[sid].trip_id == "2618621"
    data = await _at(
        hass, fake_provider, freezer, vehicles, T(8, 29), veh(lat=-33.92, updated=T(8, 29))
    )
    assert vehicles._trips[sid].arrived_at == T(8, 29)
    data = await _at(hass, fake_provider, freezer, vehicles, T(8, 31))
    assert data[sid].trip_id == "2618621"
    # Past arrival + grace: the ride ends and the next bus is not tracked.
    later = T(8, 31) + timedelta(seconds=20)
    data = await _at(hass, fake_provider, freezer, vehicles, later)
    assert sid not in data and not vehicle_calls(fake_provider)
    data = await _at(hass, fake_provider, freezer, vehicles, T(8, 32))
    assert sid not in data and not vehicle_calls(fake_provider)


async def test_done_latch_clears_when_journey_goes_inactive(hass, fake_provider, freezer):
    entry, sid = await _board(hass, fake_provider, freezer)
    vehicles = entry.runtime_data.vehicles
    coord = entry.runtime_data.journeys[sid]
    await _at(hass, fake_provider, freezer, vehicles, T(8, 22), veh(lat=-33.90, updated=T(8, 22)))
    await _at(hass, fake_provider, freezer, vehicles, T(8, 23))  # bus gone: arrived 08:23
    data = await _at(hass, fake_provider, freezer, vehicles, T(8, 26))
    assert sid not in data and sid in vehicles._done
    next_bus = coord.data
    coord.data = snap(active=False)
    data = await _at(hass, fake_provider, freezer, vehicles, T(8, 27))
    assert data == {} and vehicles._done == set()
    coord.data = next_bus
    data = await _at(hass, fake_provider, freezer, vehicles, T(8, 28))
    assert data[sid].trip_id == "t2" and not data[sid].boarded


async def test_failed_cycle_does_not_commit_latch(hass, fake_provider, freezer):
    entry, sid = await _board(hass, fake_provider, freezer)
    vehicles = entry.runtime_data.vehicles
    await _at(hass, fake_provider, freezer, vehicles, T(8, 22), veh(lat=-33.90, updated=T(8, 22)))
    await _at(hass, fake_provider, freezer, vehicles, T(8, 23))
    # A second journey still needs a feed call this cycle, and that call fails.
    other = JourneyCoordinator(
        hass,
        entry,
        "other",
        entry.runtime_data.journeys[sid].config,
        fake_provider,
        entry.runtime_data.alerts,
        None,
    )
    other.data = entry.runtime_data.journeys[sid].data
    entry.runtime_data.journeys["other"] = other
    fake_provider.raise_on["async_vehicles"] = ProviderConnectionError("down")
    freezer.move_to(T(8, 26))
    await vehicles.async_refresh()
    assert vehicles._done == set() and vehicles._trips[sid].trip_id == "2618621"
    del fake_provider.raise_on["async_vehicles"]
    await vehicles.async_refresh()
    assert vehicles._done == {sid} and set(vehicles.data) == {"other"}


async def test_feed_auth_error_keeps_tracking_without_reauth(hass, fake_provider, freezer, caplog):
    entry = await start(hass, fake_provider)
    vehicles = entry.runtime_data.vehicles
    await vehicles.async_refresh()
    first = vehicles.data
    fake_provider.raise_on["async_vehicles"] = ProviderAuthError("403")
    freezer.tick(timedelta(seconds=30))
    await vehicles.async_refresh()
    await hass.async_block_till_done()
    assert vehicles.data is first and vehicles.last_update_success
    assert "buses" in caplog.text and "403" in caplog.text
    assert not hass.config_entries.flow.async_progress_by_handler(DOMAIN)
    assert entry.state is ConfigEntryState.LOADED
    freezer.tick(STALE_AFTER + timedelta(seconds=1))
    await vehicles.async_refresh()
    await hass.async_block_till_done()
    assert not vehicles.last_update_success
    assert not hass.config_entries.flow.async_progress_by_handler(DOMAIN)
