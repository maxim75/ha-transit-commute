"""Coordinators, quota gating and the daily product re-check."""

import asyncio
from datetime import timedelta
from types import MappingProxyType

import pytest
from homeassistant.config_entries import SOURCE_REAUTH, ConfigEntryState, ConfigSubentry
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.transit_commute.const import (
    ALERTS_INTERVAL,
    CAPABILITY_INTERVAL,
    DOMAIN,
    JOURNEY_INTERVAL,
)
from custom_components.transit_commute.models import Capability
from custom_components.transit_commute.planning import Status
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderRateLimitError,
)
from tests.helpers import (
    BOARD_DATA,
    JOURNEY_DATA,
    T,
    board_subentry,
    bus,
    journey_subentry,
    make_alert,
    make_departure,
    setup_entry,
    setup_journey,
)


@pytest.fixture(autouse=True)
async def sydney_time_zone(hass):
    """Run Home Assistant in Sydney time, like the commuter."""
    await hass.config.async_set_time_zone("Australia/Sydney")


def _calls(provider, method, **match):
    return [
        c
        for c in provider.calls
        if c[0] == method and all(c[2].get(k) == v for k, v in match.items())
    ]


async def test_inactive_outside_window_makes_no_calls(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    coord = await setup_journey(hass, fake_provider)
    assert coord.data.status is Status.INACTIVE
    assert coord.data.next_active == T(7, 0) + timedelta(days=1)
    assert not [c for c in fake_provider.calls if c[0] in ("async_plan", "async_alerts")]
    assert coord.data.walk_minutes == 5 and coord.data.walk_source == "configured"
    assert coord.data.options == () and coord.data.leave_by is None
    assert coord.data.alerts == () and coord.data.impact_minutes is None
    assert coord.data.connection_risk is False
    assert coord.muted is False and coord.subentry_id in coord.config_entry.subentries
    assert not coord.is_active_now()


async def test_active_plans_with_stop_ids_and_walk(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30), arr_est=T(8, 34))]
    coord = await setup_journey(hass, fake_provider)
    _, args, kwargs = next(c for c in fake_provider.calls if c[0] == "async_plan")
    assert args == ("200812", "202210") and kwargs["when"] == T(8, 5)
    assert kwargs.get("realtime", True)
    data = coord.data
    assert data.active and data.next_active is None
    assert data.leave_by == T(8, 5) and data.delay_minutes == 4 and data.status is Status.LATE
    assert data.next_departure == T(8, 10) and data.arrival == T(8, 34)
    assert data.walk_source == "configured" and data.updated == dt_util.now()
    assert coord.is_active_now()


async def test_usual_option_only_with_counting_alert_and_cached(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 20), T(8, 50))]
    fake_provider.usual_options = [bus(T(8, 20), T(8, 40))]
    coord = await setup_journey(hass, fake_provider)
    assert not _calls(fake_provider, "async_plan", realtime=False)
    assert coord.data.impact_minutes is None

    fake_provider.alerts = [make_alert(line_ids=("nsw:74440",))]
    await coord.config_entry.runtime_data.alerts.async_refresh()
    await coord.async_refresh()
    assert len(_calls(fake_provider, "async_plan", realtime=False)) == 1
    assert coord.data.status is Status.DISRUPTED
    assert coord.data.alerts == tuple(fake_provider.alerts)
    assert coord.data.impact_minutes == 10

    freezer.tick(timedelta(seconds=60))
    await coord.async_refresh()
    assert len(_calls(fake_provider, "async_plan", realtime=False)) == 1
    assert coord.data.impact_minutes == 10

    freezer.move_to("2026-12-09T08:05:01+11:00")
    await coord.async_refresh()
    assert len(_calls(fake_provider, "async_plan", realtime=False)) == 2
    _, _, kwargs = _calls(fake_provider, "async_plan", realtime=False)[-1]
    assert kwargs["when"] == dt_util.now() + timedelta(minutes=5)


