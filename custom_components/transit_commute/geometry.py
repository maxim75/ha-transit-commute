"""Route outline choice and stops-away geometry (pure)."""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from math import cos, radians

from .const import ORIGIN_MATCH_M, ROUTE_MATCH_RADIUS_M
from .models import Leg, Place, RouteOutline, StopPoint
from .position import distance_m


@dataclass(frozen=True, slots=True)
class Outline:
    """A drawable route: its points and stops."""

    points: tuple[tuple[float, float], ...]
    stops: tuple[StopPoint, ...]
    approximate: bool


def approximate_outline(leg: Leg) -> Outline | None:
    """Return a two-point outline from origin to destination, if both have coordinates."""
    o, d = leg.origin, leg.destination
    if o.latitude is None or o.longitude is None or d.latitude is None or d.longitude is None:
        return None
    return Outline(
        points=((o.latitude, o.longitude), (d.latitude, d.longitude)),
        stops=(
            StopPoint(o.id, o.name, o.latitude, o.longitude),
            StopPoint(d.id, d.name, d.latitude, d.longitude),
        ),
        approximate=True,
    )


def _near(stop: StopPoint, place: Place, radius: float) -> bool:
    if place.latitude is None or place.longitude is None:
        return False
    return distance_m(stop.latitude, stop.longitude, place.latitude, place.longitude) <= radius


def pick_outline(
    leg: Leg,
    by_trip: tuple[RouteOutline, str] | None,
    candidates: Iterable[RouteOutline],
) -> Outline | None:
    """Choose the outline for a leg: its own trip's shape, else a direction-aware match."""
    if by_trip is not None and by_trip[1] in by_trip[0].shapes:
        outline, shape_id = by_trip
        return Outline(
            points=tuple(outline.shapes[shape_id]),
            stops=tuple(outline.shape_stops.get(shape_id, ())),
            approximate=False,
        )
    for outline in candidates:
        for shape_id, points in outline.shapes.items():
            stops = tuple(outline.shape_stops.get(shape_id, ()))
            for i, stop in enumerate(stops):
                if _near(stop, leg.origin, ROUTE_MATCH_RADIUS_M) and any(
                    _near(later, leg.destination, ROUTE_MATCH_RADIUS_M) for later in stops[i + 1 :]
                ):
                    return Outline(points=tuple(points), stops=stops, approximate=False)
    return None


def origin_index(stops: Sequence[StopPoint], origin: Place) -> int | None:
    """Return the index of the origin in the stops: by id, else nearest within range."""
    for i, stop in enumerate(stops):
        if stop.id == origin.id:
            return i
    if origin.latitude is None or origin.longitude is None:
        return None
    best: int | None = None
    best_d = ORIGIN_MATCH_M
    for i, stop in enumerate(stops):
        d = distance_m(stop.latitude, stop.longitude, origin.latitude, origin.longitude)
        if d <= best_d:
            best, best_d = i, d
    return best


def stops_away(
    stops: Sequence[StopPoint], origin: Place, latitude: float, longitude: float
) -> int | None:
    """Return how many stops the vehicle is before the origin, or None if unknown or passed."""
    if len(stops) < 2:
        return None
    o = origin_index(stops, origin)
    if o is None:
        return None
    scale = cos(radians(stops[0].latitude))

    def xy(lat: float, lon: float) -> tuple[float, float]:
        return lon * scale, lat

    px, py = xy(latitude, longitude)
    best_k = 0
    best_d = float("inf")
    for k in range(len(stops) - 1):
        ax, ay = xy(stops[k].latitude, stops[k].longitude)
        bx, by = xy(stops[k + 1].latitude, stops[k + 1].longitude)
        dx, dy = bx - ax, by - ay
        length2 = dx * dx + dy * dy
        t = 0.0 if length2 == 0 else max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / length2))
        d = (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2
        if d < best_d:
            best_k, best_d = k, d
    return o - (best_k + 1) if best_k + 1 <= o else None
