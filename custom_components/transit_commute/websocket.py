"""The details websocket command used by the dashboard card."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .const import BOARD_INTERVAL, DOMAIN, SUBENTRY_JOURNEY, SUBENTRY_STOP_BOARD
from .coordinator import leg_outline
from .journey_config import JourneyConfig
from .serialize import board_details, journey_details


def async_register_websocket(hass: HomeAssistant) -> None:
    """Register the command."""
    websocket_api.async_register_command(hass, websocket_details)
    websocket_api.async_register_command(hass, websocket_list)


@websocket_api.websocket_command(
    {vol.Required("type"): "transit_commute/details", vol.Required("subentry_id"): str}
)
@websocket_api.async_response
async def websocket_details(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict
) -> None:
    """Return journey options or stop departures for one sub-entry."""
    subentry_id = msg["subentry_id"]
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is not ConfigEntryState.LOADED:
            continue
        data = entry.runtime_data
        if (journey := data.journeys.get(subentry_id)) is not None:
            tracking = data.vehicles.data.get(subentry_id) if data.vehicles.data else None
            outline = leg = None
            if tracking is not None:
                outline, leg = tracking.outline, tracking.leg
            elif (
                journey.data is not None
                and journey.data.options
                and (legs := journey.data.options[0].transit_legs)
            ):
                leg = legs[0]
                outline = leg_outline(leg, data.timetables, leg.realtime_trip_id)
            connection.send_result(
                msg["id"], journey_details(journey, data.capabilities, tracking, outline, leg)
            )
            return
        if (board := data.boards.get(subentry_id)) is not None:
            board.mark_watched()
            fetched = board.fetched_at
            stale = fetched is None or dt_util.utcnow() - fetched >= BOARD_INTERVAL
            if stale and not board.backing_off():  # never break a rate-limit backoff
                await board.async_request_refresh()
            connection.send_result(msg["id"], board_details(board, data.capabilities))
            return
    connection.send_error(msg["id"], "not_found", f"No journey or stop board {subentry_id}")


@websocket_api.websocket_command({vol.Required("type"): "transit_commute/list"})
@callback
def websocket_list(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict
) -> None:
    """List the journeys and stop boards of loaded entries, for the card editor.

    Each item matches `ListItem` in frontend/src/types.ts; tests/test_websocket.py
    (test_list_contract_matches_card) keeps the two in step.
    """
    items: list[dict[str, Any]] = []
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is not ConfigEntryState.LOADED:
            continue
        data = entry.runtime_data
        for sid, sub in entry.subentries.items():
            if sub.subentry_type == SUBENTRY_JOURNEY:
                if (journey := data.journeys.get(sid)) is not None:
                    config = journey.config
                else:
                    config = JourneyConfig.from_data(sub.data)
                items.append(
                    {
                        "subentry_id": sid,
                        "type": "journey",
                        "title": sub.title,
                        "direction": config.direction,
                        "pair_id": config.pair_id,
                    }
                )
            elif sub.subentry_type == SUBENTRY_STOP_BOARD:
                items.append(
                    {
                        "subentry_id": sid,
                        "type": "board",
                        "title": sub.title,
                        "direction": None,
                        "pair_id": None,
                    }
                )
    items.sort(key=lambda item: item["title"].casefold())
    connection.send_result(msg["id"], {"items": items})
