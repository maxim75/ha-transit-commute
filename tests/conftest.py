"""Shared pytest fixtures."""

from unittest.mock import patch

import pytest
from homeassistant.config_entries import ConfigSubentryData
from homeassistant.const import CONF_API_KEY
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.transit_commute.const import DOMAIN
from tests.helpers import JOURNEY_DATA, FakeProvider


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Allow Home Assistant to load custom_components from this repo."""
    yield


@pytest.fixture
def fake_provider():
    """Replace TfnswProvider everywhere with one FakeProvider instance."""
    provider = FakeProvider()
    with (
        patch("custom_components.transit_commute.TfnswProvider", return_value=provider),
        patch("custom_components.transit_commute.config_flow.TfnswProvider", return_value=provider),
    ):
        yield provider


async def _load(hass, subentries_data=()):
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_API_KEY: "abc"},
        subentries_data=subentries_data,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


@pytest.fixture
async def loaded_entry(hass, fake_provider):
    """A set-up API-key entry using the fake provider."""
    return await _load(hass)


@pytest.fixture
async def loaded_entry_with_journey(hass, fake_provider):
    """A set-up entry with one journey sub-entry."""
    return await _load(
        hass,
        [
            ConfigSubentryData(
                data=JOURNEY_DATA,
                subentry_type="journey",
                title="Home to work",
                unique_id=None,
            )
        ],
    )
