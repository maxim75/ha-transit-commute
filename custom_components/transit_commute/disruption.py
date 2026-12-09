"""Which service alerts count as a disruption for a journey, and its impact."""

from __future__ import annotations

import re
from collections.abc import Iterable, Sequence
from datetime import datetime

from .const import FACILITY_PATTERN, LOW_PRIORITIES
from .models import Alert, TripOption

_FACILITY_RE = re.compile(FACILITY_PATTERN, re.IGNORECASE)


def journey_keys(
    *,
    allowed_lines: frozenset[str],
    journey_lines: frozenset[str],
    origin_id: str,
    destination_id: str,
    options: Sequence[TripOption],
) -> tuple[frozenset[str], frozenset[str]]:
    """Return (line_ids, stop_ids) that identify a journey, interchanges included.

    Lines are the allowed ones, else the journey's lines from setup, so an
    alert on the usual line counts even when the planner avoids it. Only
    old data with neither falls back to the current options' lines.
    """
    line_ids = allowed_lines or journey_lines or frozenset().union(*(o.line_ids for o in options))
    stop_ids = {origin_id, destination_id}
    for option in options:
        for leg in option.transit_legs:
            stop_ids.add(leg.origin.id)
            stop_ids.add(leg.destination.id)
    return frozenset(line_ids), frozenset(stop_ids)


def touches(alert: Alert, line_ids: frozenset[str], stop_ids: frozenset[str]) -> bool:
    """Whether the alert names a line or stop of the journey."""
    return bool(alert.line_ids & line_ids or alert.stop_ids & stop_ids)


def is_facility(alert: Alert) -> bool:
    """Whether the alert is about a facility (lift, escalator, parking...)."""
    announcement = alert.announcement_type.lower()
    return bool(
        _FACILITY_RE.search(alert.title) or "lift" in announcement or "facilit" in announcement
    )


def split_alerts(
    alerts: Iterable[Alert],
    *,
    line_ids: frozenset[str],
    stop_ids: frozenset[str],
    window_start: datetime,
    window_end: datetime,
) -> tuple[tuple[Alert, ...], tuple[Alert, ...]]:
    """Split touching alerts into (counting, information), keeping input order."""
    counting: list[Alert] = []
    info: list[Alert] = []
    for alert in alerts:
        if not touches(alert, line_ids, stop_ids):
            continue
        if (
            not is_facility(alert)
            and alert.priority not in LOW_PRIORITIES
            and alert.is_active_between(window_start, window_end)
        ):
            counting.append(alert)
        else:
            info.append(alert)
    return tuple(counting), tuple(info)


def impact_minutes(best: TripOption | None, usual: TripOption | None) -> int | None:
    """Minutes the best option arrives after the usual one, never negative."""
    if best is None or usual is None or best.arrival is None or usual.arrival is None:
        return None
    return max(0, round((best.arrival - usual.arrival).total_seconds() / 60))
