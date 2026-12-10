"""Setup and unload of the integration."""

from datetime import timedelta
from unittest.mock import patch

import pytest
from homeassistant.config_entries import SOURCE_REAUTH, SOURCE_USER, ConfigEntryState
from homeassistant.const import CONF_API_KEY
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from tfnsw_trip_planner.exceptions import APIError, NetworkError

from custom_components.transit_commute.const import DOMAIN
from custom_components.transit_commute.models import BundleVersion, RouteOutline
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
    ProviderRateLimitError,
    ProviderTooLargeError,
)
from tests.helpers import JOURNEY_DATA, journey_subentry, setup_entry

SETUP_DELAY = timedelta(seconds=60)


async def _advance(hass, freezer, delta):
    """Move time on and run whatever timers and downloads come due."""
    freezer.tick(delta)
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)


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


LINE_REFS = [{"mode": "bus", "line": "422", "line_id": "nsw:74440"}]
ROUTES_KEY = f"{DOMAIN}.e1.routes"
OUTLINE = RouteOutline(
    "R422a", frozenset({"nsw:74440"}), {"S1": ((-33.0, 151.0), (-33.1, 151.1))}, {}, {}
)


def _fetches(fake_provider):
    return [c for c in fake_provider.calls if c[0] == "async_fetch_bundle"]


def _journey_with_refs():
    return journey_subentry(JOURNEY_DATA | {"line_refs": LINE_REFS})


def _timetable_provider(fake_provider):
    fake_provider.bundles = {"422": "buses"}
    fake_provider.outlines = [OUTLINE]


