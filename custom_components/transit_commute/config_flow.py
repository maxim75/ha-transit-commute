"""Config flow for Transit Commute."""

from __future__ import annotations

from collections.abc import Mapping
from hashlib import sha256
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    ConfigSubentryFlow,
)
from homeassistant.const import CONF_API_KEY
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .const import DOMAIN, PORTAL_URL, SUBENTRY_JOURNEY, SUBENTRY_STOP_BOARD
from .models import Capability, CapabilityCheck
from .providers import ProviderAuthError, ProviderConnectionError, ProviderError
from .providers.tfnsw import TfnswProvider
from .subentry_flows import JourneySubentryFlow, StopBoardSubentryFlow

KEY_SCHEMA = vol.Schema(
    {vol.Required(CONF_API_KEY): TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))}
)


def _product_status(check: CapabilityCheck, capability: Capability, product: str) -> str:
    """Describe whether an optional API product is available."""
    if capability in check.available:
        return "enabled"
    if capability in check.unknown:
        return "could not be checked right now"
    return f'not available (add "{product}" to your application)'


class TransitCommuteConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the API key setup, product check and reauth."""

    VERSION = 1

    def __init__(self) -> None:
        """Initialise the flow."""
        self._api_key: str | None = None
        self._capabilities = CapabilityCheck(available=frozenset())

    @classmethod
    @callback
    def async_get_supported_subentry_types(
        cls, config_entry: ConfigEntry
    ) -> dict[str, type[ConfigSubentryFlow]]:
        """Journeys and stop boards are sub-entries of the API-key entry."""
        return {
            SUBENTRY_JOURNEY: JourneySubentryFlow,
            SUBENTRY_STOP_BOARD: StopBoardSubentryFlow,
        }

    async def _validate(self, api_key: str) -> tuple[str | None, CapabilityCheck]:
        """Return (error key, capabilities) for an API key."""
        provider = TfnswProvider(self.hass, api_key)
        none = CapabilityCheck(available=frozenset())
        try:
            await provider.async_validate()
            return None, await provider.async_capabilities()
        except ProviderAuthError:
            return "invalid_auth", none
        except ProviderConnectionError:
            return "cannot_connect", none
        except ProviderError:
            return "unknown", none

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask for the API key."""
        errors: dict[str, str] = {}
        if user_input is not None:
            api_key = user_input[CONF_API_KEY]
            await self.async_set_unique_id(sha256(api_key.encode()).hexdigest()[:16])
            self._abort_if_unique_id_configured()
            error, capabilities = await self._validate(api_key)
            if error is None:
                self._api_key = api_key
                self._capabilities = capabilities
                return await self.async_step_products()
            errors["base"] = error
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(KEY_SCHEMA, user_input),
            description_placeholders={"portal_url": PORTAL_URL},
            errors=errors,
        )

    async def async_step_products(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show which optional products the key can use, then create the entry."""
        if user_input is not None:
            return self.async_create_entry(title="TfNSW", data={CONF_API_KEY: self._api_key})
        check = self._capabilities
        return self.async_show_form(
            step_id="products",
            description_placeholders={
                "live_map": _product_status(
                    check,
                    Capability.VEHICLE_POSITIONS,
                    "Public Transport - Realtime Vehicle Positions",
                ),
                "route_outlines": _product_status(
                    check,
                    Capability.ROUTE_SHAPES,
                    "Public Transport - Timetables - For Realtime",
                ),
            },
        )

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        """Start reauthentication."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask for a new API key."""
        errors: dict[str, str] = {}
        if user_input is not None:
            error, _ = await self._validate(user_input[CONF_API_KEY])
            if error is None:
                unique_id = sha256(user_input[CONF_API_KEY].encode()).hexdigest()[:16]
                reauth_entry = self._get_reauth_entry()
                if any(
                    other.unique_id == unique_id and other.entry_id != reauth_entry.entry_id
                    for other in self._async_current_entries(include_ignore=False)
                ):
                    return self.async_abort(reason="already_configured")
                # The entry's update listener reloads only on sub-entry
                # changes, so schedule the reload here.
                self.hass.config_entries.async_update_entry(
                    reauth_entry,
                    unique_id=unique_id,
                    data={CONF_API_KEY: user_input[CONF_API_KEY]},
                )
                self.hass.config_entries.async_schedule_reload(reauth_entry.entry_id)
                return self.async_abort(reason="reauth_successful")
            errors["base"] = error
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=KEY_SCHEMA,
            description_placeholders={"portal_url": PORTAL_URL},
            errors=errors,
        )
