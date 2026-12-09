"""Journey update events and the mute switch."""

from __future__ import annotations

from datetime import timedelta

import pytest
from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import Event, State, callback
from pytest_homeassistant_custom_component.common import (
    async_fire_time_changed,
    mock_restore_cache,
)

from custom_components.transit_commute.event import journey_events
from custom_components.transit_commute.planning import Status
from custom_components.transit_commute.providers import ProviderConnectionError
from tests.helpers import T, bus, make_alert, setup_journey, snap

EVENT_ID = "event.home_to_work_update"


def _record_events(hass) -> list[str]:
    """Collect the event types the update entity fires."""
    fired: list[str] = []

    @callback
    def _changed(event: Event) -> None:
        old, new = event.data["old_state"], event.data["new_state"]
        if new is None or new.state == "unknown":
            return
        if old is None or old.state != new.state:
            fired.append(new.attributes["event_type"])

    hass.bus.async_listen("state_changed", _changed)
    return fired


@pytest.fixture(autouse=True)
async def sydney_time_zone(hass):
    """Run Home Assistant in Sydney time, like the commuter."""
    await hass.config.async_set_time_zone("Australia/Sydney")


def test_first_snapshot_fires_nothing():
    assert journey_events(None, snap(status=Status.LATE, alerts=(make_alert(),)), muted=False) == []


def test_delayed_and_cancelled_transitions():
    late = snap(status=Status.LATE, delay_minutes=4)
    assert journey_events(snap(), late, muted=False) == [("delayed", {"delay_minutes": 4})]
    assert journey_events(late, late, muted=False) == []
    assert journey_events(late, snap(status=Status.CANCELLED), muted=False) == [("cancelled", {})]


def test_connection_at_risk_transition():
    risk = snap(connection_risk=True)
    assert journey_events(snap(), risk, muted=False) == [("connection_at_risk", {})]
    assert journey_events(risk, risk, muted=False) == []


def test_disruption_started_per_new_alert_and_ended():
    one = snap(alerts=(make_alert("a1"),))
    two = snap(alerts=(make_alert("a1"), make_alert("a2", "Closed")), impact_minutes=7)
    assert journey_events(one, two, muted=False) == [
        ("disruption_started", {"alert_id": "a2", "title": "Closed", "impact_minutes": 7})
    ]
    assert journey_events(one, snap(), muted=False) == [("disruption_ended", {})]


def test_going_inactive_does_not_end_disruption():
    inactive = snap(active=False, status=Status.INACTIVE, delay_minutes=None)
    assert journey_events(snap(alerts=(make_alert("a1"),)), inactive, muted=False) == []


def test_activation_starts_disruption_unless_seen_today():
    inactive = snap(active=False, status=Status.INACTIVE, delay_minutes=None)
    active = snap(alerts=(make_alert("a1", "Closed"),), impact_minutes=4)
    started = ("disruption_started", {"alert_id": "a1", "title": "Closed", "impact_minutes": 4})
    assert journey_events(inactive, active, muted=False) == [started]
    assert journey_events(inactive, active, muted=False, seen_today={"a1"}) == []
    assert journey_events(inactive, active, muted=True) == []
    # While active, an alert seen earlier today is known too.
    assert journey_events(snap(), active, muted=False, seen_today={"a1"}) == []


def test_alert_returning_while_active_is_not_announced_again():
    with_alert = snap(alerts=(make_alert("a1"),))
    assert journey_events(with_alert, snap(), muted=False, seen_today={"a1"}) == [
        ("disruption_ended", {})
    ]
    assert journey_events(snap(), with_alert, muted=False, seen_today={"a1"}) == []


def test_muted_drops_only_disruption_events():
    ev = journey_events(
        snap(), snap(status=Status.LATE, delay_minutes=5, alerts=(make_alert(),)), muted=True
    )
    assert [e[0] for e in ev] == ["delayed"]
    assert journey_events(snap(alerts=(make_alert(),)), snap(), muted=True) == []


def test_muted_keeps_cancelled_and_connection_risk():
    ev = journey_events(snap(), snap(status=Status.CANCELLED, connection_risk=True), muted=True)
    assert [e[0] for e in ev] == ["cancelled", "connection_at_risk"]


