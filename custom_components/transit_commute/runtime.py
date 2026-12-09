"""Runtime data for Transit Commute config entries."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

from homeassistant.config_entries import ConfigEntry

from .models import Capability
from .providers import Provider

if TYPE_CHECKING:
    from .coordinator import (
        AlertsCoordinator,
        BoardCoordinator,
        JourneyCoordinator,
        VehiclesCoordinator,
    )
    from .timetable import TimetableRefresher, TimetableStore


@dataclass
class TransitCommuteData:
    """Objects shared by everything set up from one config entry.

    Journeys and boards are keyed by sub-entry id.
    """

    provider: Provider
    capabilities: frozenset[Capability]
    alerts: AlertsCoordinator
    journeys: dict[str, JourneyCoordinator]
    boards: dict[str, BoardCoordinator]
    timetables: TimetableStore
    vehicles: VehiclesCoordinator
    refresher: TimetableRefresher


type TransitCommuteConfigEntry = ConfigEntry[TransitCommuteData]
