"""Config flow for Transit Commute (placeholder until the setup flow lands)."""

from homeassistant.config_entries import ConfigFlow

from .const import DOMAIN


class TransitCommuteConfigFlow(ConfigFlow, domain=DOMAIN):
    """Placeholder handler so Home Assistant can load config entries."""

    VERSION = 1