async def test_info_alerts_are_split_out(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 20), T(8, 50), dep_est=T(8, 20))]
    low = make_alert("low", priority="low", line_ids=("nsw:74440",))
    fake_provider.alerts = [low, make_alert("other", line_ids=("nsw:1",))]
    coord = await setup_journey(hass, fake_provider)
    assert coord.data.alerts == () and coord.data.info_alerts == (low,)
    assert coord.data.status is Status.ON_TIME
    assert not _calls(fake_provider, "async_plan", realtime=False)


async def test_alerts_not_fetched_when_no_journey_active(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    coord = await setup_journey(hass, fake_provider)
    alerts = coord.config_entry.runtime_data.alerts
    await alerts.async_refresh()
    assert not _calls(fake_provider, "async_alerts")
    assert alerts.data == ()

    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.alerts = [make_alert()]
    await alerts.async_refresh()
    assert len(_calls(fake_provider, "async_alerts")) == 1
    assert alerts.data == tuple(fake_provider.alerts)

    # Back outside the window, the last alerts are kept without a call.
    freezer.move_to("2026-12-09T12:00:00+11:00")
    await alerts.async_refresh()
    assert len(_calls(fake_provider, "async_alerts")) == 1
    assert alerts.data == tuple(fake_provider.alerts)


async def test_alerts_keep_polling_without_entities(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    await setup_journey(hass, fake_provider)
    assert len(_calls(fake_provider, "async_alerts")) == 1
    freezer.tick(ALERTS_INTERVAL + timedelta(seconds=1))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert len(_calls(fake_provider, "async_alerts")) == 2


async def test_board_polls_only_when_watched_or_origin_active(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure()]
    entry = await setup_entry(hass, [journey_subentry(), board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    assert board.subentry_id in entry.subentries
    await board.async_refresh()
    assert not _calls(fake_provider, "async_departures")
    assert board.data == ()

    board.mark_watched()
    await board.async_refresh()
    assert len(_calls(fake_provider, "async_departures")) == 1
    assert _calls(fake_provider, "async_departures")[0][1] == ("200812",)
    assert board.data == tuple(fake_provider.departures)

    freezer.tick(timedelta(minutes=2, seconds=1))
    await board.async_refresh()
    assert len(_calls(fake_provider, "async_departures")) == 1
    assert board.data == ()  # the lapsed board drops its old departures
    assert board.fetched_at is None

    # The journey from this stop is active: the board polls unwatched.
    freezer.move_to("2026-12-09T08:00:00+11:00")
    await board.async_refresh()
    assert len(_calls(fake_provider, "async_departures")) == 2


async def test_board_filters_lines(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    keep = make_departure(line_id="nsw:74440")
    fake_provider.departures = [keep, make_departure(line_id="nsw:1")]
    entry = await setup_entry(hass, [board_subentry(BOARD_DATA | {"lines": ["nsw:74440"]})])
    (board,) = entry.runtime_data.boards.values()
    board.mark_watched()
    await board.async_refresh()
    assert board.data == (keep,)


def _paired(owner="person.max"):
    outbound = JOURNEY_DATA | {"owner": owner, "pair_id": "p1"}
    back = JOURNEY_DATA | {
        "name": "Work to home",
        "origin": JOURNEY_DATA["destination"],
        "destination": JOURNEY_DATA["origin"],
        "window_start": "16:30:00",
        "window_end": "19:00:00",
        "owner": owner,
        "start_zone": "zone.work",
        "direction": "return",
        "pair_id": "p1",
    }
    return outbound, back


async def test_partner_zone_suppresses(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    hass.states.async_set("zone.home", "0", {"friendly_name": "Home"})
    hass.states.async_set("zone.work", "0", {"friendly_name": "Work"})
    hass.states.async_set("person.max", "Work")
    outbound, back = _paired()
    entry = await setup_entry(hass, [journey_subentry(outbound), journey_subentry(back)])
    coords = {c.config.name: c for c in entry.runtime_data.journeys.values()}
    assert coords["Home to work"].partner_zone == "zone.work"
    assert coords["Work to home"].partner_zone == "zone.home"
    assert coords["Home to work"].data.status is Status.INACTIVE
    assert not coords["Home to work"].is_active_now()
    assert not _calls(fake_provider, "async_plan")
    assert not _calls(fake_provider, "async_alerts")

    hass.states.async_set("person.max", "home")
    await coords["Home to work"].async_refresh()
    assert coords["Home to work"].data.status is Status.NO_SERVICE
    assert len(_calls(fake_provider, "async_plan")) == 1


async def test_missing_partner_sets_up_normally(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    outbound, _ = _paired()
    coord = await setup_journey(hass, fake_provider, outbound)
    assert coord.partner_zone is None
    assert coord.data.active and coord.data.status is Status.NO_SERVICE


async def test_transient_failure_keeps_last_snapshot(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 20), T(8, 50))]
    coord = await setup_journey(hass, fake_provider)
    snapshot = coord.data
    fake_provider.raise_on["async_plan"] = ProviderConnectionError("down")

    for at in ("08:01", "08:04"):
        freezer.move_to(f"2026-12-09T{at}:00+11:00")
        await coord.async_refresh()
        assert coord.data is snapshot
        assert coord.last_update_success

    freezer.move_to("2026-12-09T08:06:00+11:00")
    await coord.async_refresh()
    assert not coord.last_update_success

    del fake_provider.raise_on["async_plan"]
    await coord.async_refresh()
    assert coord.last_update_success and coord.data is not snapshot


async def test_failure_on_activation_does_not_hold_inactive_snapshot(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T06:44:00+11:00")
    coord = await setup_journey(hass, fake_provider)
    assert coord.data.status is Status.INACTIVE
    fake_provider.raise_on["async_plan"] = ProviderConnectionError("down")
    freezer.move_to("2026-12-09T06:46:00+11:00")
    await coord.async_refresh()
    assert not coord.last_update_success


async def test_rate_limit_backs_off(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    coord = await setup_journey(hass, fake_provider)
    snapshot = coord.data
    fake_provider.raise_on["async_plan"] = ProviderRateLimitError("slow down", retry_after=120)
    freezer.move_to("2026-12-09T08:02:00+11:00")
    await coord.async_refresh()
    assert coord.update_interval == timedelta(seconds=120)
    # Within the stale grace the last snapshot stays available.
    assert coord.last_update_success and coord.data is snapshot

    freezer.move_to("2026-12-09T08:06:00+11:00")
    await coord.async_refresh()
    assert coord.update_interval == timedelta(seconds=120)
    assert not coord.last_update_success

    fake_provider.raise_on["async_plan"] = ProviderRateLimitError("slow down")
    await coord.async_refresh()
    assert coord.update_interval == timedelta(seconds=60)

    del fake_provider.raise_on["async_plan"]
    coord.update_interval = timedelta(seconds=300)
    await coord.async_refresh()
    assert coord.last_update_success and coord.update_interval == JOURNEY_INTERVAL


async def test_auth_failure_during_update_starts_reauth(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    coord = await setup_journey(hass, fake_provider)
    fake_provider.raise_on["async_plan"] = ProviderAuthError("rejected")
    await coord.async_refresh()
    await hass.async_block_till_done()
    assert not coord.last_update_success
    flows = hass.config_entries.flow.async_progress_by_handler(DOMAIN)
    assert any(f["context"]["source"] == SOURCE_REAUTH for f in flows)


async def test_sub_entry_change_reloads(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    entry = await setup_entry(hass)
    assert entry.runtime_data.journeys == {}
    subentry = ConfigSubentry(
        data=MappingProxyType(JOURNEY_DATA),
        subentry_type="journey",
        title="Home to work",
        unique_id=None,
    )
    hass.config_entries.async_add_subentry(entry, subentry)
    await hass.async_block_till_done()
    assert len(entry.runtime_data.journeys) == 1


async def test_missing_product_repair_issue(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.capabilities = frozenset(Capability) - {Capability.VEHICLE_POSITIONS}
    entry = await setup_entry(hass)
    registry = ir.async_get(hass)
    issue = registry.async_get_issue(DOMAIN, f"missing_vehicle_positions_{entry.entry_id}")
    assert issue is not None
    assert issue.translation_key == "missing_vehicle_positions"
    assert issue.severity is ir.IssueSeverity.WARNING and not issue.is_fixable
    assert issue.learn_more_url == "https://opendata.transport.nsw.gov.au/"
    assert registry.async_get_issue(DOMAIN, f"missing_route_shapes_{entry.entry_id}") is None

    fake_provider.capabilities = frozenset(Capability)
    freezer.tick(CAPABILITY_INTERVAL)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert registry.async_get_issue(DOMAIN, f"missing_vehicle_positions_{entry.entry_id}") is None
    assert entry.runtime_data.capabilities == frozenset(Capability)


async def test_removing_entry_deletes_issues(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.capabilities = frozenset({Capability.TRIP_PLANNER})
    entry = await setup_entry(hass)
    registry = ir.async_get(hass)
    assert registry.async_get_issue(DOMAIN, f"missing_route_shapes_{entry.entry_id}")
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert registry.async_get_issue(DOMAIN, f"missing_route_shapes_{entry.entry_id}") is None
    assert registry.async_get_issue(DOMAIN, f"missing_vehicle_positions_{entry.entry_id}") is None


async def test_capability_recheck_error_keeps_previous(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.capabilities = frozenset(Capability) - {Capability.ROUTE_SHAPES}
    entry = await setup_entry(hass)
    fake_provider.raise_on["async_capabilities"] = ProviderConnectionError("down")
    freezer.tick(CAPABILITY_INTERVAL)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert entry.runtime_data.capabilities == fake_provider.capabilities
    registry = ir.async_get(hass)
    assert registry.async_get_issue(DOMAIN, f"missing_route_shapes_{entry.entry_id}")


async def test_unload_stops_capability_recheck(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    entry = await setup_entry(hass)
    assert await hass.config_entries.async_unload(entry.entry_id)
    before = len(_calls(fake_provider, "async_capabilities"))
    freezer.tick(CAPABILITY_INTERVAL)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert len(_calls(fake_provider, "async_capabilities")) == before


async def test_first_active_snapshot_refetches_alerts_from_earlier_window(
    hass, fake_provider, freezer
):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(16, 40), T(17, 0), dep_est=T(16, 40))]
    fake_provider.alerts = [make_alert(line_ids=("nsw:74440",))]
    evening = {"window_start": "16:30:00", "window_end": "19:00:00"}
    back = JOURNEY_DATA | evening | {"name": "Work to home", "direction": "return"}
    gym = JOURNEY_DATA | evening | {"name": "Work to gym", "direction": "return"}
    entry = await setup_entry(
        hass, [journey_subentry(), journey_subentry(back), journey_subentry(gym)]
    )
    coords = {c.config.name: c for c in entry.runtime_data.journeys.values()}
    assert coords["Home to work"].data.status is Status.DISRUPTED
    assert len(_calls(fake_provider, "async_alerts")) == 1

    # The incident is withdrawn by the afternoon.
    usual_calls = len(_calls(fake_provider, "async_plan", realtime=False))
    fake_provider.alerts = []
    original = fake_provider.async_alerts

    async def slow_alerts():
        await asyncio.sleep(0)  # let the other journey run meanwhile
        return await original()

    fake_provider.async_alerts = slow_alerts
    freezer.move_to("2026-12-09T16:20:00+11:00")
    await asyncio.gather(
        coords["Work to home"].async_refresh(), coords["Work to gym"].async_refresh()
    )
    assert len(_calls(fake_provider, "async_alerts")) == 2
    for name in ("Work to home", "Work to gym"):
        assert coords[name].data.status is Status.ON_TIME
        assert coords[name].data.alerts == ()
    # No timetabled plan for an impact: nothing counts.
    assert len(_calls(fake_provider, "async_plan", realtime=False)) == usual_calls

    # Fetched since activation: later refreshes reuse the alerts coordinator's data.
    freezer.tick(timedelta(seconds=60))
    await coords["Work to home"].async_refresh()
    assert len(_calls(fake_provider, "async_alerts")) == 2


async def test_journeys_activating_together_share_one_alerts_fetch(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T16:20:00+11:00")
    fake_provider.options = [bus(T(16, 40), T(17, 0), dep_est=T(16, 40))]
    evening = {"window_start": "16:30:00", "window_end": "19:00:00"}
    first = JOURNEY_DATA | evening | {"name": "Work to home"}
    second = JOURNEY_DATA | evening | {"name": "Work to gym"}
    entry = await setup_entry(hass, [journey_subentry(first), journey_subentry(second)])
    coords = list(entry.runtime_data.journeys.values())
    alerts_calls = len(_calls(fake_provider, "async_alerts"))

    # The next day, both activate at once; a new incident is current.
    incident = make_alert("a2", line_ids=("nsw:74440",))
    fake_provider.alerts = [incident]
    day = timedelta(days=1)
    fake_provider.options = [bus(T(16, 40) + day, T(17, 0) + day, dep_est=T(16, 40) + day)]
    original = fake_provider.async_alerts

    async def slow_alerts():
        await asyncio.sleep(0)  # let the other journey run meanwhile
        return await original()

    fake_provider.async_alerts = slow_alerts
    freezer.move_to("2026-12-10T16:20:00+11:00")
    await asyncio.gather(*(c.async_refresh() for c in coords))
    assert len(_calls(fake_provider, "async_alerts")) == alerts_calls + 1
    for coord in coords:
        assert coord.data.alerts == (incident,)
        assert coord.data.status is Status.DISRUPTED


async def test_failed_alerts_fetch_on_activation_ignores_old_alerts(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(16, 40), T(17, 0), dep_est=T(16, 40))]
    fake_provider.alerts = [make_alert(line_ids=("nsw:74440",))]
    back = JOURNEY_DATA | {"window_start": "16:30:00", "window_end": "19:00:00"}
    entry = await setup_entry(hass, [journey_subentry(), journey_subentry(back)])
    (_, coord) = entry.runtime_data.journeys.values()
    fake_provider.raise_on["async_alerts"] = ProviderConnectionError("down")
    freezer.move_to("2026-12-09T16:20:00+11:00")
    await coord.async_refresh()
    assert coord.last_update_success and coord.data.status is Status.ON_TIME
    # One attempt per activation; the alerts coordinator's own poll retries.
    await coord.async_refresh()
    assert len(_calls(fake_provider, "async_alerts")) == 2


def _failing_usual(provider, exc):
    original = provider.async_plan

    async def plan(*args, realtime=True, **kwargs):
        if not realtime:
            provider.calls.append(("async_plan", args, kwargs | {"realtime": False}))
            raise exc
        return await original(*args, realtime=realtime, **kwargs)

    provider.async_plan = plan


async def test_failed_usual_option_keeps_realtime_plan(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 20), T(8, 50))]
    fake_provider.alerts = [make_alert(line_ids=("nsw:74440",))]
    _failing_usual(fake_provider, ProviderConnectionError("down"))
    coord = await setup_journey(hass, fake_provider)
    assert coord.last_update_success
    assert coord.data.status is Status.DISRUPTED
    assert coord.data.leave_by == T(8, 15) and coord.data.impact_minutes is None
    # A failure is not cached: the next refresh tries again.
    await coord.async_refresh()
    assert len(_calls(fake_provider, "async_plan", realtime=False)) == 2


async def test_auth_failure_on_usual_option_starts_reauth(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 20), T(8, 50))]
    coord = await setup_journey(hass, fake_provider)
    fake_provider.alerts = [make_alert(line_ids=("nsw:74440",))]
    await coord.config_entry.runtime_data.alerts.async_refresh()
    _failing_usual(fake_provider, ProviderAuthError("rejected"))
    await coord.async_refresh()
    await hass.async_block_till_done()
    assert not coord.last_update_success
    flows = hass.config_entries.flow.async_progress_by_handler(DOMAIN)
    assert any(f["context"]["source"] == SOURCE_REAUTH for f in flows)


async def test_usual_option_refetched_once_departed(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 20), T(8, 50))]
    fake_provider.usual_options = [bus(T(8, 6), T(8, 30)), bus(T(8, 20), T(8, 40))]
    fake_provider.alerts = [make_alert(line_ids=("nsw:74440",))]
    coord = await setup_journey(hass, fake_provider)
    assert len(_calls(fake_provider, "async_plan", realtime=False)) == 1
    assert coord.data.impact_minutes == 20  # usual is the 08:06, arriving 08:30

    # 08:02 + 5 min walk: the cached 08:06 can no longer be caught.
    freezer.move_to("2026-12-09T08:02:00+11:00")
    await coord.async_refresh()
    assert len(_calls(fake_provider, "async_plan", realtime=False)) == 2
    assert coord.data.impact_minutes == 10  # usual is now the 08:20, arriving 08:40


async def test_capability_recheck_unknown_keeps_previous_value(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.capabilities = frozenset(Capability) - {Capability.ROUTE_SHAPES}
    entry = await setup_entry(hass)
    registry = ir.async_get(hass)
    assert registry.async_get_issue(DOMAIN, f"missing_route_shapes_{entry.entry_id}")

    # Both optional products can't be checked: each keeps its previous value
    # and its issue state.
    fake_provider.capabilities = frozenset(Capability)
    fake_provider.unknown_capabilities = frozenset(
        {Capability.ROUTE_SHAPES, Capability.VEHICLE_POSITIONS}
    )
    freezer.tick(CAPABILITY_INTERVAL)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    caps = entry.runtime_data.capabilities
    assert Capability.VEHICLE_POSITIONS in caps and Capability.ROUTE_SHAPES not in caps
    assert registry.async_get_issue(DOMAIN, f"missing_route_shapes_{entry.entry_id}")
    assert registry.async_get_issue(DOMAIN, f"missing_vehicle_positions_{entry.entry_id}") is None


async def test_unknown_product_at_setup_raises_no_issue(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.capabilities = frozenset(Capability) - {Capability.VEHICLE_POSITIONS}
    fake_provider.unknown_capabilities = frozenset({Capability.ROUTE_SHAPES})
    entry = await setup_entry(hass)
    registry = ir.async_get(hass)
    assert registry.async_get_issue(DOMAIN, f"missing_route_shapes_{entry.entry_id}") is None
    assert registry.async_get_issue(DOMAIN, f"missing_vehicle_positions_{entry.entry_id}")
    assert Capability.ROUTE_SHAPES not in entry.runtime_data.capabilities


async def test_alerts_failure_at_setup_does_not_block_entry(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    fake_provider.raise_on["async_alerts"] = ProviderConnectionError("down")
    coord = await setup_journey(hass, fake_provider)
    assert coord.config_entry.state is ConfigEntryState.LOADED
    assert _calls(fake_provider, "async_alerts")
    assert coord.data.active and coord.data.next_departure == T(8, 10)
    assert coord.data.alerts == ()


@pytest.mark.parametrize("options", [[], [bus(T(8, 10), T(8, 30), line_id="nsw:99")]])
async def test_alert_on_usual_line_counts_when_planner_avoids_it(
    hass, fake_provider, freezer, options
):
    """The usual line is suspended: the planner routes around it or finds nothing."""
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = options
    fake_provider.alerts = [make_alert("a1", line_ids=("nsw:74440",))]
    data = JOURNEY_DATA | {"allowed_lines": [], "journey_lines": ["nsw:74440"]}
    coord = await setup_journey(hass, fake_provider, data)
    assert [a.id for a in coord.data.alerts] == ["a1"]
