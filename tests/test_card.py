"""Serving the dashboard card."""

from __future__ import annotations

import hashlib
from unittest.mock import patch

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, UrlManager
from homeassistant.config_entries import ConfigEntryState

from custom_components.transit_commute.card import CARD_PATH, CARD_URL, async_register_card
from tests.helpers import setup_entry


async def test_card_served_without_frontend(hass, hass_client, fake_provider):
    assert "frontend" not in hass.config.components
    await setup_entry(hass)
    client = await hass_client()
    resp = await client.get(CARD_URL)
    assert resp.status == 200
    assert "javascript" in resp.headers["Content-Type"]
    assert await resp.read() == CARD_PATH.read_bytes()


async def test_card_registered_with_frontend(hass, hass_client, fake_provider):
    hass.config.components.add("frontend")
    hass.data[DATA_EXTRA_MODULE_URL] = UrlManager(lambda *_: None, [])
    await setup_entry(hass)
    digest = hashlib.sha256(CARD_PATH.read_bytes()).hexdigest()[:8]
    assert f"{CARD_URL}?v={digest}" in hass.data[DATA_EXTRA_MODULE_URL].urls
    client = await hass_client()
    assert (await client.get(CARD_URL)).status == 200


async def test_register_card_without_http_does_nothing(hass):
    hass.http = None
    with patch("homeassistant.components.frontend.add_extra_js_url") as add:
        await async_register_card(hass)
    add.assert_not_called()


async def test_missing_card_file_does_not_fail_setup(hass, fake_provider, tmp_path):
    with patch("custom_components.transit_commute.card.CARD_PATH", tmp_path / "missing.js"):
        entry = await setup_entry(hass)
    assert entry.state is ConfigEntryState.LOADED
