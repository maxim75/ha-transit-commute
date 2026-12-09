"""The person's position and the walk to the stop."""

from __future__ import annotations

from math import asin, ceil, cos, isfinite, radians, sin, sqrt
from typing import Literal

from homeassistant.core import State

from .const import (
    GPS_ACCURACY_MAX_M,
    LOCATION_WALK_MAX_M,
    WALK_DETOUR,
    WALK_SPEED_M_PER_MIN,
)
from .models import Place

EARTH_RADIUS_M = 6_371_008.8


def distance_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return the haversine distance in metres."""
    p1, p2 = radians(lat1), radians(lat2)
    a = sin((p2 - p1) / 2) ** 2 + cos(p1) * cos(p2) * sin(radians(lon2 - lon1) / 2) ** 2
    return 2 * EARTH_RADIUS_M * asin(sqrt(a))


def walk_minutes_from_distance(distance: float) -> int:
    """Return whole minutes to walk a straight-line distance, allowing for detours."""
    return ceil(distance * WALK_DETOUR / WALK_SPEED_M_PER_MIN)


def in_zone(person: State | None, zone: State | None) -> bool:
    """Return True if the person is in the zone."""
    if person is None or zone is None:
        return False
    if zone.entity_id == "zone.home":
        return person.state == "home"
    return person.state == zone.name


def gps_position(person: State | None) -> tuple[float, float] | None:
    """Return the person's (latitude, longitude) if the fix is valid and accurate."""
    if person is None:
        return None
    attrs = person.attributes
    try:
        lat = float(attrs["latitude"])
        lon = float(attrs["longitude"])
        acc = float(attrs["gps_accuracy"])
    except KeyError, TypeError, ValueError:
        return None
    if not (isfinite(lat) and isfinite(lon) and isfinite(acc)):
        return None
    if abs(lat) > 90 or abs(lon) > 180 or acc >= GPS_ACCURACY_MAX_M:
        return None
    return lat, lon


def resolve_walk(
    person: State | None,
    start_zone: State | None,
    origin: Place,
    configured: int,
) -> tuple[int, Literal["configured", "location"]]:
    """Return the walk time and where it came from."""
    fallback = (configured, "configured")
    if person is None or in_zone(person, start_zone):
        return fallback
    here = gps_position(person)
    if here is None:
        return fallback
    lat, lon = here
    if origin.latitude is None or origin.longitude is None:
        return fallback
    distance = distance_m(lat, lon, origin.latitude, origin.longitude)
    if distance > LOCATION_WALK_MAX_M:
        return fallback
    return walk_minutes_from_distance(distance), "location"


def suppressed_by_zone(
    person: State | None, own_zone: State | None, partner_zone: State | None
) -> bool:
    """Return True when the person is in the partner's zone and not in our own."""
    return in_zone(person, partner_zone) and not in_zone(person, own_zone)
