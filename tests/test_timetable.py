"""Tests for the timetable store."""

from __future__ import annotations

from datetime import timedelta
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from homeassistant.helpers import issue_registry as ir

from custom_components.transit_commute import timetable
from custom_components.transit_commute.const import DOMAIN, TIMETABLE_INTERVAL
from custom_components.transit_commute.journey_config import JourneyConfig
from custom_components.transit_commute.models import (
    BundleVersion,
    Capability,
    LineRef,
    Mode,
    RouteOutline,
    StopPoint,
)
from custom_components.transit_commute.providers import ProviderError, ProviderTooLargeError
from custom_components.transit_commute.timetable import TimetableStore
from tests.helpers import JOURNEY_DATA, FakeProvider

REF = LineRef(Mode.BUS, "422", "nsw:2459")
OUTLINE = RouteOutline(
    "R422a",
    frozenset({"nsw:2459"}),
    shapes={"S1": ((-33.0, 151.0), (-33.1, 151.1))},
    trip_shapes={"t1": "S1"},
    shape_stops={"S1": (StopPoint("a", "A", -33.0, 151.0), StopPoint("b", "B", -33.1, 151.1))},
)


def _config() -> JourneyConfig:
    return JourneyConfig.from_data(
        {**JOURNEY_DATA, "allowed_lines": [], "journey_lines": [], "line_refs": [REF.to_dict()]}
    )


@pytest.fixture(autouse=True)
def _no_pause():
    with patch.object(timetable, "BUNDLE_PAUSE", timedelta(0)):
        yield


@pytest.fixture
def fake():
    provider = FakeProvider()
    provider.bundles = {"422": "buses"}
    provider.outlines = [OUTLINE]
    return provider


@pytest.fixture
def configs():
    return [_config()]


def make_store(hass, fake, configs, caps=None):
    entry = MagicMock()
    entry.entry_id = "e1"
    return TimetableStore(
        hass,
        entry,
        fake,
        lambda: list(configs),
        lambda: frozenset(Capability) if caps is None else caps,
    )


@pytest.fixture
def tmp_parent(hass):
    """Where the store makes its download dirs."""
    return Path(hass.config.path(".transit_commute_tmp"))


@pytest.fixture
def store(hass, fake, configs):
    return make_store(hass, fake, configs)


def _fetches(fake):
    return [c for c in fake.calls if c[0] == "async_fetch_bundle"]


async def test_refresh_downloads_and_stores(hass, store, fake):
    await store.async_refresh()
    fetches = _fetches(fake)
    assert store.outline_for_trip("t1")[1] == "S1" and fetches[0][2]["version"] is None
    assert [o.route_id for o in store.outlines_for("nsw:2459")] == ["R422a"]
    reads = [c for c in fake.calls if c[0] == "async_read_outlines"]
    assert reads[0][1][1] == (REF,)


async def test_unfound_line_not_retried_until_due(hass, store, fake):
    fake.outlines = []
    await store.async_refresh()
    await store.async_refresh()
    assert len(_fetches(fake)) == 1


async def test_refresh_conditional_after_interval(hass, store, fake, freezer):
    await store.async_refresh()
    freezer.tick(TIMETABLE_INTERVAL + timedelta(seconds=1))
    await store.async_refresh()
    fetches = _fetches(fake)
    assert len(fetches) == 2
    assert fetches[1][2]["version"] == BundleVersion("e1", None)


async def test_not_modified_keeps_routes(hass, store, fake, freezer):
    await store.async_refresh()
    fake.fetch_result = None
    freezer.tick(TIMETABLE_INTERVAL + timedelta(seconds=1))
    assert store.due_bundles(timetable.dt_util.utcnow()) == {"buses": frozenset({REF})}
    await store.async_refresh()
    assert store.outline_for_trip("t1") is not None
    assert store.due_bundles(timetable.dt_util.utcnow()) == {}


async def test_failed_download_keeps_routes_and_cleans_temp(hass, store, fake, tmp_parent, freezer):
    await store.async_refresh()
    fake.fetch_result = ProviderError("boom")
    freezer.tick(TIMETABLE_INTERVAL + timedelta(seconds=1))
    await store.async_refresh()
    assert store.outline_for_trip("t1") is not None
    assert list(tmp_parent.glob("transit_commute_*")) == []


async def test_raise_on_fetch_cleans_temp(hass, store, fake, tmp_parent):
    fake.raise_on["async_fetch_bundle"] = OSError("disk")
    await store.async_refresh()
    assert store.outline_for_trip("t1") is None
    assert list(tmp_parent.glob("transit_commute_*")) == []


