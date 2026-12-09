"""Serve the Lovelace card and load it on every dashboard."""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

CARD_URL = "/transit_commute/transit-commute-card.js"
CARD_PATH = Path(__file__).parent / "frontend" / "transit-commute-card.js"


def _file_hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8]


async def async_register_card(hass: HomeAssistant) -> None:
    """Serve the card file, and add it to the frontend when that is loaded."""
    if getattr(hass, "http", None) is None:
        _LOGGER.debug("No HTTP server; not serving the dashboard card")
        return
    try:
        digest = await hass.async_add_executor_job(_file_hash, CARD_PATH)
        await hass.http.async_register_static_paths(
            [StaticPathConfig(CARD_URL, str(CARD_PATH), cache_headers=True)]
        )
    except OSError as err:
        _LOGGER.warning("Could not serve the dashboard card %s: %s", CARD_PATH, err)
        return
    if "frontend" not in hass.config.components:
        _LOGGER.debug("Frontend not loaded; the card is served but not added to dashboards")
        return
    from homeassistant.components.frontend import add_extra_js_url  # noqa: PLC0415

    add_extra_js_url(hass, f"{CARD_URL}?v={digest}")
