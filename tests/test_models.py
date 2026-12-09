"""Tests for the neutral models."""

from custom_components.transit_commute.models import LineRef, Mode, Place, Vehicle

from .helpers import T, make_alert, make_leg, make_option


def test_option_departure_skips_leading_walk():
    walk = make_leg(mode=Mode.WALK, line=None, line_id=None, dep=T(8, 0), arr=T(8, 4))
    bus = make_leg(dep=T(8, 5), arr=T(8, 30), dep_est=T(8, 7))
    opt = make_option(walk, bus)
    assert opt.departure == T(8, 7)
    assert opt.arrival == T(8, 30)
    assert opt.line_ids == {"nsw:74440"}
    assert opt.is_realtime
    assert opt.departure_is_realtime
    assert opt.start == T(8, 0)  # the walk leg's start
    assert not opt.is_cancelled


def test_option_start_without_walk_is_departure():
    opt = make_option(make_leg(dep=T(8, 5), dep_est=T(8, 6)))
    assert opt.start == T(8, 6) == opt.departure


def test_departure_is_realtime_uses_first_transit_leg():
    first = make_leg(dep=T(8, 5), arr=T(8, 15))
    second = make_leg(mode=Mode.TRAIN, dep=T(8, 20), dep_est=T(8, 21))
    opt = make_option(first, second)
    assert opt.is_realtime
    assert not opt.departure_is_realtime


def test_option_cancelled_transit_leg():
    assert make_option(make_leg(cancelled=True)).is_cancelled


def test_alert_active_between_open_end():
    a = make_alert(periods=((T(6, 0), None),))
    assert a.is_active_between(T(7, 0), T(9, 0))
    assert not make_alert(periods=((T(10, 0), T(11, 0)),)).is_active_between(T(7, 0), T(9, 0))
    assert make_alert(periods=()).is_active_between(T(7, 0), T(9, 0))


def test_place_round_trip():
    p = Place("200060", "Central", -33.88, 151.2)
    assert Place.from_dict(p.to_dict()) == p


def test_line_ref_of_walk_is_none():
    assert LineRef.of_leg(make_leg(mode=Mode.WALK)) is None


def test_line_ref_of_leg_and_round_trip():
    ref = LineRef.of_leg(make_leg(line="422", line_id="nsw:2459"))
    assert ref == LineRef(Mode.BUS, "422", "nsw:2459")
    assert LineRef.from_dict(ref.to_dict()) == ref


def test_line_ref_none_without_line_or_id():
    assert LineRef.of_leg(make_leg(line=None)) is None
    assert LineRef.of_leg(make_leg(line_id=None)) is None


def test_vehicle_without_fix():
    assert not Vehicle(None, None, 0.0, 0.0, None, None).has_fix
    assert Vehicle(None, None, -33.9, 151.2, None, None).has_fix
