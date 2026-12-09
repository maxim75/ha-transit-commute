"""The tracked vehicle of each journey."""

from __future__ import annotations

from typing import Any

from homeassistant.components.device_tracker import SourceType, TrackerEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import SUBENTRY_JOURNEY
from .coordinator import VehiclesCoordinator
from .entity import TransitCommuteEntity
from .runtime import TransitCommuteConfigEntry
from .tracking import Tracking

PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the vehicle tracker of each journey."""
    data = entry.runtime_data
    for subentry_id, subentry in entry.subentries.items():
        if subentry.subentry_type == SUBENTRY_JOURNEY and subentry_id in data.journeys:
            async_add_entities(
                [VehicleTracker(data.vehicles, subentry_id, subentry.title)],
                config_subentry_id=subentry_id,
            )


class VehicleTracker(TransitCommuteEntity[VehiclesCoordinator], TrackerEntity):
    """Where the journey's bus or train is."""

    _attr_source_type = SourceType.GPS
    _attr_location_accuracy = 0

    def __init__(self, coordinator: VehiclesCoordinator, subentry_id: str, title: str) -> None:
        super().__init__(coordinator, subentry_id, title, "vehicle")
        self._subentry_id = subentry_id

    @property
    def _tracking(self) -> Tracking | None:
        return (self.coordinator.data or {}).get(self._subentry_id)

    @property
    def latitude(self) -> float | None:
        """The vehicle's latitude."""
        tracking = self._tracking
        return tracking.vehicle.latitude if tracking and tracking.vehicle else None

    @property
    def longitude(self) -> float | None:
        """The vehicle's longitude."""
        tracking = self._tracking
        return tracking.vehicle.longitude if tracking and tracking.vehicle else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Line, trip and the vehicle's bearing and GPS time (scalars)."""
        tracking = self._tracking
        if tracking is None:
            return {}
        vehicle = tracking.vehicle
        return {
            "line": tracking.leg.line,
            "trip_id": tracking.trip_id,
            "bearing": vehicle.bearing if vehicle else None,
            "gps_updated": vehicle.updated.isoformat() if vehicle and vehicle.updated else None,
        }
