"""Tests for active windows."""

from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from custom_components.transit_commute.const import DEFAULT_DAYS
from custom_components.transit_commute.schedule import (
    WEEKDAYS,
    Window,
    is_active,
    next_start,
)

SYD = ZoneInfo("Australia/Sydney")
WD = Window(frozenset(DEFAULT_DAYS), time(7), time(9, 30))


def test_active_from_lead_to_end():
    assert is_active(WD, datetime(2026, 12, 9, 6, 45, tzinfo=SYD))
    assert not is_active(WD, datetime(2026, 12, 9, 6, 44, tzinfo=SYD))
    assert is_active(WD, datetime(2026, 12, 9, 9, 30, tzinfo=SYD))
    assert not is_active(WD, datetime(2026, 12, 9, 9, 31, tzinfo=SYD))
    assert not is_active(WD, datetime(2026, 12, 12, 8, 0, tzinfo=SYD))


def test_next_start_skips_weekend():
    assert next_start(WD, datetime(2026, 12, 11, 18, 0, tzinfo=SYD)) == datetime(
        2026, 12, 14, 7, 0, tzinfo=SYD
    )


def test_next_start_today_if_later():
    assert next_start(WD, datetime(2026, 12, 9, 5, 0, tzinfo=SYD)) == datetime(
        2026, 12, 9, 7, 0, tzinfo=SYD
    )


def test_next_start_across_dst():
    w = Window(frozenset(WEEKDAYS), time(7), time(9))
    n = next_start(w, datetime(2026, 10, 3, 20, 0, tzinfo=SYD))
    assert n == datetime(2026, 10, 4, 7, 0, tzinfo=SYD)
    assert n.utcoffset() == timedelta(hours=11)


def test_next_start_no_days():
    assert (
        next_start(Window(frozenset(), time(7), time(9)), datetime(2026, 12, 9, tzinfo=SYD)) is None
    )


def test_next_start_when_now_is_start():
    assert next_start(WD, datetime(2026, 12, 9, 7, 0, tzinfo=SYD)) == datetime(
        2026, 12, 10, 7, 0, tzinfo=SYD
    )