async def test_event_entity_fires_on_second_update(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    coordinator = await setup_journey(hass, fake_provider)
    state = hass.states.get("event.home_to_work_update")
    assert state.state == "unknown"  # the first snapshot fired nothing

    fake_provider.options = [bus(T(8, 10), T(8, 30), arr_est=T(8, 35))]
    freezer.tick(timedelta(seconds=60))
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    state = hass.states.get("event.home_to_work_update")
    assert state.state != "unknown"
    assert state.attributes["event_type"] == "delayed"
    assert state.attributes["delay_minutes"] == 5


async def test_mute_switch_and_midnight_reset(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    coordinator = await setup_journey(hass, fake_provider)
    entity_id = "switch.home_to_work_mute_alerts"
    assert hass.states.get(entity_id).state == STATE_OFF

    await hass.services.async_call("switch", "turn_on", {"entity_id": entity_id}, blocking=True)
    assert coordinator.muted is True
    state = hass.states.get(entity_id)
    assert state.state == STATE_ON
    assert state.attributes["muted_on"] == "2026-12-09"

    freezer.move_to("2026-12-10T00:00:00+11:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert coordinator.muted is False
    state = hass.states.get(entity_id)
    assert state.state == STATE_OFF
    assert state.attributes["muted_on"] is None

    await hass.services.async_call("switch", "turn_on", {"entity_id": entity_id}, blocking=True)
    await hass.services.async_call("switch", "turn_off", {"entity_id": entity_id}, blocking=True)
    assert coordinator.muted is False


async def test_mute_restored_from_yesterday_is_off(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    mock_restore_cache(
        hass, [State("switch.home_to_work_mute_alerts", "on", {"muted_on": "2026-12-08"})]
    )
    coordinator = await setup_journey(hass, fake_provider)
    assert hass.states.get("switch.home_to_work_mute_alerts").state == STATE_OFF
    assert coordinator.muted is False


async def test_mute_restored_from_today_is_on(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    mock_restore_cache(
        hass, [State("switch.home_to_work_mute_alerts", "on", {"muted_on": "2026-12-09"})]
    )
    coordinator = await setup_journey(hass, fake_provider)
    assert hass.states.get("switch.home_to_work_mute_alerts").state == STATE_ON
    assert coordinator.muted is True


async def test_unchanged_and_stale_refresh_fire_nothing(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    coordinator = await setup_journey(hass, fake_provider)
    fake_provider.options = [bus(T(8, 10), T(8, 30), arr_est=T(8, 35))]
    freezer.tick(timedelta(seconds=60))
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    fired = hass.states.get("event.home_to_work_update")
    assert fired.attributes["event_type"] == "delayed"

    # Unchanged data, then a transient failure that keeps the last snapshot.
    for raise_on in ({}, {"async_plan": ProviderConnectionError("down")}):
        fake_provider.raise_on = raise_on
        freezer.tick(timedelta(seconds=60))
        await coordinator.async_refresh()
        await hass.async_block_till_done()
        state = hass.states.get("event.home_to_work_update")
        assert state.state == fired.state
        assert state.attributes["event_type"] == "delayed"


async def test_mute_survives_reload(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    coordinator = await setup_journey(hass, fake_provider)
    entity_id = "switch.home_to_work_mute_alerts"
    await hass.services.async_call("switch", "turn_on", {"entity_id": entity_id}, blocking=True)
    (entry,) = hass.config_entries.async_entries("transit_commute")

    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    (new_coordinator,) = entry.runtime_data.journeys.values()
    assert new_coordinator is not coordinator
    assert hass.states.get(entity_id).state == STATE_ON
    assert new_coordinator.muted is True


async def test_window_end_does_not_end_disruption(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T09:25:00+11:00")
    fake_provider.options = [bus(T(9, 35), T(9, 50))]
    fake_provider.alerts = [make_alert("a1", line_ids=("nsw:74440",))]
    coordinator = await setup_journey(hass, fake_provider)
    assert coordinator.data.alerts  # the baseline is disrupted
    fired = _record_events(hass)

    freezer.move_to("2026-12-09T09:31:00+11:00")
    await coordinator.async_refresh()
    await hass.async_block_till_done()
    assert coordinator.data.status is Status.INACTIVE
    assert fired == []
    assert hass.states.get(EVENT_ID).state == "unknown"


async def test_reactivation_announces_an_alert_once_a_day(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    coordinator = await setup_journey(hass, fake_provider)
    fired = _record_events(hass)
    alert = make_alert("a1")
    inactive = snap(active=False, status=Status.INACTIVE, delay_minutes=None)

    async def _push(snapshot) -> None:
        freezer.tick(timedelta(seconds=60))
        coordinator.async_set_updated_data(snapshot)
        await hass.async_block_till_done()

    await _push(snap(alerts=(alert,)))
    assert fired == ["disruption_started"]
    await _push(inactive)
    await _push(snap(alerts=(alert,)))
    assert fired == ["disruption_started"]  # not again the same day

    freezer.move_to("2026-12-10T08:00:00+11:00")
    await _push(inactive)
    await _push(snap(alerts=(alert,)))
    assert fired == ["disruption_started", "disruption_started"]


async def test_mute_switch_stays_available_during_outage(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    coordinator = await setup_journey(hass, fake_provider)
    entity_id = "switch.home_to_work_mute_alerts"
    await hass.services.async_call("switch", "turn_on", {"entity_id": entity_id}, blocking=True)

    coordinator.async_set_update_error(ProviderConnectionError("down"))
    await hass.async_block_till_done()
    assert hass.states.get("sensor.home_to_work_leave_by").state == "unavailable"
    assert hass.states.get(entity_id).state == STATE_ON

    await hass.services.async_call("switch", "turn_off", {"entity_id": entity_id}, blocking=True)
    assert coordinator.muted is False
    assert hass.states.get(entity_id).state == STATE_OFF


async def test_alert_announced_once_a_day_while_active(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    coordinator = await setup_journey(hass, fake_provider)
    fired = _record_events(hass)
    alert = make_alert("a1")

    async def _push(snapshot) -> None:
        freezer.tick(timedelta(seconds=60))
        coordinator.async_set_updated_data(snapshot)
        await hass.async_block_till_done()

    await _push(snap(alerts=(alert,)))
    await _push(snap())  # the alert drops out
    await _push(snap(alerts=(alert,)))  # and comes back the same day
    assert fired == ["disruption_started", "disruption_ended"]

    freezer.move_to("2026-12-10T08:00:00+11:00")
    await _push(snap())
    await _push(snap(alerts=(alert,)))
    assert fired == [
        "disruption_started",
        "disruption_ended",
        "disruption_ended",
        "disruption_started",
    ]


def _tracking(trip="A", *, approaching=False, boarded=False, stops_away=2):
    from dataclasses import replace

    from custom_components.transit_commute.tracking import Tracking
    from tests.helpers import make_leg

    leg = replace(make_leg(), realtime_trip_id=trip)
    return Tracking(trip, leg, None, (), None, stops_away, approaching, boarded)


def test_tracking_events_new_trip_approaching():
    from custom_components.transit_commute.event import tracking_events

    a, b = _tracking("A", approaching=True), _tracking("B", approaching=True)
    assert tracking_events(a, a) == []
    assert tracking_events(None, None) == []
    assert tracking_events(a, None) == []
    assert tracking_events(a, b) == [
        ("vehicle_approaching", {"trip_id": "B", "line": "440", "stops_away": 2})
    ]


def test_tracking_events_boarded_data():
    from custom_components.transit_commute.event import tracking_events

    ev = tracking_events(_tracking(), _tracking(boarded=True))
    assert ev == [("boarded", {"trip_id": "A", "line": "440", "arrival": T(8, 30).isoformat()})]


async def _vehicle_setup(hass, fake_provider):
    from tests.helpers import journey_subentry, setup_entry

    entry = await setup_entry(hass, [journey_subentry()])
    (sid,) = entry.runtime_data.journeys
    return entry, sid


async def _push(hass, entry, sid, tracking):
    entry.runtime_data.vehicles.async_set_updated_data({sid: tracking} if tracking else {})
    await hass.async_block_till_done()


async def test_vehicle_approaching_fires_once(hass, fake_provider):
    entry, sid = await _vehicle_setup(hass, fake_provider)
    fired = _record_events(hass)
    await _push(hass, entry, sid, _tracking(stops_away=3))
    await _push(hass, entry, sid, _tracking(approaching=True, stops_away=2))
    await _push(hass, entry, sid, _tracking(approaching=True, stops_away=1))
    assert fired == ["vehicle_approaching"]
    attrs = hass.states.get(EVENT_ID).attributes
    assert attrs["stops_away"] == 2 and attrs["line"] == "440" and attrs["trip_id"] == "A"


async def test_boarded_event(hass, fake_provider):
    entry, sid = await _vehicle_setup(hass, fake_provider)
    fired = _record_events(hass)
    await _push(hass, entry, sid, _tracking())
    await _push(hass, entry, sid, _tracking(boarded=True))
    assert fired == ["boarded"]
    assert hass.states.get(EVENT_ID).attributes["arrival"] == T(8, 30).isoformat()


async def test_tracking_baseline_fires_nothing(hass, fake_provider):
    entry, sid = await _vehicle_setup(hass, fake_provider)
    from homeassistant.const import Platform

    await hass.config_entries.async_unload_platforms(entry, [Platform.EVENT])
    entry.runtime_data.vehicles.data = {sid: _tracking(approaching=True)}
    await hass.config_entries.async_forward_entry_setups(entry, [Platform.EVENT])
    await hass.async_block_till_done()
    fired = _record_events(hass)
    await _push(hass, entry, sid, _tracking(approaching=True, stops_away=1))
    assert fired == []


async def test_gap_keeps_baseline(hass, fake_provider):
    entry, sid = await _vehicle_setup(hass, fake_provider)
    fired = _record_events(hass)
    await _push(hass, entry, sid, _tracking(approaching=True))
    await _push(hass, entry, sid, None)
    await _push(hass, entry, sid, _tracking(approaching=True))
    assert fired == ["vehicle_approaching"]


async def test_vehicle_events_ignore_mute(hass, fake_provider):
    entry, sid = await _vehicle_setup(hass, fake_provider)
    entry.runtime_data.journeys[sid].muted = True
    fired = _record_events(hass)
    await _push(hass, entry, sid, _tracking())
    await _push(hass, entry, sid, _tracking(approaching=True))
    assert fired == ["vehicle_approaching"]


async def test_ride_end_does_not_announce_next_bus(hass, fake_provider, freezer):
    """An on-time ride ends after arrival; the next bus from home is not announced."""
    from tests.helpers import (
        JOURNEY_DATA,
        make_option,
        start,
        store_outline,
        trip_leg,
        veh,
    )

    freezer.move_to("2026-12-09T08:04:00+11:00")
    data = JOURNEY_DATA | {"owner": "person.max"}
    entry = await start(hass, fake_provider, leg=trip_leg(dep=T(8, 3)), data=data)
    store_outline(entry)
    hass.states.async_set(
        "person.max", "not_home", {"latitude": -33.805, "longitude": 151.0, "gps_accuracy": 10}
    )
    (sid,) = entry.runtime_data.journeys
    vehicles = entry.runtime_data.vehicles
    fired = _record_events(hass)

    async def at(when, *fleet):
        freezer.move_to(when)
        fake_provider.vehicles = {"buses": list(fleet)}
        await vehicles.async_refresh()
        await hass.async_block_till_done()

    for sec in (0, 20):
        await at(T(8, 4) + timedelta(seconds=sec), veh(updated=T(8, 4) + timedelta(seconds=sec)))
    assert fired == ["vehicle_approaching", "boarded"]
    # The planner lists the next bus, already near the origin.
    fake_provider.options = [make_option(trip_leg("t2", dep=T(8, 40)))]
    entry.runtime_data.journeys[sid].data = snap(options=tuple(fake_provider.options))
    near_origin = veh("t2", lat=-33.805, updated=T(8, 22))
    await at(T(8, 22), veh(lat=-33.90, updated=T(8, 22)), near_origin)
    await at(T(8, 23), near_origin)  # our bus has left the feed: arrived
    for minute in (25, 26, 28):
        await at(T(8, minute), replace_updated(near_origin, T(8, minute)))
    assert entry.runtime_data.journeys[sid].data.options  # the next bus is catchable
    assert fired == ["vehicle_approaching", "boarded"]
    assert sid not in vehicles.data


def replace_updated(vehicle, when):
    from dataclasses import replace

    return replace(vehicle, updated=when)
