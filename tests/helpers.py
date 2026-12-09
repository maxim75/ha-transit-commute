"""Builders shared by the tests."""

from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from custom_components.transit_commute.models import (
    Alert,
    Departure,
    Leg,
    Mode,
    Place,
    TripOption,
)

SYDNEY = ZoneInfo("Australia/Sydney")


def T(h: int, m: int) -> datetime:  # noqa: N802
    """Aware datetime on 2026-12-09, Sydney time."""
    return datetime(2026, 12, 9, h, m, tzinfo=SYDNEY)


def make_place(id: str = "200060", name: str = "Central") -> Place:
    """Build a place."""
    return Place(id=id, name=name)


def make_leg(
    *,
    mode: Mode = Mode.BUS,
    line: str | None = "440",
    line_id: str | None = "nsw:74440",
    dep: datetime | None = None,
    arr: datetime | None = None,
    dep_est: datetime | None = None,
    arr_est: datetime | None = None,
    realtime: bool | None = None,
    cancelled: bool = False,
    origin: Place | None = None,
    destination: Place | None = None,
) -> Leg:
    """Build a leg; realtime defaults to whether an estimate is set."""
    if realtime is None:
        realtime = dep_est is not None or arr_est is not None
    return Leg(
        mode=mode,
        line=line,
        line_id=line_id,
        headsign=None,
        origin=origin or make_place("o", "Origin"),
        destination=destination or make_place("d", "Destination"),
        departure_planned=dep if dep is not None else T(8, 0),
        departure_estimated=dep_est,
        arrival_planned=arr if arr is not None else T(8, 30),
        arrival_estimated=arr_est,
        is_realtime=realtime,
        is_cancelled=cancelled,
        realtime_trip_id=None,
        occupancy=None,
    )


def make_option(*legs: Leg) -> TripOption:
    """Build a trip option; a single default bus leg when none given."""
    return TripOption(legs=legs or (make_leg(),))


def make_departure(
    *,
    stop: Place | None = None,
    mode: Mode = Mode.BUS,
    line: str | None = "440",
    line_id: str | None = "nsw:74440",
    headsign: str | None = None,
    planned: datetime | None = None,
    estimated: datetime | None = None,
    realtime: bool | None = None,
    cancelled: bool = False,
    occupancy: str | None = None,
    platform: str | None = None,
    realtime_trip_id: str | None = None,
) -> Departure:
    """Build a departure; realtime defaults to whether an estimate is set."""
    return Departure(
        stop=stop or make_place(),
        mode=mode,
        line=line,
        line_id=line_id,
        headsign=headsign,
        planned=planned if planned is not None else T(8, 0),
        estimated=estimated,
        is_realtime=estimated is not None if realtime is None else realtime,
        is_cancelled=cancelled,
        occupancy=occupancy,
        platform=platform,
        realtime_trip_id=realtime_trip_id,
    )


def make_alert(
    id: str = "a1",
    title: str = "Delays",
    priority: str = "normal",
    line_ids: tuple[str, ...] | frozenset[str] = (),
    stop_ids: tuple[str, ...] | frozenset[str] = (),
    periods: tuple[tuple[datetime | None, datetime | None], ...] = (),
    announcement_type: str = "serviceChange",
) -> Alert:
    """Build an alert."""
    return Alert(
        id=id,
        title=title,
        url="",
        priority=priority,
        alert_type="lineInfo",
        announcement_type=announcement_type,
        line_ids=frozenset(line_ids),
        stop_ids=frozenset(stop_ids),
        periods=tuple(periods),
    )
