"""Journey binary sensors."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import SUBENTRY_JOURNEY
from .coordinator import JourneyCoordinator
from .entity import TransitCommuteEntity
from .runtime import TransitCommuteConfigEntry

PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the binary sensors of each journey."""
    data = entry.runtime_data
    for subentry_id, subentry in entry.subentries.items():
        if subentry.subentry_type == SUBENTRY_JOURNEY and subentry_id in data.journeys:
            journey = data.journeys[subentry_id]
            async_add_entities(
                [
                    DisruptionBinarySensor(journey, subentry.title),
                    ConnectionRiskBinarySensor(journey, subentry.title),
                ],
                config_subentry_id=subentry_id,
            )


class DisruptionBinarySensor(TransitCommuteEntity[JourneyCoordinator], BinarySensorEntity):
    """On while alerts count against the journey."""

    _attr_device_class = BinarySensorDeviceClass.PROBLEM
    _unrecorded_attributes = frozenset({"titles"})

    def __init__(self, coordinator: JourneyCoordinator, title: str) -> None:
        super().__init__(coordinator, coordinator.subentry_id, title, "disruption")

    @property
    def is_on(self) -> bool:
        """Whether any alert counts."""
        return bool(self.coordinator.data.alerts)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """How many alerts, what they are and how much they cost."""
        snapshot = self.coordinator.data
        return {
            "alert_count": len(snapshot.alerts),
            "impact_minutes": snapshot.impact_minutes,
            "titles": [alert.title for alert in snapshot.alerts],
        }


class ConnectionRiskBinarySensor(TransitCommuteEntity[JourneyCoordinator], BinarySensorEntity):
    """On when a transfer on the best option is at risk."""

    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def __init__(self, coordinator: JourneyCoordinator, title: str) -> None:
        super().__init__(coordinator, coordinator.subentry_id, title, "connection_risk")

    @property
    def is_on(self) -> bool:
        """Whether the connection is at risk."""
        return self.coordinator.data.connection_risk
