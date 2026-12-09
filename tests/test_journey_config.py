"""Journey and stop-board config tests."""

from datetime import time

from custom_components.transit_commute.const import DEFAULT_MIN_TRANSFER_MIN
from custom_components.transit_commute.journey_config import JourneyConfig, StopBoardConfig
from custom_components.transit_commute.models import Place
from tests.helpers import JOURNEY_DATA


def test_journey_config_round_trip():
    cfg = JourneyConfig.from_data(JOURNEY_DATA)
    assert JourneyConfig.from_data(cfg.to_data()) == cfg
    assert cfg.window.start == time(7)
    assert cfg.window.end == time(9, 30)
    assert cfg.allowed_lines == frozenset({"nsw:74440"})
    assert cfg.journey_lines == frozenset({"nsw:74440"})
    assert cfg.to_data() == JOURNEY_DATA


def test_days_serialised_in_weekday_order():
    data = JOURNEY_DATA | {"days": ["fri", "mon", "sun"]}
    assert JourneyConfig.from_data(data).to_data()["days"] == ["mon", "fri", "sun"]


def test_stop_board_round_trip():
    data = {"name": "Central", "stop": Place("1", "Central").to_dict(), "lines": ["b", "a"]}
    cfg = StopBoardConfig.from_data(data)
    assert cfg.lines == frozenset({"a", "b"})
    assert cfg.to_data()["lines"] == ["a", "b"]
    assert StopBoardConfig.from_data(cfg.to_data()) == cfg


def test_journey_config_tolerates_missing_optional_keys():
    minimal = {
        k: JOURNEY_DATA[k]
        for k in (
            "name",
            "origin",
            "destination",
            "walk_minutes",
            "days",
            "window_start",
            "window_end",
        )
    }
    cfg = JourneyConfig.from_data(minimal)
    assert cfg.allowed_lines == frozenset()
    assert cfg.journey_lines == frozenset()
    assert cfg.min_transfer_minutes == DEFAULT_MIN_TRANSFER_MIN
    assert (cfg.owner, cfg.start_zone, cfg.pair_id) == (None, None, None)
    assert cfg.direction == "outbound"


def test_stop_board_tolerates_missing_lines():
    cfg = StopBoardConfig.from_data({"name": "Central", "stop": Place("1", "Central").to_dict()})
    assert cfg.lines == frozenset()


def test_journey_lines_default_to_allowed_lines():
    data = {k: v for k, v in JOURNEY_DATA.items() if k != "journey_lines"}
    data["allowed_lines"] = ["b", "a"]
    cfg = JourneyConfig.from_data(data)
    assert cfg.journey_lines == frozenset({"a", "b"})
    assert cfg.to_data()["journey_lines"] == ["a", "b"]
