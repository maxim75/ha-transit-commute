"""The plan_trip and refresh_timetables services."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .models import Place
from .providers import Provider, ProviderError
from .serialize import option_dict, place_dict

SERVICE_PLAN_TRIP = "plan_trip"
SERVICE_REFRESH_TIMETABLES = "refresh_timetables"

PLAN_TRIP_SCHEMA = vol.Schema(
    {
        vol.Required("origin"): cv.string,
        vol.Required("destination"): cv.string,
        vol.Optional("datetime"): cv.datetime,
        vol.Optional("arrive_by", default=False): cv.boolean,
        vol.Optional("config_entry_id"): cv.string,
    }
)


def _loaded_entries(hass: HomeAssistant, entry_id: str | None) -> list[ConfigEntry]:
    entries = [
        entry
        for entry in hass.config_entries.async_entries(DOMAIN)
        if entry.state is ConfigEntryState.LOADED and entry_id in (None, entry.entry_id)
    ]
    if not entries:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="no_entry")
    return entries


def _provider(hass: HomeAssistant, entry_id: str | None) -> Provider:
    return _loaded_entries(hass, entry_id)[0].runtime_data.provider


async def _resolve(provider: Provider, value: str) -> Place:
    value = value.strip()
    if value.isdigit():
        return Place(value, value)
    places = await provider.async_search_stops(value, limit=1)
    if not places:
        raise ServiceValidationError(
            translation_domain=DOMAIN,
            translation_key="stop_not_found",
            translation_placeholders={"query": value},
        )
    return places[0]


async def _async_plan_trip(call: ServiceCall) -> dict[str, Any]:
    provider = _provider(call.hass, call.data.get("config_entry_id"))
    when = call.data.get("datetime")
    if when is not None and when.tzinfo is None:
        when = when.replace(tzinfo=dt_util.get_default_time_zone())
    try:
        origin = await _resolve(provider, call.data["origin"])
        destination = await _resolve(provider, call.data["destination"])
        options = await provider.async_plan(
            origin.id, destination.id, when=when, arrive_by=call.data["arrive_by"]
        )
    except ProviderError as err:
        raise HomeAssistantError(f"Trip planning failed: {err}") from err
    return {
        "origin": place_dict(origin),
        "destination": place_dict(destination),
        "options": [option_dict(option) for option in options],
    }


async def _async_refresh_timetables(call: ServiceCall) -> None:
    """Force a timetable refresh for every loaded entry, in the background."""
    for entry in _loaded_entries(call.hass, None):
        entry.async_create_background_task(
            call.hass,
            entry.runtime_data.timetables.async_refresh(force=True),
            "transit_commute timetables",
        )


def async_register_services(hass: HomeAssistant) -> None:
    """Register the service."""
    hass.services.async_register(
        DOMAIN,
        SERVICE_PLAN_TRIP,
        _async_plan_trip,
        schema=PLAN_TRIP_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    hass.services.async_register(DOMAIN, SERVICE_REFRESH_TIMETABLES, _async_refresh_timetables)
