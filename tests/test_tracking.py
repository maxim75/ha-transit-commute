"""Tests for the sticky trip and boarded rules."""

from __future__ import annotations

from dataclasses import replace
from datetime import timedelta

from homeassistant.core import State

from custom_components.transit_commute.models import Vehicle
from custom_components.transit_commute.tracking import (
    TrackedTrip,
    match_vehicles,
    observe,
    select_trip,
)

from .helpers import DEST, T, make_leg, make_option, snap


def leg(trip="t1", dep=None, arr=None, **kw):
    return replace(make_leg(dep=dep or T(8, 0), arr=arr or T(8, 30), **kw), realtime_trip_id=trip)


def snapshot_of(*legs, **kw):
    return snap(options=tuple(make_option(item) for item in legs), **kw)


def veh(updated, lat=-33.9, lon=151.0, trip="t1", route="r1"):
    return Vehicle(trip, route, lat, lon, None, updated)


def person(lat=-33.9, lon=151.0, acc=10, at=None):
    return State(
        "person.max",
        "not_home",
        {"latitude": lat, "longitude": lon, "gps_accuracy": acc},
        last_updated=at or T(8, 0),
    )


def test_select_trip_within_horizon():
    s = snapshot_of(leg(dep=T(8, 25)))
    assert select_trip(None, s, T(8, 0)).trip_id == "t1"
    assert select_trip(None, snapshot_of(leg(dep=T(8, 35))), T(8, 0)) is None


def test_select_trip_requirements():
    assert select_trip(None, None, T(8, 0)) is None
    assert select_trip(None, snapshot_of(leg(), active=False), T(8, 0)) is None
    assert select_trip(None, snapshot_of(leg(trip=None)), T(8, 0)) is None
    assert select_trip(None, snap(options=()), T(8, 0)) is None


def test_select_trip_follows_best_until_departure():
    prev = select_trip(None, snapshot_of(leg("t1")), T(7, 50))
    new = select_trip(prev, snapshot_of(leg("t2", dep=T(7, 58), arr=T(8, 20))), T(7, 51))
    assert new.trip_id == "t2" and not new.boarded
    same = select_trip(prev, snapshot_of(leg("t1", dep_est=T(8, 2))), T(7, 51))
    assert same.trip_id == "t1" and same.leg.departure == T(8, 2)
    assert select_trip(prev, None, T(7, 51)).trip_id == "t1"
    assert select_trip(prev, None, T(8, 4)) is None


def test_departed_trip_kept_for_grace():
    prev = select_trip(None, snapshot_of(leg("t1")), T(7, 50))
    nxt = snapshot_of(leg("t2", dep=T(8, 10), arr=T(8, 40)))
    assert select_trip(prev, nxt, T(8, 2)).trip_id == "t1"
    assert select_trip(prev, nxt, T(8, 4)).trip_id == "t2"


def test_boarded_kept_until_arrived_even_if_inactive():
    prev = replace(select_trip(None, snapshot_of(leg("t1")), T(7, 50)), boarded=True)
    inactive = snapshot_of(leg("t2"), active=False)
    assert select_trip(prev, inactive, T(8, 33)).trip_id == "t1"
    arrived = replace(prev, reached=True, arrived_at=T(8, 31))
    assert select_trip(arrived, inactive, T(8, 33)).trip_id == "t1"
    assert select_trip(arrived, inactive, T(8, 33) + timedelta(seconds=1)) is None


def ride():
    """A boarded trip arriving 08:20 at DEST (-33.90, 151.0)."""
    return TrackedTrip(leg=leg(arr=T(8, 20), destination=DEST), trip_id="t1", boarded=True)


def test_late_boarded_trip_outlives_frozen_arrival_until_it_passes_destination():
    trip = ride()
    nxt = snapshot_of(leg("t2", dep=T(8, 30), arr=T(8, 50)))
    # 4 min late: still short of the destination well after the frozen arrival.
    trip = observe(trip, veh(T(8, 23), lat=-33.85), person(), None, T(8, 23))
    assert not trip.reached and trip.arrived_at is None
    assert select_trip(trip, nxt, T(8, 23)).trip_id == "t1"
    trip = observe(trip, veh(T(8, 24), lat=-33.899), person(), None, T(8, 24))
    assert trip.reached and trip.arrived_at is None
    trip = observe(trip, veh(T(8, 25), lat=-33.92), person(), None, T(8, 25))
    assert trip.arrived_at == T(8, 25)
    assert select_trip(trip, nxt, T(8, 27)).trip_id == "t1"
    assert select_trip(trip, nxt, T(8, 27) + timedelta(seconds=1)).trip_id == "t2"