async def test_too_large_raises_disk_issue(hass, store, fake, freezer):
    fake.fetch_result = ProviderTooLargeError("big")
    await store.async_refresh()
    issue = ir.async_get(hass).async_get_issue(DOMAIN, "timetable_disk_space_e1")
    assert issue is not None
    assert issue.translation_key == "timetable_disk_space"
    assert issue.translation_placeholders == {"bundle": "buses"}
    fake.fetch_result = BundleVersion("e1", None)
    await store.async_refresh()
    assert ir.async_get(hass).async_get_issue(DOMAIN, "timetable_disk_space_e1") is None


async def test_max_bytes_is_half_free_disk(hass, store, fake, tmp_parent):
    with patch(
        "custom_components.transit_commute.timetable._free_bytes", return_value=1000
    ) as free:
        await store.async_refresh()
    assert _fetches(fake)[0][2]["max_bytes"] == 500
    assert Path(free.call_args.args[0]).parent == tmp_parent


async def test_download_dir_under_config_dir(hass, store, fake, tmp_parent):
    await store.async_refresh()
    dest = _fetches(fake)[0][1][1]
    assert dest.parent.parent == tmp_parent
    assert dest.parent.name.startswith("transit_commute_e1_")
    assert not dest.parent.exists()


async def test_sweep_removes_own_stale_dirs(hass, store, tmp_parent):
    own = tmp_parent / "transit_commute_e1_abc"
    other = tmp_parent / "transit_commute_e2_abc"
    for path in (own, other):
        path.mkdir(parents=True)
        (path / "bundle.zip").write_bytes(b"zip")
    await store.async_sweep_temp()
    assert not own.exists() and other.exists()


async def test_sweep_without_parent_is_quiet(hass, store, tmp_parent):
    await store.async_sweep_temp()
    assert not tmp_parent.exists()


async def test_no_route_shapes_capability_no_download(hass, fake, configs):
    store = make_store(hass, fake, configs, caps=frozenset())
    await store.async_refresh()
    assert _fetches(fake) == []


async def test_prune_drops_removed_journey_routes(hass, hass_storage, store, configs):
    await store.async_refresh()
    configs.clear()
    await store.async_prune()
    assert store.outlines_for("nsw:2459") == []
    saved = hass_storage["transit_commute.e1.routes"]["data"]
    assert saved["routes"] == {} and saved["bundles"] == {}


async def test_force_ignores_version(hass, store, fake):
    await store.async_refresh()
    await store.async_refresh(force=True)
    fetches = _fetches(fake)
    assert len(fetches) == 2 and fetches[1][2]["version"] is None


async def test_new_line_fetches_unconditionally(hass, store, fake, configs):
    await store.async_refresh()
    new = LineRef(Mode.BUS, "440", "nsw:74440")
    fake.bundles["440"] = "buses"
    configs.append(
        JourneyConfig.from_data(
            {**JOURNEY_DATA, "allowed_lines": [], "journey_lines": [], "line_refs": [new.to_dict()]}
        )
    )
    await store.async_refresh()
    fetches = _fetches(fake)
    assert len(fetches) == 2 and fetches[1][2]["version"] is None


async def test_pause_between_bundles_not_before_first(hass, store, fake, configs):
    other = LineRef(Mode.FERRY, "F1", "nsw:F1")
    fake.bundles["F1"] = "ferries"
    configs.append(
        JourneyConfig.from_data(
            {
                **JOURNEY_DATA,
                "allowed_lines": [],
                "journey_lines": [],
                "line_refs": [other.to_dict()],
            }
        )
    )
    with patch("custom_components.transit_commute.timetable.asyncio.sleep") as sleep:
        await store.async_refresh()
    assert sleep.await_count == 1


async def test_store_survives_reload(hass, hass_storage, store, fake, configs):
    await store.async_refresh()
    again = make_store(hass, fake, configs)
    await again.async_load()
    assert again.outline_for_trip("t1")[1] == "S1"
    assert again.due_bundles(timetable.dt_util.utcnow()) == {}
    assert again.outlines_for("nsw:2459")[0] == OUTLINE


async def test_remove_deletes_storage(hass, hass_storage, store):
    await store.async_refresh()
    assert "transit_commute.e1.routes" in hass_storage
    await store.async_remove()
    assert "transit_commute.e1.routes" not in hass_storage


def _cfg(ref):
    return JourneyConfig.from_data(
        {**JOURNEY_DATA, "allowed_lines": [], "journey_lines": [], "line_refs": [ref.to_dict()]}
    )


