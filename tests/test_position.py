"""Tests for person position and walk time."""

import pytest
from homeassistant.core import State

from custom_components.transit_commute.models import Place
from custom_components.transit_commute.position import (
    distance_m,
    in_zone,
    resolve_walk,
    suppressed_by_zone,
    walk_minutes_from_distance,
)

ORIGIN = Place("200060", "Central", -33.8832, 151.2070)


def person_at(distance: float, acc: float) -> State:
    return State(
        "person.max",
        "not_home",
        {
            "latitude": ORIGIN.latitude + distance / 111_195,
            "longitude": ORIGIN.longitude,
            "gps_accuracy": acc,
        },
    )


def home_zone() -> State:
    return State("zone.home", "1", {"friendly_name": "Home"})


def work_zone() -> State:
    return State("zone.work", "0", {"friendly_name": "Work"})


def person_home() -> State:
    return State(
        "person.max",
        "home",
        {"latitude": ORIGIN.latitude, "longitude": ORIGIN.longitude, "gps_accuracy": 5},
    )


def person_without_gps(state: str) -> State:
    return State("person.max", state)


def test_distance_m():
    assert distance_m(0, 0, 0, 0) == 0
    assert distance_m(-33.0, 151.0, -33.0 + 1 / 111_195 * 1000, 151.0) == pytest.approx(
        1000, rel=0.01
    )


def test_walk_minutes_from_distance():
    assert walk_minutes_from_distance(800) == 13
    assert walk_minutes_from_distance(801) == 14


def test_resolve_walk_from_location():
    assert resolve_walk(person_at(400, acc=50), home_zone(), ORIGIN, 5) == (7, "location")


@pytest.mark.parametrize(
    "person",
    [
        None,
        person_at(400, acc=150),
        person_at(3500, acc=10),
        person_without_gps("not_home"),
        person_home(),
        State(
            "person.max",
            "not_home",
            {"latitude": -33.88, "longitude": 151.2, "gps_accuracy": "unknown"},
        ),
        State(
            "person.max", "not_home", {"latitude": "abc", "longitude": 151.2, "gps_accuracy": 10}
        ),
        State(
            "person.max",
            "not_home",
            {"latitude": float("nan"), "longitude": 151.2, "gps_accuracy": 10},
        ),
        State("person.max", "not_home", {"latitude": 95, "longitude": 151.2, "gps_accuracy": 10}),
        person_at(400, acc=100),
    ],
)
def test_resolve_walk_fallbacks(person):
    assert resolve_walk(person, home_zone(), ORIGIN, 5) == (5, "configured")


def test_resolve_walk_origin_without_coords():
    assert resolve_walk(person_at(400, 50), home_zone(), Place("x", "X"), 5) == (5, "configured")


def test_in_zone_named_zone():
    assert in_zone(State("person.max", "Work"), State("zone.work", "0", {"friendly_name": "Work"}))
    assert not in_zone(None, work_zone())
    assert not in_zone(State("person.max", "Work"), None)


def test_suppressed_by_zone():
    at_work = State("person.max", "Work")
    assert suppressed_by_zone(at_work, home_zone(), work_zone())
    assert not suppressed_by_zone(at_work, work_zone(), home_zone())
    assert not suppressed_by_zone(State("person.max", "not_home"), home_zone(), work_zone())


def test_resolve_walk_accuracy_boundary():
    assert resolve_walk(person_at(400, acc=99), home_zone(), ORIGIN, 5) == (7, "location")
