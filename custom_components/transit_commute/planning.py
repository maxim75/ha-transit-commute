"""Pure rules: catchable options, leave-by, delay, connection risk, status."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime, timedelta
from enum import StrEnum

from .const import LATE_MINUTES, MAX_OPTIONS
from .models import TripOption


class Status(StrEnum):
    """Journey status."""

    ON_TIME = "on_time"
    LATE = "late"
    CANCELLED = "cancelled"
    DISRUPTED = "disrupted"
    SCHEDULED_ONLY = "scheduled_only"
    NO_SERVICE = "no_service"
    INACTIVE = "inactive"


def catchable_options(
    options: Sequence[TripOption],
    *,
    now: datetime,
    walk_minutes: int,
    allowed_lines: frozenset[str],
) -> tuple[tuple[TripOption, ...], bool]:
    """Return catchable options (sorted, capped) and whether a cancelled one precedes them."""
    walk = timedelta(minutes=walk_minutes)
    kept: list[TripOption] = []
    cancelled: list[TripOption] = []
    for option in options:
        start = option.start
        if option.departure is None or start is None:
            continue  # nothing to catch
        if allowed_lines and not option.line_ids <= allowed_lines:
            continue
        if start - walk < now:  # a leading walk leg must be caught too
            continue
        (cancelled if option.is_cancelled else kept).append(option)
    kept.sort(key=lambda o: o.departure)  # type: ignore[arg-type,return-value]
    kept = kept[:MAX_OPTIONS]
    first = kept[0].departure if kept else None
    cancelled_ahead = any(first is None or c.departure < first for c in cancelled)  # type: ignore[operator]
    return tuple(kept), cancelled_ahead


def leave_by(option: TripOption, walk_minutes: int) -> datetime | None:
    """When to leave to catch the option, a leading walk leg included."""
    start = option.start
    if option.departure is None or start is None:
        return None
    return start - timedelta(minutes=walk_minutes)


def arrival_delay_minutes(option: TripOption) -> int | None:
    """Arrival delay of the last transit leg in whole minutes, never negative."""
    legs = option.transit_legs
    if not legs:
        return None
    estimated = legs[-1].arrival_estimated
    planned = legs[-1].arrival_planned
    if estimated is None or planned is None:
        return None
    return max(0, int((estimated - planned).total_seconds() + 30) // 60)


def has_connection_risk(option: TripOption, min_transfer_minutes: int) -> bool:
    """Whether any interchange gap is shorter than the minimum."""
    legs = option.transit_legs
    minimum = timedelta(minutes=min_transfer_minutes)
    for previous, following in zip(legs, legs[1:], strict=False):
        arrival, departure = previous.arrival, following.departure
        if arrival is None or departure is None:
            continue
        if departure - arrival < minimum:
            return True
    return False


def journey_status(
    *,
    active: bool,
    options: Sequence[TripOption],
    cancelled_ahead: bool,
    delay_minutes: int | None,
    disrupted: bool,
) -> Status:
    """Resolve the journey status by precedence."""
    if not active:
        return Status.INACTIVE
    if cancelled_ahead:
        return Status.CANCELLED
    if not options:
        return Status.NO_SERVICE
    if disrupted:
        return Status.DISRUPTED
    if delay_minutes is not None and delay_minutes >= LATE_MINUTES:
        return Status.LATE
    if not options[0].departure_is_realtime:  # the leg leave-by rests on
        return Status.SCHEDULED_ONLY
    return Status.ON_TIME
