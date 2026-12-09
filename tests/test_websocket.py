"""The details websocket command."""

from __future__ import annotations

import pytest

from custom_components.transit_commute.models import Capability
from tests.helpers import (
    T,
    board_subentry,
    bus,
    make_alert,
    make_departure,
    setup_entry,
    setup_journey,
)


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
    freezer.move_to("2026-12-09T12:00:00+11:00")
    fake_provider.departures = [make_departure(planned=T(12, 5), estimated=T(12, 6), platform="2")]
    entry = await setup_entry(hass, [board_subentry()])
    (board,) = entry.runtime_data.boards.values()
    assert board.data == ()
    assert not [c for c in fake_provider.calls if c[0] == "async_departures"]
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(
        {"type": "transit_commute/details", "subentry_id": board.subentry_id}
    )
    res = (await client.receive_json())["result"]
    assert res["type"] == "board" and res["stop"]["id"] == "200812"
    (dep,) = res["departures"]
    assert dep["estimated"] == T(12, 6).isoformat() and dep["platform"] == "2"
    assert board._should_poll()
    assert len([c for c in fake_provider.calls if c[0] == "async_departures"]) == 1


async def test_details_not_found(hass, hass_ws_client, fake_provider, loaded_entry):
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "transit_commute/details", "subentry_id": "nope"})
    msg = await client.receive_json()
    assert msg["success"] is False and msg["error"]["code"] == "not_found"