async def test_setup_refreshes_missing_outlines(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    entry = await setup_entry(hass, [_journey_with_refs()])
    await hass.async_block_till_done(wait_background_tasks=True)
    assert _fetches(fake_provider) == []  # debounced
    await _advance(hass, freezer, SETUP_DELAY)
    assert len(_fetches(fake_provider)) == 1
    assert entry.runtime_data.timetables.outlines_for("nsw:74440") == [OUTLINE]


async def test_setup_does_not_refresh_when_fresh(hass, hass_storage, fake_provider, freezer):
    _timetable_provider(fake_provider)
    hass_storage[ROUTES_KEY] = {
        "version": 1,
        "key": ROUTES_KEY,
        "data": {
            "bundles": {
                "buses": {
                    "etag": "e1",
                    "last_modified": None,
                    "fetched": dt_util.utcnow().isoformat(),
                    "lines": ["nsw:74440"],
                }
            },
            "routes": {},
        },
    }
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={CONF_API_KEY: "k"},
        entry_id="e1",
        subentries_data=[_journey_with_refs()],
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await _advance(hass, freezer, SETUP_DELAY)
    assert _fetches(fake_provider) == []


async def test_daily_check_refreshes_when_due(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, SETUP_DELAY)
    assert len(_fetches(fake_provider)) == 1
    freezer.tick(timedelta(days=7, minutes=1))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert len(_fetches(fake_provider)) == 2


async def test_journey_removal_prunes_routes(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    entry = await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, SETUP_DELAY)
    assert entry.runtime_data.timetables.outlines_for("nsw:74440")
    (subentry_id,) = entry.subentries
    hass.config_entries.async_remove_subentry(entry, subentry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert entry.runtime_data.timetables.outlines_for("nsw:74440") == []


async def test_remove_entry_deletes_store(hass, hass_storage, fake_provider, freezer):
    _timetable_provider(fake_provider)
    entry = await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, SETUP_DELAY)
    key = f"{DOMAIN}.{entry.entry_id}.routes"
    assert key in hass_storage
    ir.async_create_issue(
        hass,
        DOMAIN,
        f"timetable_disk_space_{entry.entry_id}",
        is_fixable=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key="timetable_disk_space",
        translation_placeholders={"bundle": "buses"},
    )
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert key not in hass_storage
    assert (
        ir.async_get(hass).async_get_issue(DOMAIN, f"timetable_disk_space_{entry.entry_id}") is None
    )


async def test_reload_within_debounce_makes_no_fetch(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    entry = await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, timedelta(seconds=30))
    assert await hass.config_entries.async_reload(entry.entry_id)
    await _advance(hass, freezer, timedelta(seconds=31))  # the first setup's check is due
    assert _fetches(fake_provider) == []
    await _advance(hass, freezer, timedelta(seconds=30))  # the reload's own check
    assert len(_fetches(fake_provider)) == 1


async def test_unload_cancels_pending_check(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    entry = await setup_entry(hass, [_journey_with_refs()])
    assert await hass.config_entries.async_unload(entry.entry_id)
    await _advance(hass, freezer, SETUP_DELAY)
    assert _fetches(fake_provider) == []


async def test_failed_bundle_retries_with_backoff(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    fake_provider.fetch_result = ProviderRateLimitError("slow down", retry_after=None)
    entry = await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, SETUP_DELAY)
    assert len(_fetches(fake_provider)) == 1
    await _advance(hass, freezer, timedelta(minutes=14))
    assert len(_fetches(fake_provider)) == 1
    await _advance(hass, freezer, timedelta(minutes=1))  # 15 min retry
    assert len(_fetches(fake_provider)) == 2
    await _advance(hass, freezer, timedelta(minutes=29))
    assert len(_fetches(fake_provider)) == 2
    fake_provider.fetch_result = BundleVersion("e2", None)
    await _advance(hass, freezer, timedelta(minutes=1))  # 30 min retry downloads
    assert len(_fetches(fake_provider)) == 3
    assert entry.runtime_data.timetables.outlines_for("nsw:74440") == [OUTLINE]


async def test_retries_give_way_to_daily_check_then_reset(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    fake_provider.fetch_result = ProviderError("boom")
    await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, SETUP_DELAY)
    for minutes in (15, 30, 60):
        await _advance(hass, freezer, timedelta(minutes=minutes))
    assert len(_fetches(fake_provider)) == 4
    await _advance(hass, freezer, timedelta(hours=2))
    assert len(_fetches(fake_provider)) == 4  # back to the daily check
    # The daily check (24 h after setup) fails too: no quick retry.
    await _advance(hass, freezer, timedelta(hours=24) - SETUP_DELAY - timedelta(minutes=105 + 120))
    assert len(_fetches(fake_provider)) == 5
    await _advance(hass, freezer, timedelta(minutes=15))
    assert len(_fetches(fake_provider)) == 5


async def test_too_large_bundle_is_not_retried(hass, fake_provider, freezer):
    _timetable_provider(fake_provider)
    fake_provider.fetch_result = ProviderTooLargeError("big")
    await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, SETUP_DELAY)
    await _advance(hass, freezer, timedelta(minutes=15))
    assert len(_fetches(fake_provider)) == 1


async def test_gaining_route_shapes_runs_due_check(hass, fake_provider, freezer):
    from custom_components.transit_commute.capabilities import async_check_capabilities
    from custom_components.transit_commute.models import Capability

    _timetable_provider(fake_provider)
    fake_provider.capabilities = frozenset(Capability) - {Capability.ROUTE_SHAPES}
    entry = await setup_entry(hass, [_journey_with_refs()])
    await _advance(hass, freezer, timedelta(hours=1))
    assert _fetches(fake_provider) == []
    fake_provider.capabilities = frozenset(Capability)
    await async_check_capabilities(hass, entry)
    await _advance(hass, freezer, SETUP_DELAY)
    assert len(_fetches(fake_provider)) == 1


def _make_stale_dir(path):
    path.mkdir(parents=True)
    (path / "bundle.zip").write_bytes(b"zip")


async def test_setup_sweeps_stale_download_dirs(hass, fake_provider):
    from pathlib import Path

    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, entry_id="e1")
    stale = Path(hass.config.path(".transit_commute_tmp", "transit_commute_e1_old"))
    _make_stale_dir(stale)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert not await hass.async_add_executor_job(stale.exists)
