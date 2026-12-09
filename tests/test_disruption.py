"""Tests for the disruption rule and impact."""

from __future__ import annotations

import pytest

from custom_components.transit_commute.disruption import (
    impact_minutes,
    is_facility,
    journey_keys,
    split_alerts,
    touches,
)
from custom_components.transit_commute.models import Mode

from .helpers import T, bus, make_alert, make_leg, make_option, make_place

LINES, STOPS = frozenset({"nsw:74440"}), frozenset({"200812", "202210", "200017"})
W = {"window_start": T(7, 0), "window_end": T(9, 30)}


def test_line_alert_counts() -> None:
    counting, info = split_alerts(
        [make_alert(line_ids={"nsw:74440"})], line_ids=LINES, stop_ids=STOPS, **W
    )
    assert len(counting) == 1
    assert info == ()


def test_stop_alert_counts_via_stop_id() -> None:
    counting, info = split_alerts(
        [make_alert(stop_ids={"200017"})], line_ids=LINES, stop_ids=STOPS, **W
    )
    assert len(counting) == 1
    assert info == ()


def test_unrelated_alert_dropped() -> None:
    a = make_alert(line_ids={"nsw:other"}, stop_ids={"999"})
    assert split_alerts([a], line_ids=LINES, stop_ids=STOPS, **W) == ((), ())
    assert not touches(a, LINES, STOPS)


def test_facility_alert_is_info() -> None:
    a = make_alert(title="Lifts unavailable at Central", stop_ids={"200812"})
    assert split_alerts([a], line_ids=LINES, stop_ids=STOPS, **W) == ((), (a,))


def test_facility_by_announcement_type() -> None:
    assert is_facility(make_alert(announcement_type="Facility"))
    assert is_facility(make_alert(announcement_type="liftOutage"))
    assert not is_facility(make_alert())


def test_low_priority_is_info() -> None:
    a = make_alert(priority="low", line_ids={"nsw:74440"})
    assert split_alerts([a], line_ids=LINES, stop_ids=STOPS, **W) == ((), (a,))


def test_outside_todays_window_is_info() -> None:
    a = make_alert(line_ids={"nsw:74440"}, periods=((T(22, 0), T(23, 0)),))
    assert split_alerts([a], line_ids=LINES, stop_ids=STOPS, **W) == ((), (a,))


def test_input_order_kept() -> None:
    a1 = make_alert(id="1", line_ids={"nsw:74440"})
    a2 = make_alert(id="2", line_ids={"nsw:74440"})
    counting, _ = split_alerts([a1, a2], line_ids=LINES, stop_ids=STOPS, **W)
    assert counting == (a1, a2)


def test_journey_keys_include_interchange() -> None:
    opt = make_option(
        make_leg(origin=make_place("200017"), destination=make_place("2000335")),
        make_leg(
            mode=Mode.TRAIN,
            line_id="nsw:020T1",
            origin=make_place("2000336"),
            destination=make_place("2150412"),
        ),
    )
    lines, stops = journey_keys(
        allowed_lines=frozenset(),
        journey_lines=frozenset(),
        origin_id="200812",
        destination_id="215010",
        options=[opt],
    )
    assert lines == {"nsw:74440", "nsw:020T1"}
    assert {"200812", "215010", "2000335", "2000336"} <= stops


def test_journey_keys_allowed_lines_win() -> None:
    lines, _ = journey_keys(
        allowed_lines=frozenset({"nsw:1"}),
        journey_lines=frozenset({"nsw:1", "nsw:2"}),
        origin_id="a",
        destination_id="b",
        options=[bus(T(8, 0), T(8, 30))],
    )
    assert lines == {"nsw:1"}


@pytest.mark.parametrize("options", [[], [bus(T(8, 0), T(8, 30), line_id="nsw:99")]])
def test_journey_keys_use_journey_lines_not_options(options) -> None:
    lines, _ = journey_keys(
        allowed_lines=frozenset(),
        journey_lines=frozenset({"nsw:74440"}),
        origin_id="a",
        destination_id="b",
        options=options,
    )
    assert lines == {"nsw:74440"}


@pytest.mark.parametrize(
    ("best", "usual", "expected"),
    [(T(8, 40), T(8, 30), 10), (T(8, 25), T(8, 30), 0), (T(8, 40), None, None)],
)
def test_impact_minutes(best, usual, expected) -> None:
    b = bus(T(8, 0), best)
    u = bus(T(8, 0), usual) if usual else None
    assert impact_minutes(b, u) == expected


def test_impact_minutes_none_best() -> None:
    assert impact_minutes(None, bus(T(8, 0), T(8, 30))) is None
