"""Tests for the TfNSW provider, using a stub library client."""

from __future__ import annotations

import asyncio
import csv
import io
import json
import threading
import time
import zipfile
from datetime import datetime
from pathlib import Path
from typing import Any
from unittest.mock import MagicMock

import pytest
from tfnsw_trip_planner import VehiclePosition
from tfnsw_trip_planner.exceptions import (
    APIError,
    NetworkError,
    RateLimitError,
    ScheduleTooLargeError,
)
from tfnsw_trip_planner.models import Journey, Location, ServiceAlert, StopEvent

from custom_components.transit_commute.models import BundleVersion, Capability, LineRef, Mode
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
    ProviderRateLimitError,
    ProviderTooLargeError,
)
from custom_components.transit_commute.providers.tfnsw import TfnswProvider

FIXTURES = Path(__file__).parent / "fixtures"


def _load(name: str) -> dict[str, Any]:
    return json.loads((FIXTURES / name).read_text())


def fixture_journeys() -> list[Journey]:
    return [Journey.from_dict(j) for j in _load("trip_sample.json")["journeys"]]


def fixture_events() -> list[StopEvent]:
    return [StopEvent.from_dict(e) for e in _load("departure_mon_sample.json")["stopEvents"]]


def fixture_alerts() -> list[ServiceAlert]:
    return [ServiceAlert.from_dict(a) for a in _load("add_info_sample.json")["infos"]["current"]]


class StubClient:
    """Plain object with the methods the provider calls."""

    def __init__(self, **returns: Any) -> None:
        self.returns = returns
        self.calls: dict[str, list[tuple]] = {}
        self.raises: Exception | None = None
        self.delay = 0.0
        self._lock = threading.Lock()
        self._active = 0
        self.max_concurrent = 0

    def _do(self, name: str, *args: Any, **kwargs: Any) -> Any:
        self.calls.setdefault(name, []).append(args)
        with self._lock:
            self._active += 1
            self.max_concurrent = max(self.max_concurrent, self._active)
        try:
            if self.delay:
                time.sleep(self.delay)
            value = self.returns.get(name)
            if isinstance(value, Exception):
                raise value
            if self.raises:
                raise self.raises
            return value
        finally:
            with self._lock:
                self._active -= 1

    def find_stop(self, *a: Any, **k: Any) -> Any:
        return self._do("find_stop", *a, **k)

    def find_nearby(self, *a: Any, **k: Any) -> Any:
        return self._do("find_nearby", *a, **k)

    def plan_trip(self, *a: Any, **k: Any) -> Any:
        return self._do("plan_trip", *a, **k)

    def get_departures(self, *a: Any, **k: Any) -> Any:
        return self._do("get_departures", *a, **k)

    def get_alerts(self, *a: Any, **k: Any) -> Any:
        return self._do("get_alerts", *a, **k)

    def vehicle_positions(self, *a: Any, **k: Any) -> Any:
        return self._do("vehicle_positions", *a, **k)

    def download_schedule(self, *a: Any, **k: Any) -> Any:
        return self._do("download_schedule", *a, **k)


def provider(hass, **returns: Any) -> tuple[TfnswProvider, StubClient]:
    stub = StubClient(**returns)
    return TfnswProvider(hass, "key", client=stub), stub  # type: ignore[arg-type]


async def test_plan_maps_fixture_leg(hass):
    p, _ = provider(hass, plan_trip=fixture_journeys())
    opt = (await p.async_plan("200812", "202210"))[0]
    leg = opt.legs[0]
    assert (leg.mode, leg.line, leg.line_id) == (Mode.BUS, "440", "nsw:74440")
    assert leg.realtime_trip_id == "2037329"
    assert leg.occupancy == "MANY_SEATS"
    assert leg.is_realtime
    assert leg.departure == datetime.fromisoformat("2026-12-09T06:36:18+11:00")


