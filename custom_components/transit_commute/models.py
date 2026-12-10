"""Provider-neutral models for Transit Commute."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from typing import Any


class Mode(StrEnum):
    """Transport mode."""

    TRAIN = "train"
    METRO = "metro"
    LIGHT_RAIL = "light_rail"
    BUS = "bus"
    COACH = "coach"
    FERRY = "ferry"
    SCHOOL_BUS = "school_bus"
    ON_DEMAND = "on_demand"
    WALK = "walk"
    OTHER = "other"


class Capability(StrEnum):
    """Something a provider can do with the configured key."""

    REALTIME_TIMES = "realtime_times"
    VEHICLE_POSITIONS = "vehicle_positions"
    TRIP_PLANNER = "trip_planner"
    OCCUPANCY = "occupancy"
    ALERTS = "alerts"
    CAR_GUIDANCE = "car_guidance"
    ROUTE_SHAPES = "route_shapes"


@dataclass(frozen=True, slots=True)
class CapabilityCheck:
    """The result of probing a key's products.

    `available` holds what the probe confirmed. `unknown` holds optional
    products that could not be checked this time (a network or server
    error), so callers can tell them from products the key lacks.
    """

    available: frozenset[Capability]
    unknown: frozenset[Capability] = frozenset()


@dataclass(frozen=True, slots=True)
class Place:
    """A stop or platform."""

    id: str
    name: str
    latitude: float | None = None
    longitude: float | None = None
    # Modes serving the stop, from a search; shown when picking, not stored.
    modes: tuple[Mode, ...] = ()

    def to_dict(self) -> dict[str, Any]:
        """Return a JSON-serialisable dict."""
        return {
            "id": self.id,
            "name": self.name,
            "latitude": self.latitude,
            "longitude": self.longitude,
        }

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> Place:
        """Build a place from `to_dict` output."""
        return cls(
            id=d["id"],
            name=d["name"],
            latitude=d.get("latitude"),
            longitude=d.get("longitude"),
        )


@dataclass(frozen=True, slots=True)
class Leg:
    """One leg of a trip option."""

    mode: Mode
    line: str | None
    line_id: str | None
    headsign: str | None
    origin: Place
    destination: Place
    departure_planned: datetime | None
    departure_estimated: datetime | None
    arrival_planned: datetime | None
    arrival_estimated: datetime | None
    is_realtime: bool
    is_cancelled: bool
    realtime_trip_id: str | None
    occupancy: str | None

    @property
    def departure(self) -> datetime | None:
        """Estimated departure, else planned."""
        return self.departure_estimated or self.departure_planned

    @property
    def arrival(self) -> datetime | None:
        """Estimated arrival, else planned."""
        return self.arrival_estimated or self.arrival_planned

    @property
    def is_transit(self) -> bool:
        """Whether this leg is not a walk."""
        return self.mode is not Mode.WALK


@dataclass(frozen=True, slots=True)
class TripOption:
    """A planned trip made of legs."""

    legs: tuple[Leg, ...]

    @property
    def transit_legs(self) -> tuple[Leg, ...]:
        """Legs that are not walks."""
        return tuple(leg for leg in self.legs if leg.is_transit)

    @property
    def departure(self) -> datetime | None:
        """Departure of the first transit leg."""
        legs = self.transit_legs
        return legs[0].departure if legs else None

    @property
    def start(self) -> datetime | None:
        """Departure of the first leg, a leading walk included.

        Falls back to the first transit leg if the first leg has no time.
        """
        first = self.legs[0].departure if self.legs else None
        return first or self.departure

    @property
    def arrival(self) -> datetime | None:
        """Arrival of the last leg."""
        return self.legs[-1].arrival if self.legs else None

    @property
    def is_realtime(self) -> bool:
        """Whether any transit leg has live data."""
        return any(leg.is_realtime for leg in self.transit_legs)

    @property
    def departure_is_realtime(self) -> bool:
        """Whether the first transit leg, the one leave-by rests on, has live data."""
        legs = self.transit_legs
        return legs[0].is_realtime if legs else False

    @property
    def is_cancelled(self) -> bool:
        """Whether any transit leg is cancelled."""
        return any(leg.is_cancelled for leg in self.transit_legs)

    @property
    def line_ids(self) -> frozenset[str]:
        """Line ids of the transit legs."""
        return frozenset(leg.line_id for leg in self.transit_legs if leg.line_id is not None)


@dataclass(frozen=True, slots=True)
class Departure:
    """A departure from a stop."""

    stop: Place
    mode: Mode
    line: str | None
    line_id: str | None
    headsign: str | None
    planned: datetime | None
    estimated: datetime | None
    is_realtime: bool
    is_cancelled: bool
    occupancy: str | None
    platform: str | None
    realtime_trip_id: str | None

    @property
    def departure(self) -> datetime | None:
        """Estimated departure, else planned."""
        return self.estimated or self.planned


@dataclass(frozen=True, slots=True)
class Alert:
    """A service alert."""

    id: str
    title: str
    url: str
    priority: str
    alert_type: str
    announcement_type: str
    line_ids: frozenset[str]
    stop_ids: frozenset[str]
    periods: tuple[tuple[datetime | None, datetime | None], ...]

    def is_active_between(self, start: datetime, end: datetime) -> bool:
        """Whether any validity period overlaps [start, end]; no periods means yes."""
        if not self.periods:
            return True
        return any(
            (p_start is None or p_start <= end) and (p_end is None or p_end >= start)
            for p_start, p_end in self.periods
        )


@dataclass(frozen=True, slots=True)
class LineRef:
    """A transit line a journey uses: mode, line number and normalised line id."""

    mode: Mode
    line: str
    line_id: str

    def to_dict(self) -> dict[str, str]:
        """Return a JSON-serialisable dict."""
        return {"mode": self.mode.value, "line": self.line, "line_id": self.line_id}

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> LineRef:
        """Build a ref from `to_dict` output."""
        return cls(mode=Mode(d["mode"]), line=d["line"], line_id=d["line_id"])

    @classmethod
    def of_leg(cls, leg: Leg) -> LineRef | None:
        """Return the leg's line ref, or None for walks and legs without a line."""
        if not leg.is_transit or not leg.line or not leg.line_id:
            return None
        return cls(mode=leg.mode, line=leg.line, line_id=leg.line_id)


@dataclass(frozen=True, slots=True)
class StopPoint:
    """A stop on a route outline."""

    id: str
    name: str
    latitude: float
    longitude: float


@dataclass(frozen=True, slots=True)
class RouteOutline:
    """The drawn geometry of one timetable route.

    `line_ids` holds every wanted line the route matched: one route can
    serve several saved lines.
    """

    route_id: str
    line_ids: frozenset[str]
    shapes: Mapping[str, tuple[tuple[float, float], ...]]
    trip_shapes: Mapping[str, str]
    shape_stops: Mapping[str, tuple[StopPoint, ...]]


@dataclass(frozen=True, slots=True)
class Vehicle:
    """A live vehicle position."""

    trip_id: str | None
    route_id: str | None
    latitude: float
    longitude: float
    bearing: float | None
    updated: datetime | None

    @property
    def has_fix(self) -> bool:
        """Whether the vehicle has a real position (0, 0 means none)."""
        return not (self.latitude == 0 and self.longitude == 0)


@dataclass(frozen=True, slots=True)
class BundleVersion:
    """The HTTP validators of a downloaded timetable bundle."""

    etag: str | None
    last_modified: str | None
