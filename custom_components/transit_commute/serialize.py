"""JSON payloads for the websocket command and the plan_trip service."""

from __future__ import annotations

from collections.abc import Iterable
from datetime import datetime
from typing import Any

from .coordinator import BoardCoordinator, JourneyCoordinator
from .geometry import Outline, origin_index
from .models import Alert, Capability, Departure, Leg, Place, TripOption, Vehicle
from .tracking import Tracking


def _iso(value: datetime | None) -> str | None:
    return value.isoformat() if value is not None else None


def _capabilities(capabilities: Iterable[Capability]) -> list[str]:
    return sorted(c.value for c in capabilities)


def place_dict(place: Place) -> dict[str, Any]:
    """A place."""
    return place.to_dict()


def leg_dict(leg: Leg) -> dict[str, Any]:
    """A trip leg."""
    return {
        "mode": leg.mode.value,
        "line": leg.line,
        "line_id": leg.line_id,
        "headsign": leg.headsign,
        "origin": place_dict(leg.origin),
        "destination": place_dict(leg.destination),
        "departure_planned": _iso(leg.departure_planned),
        "departure_estimated": _iso(leg.departure_estimated),
        "arrival_planned": _iso(leg.arrival_planned),
        "arrival_estimated": _iso(leg.arrival_estimated),
        "is_realtime": leg.is_realtime,
        "is_cancelled": leg.is_cancelled,
        "occupancy": leg.occupancy,
        "realtime_trip_id": leg.realtime_trip_id,
    }


def option_dict(option: TripOption) -> dict[str, Any]:
    """A trip option."""
    return {
        "departure": _iso(option.departure),
        "arrival": _iso(option.arrival),
        "is_realtime": option.is_realtime,
        "legs": [leg_dict(leg) for leg in option.legs],
    }


def alert_dict(alert: Alert, *, counts: bool) -> dict[str, Any]:
    """An alert; `counts` says whether it counts as a disruption."""
    return {
        "id": alert.id,
        "title": alert.title,
        "url": alert.url,
        "priority": alert.priority,
        "counts": counts,
    }


def departure_dict(departure: Departure) -> dict[str, Any]:
    """A stop departure."""
    return {
        "mode": departure.mode.value,
        "line": departure.line,
        "line_id": departure.line_id,
        "headsign": departure.headsign,
        "planned": _iso(departure.planned),
        "estimated": _iso(departure.estimated),
        "is_realtime": departure.is_realtime,
        "is_cancelled": departure.is_cancelled,
        "occupancy": departure.occupancy,
        "platform": departure.platform,
        "realtime_trip_id": departure.realtime_trip_id,
    }


def vehicle_dict(vehicle: Vehicle) -> dict[str, Any]:
    """A vehicle position."""
    return {
        "latitude": vehicle.latitude,
        "longitude": vehicle.longitude,
        "bearing": vehicle.bearing,
        "updated": _iso(vehicle.updated),
    }


def geometry_dict(outline: Outline | None, leg: Leg | None) -> dict[str, Any] | None:
    """A route outline for the card, with where the person's stop sits in it."""
    if outline is None or leg is None:
        return None
    return {
        "approximate": outline.approximate,
        "points": [[lat, lon] for lat, lon in outline.points],
        "stops": [
            {"id": s.id, "name": s.name, "latitude": s.latitude, "longitude": s.longitude}
            for s in outline.stops
        ],
        "origin_index": origin_index(outline.stops, leg.origin),
    }


def tracking_dict(tracking: Tracking | None) -> dict[str, Any] | None:
    """The live vehicle of a tracked trip."""
    if tracking is None:
        return None
    leg = tracking.leg
    return {
        "trip_id": tracking.trip_id,
        "line": leg.line,
        "mode": leg.mode.value,
        "departure": _iso(leg.departure),
        "arrival": _iso(leg.arrival),
        "vehicle": vehicle_dict(tracking.vehicle) if tracking.vehicle else None,
        "others": [vehicle_dict(v) for v in tracking.others],
        "stops_away": tracking.stops_away,
        "approaching": tracking.approaching,
        "boarded": tracking.boarded,
    }


def journey_details(
    coord: JourneyCoordinator,
    capabilities: Iterable[Capability],
    tracking: Tracking | None = None,
    outline: Outline | None = None,
    leg: Leg | None = None,
) -> dict[str, Any]:
    """Everything the card shows for a journey.

    `tracking` is the live trip, if any. `outline` is the route to draw. `leg` is the
    transit leg the outline belongs to (the tracked leg, else the first one); it gives
    the origin for `origin_index` and is used as given.
    """
    snap = coord.data
    config = coord.config
    return {
        "type": "journey",
        "name": config.name,
        "direction": config.direction,
        "pair_id": config.pair_id,
        "active": snap.active,
        "next_active": _iso(snap.next_active),
        "status": snap.status.value,
        "leave_by": _iso(snap.leave_by),
        "walk_minutes": snap.walk_minutes,
        "min_transfer_minutes": config.min_transfer_minutes,
        "walk_source": snap.walk_source,
        "delay_minutes": snap.delay_minutes,
        "connection_risk": snap.connection_risk,
        "impact_minutes": snap.impact_minutes,
        "options": [option_dict(option) for option in snap.options],
        "alerts": [alert_dict(a, counts=True) for a in snap.alerts]
        + [alert_dict(a, counts=False) for a in snap.info_alerts],
        "updated": _iso(snap.updated),
        "capabilities": _capabilities(capabilities),
        "geometry": geometry_dict(outline, leg),
        "tracking": tracking_dict(tracking),
    }


def board_details(coord: BoardCoordinator, capabilities: Iterable[Capability]) -> dict[str, Any]:
    """Everything the card shows for a stop board."""
    return {
        "type": "board",
        "name": coord.config.name,
        "stop": place_dict(coord.config.stop),
        "departures": [departure_dict(d) for d in coord.data or ()],
        "updated": _iso(coord.last_success),
        "capabilities": _capabilities(capabilities),
    }