async def test_departures_map_cancel_and_platform(hass):
    p, _ = provider(hass, get_departures=fixture_events())
    deps = await p.async_departures("200812")
    assert [d.line for d in deps] == ["422", "428", "501"]
    assert deps[0].platform == "L"
    assert deps[0].realtime_trip_id == "2618621"
    assert deps[2].is_cancelled
    assert deps[2].estimated is None
    assert not deps[2].is_realtime


async def test_alerts_normalise_line_and_stop_ids(hass):
    p, _ = provider(hass, get_alerts=fixture_alerts())
    alerts = await p.async_alerts()
    stop_alert = next(a for a in alerts if a.alert_type == "stopInfo")
    assert {"nsw:26064", "nsw:26065"} <= stop_alert.line_ids  # fixture lists more
    assert {"G2251165", "10124923"} <= stop_alert.stop_ids
    assert stop_alert.title == "Empire Bay Dr, Kincumber permanent bus stop closures"


@pytest.mark.parametrize(
    ("raised", "expected"),
    [
        (APIError("x", status_code=401), ProviderAuthError),
        (APIError("x", status_code=403), ProviderAuthError),
        (RateLimitError("x", retry_after=7), ProviderRateLimitError),
        (NetworkError("x"), ProviderConnectionError),
        (APIError("x", status_code=500), ProviderError),
    ],
)
async def test_error_mapping(hass, raised, expected):
    p, _ = provider(hass, plan_trip=raised)
    with pytest.raises(expected) as exc:
        await p.async_plan("a", "b")
    assert type(exc.value) is expected
    if expected is ProviderRateLimitError:
        assert exc.value.retry_after == 7


async def test_calls_are_serialised(hass):
    p, stub = provider(hass, plan_trip=[])
    stub.delay = 0.05
    await asyncio.gather(*(p.async_plan("a", "b") for _ in range(3)))
    assert stub.max_concurrent == 1


async def test_capabilities_probe(hass):
    p, _ = provider(
        hass,
        vehicle_positions=APIError("x", status_code=403),
        download_schedule=ScheduleTooLargeError("big"),
    )
    check = await p.async_capabilities()
    assert Capability.VEHICLE_POSITIONS not in check.available
    assert Capability.ROUTE_SHAPES in check.available
    assert Capability.TRIP_PLANNER in check.available
    assert check.unknown == frozenset()


async def test_capabilities_all_products(hass):
    p, _ = provider(hass, vehicle_positions=[], download_schedule=None)
    check = await p.async_capabilities()
    assert {Capability.VEHICLE_POSITIONS, Capability.ROUTE_SHAPES} <= check.available
    assert check.unknown == frozenset()


async def test_capabilities_no_products(hass):
    denied = APIError("x", status_code=401)
    p, _ = provider(hass, vehicle_positions=denied, download_schedule=denied)
    check = await p.async_capabilities()
    assert Capability.ROUTE_SHAPES not in check.available
    assert Capability.ALERTS in check.available
    assert check.unknown == frozenset()


@pytest.mark.parametrize(
    "failure",
    [
        APIError("x", status_code=500),
        APIError("x", status_code=404),
        NetworkError("timeout"),
        RateLimitError("x", retry_after=7),
        OSError("disk"),
    ],
)
@pytest.mark.parametrize(
    ("method", "capability"),
    [
        ("vehicle_positions", Capability.VEHICLE_POSITIONS),
        ("download_schedule", Capability.ROUTE_SHAPES),
    ],
)
async def test_capability_probe_failure_is_unknown(hass, failure, method, capability):
    p, _ = provider(hass, **{"vehicle_positions": [], "download_schedule": None, method: failure})
    check = await p.async_capabilities()
    assert check.unknown == {capability}
    assert capability not in check.available
    other = ({Capability.VEHICLE_POSITIONS, Capability.ROUTE_SHAPES} - {capability}).pop()
    assert other in check.available


async def test_schedule_probe_path_unique_per_provider(hass):
    p1, stub1 = provider(hass, vehicle_positions=[], download_schedule=None)
    p2, stub2 = provider(hass, vehicle_positions=[], download_schedule=None)
    await p1.async_capabilities()
    await p2.async_capabilities()
    dest1 = stub1.calls["download_schedule"][0][1]
    dest2 = stub2.calls["download_schedule"][0][1]
    assert dest1 != dest2
    assert Path(dest1).name.startswith("transit_commute_probe_")


