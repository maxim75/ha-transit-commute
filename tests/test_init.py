"""Setup and unload of the integration."""

from unittest.mock import patch

import pytest
from homeassistant.config_entries import SOURCE_REAUTH, SOURCE_USER, ConfigEntryState
from homeassistant.const import CONF_API_KEY
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockConfigEntry
from tfnsw_trip_planner.exceptions import APIError, NetworkError

from custom_components.transit_commute.const import DOMAIN
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
)


async def test_setup_and_unload(hass, fake_provider):
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.LOADED
    assert entry.runtime_data.capabilities == fake_provider.capabilities
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED


async def test_setup_auth_failure_starts_reauth(hass, fake_provider):
    fake_provider.raise_on["async_validate"] = ProviderAuthError("x")
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert not await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_ERROR
    flows = hass.config_entries.flow.async_progress_by_handler(DOMAIN)
    assert any(f["context"]["source"] == SOURCE_REAUTH for f in flows)


@pytest.mark.parametrize("method", ["async_validate", "async_capabilities"])
@pytest.mark.parametrize("exc", [ProviderConnectionError("x"), ProviderError("x")])
async def test_setup_provider_failure_retries(hass, fake_provider, method, exc):
    fake_provider.raise_on[method] = exc
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert not await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.SETUP_RETRY


def _stub_provider_factory(**returns):
    """A real TfnswProvider factory backed by a stub library client."""
    from custom_components.transit_commute.providers.tfnsw import TfnswProvider
    from tests.test_provider_tfnsw import StubClient

    stub = StubClient(**({"find_stop": [], "get_alerts": []} | returns))
    return lambda hass, key: TfnswProvider(hass, key, client=stub)  # type: ignore[arg-type]


PROBE_FAILURES = [
    ("vehicle_positions", APIError("x", status_code=503), "missing_vehicle_positions"),
    ("vehicle_positions", NetworkError("timeout"), "missing_vehicle_positions"),
    ("download_schedule", APIError("x", status_code=500), "missing_route_shapes"),
    ("download_schedule", NetworkError("timeout"), "missing_route_shapes"),
]


@pytest.mark.parametrize(("method", "failure", "issue_key"), PROBE_FAILURES)
async def test_optional_probe_failure_does_not_block_setup(hass, method, failure, issue_key):
    factory = _stub_provider_factory(
        **{"vehicle_positions": [], "download_schedule": None, method: failure}
    )
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    with patch("custom_components.transit_commute.TfnswProvider", side_effect=factory):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    registry = ir.async_get(hass)
    assert registry.async_get_issue(DOMAIN, f"{issue_key}_{entry.entry_id}") is None
    assert not registry.issues


@pytest.mark.parametrize(("method", "failure", "issue_key"), PROBE_FAILURES)
async def test_optional_probe_failure_does_not_block_flow(hass, method, failure, issue_key):
    factory = _stub_provider_factory(
        **{"vehicle_positions": [], "download_schedule": None, method: failure}
    )
    placeholder = "live_map" if method == "vehicle_positions" else "route_outlines"
    with (
        patch("custom_components.transit_commute.TfnswProvider", side_effect=factory),
        patch("custom_components.transit_commute.config_flow.TfnswProvider", side_effect=factory),
    ):
        r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
        r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "k"})
        assert r["step_id"] == "products"
        assert r["description_placeholders"][placeholder] == "could not be checked right now"
        r = await hass.config_entries.flow.async_configure(r["flow_id"], {})
        await hass.async_block_till_done()
    assert r["type"] is FlowResultType.CREATE_ENTRY
    (entry,) = hass.config_entries.async_entries(DOMAIN)
    assert entry.state is ConfigEntryState.LOADED


async def test_trip_planner_auth_failure_still_fails_flow(hass):
    factory = _stub_provider_factory(find_stop=APIError("x", status_code=401))
    with patch("custom_components.transit_commute.config_flow.TfnswProvider", side_effect=factory):
        r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
        r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "k"})
    assert r["errors"] == {"base": "invalid_auth"}
