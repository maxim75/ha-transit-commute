"""Tests for the planning rules."""

from __future__ import annotations

from datetime import timedelta

import pytest

from custom_components.transit_commute.models import Mode
from custom_components.transit_commute.planning import (
    Status,
    arrival_delay_minutes,
    catchable_options,
    has_connection_risk,
    journey_status,
    leave_by,
)

from .helpers import T, bus, make_leg, make_option

NOW = T(8, 0)


def test_catchable_filters_time_lines_and_caps():
    opts = [
        bus(T(8, 4), T(8, 30)),
        bus(T(8, 6), T(8, 32)),
        bus(T(8, 10), T(8, 36), line_id="nsw:99999"),
        bus(T(8, 12), T(8, 38)),
        bus(T(8, 15), T(8, 41)),
        bus(T(8, 20), T(8, 46)),
    ]
    kept, cancelled_ahead = catchable_options(
        opts, now=NOW, walk_minutes=5, allowed_lines=frozenset({"nsw:74440"})
    )
    assert [o.departure for o in kept] == [T(8, 6), T(8, 12), T(8, 15)]
    assert not cancelled_ahead


def test_empty_allowed_lines_means_all():
    opts = [bus(T(8, 10), T(8, 36), line_id="nsw:99999")]
    kept, _ = catchable_options(opts, now=NOW, walk_minutes=5, allowed_lines=frozenset())
    assert len(kept) == 1


def test_sorted_by_departure():
    opts = [bus(T(8, 15), T(8, 41)), bus(T(8, 8), T(8, 30))]
    kept, _ = catchable_options(opts, now=NOW, walk_minutes=5, allowed_lines=frozenset())
    assert [o.departure for o in kept] == [T(8, 8), T(8, 15)]


def test_cancelled_option_sets_cancelled_ahead():
    kept, ahead = catchable_options(
        [bus(T(8, 6), T(8, 30), cancelled=True), bus(T(8, 16), T(8, 40))],
        now=NOW,
        walk_minutes=5,
        allowed_lines=frozenset(),
    )
    assert [o.departure for o in kept] == [T(8, 16)]
    assert ahead


def test_cancelled_after_first_kept_is_not_ahead():
    kept, ahead = catchable_options(
        [bus(T(8, 16), T(8, 40)), bus(T(8, 20), T(8, 44), cancelled=True)],
        now=NOW,
        walk_minutes=5,
        allowed_lines=frozenset(),
    )
    assert len(kept) == 1
    assert not ahead


def test_cancelled_with_nothing_kept_is_ahead():
    kept, ahead = catchable_options(
        [bus(T(8, 10), T(8, 40), cancelled=True)],
        now=NOW,
        walk_minutes=5,
        allowed_lines=frozenset(),
    )
    assert kept == ()
    assert ahead


def test_cancelled_too_soon_or_wrong_line_is_ignored():
    _, ahead = catchable_options(
        [
            bus(T(8, 2), T(8, 30), cancelled=True),
            bus(T(8, 10), T(8, 30), cancelled=True, line_id="nsw:99999"),
        ],
        now=NOW,
        walk_minutes=5,
        allowed_lines=frozenset({"nsw:74440"}),
    )
    assert not ahead


def test_walk_only_option_dropped():
    walk = make_option(
        make_leg(mode=Mode.WALK, line=None, line_id=None, dep=T(8, 10), arr=T(8, 20))
    )
    kept, ahead = catchable_options([walk], now=NOW, walk_minutes=5, allowed_lines=frozenset())
    assert kept == ()
    assert not ahead


def test_leave_by():
    assert leave_by(bus(T(8, 10), T(8, 30), dep_est=T(8, 12)), 5) == T(8, 7)


def _walk_then_bus(walk_start, bus_dep):
    walk = make_leg(mode=Mode.WALK, line=None, line_id=None, dep=walk_start, arr=bus_dep)
    return make_option(walk, make_leg(dep=bus_dep, arr=T(8, 40)))


def test_leave_by_includes_leading_walk_leg():
    option = _walk_then_bus(T(8, 16), T(8, 20))
    assert leave_by(option, 5) == T(8, 11)