async def test_nearby_rounds_coordinates_and_filters(hass):
    locs = [
        Location.from_dict({"id": "1", "name": "A", "type": "stop", "coord": [-33.88, 151.2]}),
        Location.from_dict({"id": "2", "name": "B", "type": "platform"}),
        Location.from_dict({"id": "3", "name": "C", "type": "poi"}),
    ]
    p, stub = provider(hass, find_nearby=locs)
    places = await p.async_nearby_stops(-33.883456, 151.206789)
    assert stub.calls["find_nearby"][0][:2] == (-33.883, 151.207)
    assert [pl.id for pl in places] == ["1", "2"]
    assert places[0].latitude == -33.88


async def test_search_and_validate(hass):
    p, stub = provider(hass, find_stop=[])
    await p.async_validate()
    assert await p.async_search_stops("Cen") == []
    assert [c[0] for c in stub.calls["find_stop"]] == ["Central", "Cen"]


REF_422 = LineRef(Mode.BUS, "422", "nsw:2459")


def _csv(rows: list[list[str]]) -> str:
    out = io.StringIO()
    csv.writer(out, lineterminator="\n").writerows(rows)
    return out.getvalue()


def make_gtfs_zip(tmp_path: Path) -> Path:
    path = tmp_path / "gtfs.zip"
    with zipfile.ZipFile(path, "w") as zf:
        zf.writestr(
            "routes.txt",
            "\ufeff"
            + _csv(
                [
                    ["route_id", "route_short_name"],
                    ["R422a", "422"],
                    ["R422b", "422"],
                    ["R10", "10"],
                    ["RM", "M"],
                ]
            ),
        )
        zf.writestr(
            "trips.txt",
            _csv(
                [
                    ["route_id", "service_id", "trip_id", "shape_id"],
                    ["R422a", "s", "t1", "S1"],
                    ["R422b", "s", "t2", "S2"],
                    ["R10", "s", "t3", "S3"],
                    ["RM", "s", "t4", "S4"],
                ]
            ),
        )
        shape_rows = [["shape_id", "shape_pt_lat", "shape_pt_lon", "shape_pt_sequence"]]
        for i, sid in enumerate(("S1", "S2", "S3", "S4")):
            for n in range(3):
                shape_rows.append(
                    [sid, str(-33.9 + i * 0.01 + n * 0.001), str(151.2 + n * 0.001), str(n + 1)]
                )
        zf.writestr("shapes.txt", _csv(shape_rows))
        zf.writestr(
            "stops.txt",
            _csv(
                [
                    ["stop_id", "stop_name", "stop_lat", "stop_lon"],
                    ["A", "Alpha", "-33.9", "151.2"],
                    ["B", "Beta", "-33.901", "151.201"],
                    ["C", "Gamma", "-33.902", "151.202"],
                ]
            ),
        )
        st = [["trip_id", "stop_id", "stop_sequence", "arrival_time", "departure_time"]]
        for tid in ("t1", "t2", "t3", "t4"):
            for n, sid in enumerate("ABC"):
                st.append([tid, sid, str(n + 1), "08:00:00", "08:00:00"])
        zf.writestr("stop_times.txt", _csv(st))
    return path


async def test_read_outlines_matches_short_name(hass, tmp_path):
    p = TfnswProvider(hass, "k", client=MagicMock())
    out = await p.async_read_outlines(make_gtfs_zip(tmp_path), [REF_422])
    assert {o.route_id for o in out} == {"R422a", "R422b"}
    o = next(o for o in out if o.route_id == "R422a")
    assert o.line_ids == {"nsw:2459"} and o.trip_shapes == {"t1": "S1"}
    assert [s.id for s in o.shape_stops["S1"]] == ["A", "B", "C"]
    assert len(o.shapes["S1"]) == 3 and isinstance(o.shapes["S1"][0], tuple)


