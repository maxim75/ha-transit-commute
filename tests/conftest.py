"""Shared pytest fixtures."""

from unittest.mock import patch

import pytest

from tests.helpers import FakeProvider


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