def test_catchable_counts_leading_walk_leg():
    # Bus at 8:20 after a 4-minute walk from 8:16: leave by 8:11 with 5 min to the stop.
    option = _walk_then_bus(T(8, 16), T(8, 20))
    kept, _ = catchable_options([option], now=T(8, 12), walk_minutes=5, allowed_lines=frozenset())
    assert kept == ()
    kept, _ = catchable_options([option], now=T(8, 11), walk_minutes=5, allowed_lines=frozenset())
    assert kept == (option,)


def test_leave_by_walk_only_is_none():
    walk = make_option(make_leg(mode=Mode.WALK, line=None, line_id=None))
    assert leave_by(walk, 5) is None


@pytest.mark.parametrize(("arr_est", "expected"), [(T(8, 34), 4), (None, None), (T(8, 28), 0)])
def test_arrival_delay(arr_est, expected):
    assert arrival_delay_minutes(bus(T(8, 0), T(8, 30), arr_est=arr_est)) == expected


def test_arrival_delay_rounds_half_up():
    est = T(8, 30) + timedelta(seconds=90)
    assert arrival_delay_minutes(bus(T(8, 0), T(8, 30), arr_est=est)) == 2


def test_arrival_delay_walk_only_is_none():
    walk = make_option(make_leg(mode=Mode.WALK, line=None, line_id=None))
    assert arrival_delay_minutes(walk) is None


def _transfer(gap, **second_kwargs):
    first = make_leg(dep=T(8, 0), arr=T(8, 20), **second_kwargs)
    walk = make_leg(mode=Mode.WALK, line=None, line_id=None, dep=T(8, 20), arr=T(8, 21))
    second = make_leg(
        mode=Mode.TRAIN,
        line="T1",
        line_id="nsw:020T1",
        dep=T(8, 20) + timedelta(minutes=gap),
        arr=T(8, 50),
    )
    return make_option(first, walk, second)


@pytest.mark.parametrize(("gap", "risk"), [(2, True), (3, False)])
def test_connection_risk(gap, risk):
    assert has_connection_risk(_transfer(gap), 3) is risk


def test_connection_risk_uses_estimates():
    option = _transfer(6, arr_est=T(8, 25))
    assert has_connection_risk(option, 3) is True


def test_no_connection_risk_single_leg():
    assert has_connection_risk(bus(T(8, 0), T(8, 30)), 3) is False


def _opt(realtime):
    return bus(T(8, 10), T(8, 30), dep_est=T(8, 10) if realtime else None)


def _live_later_leg():
    """The first transit leg is timetabled; only the second has live data."""
    return make_option(
        make_leg(dep=T(8, 10), arr=T(8, 20)),
        make_leg(mode=Mode.TRAIN, line_id="nsw:020T1", dep=T(8, 25), dep_est=T(8, 26)),
    )


@pytest.mark.parametrize(
    ("kwargs", "status"),
    [
        ({"active": False, "options": [_opt(True)]}, Status.INACTIVE),
        ({"active": False, "options": []}, Status.INACTIVE),
        ({"options": []}, Status.NO_SERVICE),
        ({"options": [], "cancelled_ahead": True}, Status.CANCELLED),
        ({"cancelled_ahead": True}, Status.CANCELLED),
        ({"cancelled_ahead": True, "disrupted": True}, Status.CANCELLED),
        ({"disrupted": True}, Status.DISRUPTED),
        ({"disrupted": True, "delay_minutes": 5}, Status.DISRUPTED),
        ({"delay_minutes": 3}, Status.LATE),
        ({"delay_minutes": 2}, Status.ON_TIME),
        ({"delay_minutes": 5, "options": [_opt(False)]}, Status.LATE),
        ({"options": [_opt(False)]}, Status.SCHEDULED_ONLY),
        ({"options": [_live_later_leg()]}, Status.SCHEDULED_ONLY),
        ({}, Status.ON_TIME),
    ],
)
def test_status_precedence(kwargs, status):
    args = {
        "active": True,
        "options": [_opt(True)],
        "cancelled_ahead": False,
        "delay_minutes": None,
        "disrupted": False,
    }
    args.update(kwargs)
    assert journey_status(**args) is status
