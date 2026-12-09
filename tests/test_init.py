"""Setup and unload of the integration."""

import pytest
from homeassistant.config_entries import SOURCE_REAUTH, ConfigEntryState
from homeassistant.const import CONF_API_KEY
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.transit_commute.const import DOMAIN
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
)


async def test_setup_and_unload(hass, fake_provider):
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.LOADED
    assert entry.runtime_data.capabilities == fake_provider.capabilities
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED


async def test_setup_auth_failure_starts_reauth(hass, fake_provider):
    fake_provider.raise_on["async_validate"] = ProviderAuthError("x")
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert not await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_ERROR
    flows = hass.config_entries.flow.async_progress_by_handler(DOMAIN)
    assert any(f["context"]["source"] == SOURCE_REAUTH for f in flows)


@pytest.mark.parametrize("method", ["async_validate", "async_capabilities"])
@pytest.mark.parametrize("exc", [ProviderConnectionError("x"), ProviderError("x")])
async def test_setup_provider_failure_retries(hass, fake_provider, method, exc):
    fake_provider.raise_on[method] = exc
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert not await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_RETRY
