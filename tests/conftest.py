"""Shared pytest fixtures."""

from unittest.mock import patch

import pytest

from tests.helpers import FakeProvider, journey_subentry, setup_entry


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Allow Home Assistant to load custom_components from this repo."""
    yield


@pytest.fixture
def hass_config_dir(hass_tmp_config_dir):
    """A per-test config dir, so timetable temp dirs never touch the shared one."""
    return hass_tmp_config_dir


@pytest.fixture
def fake_provider():
    """Replace TfnswProvider everywhere with one FakeProvider instance."""
    provider = FakeProvider()
    with (
        patch("custom_components.transit_commute.TfnswProvider", return_value=provider),
        patch("custom_components.transit_commute.config_flow.TfnswProvider", return_value=provider),
    ):
        yield provider


@pytest.fixture
async def loaded_entry(hass, fake_provider):
    """A set-up API-key entry using the fake provider."""
    return await setup_entry(hass)


@pytest.fixture
async def loaded_entry_with_journey(hass, fake_provider):
    """A set-up entry with one journey sub-entry."""
    return await setup_entry(hass, [journey_subentry()])