async def test_read_outlines_metro_reads_every_route(hass, tmp_path):
    p = TfnswProvider(hass, "k", client=MagicMock())
    ref = LineRef(Mode.METRO, "M1 Metro North West & Bankstown Line", "nsw:M1")
    out = await p.async_read_outlines(make_gtfs_zip(tmp_path), [ref])
    assert {o.route_id for o in out} == {"R422a", "R422b", "R10", "RM"}
    assert {o.line_ids for o in out} == {frozenset({"nsw:M1"})}


async def test_read_outlines_no_match_is_empty(hass, tmp_path):
    p = TfnswProvider(hass, "k", client=MagicMock())
    ref = LineRef(Mode.BUS, "999", "nsw:9")
    assert await p.async_read_outlines(make_gtfs_zip(tmp_path), [ref]) == []


async def test_read_outlines_bad_zip(hass, tmp_path):
    bad = tmp_path / "x.zip"
    bad.write_bytes(b"nope")
    with pytest.raises(ProviderError):
        await TfnswProvider(hass, "k", client=MagicMock()).async_read_outlines(bad, [REF_422])


async def test_read_outlines_missing_member(hass, tmp_path):
    path = tmp_path / "x.zip"
    with zipfile.ZipFile(path, "w") as zf:
        zf.writestr("other.txt", "x")
    with pytest.raises(ProviderError, match="Unreadable"):
        await TfnswProvider(hass, "k", client=MagicMock()).async_read_outlines(path, [REF_422])


async def test_fetch_bundle_too_large(hass, tmp_path):
    client = MagicMock()
    client.download_schedule.side_effect = ScheduleTooLargeError("big")
    with pytest.raises(ProviderTooLargeError):
        await TfnswProvider(hass, "k", client=client).async_fetch_bundle(
            "buses", tmp_path / "b.zip", version=None, max_bytes=10
        )


async def test_fetch_bundle_maps_other_errors(hass, tmp_path):
    client = MagicMock()
    client.download_schedule.side_effect = NetworkError("down")
    with pytest.raises(ProviderConnectionError):
        await TfnswProvider(hass, "k", client=client).async_fetch_bundle(
            "buses", tmp_path / "b.zip", version=None, max_bytes=10
        )


async def test_fetch_bundle_returns_version(hass, tmp_path):
    client = MagicMock()
    client.download_schedule.return_value = MagicMock(etag="e2", last_modified="Tue")
    got = await TfnswProvider(hass, "k", client=client).async_fetch_bundle(
        "buses", tmp_path / "b.zip", version=None, max_bytes=10
    )
    assert got == BundleVersion("e2", "Tue")


async def test_fetch_bundle_not_modified_passes_version(hass, tmp_path):
    client = MagicMock()
    client.download_schedule.return_value = None
    got = await TfnswProvider(hass, "k", client=client).async_fetch_bundle(
        "buses", tmp_path / "b.zip", version=BundleVersion("e1", "Mon"), max_bytes=10
    )
    assert got is None
    kwargs = client.download_schedule.call_args.kwargs
    assert {"etag": "e1", "last_modified": "Mon", "max_bytes": 10}.items() <= kwargs.items()


async def test_fetch_bundle_does_not_hold_lock(hass, tmp_path):
    release = threading.Event()
    started = threading.Event()

    def slow_download(*a, **k):
        started.set()
        release.wait(10)

    client = StubClient(plan_trip=[])
    client.download_schedule = slow_download  # type: ignore[method-assign]
    p = TfnswProvider(hass, "k", client=client)  # type: ignore[arg-type]
    task = hass.async_create_task(
        p.async_fetch_bundle("buses", tmp_path / "b.zip", version=None, max_bytes=10)
    )
    try:
        await hass.async_add_executor_job(started.wait, 5)
        assert await asyncio.wait_for(p.async_plan("a", "b"), 5) == []
    finally:
        release.set()
    await task


