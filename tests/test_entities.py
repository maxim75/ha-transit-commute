"""Journey and stop board entities."""

from __future__ import annotations

from datetime import timedelta

import pytest
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.transit_commute.binary_sensor import DisruptionBinarySensor
from custom_components.transit_commute.const import ATTRIBUTION
from tests.helpers import (
    T,
    board_subentry,
    bus,
    journey_subentry,
    make_alert,
    make_departure,
    make_leg,
    setup_entry,
    setup_journey,
)


@pytest.fixture(autouse=True)
async def sydney_time_zone(hass):
    """Run Home Assistant in Sydney time, like the commuter."""
    await hass.config.async_set_time_zone("Australia/Sydney")


async def test_journey_states(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30), arr_est=T(8, 34))]
    await setup_journey(hass, fake_provider)
    leave_by = hass.states.get("sensor.home_to_work_leave_by")
    assert dt_util.parse_datetime(leave_by.state) == T(8, 5)
    assert leave_by.attributes["attribution"] == ATTRIBUTION
    assert leave_by.attributes["walk_minutes"] == 5
    assert leave_by.attributes["walk_source"] == "configured"
    assert leave_by.attributes["line"] == "440"
    assert leave_by.attributes["mode"] == "bus"
    assert leave_by.attributes["is_realtime"] is True
    assert hass.states.get("sensor.home_to_work_delay").state == "4"
    assert hass.states.get("sensor.home_to_work_status").state == "late"
    assert hass.states.get("binary_sensor.home_to_work_disruption").state == "off"
    assert hass.states.get("binary_sensor.home_to_work_connection_risk").state == "off"
    assert hass.states.get("sensor.home_to_work_next_departure").attributes["line"] == "440"


