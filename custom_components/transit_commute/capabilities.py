"""The API key's optional products: repair issues and the daily re-check."""

from __future__ import annotations

import logging

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN, PORTAL_URL, TIMETABLE_SETUP_DELAY
from .models import Capability
from .providers import ProviderError
from .runtime import TransitCommuteConfigEntry

_LOGGER = logging.getLogger(__name__)

# Optional products and the repair issue raised when the key lacks them.
OPTIONAL_PRODUCTS = {
    Capability.VEHICLE_POSITIONS: "missing_vehicle_positions",
    Capability.ROUTE_SHAPES: "missing_route_shapes",
}


@callback
def async_update_product_issues(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    unknown: frozenset[Capability] = frozenset(),
) -> None:
    """Raise or clear a repair issue for each optional product.

    Products that could not be checked keep whatever issue state they had.
    """
    capabilities = entry.runtime_data.capabilities
    for capability, key in OPTIONAL_PRODUCTS.items():
        if capability in unknown:
            continue
        issue_id = f"{key}_{entry.entry_id}"
        if capability in capabilities:
            ir.async_delete_issue(hass, DOMAIN, issue_id)
        else:
            ir.async_create_issue(
                hass,
                DOMAIN,
                issue_id,
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key=key,
                learn_more_url=PORTAL_URL,
            )


@callback
def async_delete_product_issues(hass: HomeAssistant, entry_id: str) -> None:
    """Remove the entry's product repair issues."""
    for key in OPTIONAL_PRODUCTS.values():
        ir.async_delete_issue(hass, DOMAIN, f"{key}_{entry_id}")


async def async_check_capabilities(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> None:
    """Re-check the key's products; keep the previous value of any not checked."""
    data = entry.runtime_data
    try:
        check = await data.provider.async_capabilities()
    except ProviderError as err:
        _LOGGER.warning("Could not re-check the API key's products: %s", err)
        return
    before = data.capabilities
    data.capabilities = check.available | (data.capabilities & check.unknown)
    async_update_product_issues(hass, entry, check.unknown)
    if Capability.ROUTE_SHAPES in data.capabilities - before:
        # Outlines can be downloaded now: run the due check (debounced).
        data.refresher.schedule_check(TIMETABLE_SETUP_DELAY)
