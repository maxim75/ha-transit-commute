"""The plan_trip response service."""

from __future__ import annotations

import pytest
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from custom_components.transit_commute.const import DOMAIN
from custom_components.transit_commute.models import Place, RouteOutline
from custom_components.transit_commute.providers import ProviderConnectionError
from tests.helpers import JOURNEY_DATA, T, bus, journey_subentry, setup_entry


@pytest.fixture(autouse=True)
async def sydney_time_zone(hass):
    """Run Home Assistant in Sydney time, like the commuter."""
    await hass.config.async_set_time_zone("Australia/Sydney")


async def _call(hass, data):
    return await hass.services.async_call(
        DOMAIN, "plan_trip", data, blocking=True, return_response=True
    )


async def test_plan_trip_resolves_names(hass, fake_provider, loaded_entry):
    fake_provider.stops = [Place("200060", "Central")]
    fake_provider.options = [bus(T(8, 10), T(8, 30))]
    resp = await _call(hass, {"origin": "central", "destination": "202210"})
    assert resp["origin"]["id"] == "200060" and len(resp["options"]) == 1
    assert resp["destination"]["id"] == "202210"
    assert ("async_search_stops", ("central",), {"limit": 1}) in fake_provider.calls
    assert not any(
        c[0] == "async_search_stops" and c[1] == ("202210",) for c in fake_provider.calls
    )


async def test_plan_trip_unknown_stop(hass, fake_provider, loaded_entry):
    fake_provider.stops = []
    with pytest.raises(ServiceValidationError) as err:
        await _call(hass, {"origin": "nowhere", "destination": "202210"})
    assert err.value.translation_key == "stop_not_found"
    assert err.value.translation_placeholders == {"query": "nowhere"}


async def test_plan_trip_when_naive_is_local(hass, fake_provider, loaded_entry):
    await _call(
        hass,
        {
            "origin": "1",
            "destination": "2",
            "datetime": "2026-12-09 08:00:00",
            "arrive_by": True,
        },
    )
    (call,) = [c for c in fake_provider.calls if c[0] == "async_plan"]
    assert call[2]["when"] == T(8, 0) and call[2]["arrive_by"] is True


async def test_plan_trip_provider_error(hass, fake_provider, loaded_entry):
    fake_provider.raise_on["async_plan"] = ProviderConnectionError("down")
    with pytest.raises(HomeAssistantError):
        await _call(hass, {"origin": "1", "destination": "2"})


async def test_plan_trip_no_entry(hass, fake_provider):
    from homeassistant.setup import async_setup_component

    assert await async_setup_component(hass, DOMAIN, {})
    with pytest.raises(ServiceValidationError) as err:
        await _call(hass, {"origin": "1", "destination": "2"})
    assert err.value.translation_key == "no_entry"


async def test_refresh_timetables_service_forces(hass, fake_provider):
    fake_provider.bundles = {"422": "buses"}
    fake_provider.outlines = [RouteOutline("R", frozenset({"nsw:74440"}), {}, {}, {})]
    refs = [{"mode": "bus", "line": "422", "line_id": "nsw:74440"}]
    await setup_entry(hass, [journey_subentry(JOURNEY_DATA | {"line_refs": refs})])
    await hass.async_block_till_done(wait_background_tasks=True)
    fake_provider.calls.clear()
    await hass.services.async_call(DOMAIN, "refresh_timetables", {}, blocking=True)
    await hass.async_block_till_done(wait_background_tasks=True)
    (fetch,) = [c for c in fake_provider.calls if c[0] == "async_fetch_bundle"]
    assert fetch[2]["version"] is None


async def test_refresh_timetables_does_not_stack(hass, fake_provider):
    import asyncio

    entry = await setup_entry(hass, [journey_subentry()])
    release = asyncio.Event()
    calls = []

    async def slow_refresh(*, force=False):
        calls.append(force)
        await release.wait()
        return False

    entry.runtime_data.timetables.async_refresh = slow_refresh
    for _ in range(3):
        await hass.services.async_call(DOMAIN, "refresh_timetables", {}, blocking=True)
        await asyncio.sleep(0)
    assert calls == [True]
    release.set()
    await hass.async_block_till_done(wait_background_tasks=True)
    await hass.services.async_call(DOMAIN, "refresh_timetables", {}, blocking=True)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [True, True]


async def test_refresh_timetables_without_entry_raises(hass):
    from custom_components.transit_commute import async_setup

    await async_setup(hass, {})
    with pytest.raises(ServiceValidationError) as err:
        await hass.services.async_call(DOMAIN, "refresh_timetables", {}, blocking=True)
    assert err.value.translation_key == "no_entry"