async def test_disruption_attributes(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    fake_provider.alerts = [make_alert(line_ids=("nsw:74440",))]
    await setup_journey(hass, fake_provider)
    state = hass.states.get("binary_sensor.home_to_work_disruption")
    assert state.state == "on"
    assert state.attributes["alert_count"] == 1
    assert state.attributes["titles"] == ["Delays"]


async def test_inactive_state(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    await setup_journey(hass, fake_provider)
    assert hass.states.get("sensor.home_to_work_leave_by").state == "unknown"
    status = hass.states.get("sensor.home_to_work_status")
    assert status.state == "inactive"
    assert status.attributes["next_active"] == "2026-12-10T07:00:00+11:00"


async def test_no_service_state(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = []
    await setup_journey(hass, fake_provider)
    assert hass.states.get("sensor.home_to_work_status").state == "no_service"
    for key in ("leave_by", "next_departure", "arrival"):
        assert hass.states.get(f"sensor.home_to_work_{key}").state == "unknown"
    assert hass.states.get("sensor.home_to_work_delay").state == "unknown"


async def test_board_next_skips_cancelled(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T07:55:00+11:00")
    fake_provider.departures = [
        make_departure(planned=T(8, 0), cancelled=True),
        make_departure(planned=T(8, 10), headsign="City", line="440"),
    ]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    board.mark_watched()
    await board.async_refresh()
    await hass.async_block_till_done()
    state = hass.states.get("sensor.railway_square_next_departure")
    assert state is not None
    assert state.attributes["headsign"] == "City"
    assert state.attributes["line"] == "440"
    assert state.attributes["is_realtime"] is False
    assert state.attributes["attribution"] == ATTRIBUTION


async def test_entities_belong_to_subentry_device(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    coordinator = await setup_journey(hass, fake_provider)
    registry = er.async_get(hass)
    entry = registry.async_get("sensor.home_to_work_leave_by")
    assert entry.unique_id == f"{coordinator.subentry_id}_leave_by"
    assert entry.config_subentry_id == coordinator.subentry_id


async def test_board_next_skips_departed(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [
        make_departure(planned=T(11, 50), estimated=T(11, 58), line="gone"),
        make_departure(planned=T(12, 5), line="440"),
    ]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    board.mark_watched()
    await board.async_refresh()
    await hass.async_block_till_done()
    state = hass.states.get("sensor.railway_square_next_departure")
    assert dt_util.parse_datetime(state.state) == T(12, 5)
    assert state.attributes["line"] == "440"


async def test_board_after_watch_lapses_is_unknown(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure(planned=T(14, 0))]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    board.mark_watched()
    await board.async_refresh()
    await hass.async_block_till_done()
    entity_id = "sensor.railway_square_next_departure"
    assert dt_util.parse_datetime(hass.states.get(entity_id).state) == T(14, 0)

    freezer.tick(timedelta(minutes=3))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert board.data == ()
    assert hass.states.get(entity_id).state == "unknown"


def test_titles_unrecorded():
    assert "titles" in DisruptionBinarySensor._unrecorded_attributes


def _tracking(*, stops_away=1, vehicle=True, trip="t1"):
    from dataclasses import replace

    from custom_components.transit_commute.models import Vehicle
    from custom_components.transit_commute.tracking import Tracking

    leg = replace(make_leg(), realtime_trip_id=trip)
    veh = Vehicle(trip, "r", -33.85, 151.0, 90.0, T(8, 0)) if vehicle else None
    return Tracking(trip, leg, veh, (), None, stops_away, False, False)


async def _setup_vehicle_entities(hass, fake_provider):
    entry = await setup_entry(hass, [journey_subentry()])
    (sid,) = entry.runtime_data.journeys
    return entry, sid


async def test_stops_away_sensor(hass, fake_provider):
    entry, sid = await _setup_vehicle_entities(hass, fake_provider)
    entity_id = "sensor.home_to_work_stops_away"
    assert hass.states.get(entity_id).state == "unknown"
    entry.runtime_data.vehicles.async_set_updated_data({sid: _tracking(stops_away=1)})
    await hass.async_block_till_done()
    assert hass.states.get(entity_id).state == "1"
    entry.runtime_data.vehicles.async_set_updated_data({})
    await hass.async_block_till_done()
    assert hass.states.get(entity_id).state == "unknown"


async def test_vehicle_tracker(hass, fake_provider):
    entry, sid = await _setup_vehicle_entities(hass, fake_provider)
    entity_id = "device_tracker.home_to_work_vehicle"
    assert hass.states.get(entity_id).state == "unknown"
    entry.runtime_data.vehicles.async_set_updated_data({sid: _tracking()})
    await hass.async_block_till_done()
    state = hass.states.get(entity_id)
    assert state.state == "not_home"
    assert state.attributes["latitude"] == -33.85
    assert state.attributes["line"] == "440"
    assert state.attributes["trip_id"] == "t1"
    assert state.attributes["bearing"] == 90.0
    assert state.attributes["gps_updated"] == T(8, 0).isoformat()
    own = ("line", "trip_id", "bearing", "gps_updated")
    assert all(isinstance(state.attributes[k], str | int | float | bool | None) for k in own)
    entry.runtime_data.vehicles.async_set_updated_data({sid: _tracking(vehicle=False)})
    await hass.async_block_till_done()
    assert hass.states.get(entity_id).state == "unknown"


async def test_vehicle_entities_attribution_and_device(hass, fake_provider):
    await _setup_vehicle_entities(hass, fake_provider)
    registry = er.async_get(hass)
    device_ids = set()
    for entity_id in (
        "sensor.home_to_work_stops_away",
        "device_tracker.home_to_work_vehicle",
        "sensor.home_to_work_status",
    ):
        device_ids.add(registry.async_get(entity_id).device_id)
        assert hass.states.get(entity_id).attributes["attribution"] == ATTRIBUTION
    assert len(device_ids) == 1


async def test_vehicle_entities_unavailable_on_failed_update(hass, fake_provider):
    entry, _ = await _setup_vehicle_entities(hass, fake_provider)
    entry.runtime_data.vehicles.async_set_update_error(RuntimeError("x"))
    await hass.async_block_till_done()
    assert hass.states.get("sensor.home_to_work_stops_away").state == "unavailable"


async def test_vehicle_entities_keep_coordinator_polling(hass, fake_provider, freezer):
    from custom_components.transit_commute.const import VEHICLE_INTERVAL
    from tests.test_vehicles import start, store_outline, veh, vehicle_calls

    freezer.move_to("2026-12-09T08:00:00+11:00")
    entry = await start(hass, fake_provider)
    store_outline(entry)
    entity_id = "sensor.home_to_work_stops_away"
    seen = len(vehicle_calls(fake_provider))
    for latitude in (-33.805, -33.815):
        fake_provider.vehicles = {"buses": [veh(lat=latitude, updated=dt_util.utcnow())]}
        freezer.tick(VEHICLE_INTERVAL)
        async_fire_time_changed(hass)
        await hass.async_block_till_done()
        assert len(vehicle_calls(fake_provider)) > seen
        seen = len(vehicle_calls(fake_provider))
    assert hass.states.get(entity_id).state == "0"
