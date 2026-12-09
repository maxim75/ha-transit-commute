"""Active windows: when a journey is allowed to poll."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, tzinfo

from .const import WINDOW_LEAD

WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")  # index == date.weekday()


@dataclass(frozen=True, slots=True)
class Window:
    """Days of the week plus a start and end time on each."""

    days: frozenset[str]
    start: time
    end: time


def window_bounds(window: Window, day: date, tz: tzinfo) -> tuple[datetime, datetime]:
    """Return the aware start and end of the window on a given day."""
    return (
        datetime.combine(day, window.start, tzinfo=tz),
        datetime.combine(day, window.end, tzinfo=tz),
    )


def is_active(window: Window, now: datetime) -> bool:
    """Return True from WINDOW_LEAD before the start until the end, on an active day.

    `now` must be in local time.
    """
    if WEEKDAYS[now.date().weekday()] not in window.days:
        return False
    start, end = window_bounds(window, now.date(), now.tzinfo)
    return start - WINDOW_LEAD <= now <= end


def next_start(window: Window, now: datetime) -> datetime | None:
    """Return the next window start strictly after now, within 8 days."""
    if not window.days:
        return None
    for offset in range(8):
        day = now.date() + timedelta(days=offset)
        if WEEKDAYS[day.weekday()] not in window.days:
            continue
        start, _ = window_bounds(window, day, now.tzinfo)
        if start > now:
            return start
    return None
