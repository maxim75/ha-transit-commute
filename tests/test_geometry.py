"""Tests for outline choice and stops-away geometry."""

from __future__ import annotations

from custom_components.transit_commute.geometry import (
    Outline,
    approximate_outline,
    origin_index,
    pick_outline,
    stops_away,
)
from custom_components.transit_commute.models import Place, RouteOutline, StopPoint

from .helpers import make_leg

LON = 151.0
LAT0 = -33.90
STEP = 0.0045  # ~500 m
NAMES = ("A", "B", "C", "D")
STOPS = tuple(StopPoint(n, f"Stop {n}", LAT0 + i * STEP, LON) for i, n in enumerate(NAMES))
ORIGIN = Place("C", "Stop C", STOPS[2].latitude, LON)


def lat_of(name: str) -> float:
    return STOPS[NAMES.index(name)].latitude


def between(a: str, b: str) -> tuple[float, float]:
    return (lat_of(a) + lat_of(b)) / 2, LON


def offset(name: str, metres: float) -> tuple[float, float]:
    return lat_of(name) + metres / 111_195, LON


def outline(route_id: str, stops: tuple[StopPoint, ...]) -> RouteOutline:
    pts = tuple((s.latitude, s.longitude) for s in stops)
    return RouteOutline(route_id, frozenset({"nsw:1"}), {"s": pts}, {"t1": "s"}, {"s": stops})


def test_stops_away_counts_stops_before_origin():
    assert stops_away(STOPS, ORIGIN, *between("A", "B")) == 1
    assert stops_away(STOPS, ORIGIN, *between("B", "C")) == 0


def test_stops_away_passed_is_none():
    assert stops_away(STOPS, ORIGIN, *between("C", "D")) is None


def test_stops_away_needs_two_stops_and_origin():
    assert stops_away(STOPS[:1], ORIGIN, *between("A", "B")) is None
    assert stops_away(STOPS, Place("zz", "far", 0.0, 0.0), *between("A", "B")) is None


def test_origin_index_by_id_wins():
    assert origin_index(STOPS, Place("B", "x", *offset("C", 10))) == 1


def test_origin_index_by_distance():
    assert origin_index(STOPS, Place("x", "near C", *offset("C", 100))) == 2
    assert origin_index(STOPS, Place("x", "far", *offset("C", 250))) is None
    assert origin_index(STOPS, Place("x", "no coords")) is None


def test_pick_outline_direction_aware():
    leg = make_leg(
        origin=Place("C", "C", STOPS[2].latitude, LON),
        destination=Place("D", "D", STOPS[3].latitude, LON),
    )
    reversed_ = outline("rev", tuple(reversed(STOPS)))
    forward = outline("fwd", STOPS)
    got = pick_outline(leg, None, [reversed_, forward])
    assert got is not None and got.stops == STOPS and not got.approximate
    assert pick_outline(leg, None, [reversed_]) is None


def test_pick_outline_by_trip():
    leg = make_leg()
    got = pick_outline(leg, (outline("r", STOPS), "s"), [])
    assert got == Outline(
        points=tuple((s.latitude, s.longitude) for s in STOPS), stops=STOPS, approximate=False
    )


def test_approximate_outline_needs_coordinates():
    assert approximate_outline(make_leg(origin=Place("1", "no coords"))) is None
    leg = make_leg(origin=Place("1", "o", 1.0, 2.0), destination=Place("2", "d", 1.5, 2.5))
    got = approximate_outline(leg)
    assert got is not None and got.approximate and len(got.points) == 2 and len(got.stops) == 2


def test_pick_outline_missing_shape_falls_back_to_spatial():
    leg = make_leg(
        origin=Place("C", "C", STOPS[2].latitude, LON),
        destination=Place("D", "D", STOPS[3].latitude, LON),
    )
    broken = RouteOutline("r", frozenset({"nsw:1"}), {}, {"t1": "gone"}, {})
    good = outline("fwd", STOPS)
    assert pick_outline(leg, (broken, "gone"), [good]).stops == STOPS
    assert pick_outline(leg, (broken, "gone"), []) is None