def test_vehicle_gone_after_reached_sets_arrived_at():
    trip = observe(ride(), veh(T(8, 19), lat=-33.9), person(), None, T(8, 19))
    assert trip.reached
    trip = observe(trip, None, person(), None, T(8, 21))
    assert trip.arrived_at == T(8, 21)
    # Arrival is recorded once.
    assert observe(trip, veh(T(8, 22), lat=-33.95), None, None, T(8, 22)).arrived_at == T(8, 21)


def test_vehicle_gone_before_reached_does_not_arrive():
    trip = observe(ride(), None, person(), None, T(8, 21))
    assert not trip.reached and trip.arrived_at is None


def test_unboarded_trip_never_reaches():
    trip = TrackedTrip(leg=leg(destination=DEST), trip_id="t1")
    trip = observe(trip, veh(T(7, 50), lat=-33.9), None, None, T(7, 50))
    assert not trip.reached


def test_boarded_hard_cap():
    trip = ride()
    nxt = snapshot_of(leg("t2", dep=T(9, 10), arr=T(9, 40)))
    assert select_trip(trip, nxt, T(9, 5)).trip_id == "t1"
    assert select_trip(trip, None, T(9, 5) + timedelta(seconds=1)) is None
    late_arrival = replace(trip, reached=True, arrived_at=T(9, 4))
    assert select_trip(late_arrival, None, T(9, 5) + timedelta(seconds=1)) is None


def test_stale_person_fix_before_departure_does_not_count():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    stale = person(at=T(7, 59))
    for t in (T(8, 1), T(8, 2), T(8, 3)):
        trip = observe(trip, veh(t), stale, None, t)
    assert trip.close_updates == 0 and not trip.boarded


def test_not_boarded_before_departure():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    for i in range(3):
        trip = observe(trip, veh(T(7, 50) + timedelta(seconds=20 * i)), person(), None, T(7, 55))
    assert not trip.boarded and trip.close_updates == 0


def test_boarded_after_two_new_readings():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    trip = observe(trip, veh(T(8, 1)), person(), None, T(8, 1))
    assert trip.close_updates == 1 and not trip.boarded
    trip = observe(trip, veh(T(8, 1)), person(), None, T(8, 1))
    assert trip.close_updates == 1 and not trip.boarded
    trip = observe(trip, veh(T(8, 2)), person(), None, T(8, 2))
    assert trip.boarded
    trip = observe(trip, veh(T(8, 3), lat=-34.5), person(), None, T(8, 3))
    assert trip.boarded and trip.close_updates == 0


def test_far_reading_resets_close_updates():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    trip = observe(trip, veh(T(8, 1)), person(), None, T(8, 1))
    trip = observe(trip, veh(T(8, 2), lat=-34.5), person(), None, T(8, 2))
    assert trip.close_updates == 0 and not trip.boarded


def test_not_boarded_without_good_gps():
    for p in (person(acc=150), State("person.max", "home"), None):
        trip = TrackedTrip(leg=leg(), trip_id="t1")
        for i in range(3):
            trip = observe(trip, veh(T(8, 1 + i)), p, None, T(8, 1 + i))
        assert not trip.boarded


def test_no_fix_vehicle_not_counted():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    trip = observe(trip, veh(T(8, 1), lat=0, lon=0), person(), None, T(8, 1))
    assert trip.last_reading is None and trip.close_updates == 0
    trip = observe(trip, None, person(), None, T(8, 1))
    assert trip.close_updates == 0


def test_approaching_latches():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    trip = observe(trip, None, None, 2, T(7, 55))
    assert trip.approaching
    trip = observe(trip, None, None, None, T(7, 56))
    assert trip.approaching
    assert not observe(TrackedTrip(leg=leg(), trip_id="t1"), None, None, 3, T(7, 55)).approaching


def test_observe_does_not_mutate():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    observe(trip, veh(T(8, 1)), person(), 1, T(8, 1))
    assert trip.close_updates == 0 and not trip.approaching


def test_match_vehicles_ignores_no_fix_and_lists_route_others():
    vs = [
        veh(T(8, 0), trip="t1", route="r1"),
        veh(T(8, 0), trip="t2", route="r1"),
        veh(T(8, 0), trip="t3", route="r2"),
        veh(T(8, 0), trip="t4", route="r1", lat=0, lon=0),
    ]
    match, others = match_vehicles("t1", vs)
    assert match.trip_id == "t1" and [v.trip_id for v in others] == ["t2"]
    assert match_vehicles("zz", vs) == (None, ())
    assert match_vehicles("t4", vs) == (None, ())


def test_match_vehicles_lists_route_before_own_vehicle_appears():
    vs = [
        veh(T(8, 0), trip="t2", route="r1"),
        veh(T(8, 0), trip="t3", route="r2"),
        veh(T(8, 0), trip="t5", route=None),
    ]
    match, others = match_vehicles("t1", vs, ("r1",))
    assert match is None and [v.trip_id for v in others] == ["t2"]
    # the matched vehicle's own route wins over the timetable's
    match, others = match_vehicles("t3", vs + [veh(T(8, 0), trip="t6", route="r2")], ("r1",))
    assert match.trip_id == "t3" and [v.trip_id for v in others] == ["t6"]


