"""Typed views of the journey and stop-board sub-entry data."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import time
from typing import Any, Literal, cast

from .const import DEFAULT_MIN_TRANSFER_MIN
from .models import Place
from .schedule import WEEKDAYS, Window


@dataclass(frozen=True, slots=True)
class JourneyConfig:
    """One configured journey."""

    name: str
    origin: Place
    destination: Place
    allowed_lines: frozenset[str]
    walk_minutes: int
    min_transfer_minutes: int
    window: Window
    owner: str | None
    start_zone: str | None
    direction: Literal["outbound", "return"]
    pair_id: str | None

    @classmethod
    def from_data(cls, data: Mapping[str, Any]) -> JourneyConfig:
        """Build from sub-entry data; optional keys may be missing."""
        return cls(
            name=data["name"],
            origin=Place.from_dict(data["origin"]),
            destination=Place.from_dict(data["destination"]),
            allowed_lines=frozenset(data.get("allowed_lines") or ()),
            walk_minutes=int(data["walk_minutes"]),
            min_transfer_minutes=int(data.get("min_transfer_minutes", DEFAULT_MIN_TRANSFER_MIN)),
            window=Window(
                days=frozenset(data["days"]),
                start=time.fromisoformat(data["window_start"]),
                end=time.fromisoformat(data["window_end"]),
            ),
            owner=data.get("owner"),
            start_zone=data.get("start_zone"),
            direction=cast(Literal["outbound", "return"], data.get("direction", "outbound")),
            pair_id=data.get("pair_id"),
        )

    def to_data(self) -> dict[str, Any]:
        """Return JSON-serialisable sub-entry data."""
        return {
            "name": self.name,
            "origin": self.origin.to_dict(),
            "destination": self.destination.to_dict(),
            "allowed_lines": sorted(self.allowed_lines),
            "walk_minutes": self.walk_minutes,
            "min_transfer_minutes": self.min_transfer_minutes,
            "days": [day for day in WEEKDAYS if day in self.window.days],
            "window_start": self.window.start.isoformat(),
            "window_end": self.window.end.isoformat(),
            "owner": self.owner,
            "start_zone": self.start_zone,
            "direction": self.direction,
            "pair_id": self.pair_id,
        }


@dataclass(frozen=True, slots=True)
class StopBoardConfig:
    """One configured stop board; no lines means all lines."""

    name: str
    stop: Place
    lines: frozenset[str]

    @classmethod
    def from_data(cls, data: Mapping[str, Any]) -> StopBoardConfig:
        """Build from sub-entry data; optional keys may be missing."""
        return cls(
            name=data["name"],
            stop=Place.from_dict(data["stop"]),
            lines=frozenset(data.get("lines") or ()),
        )

    def to_data(self) -> dict[str, Any]:
        """Return JSON-serialisable sub-entry data."""
        return {"name": self.name, "stop": self.stop.to_dict(), "lines": sorted(self.lines)}
