"""Tests for the neutral models."""

from custom_components.transit_commute.models import Mode, Place

from .helpers import T, make_alert, make_leg, make_option


def test_option_departure_skips_leading_walk():
    walk = make_leg(mode=Mode.WALK, line=None, line_id=None, dep=T(8, 0), arr=T(8, 4))
    bus = make_leg(dep=T(8, 5), arr=T(8, 30), dep_est=T(8, 7))
    opt = make_option(walk, bus)
    assert opt.departure == T(8, 7)
    assert opt.arrival == T(8, 30)
    assert opt.line_ids == {"nsw:74440"}
    assert opt.is_realtime
    assert not opt.is_cancelled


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