def test_dropped_trip_stays_until_expiry_then_later_takes_over():
    prev = select_trip(None, snapshot_of(leg("t1")), T(7, 50))
    only_t2 = snapshot_of(leg("t2", dep=T(8, 10), arr=T(8, 40)))
    for now in (T(7, 59) + timedelta(seconds=30), T(8, 0), T(8, 3)):
        assert select_trip(prev, only_t2, now).trip_id == "t1"
    assert select_trip(prev, only_t2, T(8, 3) + timedelta(seconds=1)).trip_id == "t2"
    trip = select_trip(prev, only_t2, T(8, 1))
    trip = observe(trip, veh(T(8, 1)), person(), None, T(8, 1))
    trip = observe(
        trip,
        veh(
            T(
                8,
                1,
            )
            + timedelta(seconds=20)
        ),
        person(),
        None,
        T(8, 1),
    )
    assert trip.boarded


def test_earlier_candidate_replaces_prev():
    prev = select_trip(None, snapshot_of(leg("t1", dep=T(8, 10), arr=T(8, 40))), T(7, 50))
    assert (
        select_trip(prev, snapshot_of(leg("t2", dep=T(8, 5), arr=T(8, 35))), T(7, 51)).trip_id
        == "t2"
    )


def test_same_id_refreshes_departed_leg_before_boarding():
    prev = select_trip(None, snapshot_of(leg("t1")), T(7, 50))
    s = snapshot_of(leg("t1", dep_est=T(8, 5)))
    near = person(lat=-33.9 + 55 / 111_195, at=T(8, 5))
    trip = select_trip(prev, s, T(8, 1))
    for sec in (0, 20):
        t = T(8, 1) + timedelta(seconds=sec)
        trip = select_trip(trip, s, t)
        trip = observe(trip, veh(t), near, None, t)
    assert not trip.boarded
    for t in (T(8, 5) + timedelta(seconds=1), T(8, 5) + timedelta(seconds=21)):
        trip = select_trip(trip, s, t)
        trip = observe(trip, veh(t), near, None, t)
    assert trip.boarded


def test_candidate_rejects_long_departed_leg():
    assert select_trip(None, snapshot_of(leg(dep=T(8, 0))), T(8, 4)) is None


def test_reading_before_departure_does_not_count_after_it():
    trip = TrackedTrip(leg=leg(), trip_id="t1")
    trip = observe(trip, veh(T(7, 59)), person(), None, T(8, 1))
    assert trip.close_updates == 0


def test_boarded_radius_boundary_inclusive(monkeypatch):
    from custom_components.transit_commute import tracking
    from custom_components.transit_commute.position import distance_m

    lat = -33.9 + 0.0013
    d = distance_m(-33.9, 151.0, lat, 151.0)
    base = TrackedTrip(leg=leg(), trip_id="t1")
    monkeypatch.setattr(tracking, "BOARDED_RADIUS_M", d)
    assert observe(base, veh(T(8, 1), lat=lat), person(), None, T(8, 1)).close_updates == 1
    monkeypatch.setattr(tracking, "BOARDED_RADIUS_M", d - 0.01)
    assert observe(base, veh(T(8, 1), lat=lat), person(), None, T(8, 1)).close_updates == 0


def test_inactive_snapshot_ends_unboarded_trip_before_departure():
    prev = select_trip(None, snapshot_of(leg("t1")), T(7, 50))
    inactive = snapshot_of(leg("t1"), active=False)
    assert select_trip(prev, inactive, T(7, 59)) is None
    assert select_trip(prev, inactive, T(8, 1)).trip_id == "t1"


def test_new_trip_resets_and_same_id_keeps_state():
    prev = replace(
        select_trip(None, snapshot_of(leg("t1", dep=T(8, 10), arr=T(8, 40))), T(7, 50)),
        boarded=True,
        approaching=True,
        close_updates=2,
    )
    same = select_trip(prev, snapshot_of(leg("t1", dep=T(8, 10), dep_est=T(8, 11))), T(8, 12))
    assert same.boarded and same.approaching and same.close_updates == 2
    new = select_trip(
        replace(prev, boarded=False),
        snapshot_of(leg("t2", dep=T(8, 5), arr=T(8, 35))),
        T(7, 51),
    )
    assert new.trip_id == "t2" and not new.approaching and new.close_updates == 0


def test_match_vehicles_caps_others():
    vs = [veh(T(8, 0), trip="t0")] + [veh(T(8, 0), trip=f"x{i}") for i in range(30)]
    _, others = match_vehicles("t0", vs)
    assert len(others) == 20