async def test_vehicles_maps_positions(hass):
    pos = VehiclePosition(
        vehicle_id="v1",
        trip_id="2618621",
        route_id="2459_422",
        latitude=-33.9,
        longitude=151.2,
        bearing=90.0,
        speed=5.0,
        timestamp=datetime.fromisoformat("2026-12-09T08:00:00+11:00"),
    )
    p, stub = provider(hass, vehicle_positions=[pos])
    (v,) = await p.async_vehicles("buses")
    assert (v.trip_id, v.route_id, v.latitude, v.longitude, v.bearing) == (
        "2618621",
        "2459_422",
        -33.9,
        151.2,
        90.0,
    )
    assert v.updated == pos.timestamp and v.has_fix
    assert stub.calls["vehicle_positions"] == [("buses",)]


@pytest.mark.parametrize(
    ("mode", "line", "feeds", "bundle"),
    [
        (Mode.BUS, "422", ("buses",), "buses"),
        (Mode.SCHOOL_BUS, "422", ("buses",), "buses"),
        (Mode.LIGHT_RAIL, "L1 Dulwich Hill Line", ("lightrail/innerwest",), "lightrail/innerwest"),
        (Mode.LIGHT_RAIL, "L1", ("lightrail/innerwest",), "lightrail/innerwest"),
        (
            Mode.LIGHT_RAIL,
            "L2 Randwick Line",
            ("lightrail/cbdandsoutheast",),
            "lightrail/cbdandsoutheast",
        ),
        (Mode.LIGHT_RAIL, "LX", ("lightrail/cbdandsoutheast",), "lightrail/cbdandsoutheast"),
        (Mode.LIGHT_RAIL, "L3", ("lightrail/cbdandsoutheast",), "lightrail/cbdandsoutheast"),
        (
            Mode.LIGHT_RAIL,
            "L4 Westmead & Carlingford Line",
            ("lightrail/parramatta",),
            "lightrail/parramatta",
        ),
        (Mode.LIGHT_RAIL, "NLR", ("lightrail/newcastle",), "lightrail/newcastle"),
        (Mode.TRAIN, "T1", ("sydneytrains",), "sydneytrains"),
        (
            Mode.TRAIN,
            "T4 Eastern Suburbs & Illawarra Line",
            ("sydneytrains",),
            "sydneytrains",
        ),
        (Mode.TRAIN, "Central Coast & Newcastle Line", ("sydneytrains",), "sydneytrains"),
        (Mode.TRAIN, "Blue Mountains Line", ("sydneytrains",), "sydneytrains"),
        (Mode.TRAIN, "Hunter Line", ("sydneytrains", "nswtrains"), "sydneytrains"),
        (Mode.TRAIN, "Southern Highlands Line", ("sydneytrains", "nswtrains"), "sydneytrains"),
        (Mode.TRAIN, "South Coast Line", ("sydneytrains", "nswtrains"), "sydneytrains"),
        (Mode.TRAIN, "31 Something", (), None),
        (
            Mode.METRO,
            "M1 Metro North West & Bankstown Line",
            ("metro",),
            "metro",
        ),
        (Mode.FERRY, "F1 Manly", ("ferries/sydneyferries",), "ferries/sydneyferries"),
        (Mode.COACH, "635", (), None),
        (Mode.COACH, "X", (), None),
        (Mode.OTHER, "L1", (), None),
    ],
)
def test_feed_and_bundle_table(hass, mode, line, feeds, bundle):
    p = TfnswProvider(hass, "k", client=MagicMock())
    ref = LineRef(mode, line, "nsw:1")
    assert p.vehicle_feeds(ref) == feeds
    assert p.schedule_bundle(ref) == bundle


async def test_read_outlines_missing_zip_path(hass, tmp_path):
    with pytest.raises(ProviderError, match="Unreadable"):
        await TfnswProvider(hass, "k", client=MagicMock()).async_read_outlines(
            tmp_path / "missing.zip", [REF_422]
        )


