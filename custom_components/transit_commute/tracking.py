"""Which trip to follow, and whether the person has boarded it (pure)."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, replace
from datetime import datetime
from typing import TYPE_CHECKING

from homeassistant.core import State

from .const import (
    APPROACHING_STOPS,
    ARRIVED_GRACE,
    BOARDED_MAX_OVERRUN,
    BOARDED_RADIUS_M,
    BOARDED_UPDATES,
    DEPARTED_GRACE,
    MAX_ROUTE_VEHICLES,
    ROUTE_MATCH_RADIUS_M,
    TRACKING_HORIZON,
)
from .geometry import Outline
from .models import Leg, Vehicle
from .position import distance_m, gps_position

if TYPE_CHECKING:
    from .coordinator import JourneySnapshot


@dataclass(frozen=True, slots=True)
class TrackedTrip:
    """The trip being followed and its sticky state."""

    leg: Leg
    trip_id: str
    boarded: bool = False
    close_updates: int = 0
    last_reading: datetime | None = None
    approaching: bool = False
    # A boarded trip ends on arrival seen from the vehicle: it came within
    # ROUTE_MATCH_RADIUS_M of the destination (reached), then moved away or
    # left the feed (arrived_at).
    reached: bool = False
    arrived_at: datetime | None = None


@dataclass(frozen=True, slots=True)
class Tracking:
    """What the coordinator publishes for a tracked trip."""

    trip_id: str
    leg: Leg
    vehicle: Vehicle | None
    others: tuple[Vehicle, ...]
    outline: Outline | None
    stops_away: int | None
    approaching: bool
    boarded: bool


def _candidate(snapshot: JourneySnapshot | None, now: datetime) -> Leg | None:
    if snapshot is None or not snapshot.active or not snapshot.options:
        return None
    legs = snapshot.options[0].transit_legs
    if not legs:
        return None
    leg = legs[0]
    departure = leg.departure
    if not leg.realtime_trip_id or departure is None:
        return None
    if departure - now > TRACKING_HORIZON or departure + DEPARTED_GRACE < now:
        return None
    return leg


def _ride_over(trip: TrackedTrip, now: datetime) -> bool:
    """Whether a boarded trip has ended: arrived and past the grace, or past the hard cap."""
    if trip.arrived_at is not None and now > trip.arrived_at + ARRIVED_GRACE:
        return True
    end = trip.leg.arrival or trip.leg.departure
    return end is not None and now > end + BOARDED_MAX_OVERRUN


def select_trip(
    prev: TrackedTrip | None, snapshot: JourneySnapshot | None, now: datetime
) -> TrackedTrip | None:
    """Return the trip to track now, sticky across departure and boarding."""
    leg = _candidate(snapshot, now)
    if prev is not None:
        if leg is not None and leg.realtime_trip_id == prev.trip_id:
            return replace(prev, leg=leg)
        if prev.boarded:
            # The planner stops listing a departed trip, so its arrival time
            # is frozen: end on arrival seen from the vehicle instead.
            if not _ride_over(prev, now):
                return prev
        else:
            dep = prev.leg.departure
            ended = now < dep and not snapshot.active if dep and snapshot else False
            if dep is not None and now <= dep + DEPARTED_GRACE and not ended:
                earlier = leg is not None and leg.departure is not None and leg.departure < dep
                if not earlier:
                    return prev
    if leg is None:
        return None
    trip_id = leg.realtime_trip_id
    assert trip_id is not None
    return TrackedTrip(leg=leg, trip_id=trip_id)


def observe(
    trip: TrackedTrip,
    vehicle: Vehicle | None,
    person: State | None,
    stops_away: int | None,
    now: datetime,
) -> TrackedTrip:
    """Fold one vehicle reading into the trip's approaching, boarded and arrival state."""
    approaching = trip.approaching or (stops_away is not None and stops_away <= APPROACHING_STOPS)
    if (
        vehicle is None
        or not vehicle.has_fix
        or vehicle.updated is None
        or vehicle.updated == trip.last_reading
    ):
        return _arrival(replace(trip, approaching=approaching), vehicle, now)
    here = gps_position(person)
    departure = trip.leg.departure
    close = (
        departure is not None
        and person is not None
        and person.last_updated >= departure
        and (vehicle.updated or now) >= departure
        and here is not None
        and distance_m(here[0], here[1], vehicle.latitude, vehicle.longitude) <= BOARDED_RADIUS_M
    )
    close_updates = trip.close_updates + 1 if close else 0
    trip = replace(
        trip,
        approaching=approaching,
        last_reading=vehicle.updated,
        close_updates=close_updates,
        boarded=trip.boarded or close_updates >= BOARDED_UPDATES,
    )
    return _arrival(trip, vehicle, now)


def _arrival(trip: TrackedTrip, vehicle: Vehicle | None, now: datetime) -> TrackedTrip:
    """Record a boarded trip reaching its destination, then leaving it."""
    if not trip.boarded or trip.arrived_at is not None:
        return trip
    if vehicle is None:
        # The vehicle left the feed: after the destination, that is arrival.
        return replace(trip, arrived_at=now) if trip.reached else trip
    dest = trip.leg.destination
    if not vehicle.has_fix or dest.latitude is None or dest.longitude is None:
        return trip
    away = distance_m(vehicle.latitude, vehicle.longitude, dest.latitude, dest.longitude)
    if away <= ROUTE_MATCH_RADIUS_M:
        return trip if trip.reached else replace(trip, reached=True)
    if trip.reached:
        return replace(trip, arrived_at=vehicle.updated or now)
    return trip


def match_vehicles(
    trip_id: str, vehicles: Iterable[Vehicle], route_ids: Iterable[str] = ()
) -> tuple[Vehicle | None, tuple[Vehicle, ...]]:
    """Return the trip's vehicle and other vehicles on its route.

    The route is the matched vehicle's; before the trip's vehicle shows up in
    the feed, `route_ids` (from the timetable) stand in so buses already on
    the route are still listed.
    """
    fixed = [v for v in vehicles if v.has_fix]
    match = next((v for v in fixed if v.trip_id == trip_id), None)
    if match is not None:
        routes = {match.route_id} if match.route_id is not None else set()
    else:
        routes = set(route_ids)
    others = tuple(
        v for v in fixed if v is not match and v.route_id is not None and v.route_id in routes
    )[:MAX_ROUTE_VEHICLES]
    return match, others
