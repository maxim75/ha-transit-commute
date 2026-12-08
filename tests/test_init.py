"""Setup and unload of the integration."""

from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import CONF_API_KEY
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.transit_commute.const import DOMAIN


async def test_setup_and_unload(hass):
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.LOADED
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED
