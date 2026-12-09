"""The details websocket command."""

from __future__ import annotations

import re
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

import pytest
from homeassistant.const import CONF_API_KEY
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.transit_commute.const import DOMAIN
from custom_components.transit_commute.models import Capability
from custom_components.transit_commute.providers import (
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
    snap,
    start,
    store_outline,
)


@pytest.fixture(autouse=True)
def no_card():
    """The test client starts HTTP (and freezes its router) before the entry sets up.

    Real Home Assistant never freezes the router; tests/test_card.py covers the card.
    """
    with patch("custom_components.transit_commute.async_register_card"):
        yield


@pytest.fixture(autouse=True)
async def sydney_time_zone(hass):
    """Run Home Assistant in Sydney time, like the commuter."""
    await hass.config.async_set_time_zone("Australia/Sydney")


async def test_details_journey_payload(hass, hass_ws_client, fake_provider, freezer):
    client = await hass_ws_client(hass)  # authenticate before the clock moves
    freezer.move_to("2026-12-09T08:00:00+11:00")
    fake_provider.options = [bus(T(8, 10), T(8, 30), dep_est=T(8, 10), arr_est=T(8, 30))]
    fake_provider.alerts = [make_alert("a1", "Lift out of service", line_ids=("nsw:74440",))]
    coord = await setup_journey(hass, fake_provider)
    await client.send_json_auto_id(
        {"type": "transit_commute/details", "subentry_id": coord.subentry_id}
    )
    res = (await client.receive_json())["result"]
    assert res["type"] == "journey" and res["status"] == "on_time" and res["geometry"] is None
    assert res["name"] == "Home to work" and res["direction"] == "outbound"
    assert res["capabilities"] == sorted(c.value for c in Capability)
    leg = res["options"][0]["legs"][0]
    assert leg["line_id"] == "nsw:74440" and leg["departure_planned"] == T(8, 10).isoformat()
    assert leg["origin"]["id"] == "o" and leg["is_realtime"] is True
    assert res["options"][0]["departure"] == T(8, 10).isoformat()
    assert res["leave_by"] == T(8, 5).isoformat()
    assert [a["id"] for a in res["alerts"]] == ["a1"] and res["alerts"][0]["counts"] is False


async def test_details_board_marks_watched_and_fetches(
    hass, hass_ws_client, fake_provider, freezer
):
    client = await hass_ws_client(hass)  # authenticate before the clock moves
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure(planned=T(12, 5), estimated=T(12, 6), platform="2")]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    assert board.data == ()
    assert not [c for c in fake_provider.calls if c[0] == "async_departures"]
    await client.send_json_auto_id(
        {"type": "transit_commute/details", "subentry_id": board.subentry_id}
    )
    res = (await client.receive_json())["result"]
    assert res["type"] == "board" and res["stop"]["id"] == "200812"
    (dep,) = res["departures"]
    assert dep["estimated"] == T(12, 6).isoformat() and dep["platform"] == "2"
    assert board._should_poll()
    assert len([c for c in fake_provider.calls if c[0] == "async_departures"]) == 1


async def test_details_board_refetches_when_older_than_interval(
    hass, hass_ws_client, fake_provider, freezer
):
    client = await hass_ws_client(hass)  # authenticate before the clock moves
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure(planned=T(12, 5))]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    request = {"type": "transit_commute/details", "subentry_id": board.subentry_id}

    def fetches() -> int:
        return len([c for c in fake_provider.calls if c[0] == "async_departures"])

    await client.send_json_auto_id(request)
    await client.receive_json()
    assert fetches() == 1

    freezer.tick(timedelta(seconds=30))  # fresh enough: no new fetch
    await client.send_json_auto_id(request)
    await client.receive_json()
    assert fetches() == 1

    # The scheduled poll fails, so the departures held are now too old.
    fake_provider.raise_on["async_departures"] = ProviderConnectionError("down")
    freezer.tick(timedelta(seconds=31))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert fetches() == 2
    fake_provider.raise_on.clear()
    fake_provider.departures = [make_departure(planned=T(12, 7))]
    freezer.tick(timedelta(seconds=11))  # past the refresh debouncer's cooldown
    await client.send_json_auto_id(request)
    res = (await client.receive_json())["result"]
    assert fetches() == 3
    assert res["departures"][0]["planned"] == T(12, 7).isoformat()


