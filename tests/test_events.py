"""Journey update events and the mute switch."""

from __future__ import annotations

from datetime import timedelta

import pytest
from homeassistant.const import STATE_OFF, STATE_ON
from homeassistant.core import State
from pytest_homeassistant_custom_component.common import (
    async_fire_time_changed,
    mock_restore_cache,
)

from custom_components.transit_commute.event import journey_events
from custom_components.transit_commute.planning import Status
from custom_components.transit_commute.providers import ProviderConnectionError
from tests.helpers import T, bus, make_alert, setup_journey, snap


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
