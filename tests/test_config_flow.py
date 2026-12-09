"""Config flow tests."""

from hashlib import sha256

import pytest
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.const import CONF_API_KEY
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.transit_commute.const import DOMAIN
from custom_components.transit_commute.models import Capability
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
)


async def _start(hass):
    return await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})


async def test_user_flow_shows_products_then_creates(hass, fake_provider):
    fake_provider.capabilities = frozenset({Capability.TRIP_PLANNER})
    r = await _start(hass)
    assert r["description_placeholders"]["portal_url"] == "https://opendata.transport.nsw.gov.au/"
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "abc"})
    assert r["step_id"] == "products"
    assert r["description_placeholders"]["live_map"] != "enabled"
    assert "Realtime Vehicle Positions" in r["description_placeholders"]["live_map"]
    assert "Timetables - For Realtime" in r["description_placeholders"]["route_outlines"]
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    assert r["title"] == "TfNSW"
    assert r["data"] == {CONF_API_KEY: "abc"}


async def test_products_enabled_when_present(hass, fake_provider):
    r = await _start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "abc"})
    assert r["description_placeholders"] == {"live_map": "enabled", "route_outlines": "enabled"}


@pytest.mark.parametrize(
    ("exc", "error"),
    [
        (ProviderAuthError("x"), "invalid_auth"),
        (ProviderConnectionError("x"), "cannot_connect"),
        (ProviderError("x"), "unknown"),
    ],
)
async def test_user_flow_errors(hass, fake_provider, exc, error):
    fake_provider.raise_on["async_validate"] = exc
    r = await _start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "abc"})
    assert r["type"] is FlowResultType.FORM
    assert r["errors"] == {"base": error}


async def test_duplicate_key_aborts(hass, fake_provider):
    r = await _start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "abc"})
    await hass.config_entries.flow.async_configure(r["flow_id"], {})
    r = await _start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "abc"})
    assert r["type"] is FlowResultType.ABORT
    assert r["reason"] == "already_configured"


async def test_reauth_updates_key(hass, fake_provider):
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "old"}, title="TfNSW")
    entry.add_to_hass(hass)
    r = await entry.start_reauth_flow(hass)
    assert r["step_id"] == "reauth_confirm"
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "new"})
    assert r["type"] is FlowResultType.ABORT
    assert r["reason"] == "reauth_successful"
    await hass.async_block_till_done()  # let the reload finish before the test ends
    assert entry.data[CONF_API_KEY] == "new"
    assert entry.unique_id == sha256(b"new").hexdigest()[:16]
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()


async def test_reauth_error_shows_form(hass, fake_provider):
    fake_provider.raise_on["async_validate"] = ProviderAuthError("x")
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "old"}, title="TfNSW")
    entry.add_to_hass(hass)
    r = await entry.start_reauth_flow(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "new"})
    assert r["errors"] == {"base": "invalid_auth"}


async def test_reauth_to_existing_key_aborts(hass, fake_provider):
    uid = sha256(b"old").hexdigest()[:16]
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "old"}, title="TfNSW", unique_id=uid)
    entry.add_to_hass(hass)
    MockConfigEntry(
        domain=DOMAIN,
        data={CONF_API_KEY: "other"},
        title="TfNSW",
        unique_id=sha256(b"other").hexdigest()[:16],
    ).add_to_hass(hass)
    r = await entry.start_reauth_flow(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "other"})
    assert r["type"] is FlowResultType.ABORT
    assert r["reason"] == "already_configured"
    assert entry.data[CONF_API_KEY] == "old"
    assert entry.unique_id == uid


async def test_reauth_of_loaded_entry_reloads_it(hass, loaded_entry, fake_provider, caplog):
    validations = len([c for c in fake_provider.calls if c[0] == "async_validate"])
    r = await loaded_entry.start_reauth_flow(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "new"})
    await hass.async_block_till_done()
    assert r["reason"] == "reauth_successful"
    assert loaded_entry.state is ConfigEntryState.LOADED
    # One validation in the flow, one in the reloaded setup.
    assert len([c for c in fake_provider.calls if c[0] == "async_validate"]) == validations + 2
    assert "update listener" not in caplog.text