async def test_pruned_line_wanted_again_is_refetched(hass, store, fake, configs):
    other = LineRef(Mode.BUS, "440", "nsw:74440")
    fake.bundles["440"] = "buses"
    configs.append(_cfg(other))
    await store.async_refresh()
    assert len(_fetches(fake)) == 1
    removed = configs.pop(0)
    await store.async_prune()
    assert store.outlines_for("nsw:2459") == []
    configs.insert(0, removed)
    await store.async_refresh()
    assert len(_fetches(fake)) == 2
    assert store.outlines_for("nsw:2459") != []


async def test_all_failed_run_keeps_disk_issue(hass, store, fake):
    fake.fetch_result = ProviderTooLargeError("big")
    await store.async_refresh()
    fake.fetch_result = ProviderError("boom")
    await store.async_refresh()
    assert ir.async_get(hass).async_get_issue(DOMAIN, "timetable_disk_space_e1") is not None


async def test_malformed_stored_payload_loads_empty(hass, hass_storage, store):
    hass_storage["transit_commute.e1.routes"] = {
        "version": 1,
        "key": "transit_commute.e1.routes",
        "data": {"bundles": {}, "routes": {"R": {"line_ids": "x"}}},
    }
    await store.async_load()
    assert store.outlines_for("x") == []
    assert store.outline_for_trip("t1") is None


REF2 = LineRef(Mode.BUS, "422", "nsw:9999")
SHARED = RouteOutline(
    "R422a",
    frozenset({"nsw:2459", "nsw:9999"}),
    shapes=OUTLINE.shapes,
    trip_shapes=OUTLINE.trip_shapes,
    shape_stops=OUTLINE.shape_stops,
)


async def test_shared_route_kept_while_any_of_its_lines_is_wanted(
    hass, hass_storage, store, fake, configs
):
    fake.outlines = [SHARED]
    configs.append(_cfg(REF2))
    await store.async_refresh()
    assert store.outlines_for("nsw:2459") == [SHARED] == store.outlines_for("nsw:9999")
    configs.pop(0)  # the journey wanting nsw:2459 goes
    await store.async_prune()
    assert store.outlines_for("nsw:9999") == [SHARED]
    again = make_store(hass, fake, configs)
    await again.async_load()
    assert again.outlines_for("nsw:9999") == [SHARED]
    configs.clear()
    await store.async_prune()
    assert store.outlines_for("nsw:9999") == []


def _route_json(line_ids):
    return {
        "line_ids": line_ids,
        "bundle": "buses",
        "shapes": {"S1": [[-33.0, 151.0]]},
        "trip_shapes": {"t1": "S1"},
        "shape_stops": {"S1": []},
    }


async def test_stored_line_ids_must_be_a_list(hass, hass_storage, store):
    hass_storage["transit_commute.e1.routes"] = {
        "version": 1,
        "key": "transit_commute.e1.routes",
        "data": {"bundles": {}, "routes": {"R": _route_json("nsw:2459")}},
    }
    await store.async_load()
    assert store.outlines_for("nsw:2459") == [] and store.outline_for_trip("t1") is None


@pytest.mark.parametrize(
    "record",
    [
        {"etag": "e", "last_modified": None, "fetched": "2026-12-09T08:00:00+11:00"},
        {"etag": "e", "last_modified": None, "fetched": "yesterday", "lines": ["nsw:2459"]},
        {"etag": "e", "last_modified": None, "fetched": None, "lines": ["nsw:2459"]},
        {"etag": "e", "last_modified": None, "fetched": "2026-12-09T08:00:00", "lines": "nsw"},
        "not a record",
    ],
)
async def test_invalid_bundle_record_dropped(hass, hass_storage, store, fake, record, caplog):
    hass_storage["transit_commute.e1.routes"] = {
        "version": 1,
        "key": "transit_commute.e1.routes",
        "data": {
            "bundles": {
                "buses": record,
                "ferries": {
                    "etag": None,
                    "last_modified": None,
                    "fetched": "2026-12-09T08:00:00+11:00",
                    "lines": [],
                },
            },
            "routes": {"R": _route_json(["nsw:2459"])},
        },
    }
    await store.async_load()
    assert "Ignoring invalid stored timetable bundle buses" in caplog.text
    # The valid route and the other bundle stay; the dropped bundle is due again.
    assert store.outline_for_trip("t1") is not None
    assert "ferries" in store._bundles and "buses" not in store._bundles
    assert store.due_bundles(timetable.dt_util.utcnow()) == {"buses": frozenset({REF})}
    await store.async_refresh()
    assert len(_fetches(fake)) == 1
