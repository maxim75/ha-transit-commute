"""The Transit Commute integration."""

from __future__ import annotations

from homeassistant.const import CONF_API_KEY, Platform
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed, ConfigEntryNotReady

from .providers import ProviderAuthError, ProviderError
from .providers.tfnsw import TfnswProvider
from .runtime import TransitCommuteConfigEntry, TransitCommuteData

PLATFORMS: list[Platform] = []


async def async_setup_entry(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> bool:
    """Set up Transit Commute from a config entry."""
    provider = TfnswProvider(hass, entry.data[CONF_API_KEY])
    try:
        await provider.async_validate()
        capabilities = await provider.async_capabilities()
    except ProviderAuthError as err:
        raise ConfigEntryAuthFailed(str(err)) from err
    except ProviderError as err:
        raise ConfigEntryNotReady(str(err)) from err
    entry.runtime_data = TransitCommuteData(provider, capabilities)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