async def test_details_board_refetches_after_watch_lapses(
    hass, hass_ws_client, fake_provider, freezer
):
    client = await hass_ws_client(hass)  # authenticate before the clock moves
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure(planned=T(15, 0))]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    request = {"type": "transit_commute/details", "subentry_id": board.subentry_id}
    await client.send_json_auto_id(request)
    await client.receive_json()

    # The watch lapses and scheduled polls drop the departures. Step in
    # under a minute and ping, so the websocket heartbeat stays happy.
    for _ in range(6):
        freezer.tick(timedelta(seconds=30))
        async_fire_time_changed(hass)
        await hass.async_block_till_done()
        await client.send_json_auto_id({"type": "ping"})
        await client.receive_json()
    assert board.data == ()

    await client.send_json_auto_id(request)
    res = (await client.receive_json())["result"]
    assert len([c for c in fake_provider.calls if c[0] == "async_departures"]) == 3
    assert res["departures"][0]["planned"] == T(15, 0).isoformat()


async def test_details_not_found(hass, hass_ws_client, fake_provider, loaded_entry):
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "transit_commute/details", "subentry_id": "nope"})
    msg = await client.receive_json()
    assert msg["success"] is False and msg["error"]["code"] == "not_found"


async def _details(hass, client, sid):
    await client.send_json_auto_id({"type": "transit_commute/details", "subentry_id": sid})
    return (await client.receive_json())["result"]


async def test_details_include_tracking_and_geometry(hass, hass_ws_client, fake_provider, freezer):
    client = await hass_ws_client(hass)
    freezer.move_to("2026-12-09T08:00:00+11:00")
    entry = await start(hass, fake_provider)
    store_outline(entry)
    await entry.runtime_data.vehicles.async_refresh()
    (sid,) = entry.runtime_data.journeys
    res = await _details(hass, client, sid)
    tracking = res["tracking"]
    assert tracking["trip_id"] == "2618621" and tracking["line"] == "440"
    assert tracking["mode"] == "bus" and tracking["vehicle"]["latitude"] == -33.805
    assert tracking["vehicle"]["updated"] == T(8, 0).isoformat() and tracking["others"] == []
    assert tracking["stops_away"] == 1 and tracking["approaching"] and not tracking["boarded"]
    assert tracking["departure"] == T(8, 10).isoformat()
    geometry = res["geometry"]
    assert geometry["approximate"] is False and geometry["origin_index"] == 2
    assert len(geometry["points"]) == 2 and geometry["stops"][0]["id"] == "a"


async def test_details_approximate_without_store(hass, hass_ws_client, fake_provider, freezer):
    client = await hass_ws_client(hass)
    freezer.move_to("2026-12-09T08:00:00+11:00")
    entry = await start(hass, fake_provider)
    (sid,) = entry.runtime_data.journeys
    res = await _details(hass, client, sid)
    assert res["tracking"] is None
    assert res["geometry"]["approximate"] is True and len(res["geometry"]["points"]) == 2
    assert res["geometry"]["origin_index"] == 0


async def test_details_inactive_has_no_tracking(hass, hass_ws_client, fake_provider, freezer):
    client = await hass_ws_client(hass)
    freezer.move_to("2026-12-09T08:00:00+11:00")
    entry = await start(hass, fake_provider)
    for coord in entry.runtime_data.journeys.values():
        coord.data = snap(active=False)  # real inactive snapshots carry no options
    (sid,) = entry.runtime_data.journeys
    res = await _details(hass, client, sid)
    assert res["tracking"] is None and res["geometry"] is None


async def test_details_min_transfer(hass, hass_ws_client, fake_provider):
    coord = await setup_journey(hass, fake_provider)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(
        {"type": "transit_commute/details", "subentry_id": coord.subentry_id}
    )
    assert (await client.receive_json())["result"]["min_transfer_minutes"] == 3


async def test_list_items(hass, hass_ws_client, fake_provider):
    outbound = JOURNEY_DATA | {"name": "Home to work", "pair_id": "p1"}
    back = JOURNEY_DATA | {"name": "work to home", "direction": "return", "pair_id": "p1"}
    entry = await setup_entry(
        hass, [journey_subentry(outbound), board_subentry(), journey_subentry(back)]
    )
    ids = {sub.title: sid for sid, sub in entry.subentries.items()}
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "transit_commute/list"})
    items = (await client.receive_json())["result"]["items"]
    assert [i["title"] for i in items] == ["Home to work", "Railway Square", "work to home"]
    assert items[0] == {
        "subentry_id": ids["Home to work"],
        "type": "journey",
        "title": "Home to work",
        "direction": "outbound",
        "pair_id": "p1",
    }
    assert items[1]["type"] == "board"
    assert items[1]["direction"] is None and items[1]["pair_id"] is None
    assert items[2]["direction"] == "return" and items[2]["pair_id"] == "p1"