def _multi_line_zip(tmp_path: Path) -> Path:
    path = tmp_path / "multi.zip"
    names = {"RT4": "T4", "RHUN": "HUN", "RF1": "F1", "RL1": "l1", "RX": "X9"}
    with zipfile.ZipFile(path, "w") as zf:
        zf.writestr(
            "routes.txt",
            _csv([["route_id", "route_short_name"], *([r, n] for r, n in names.items())]),
        )
        zf.writestr(
            "trips.txt",
            _csv(
                [["route_id", "service_id", "trip_id", "shape_id"]]
                + [[r, "s", f"t{r}", f"S{r}"] for r in names]
            ),
        )
        shapes = [["shape_id", "shape_pt_lat", "shape_pt_lon", "shape_pt_sequence"]]
        shapes += [[f"S{r}", "-33.9", "151.2", "1"] for r in names]
        shapes += [[f"S{r}", "-33.91", "151.21", "2"] for r in names]
        zf.writestr("shapes.txt", _csv(shapes))
        zf.writestr(
            "stops.txt",
            _csv([["stop_id", "stop_name", "stop_lat", "stop_lon"], ["A", "A", "-33.9", "151.2"]]),
        )
        zf.writestr(
            "stop_times.txt",
            _csv([["trip_id", "stop_id", "stop_sequence"]] + [[f"t{r}", "A", "1"] for r in names]),
        )
    return path


@pytest.mark.parametrize(
    ("ref", "route"),
    [
        (LineRef(Mode.TRAIN, "T4 Eastern Suburbs & Illawarra Line", "nsw:T4"), "RT4"),
        (LineRef(Mode.TRAIN, "t4 eastern suburbs", "nsw:T4"), "RT4"),
        (LineRef(Mode.TRAIN, "Hunter Line", "nsw:HUN"), "RHUN"),
        (LineRef(Mode.FERRY, "F1 Manly", "nsw:F1"), "RF1"),
        (LineRef(Mode.LIGHT_RAIL, "L1 Dulwich Hill Line", "nsw:L1"), "RL1"),
    ],
)
async def test_read_outlines_short_name_per_mode(hass, tmp_path, ref, route):
    p = TfnswProvider(hass, "k", client=MagicMock())
    out = await p.async_read_outlines(_multi_line_zip(tmp_path), [ref])
    assert [o.route_id for o in out] == [route]
    assert out[0].line_ids == {ref.line_id}


async def test_read_outlines_route_keeps_every_matching_line(hass, tmp_path):
    p = TfnswProvider(hass, "k", client=MagicMock())
    variant = LineRef(Mode.BUS, "422", "nsw:9999")
    out = await p.async_read_outlines(make_gtfs_zip(tmp_path), [REF_422, variant])
    o = next(o for o in out if o.route_id == "R422a")
    assert o.line_ids == frozenset({"nsw:2459", "nsw:9999"})


async def test_search_labels_stop_modes(hass):
    locs = [
        Location.from_dict(
            {"id": "1", "name": "Town Hall Station", "type": "stop", "modes": [1, 2, 5, 5, 99]}
        ),
        Location.from_dict({"id": "2", "name": "Town Hall LR", "type": "stop", "modes": [4]}),
        Location.from_dict({"id": "3", "name": "Nowhere", "type": "stop"}),
    ]
    p, stub = provider(hass, find_stop=locs)
    places = await p.async_search_stops("Town H", limit=20)
    assert [pl.modes for pl in places] == [
        (Mode.TRAIN, Mode.METRO, Mode.BUS),
        (Mode.LIGHT_RAIL,),
        (),
    ]
    assert stub.calls["find_stop"][-1][0] == "Town H"
    # Modes are for picking only: they are not stored.
    assert "modes" not in places[0].to_dict()


async def test_nearby_reads_modes_from_mot_list(hass):
    locs = [
        Location.from_dict(
            {
                "id": "1",
                "name": "Circular Quay",
                "type": "stop",
                "properties": {"STOP_MOT_LIST": "9,1"},
            }
        )
    ]
    p, _ = provider(hass, find_nearby=locs)
    (place,) = await p.async_nearby_stops(-33.86, 151.21)
    assert place.modes == (Mode.FERRY, Mode.TRAIN)
