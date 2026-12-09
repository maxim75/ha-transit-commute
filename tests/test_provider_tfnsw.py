"""Tests for the TfNSW provider, using a stub library client."""

from __future__ import annotations

import asyncio
import json
import threading
import time
from datetime import datetime
from pathlib import Path
from typing import Any

import pytest
from tfnsw_trip_planner.exceptions import (
    APIError,
    NetworkError,
    RateLimitError,
    ScheduleTooLargeError,
)
from tfnsw_trip_planner.models import Journey, Location, ServiceAlert, StopEvent

from custom_components.transit_commute.models import Capability, Mode
from custom_components.transit_commute.providers import (
    ProviderAuthError,
    ProviderConnectionError,
    ProviderError,
    ProviderRateLimitError,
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