async def test_list_skips_unloaded(hass, hass_ws_client, fake_provider):
    entry = await setup_entry(hass, [journey_subentry()])
    await hass.config_entries.async_unload(entry.entry_id)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "transit_commute/list"})
    assert (await client.receive_json())["result"] == {"items": []}


async def test_list_spans_entries(hass, hass_ws_client, fake_provider):
    await setup_entry(hass, [journey_subentry(JOURNEY_DATA | {"name": "Zed"})])
    second = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_API_KEY: "def"},
        subentries_data=[board_subentry(BOARD_DATA | {"name": "alpha"})],
    )
    second.add_to_hass(hass)
    assert await hass.config_entries.async_setup(second.entry_id)
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "transit_commute/list"})
    items = (await client.receive_json())["result"]["items"]
    assert [i["title"] for i in items] == ["alpha", "Zed"]


TYPES_TS = Path(__file__).parent.parent / "frontend" / "src" / "types.ts"


def ts_fields(interface: str) -> set[str]:
    """The field names a TypeScript interface in frontend/src/types.ts declares."""
    body = re.search(rf"interface {interface} {{\n(.*?)\n}}", TYPES_TS.read_text(), re.S)
    assert body, f"interface {interface} not found in {TYPES_TS}"
    return set(re.findall(r"^  (\w+)\??:", body.group(1), re.M))


async def test_list_contract_matches_card(hass, hass_ws_client, fake_provider):
    """The list items are exactly what the card's `ListItem` declares."""
    await setup_entry(hass, [journey_subentry(), board_subentry()])
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "transit_commute/list"})
    items = (await client.receive_json())["result"]["items"]
    keys = {"subentry_id", "type", "title", "direction", "pair_id"}
    assert ts_fields("ListItem") == keys
    assert len(items) == 2
    for item in items:
        assert set(item) == keys
    assert {i["type"] for i in items} == {"journey", "board"}


async def test_details_contract_matches_card(hass, hass_ws_client, fake_provider):
    """Journey and board details carry exactly the top-level keys the card declares."""
    entry = await setup_entry(hass, [journey_subentry(), board_subentry()])
    (journey_id,) = entry.runtime_data.journeys
    (board_id,) = entry.runtime_data.boards
    client = await hass_ws_client(hass)
    journey = await _details(hass, client, journey_id)
    board = await _details(hass, client, board_id)
    assert set(journey) == ts_fields("JourneyDetails")
    assert set(board) == ts_fields("BoardDetails")


async def test_details_board_skips_refresh_while_rate_limited(
    hass, hass_ws_client, fake_provider, freezer
):
    client = await hass_ws_client(hass)  # authenticate before the clock moves
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure(planned=T(12, 5))]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    request = {"type": "transit_commute/details", "subentry_id": board.subentry_id}

    def fetches() -> int:
        return len([c for c in fake_provider.calls if c[0] == "async_departures"])

    await client.send_json_auto_id(request)
    await client.receive_json()
    assert fetches() == 1

    # The scheduled poll is rate limited for five minutes.
    fake_provider.raise_on["async_departures"] = ProviderRateLimitError("slow", retry_after=300)
    freezer.tick(timedelta(seconds=61))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert fetches() == 2
    fake_provider.raise_on.clear()

    # The held departures are old, but the card must not break the backoff.
    freezer.tick(timedelta(seconds=30))
    await client.send_json_auto_id(request)
    assert (await client.receive_json())["success"] is True
    assert fetches() == 2

    # Once the backoff ends, an on-demand refresh is allowed again.
    freezer.tick(timedelta(seconds=280))
    await client.send_json_auto_id(request)
    await client.receive_json()
    assert fetches() == 3


async def test_details_board_skips_refresh_with_default_retry(
    hass, hass_ws_client, fake_provider, freezer
):
    """A rate limit without Retry-After still holds off for the default backoff."""
    client = await hass_ws_client(hass)  # authenticate before the clock moves
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure(planned=T(12, 5))]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    request = {"type": "transit_commute/details", "subentry_id": board.subentry_id}
    await client.send_json_auto_id(request)
    await client.receive_json()
    fake_provider.raise_on["async_departures"] = ProviderRateLimitError("slow")
    freezer.tick(timedelta(seconds=61))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    fake_provider.raise_on.clear()
    freezer.tick(timedelta(seconds=20))
    await client.send_json_auto_id(request)
    await client.receive_json()
    assert len([c for c in fake_provider.calls if c[0] == "async_departures"]) == 2
