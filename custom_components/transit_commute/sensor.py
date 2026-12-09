"""Journey and stop board sensors."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import SUBENTRY_JOURNEY, SUBENTRY_STOP_BOARD
from .coordinator import (
    BoardCoordinator,
    JourneyCoordinator,
    JourneySnapshot,
    VehiclesCoordinator,
)
from .entity import TransitCommuteEntity
from .models import Departure, Leg
from .planning import Status
from .runtime import TransitCommuteConfigEntry

PARALLEL_UPDATES = 0


def first_leg(snapshot: JourneySnapshot) -> Leg | None:
    """The first transit leg of the best option."""
    if not snapshot.options:
        return None
    legs = snapshot.options[0].transit_legs
    return legs[0] if legs else None


def leg_attributes(snapshot: JourneySnapshot) -> dict[str, Any]:
    """Line, mode and realtime flag of the best option's first transit leg."""
    if (leg := first_leg(snapshot)) is None:
        return {}
    return {"line": leg.line, "mode": str(leg.mode), "is_realtime": leg.is_realtime}


def _leave_by_attributes(snapshot: JourneySnapshot) -> dict[str, Any]:
    return {
        "walk_minutes": snapshot.walk_minutes,
        "walk_source": snapshot.walk_source,
    } | leg_attributes(snapshot)


def _status_attributes(snapshot: JourneySnapshot) -> dict[str, Any]:
    next_active = snapshot.next_active
    return {"next_active": next_active.isoformat() if next_active else None}


@dataclass(frozen=True, kw_only=True)
class JourneySensorDescription(SensorEntityDescription):
    """A journey sensor and how to read it."""

    value_fn: Callable[[JourneySnapshot], Any]
    attributes_fn: Callable[[JourneySnapshot], dict[str, Any]] | None = None


JOURNEY_SENSORS: tuple[JourneySensorDescription, ...] = (
    JourneySensorDescription(
        key="leave_by",
        translation_key="leave_by",
        device_class=SensorDeviceClass.TIMESTAMP,
        value_fn=lambda s: s.leave_by,
        attributes_fn=_leave_by_attributes,
    ),
    JourneySensorDescription(
        key="next_departure",
        translation_key="next_departure",
        device_class=SensorDeviceClass.TIMESTAMP,
        value_fn=lambda s: s.next_departure,
        attributes_fn=leg_attributes,
    ),
    JourneySensorDescription(
        key="arrival",
        translation_key="arrival",
        device_class=SensorDeviceClass.TIMESTAMP,
        value_fn=lambda s: s.arrival,
    ),
    JourneySensorDescription(
        key="delay",
        translation_key="delay",
        device_class=SensorDeviceClass.DURATION,
        native_unit_of_measurement=UnitOfTime.MINUTES,
        value_fn=lambda s: s.delay_minutes,
    ),
    JourneySensorDescription(
        key="status",
        translation_key="status",
        device_class=SensorDeviceClass.ENUM,
        options=[status.value for status in Status],
        value_fn=lambda s: s.status.value,
        attributes_fn=_status_attributes,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the sensors of each journey and stop board."""
    data = entry.runtime_data
    for subentry_id, subentry in entry.subentries.items():
        if subentry.subentry_type == SUBENTRY_JOURNEY and subentry_id in data.journeys:
            journey = data.journeys[subentry_id]
            async_add_entities(
                [
                    JourneySensor(journey, subentry.title, description)
                    for description in JOURNEY_SENSORS
                ],
                config_subentry_id=subentry_id,
            )
            async_add_entities(
                [StopsAwaySensor(data.vehicles, subentry_id, subentry.title)],
                config_subentry_id=subentry_id,
            )
        elif subentry.subentry_type == SUBENTRY_STOP_BOARD and subentry_id in data.boards:
            async_add_entities(
                [BoardNextSensor(data.boards[subentry_id], subentry.title)],
                config_subentry_id=subentry_id,
            )


class JourneySensor(TransitCommuteEntity[JourneyCoordinator], SensorEntity):
    """One value of a journey snapshot."""

    entity_description: JourneySensorDescription

    def __init__(
        self,
        coordinator: JourneyCoordinator,
        title: str,
        description: JourneySensorDescription,
    ) -> None:
        super().__init__(coordinator, coordinator.subentry_id, title, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> Any:
        """The value from the latest snapshot."""
        return self.entity_description.value_fn(self.coordinator.data)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        """Extra scalar attributes, where the sensor has any."""
        if (fn := self.entity_description.attributes_fn) is None:
            return None
        return fn(self.coordinator.data)


class BoardNextSensor(TransitCommuteEntity[BoardCoordinator], SensorEntity):
    """The next departure that is not cancelled and hasn't left."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP

    def __init__(self, coordinator: BoardCoordinator, title: str) -> None:
        super().__init__(coordinator, coordinator.subentry_id, title, "next")

    def _next(self) -> Departure | None:
        now = dt_util.utcnow()
        return next(
            (
                d
                for d in self.coordinator.data
                if not d.is_cancelled and d.departure is not None and d.departure >= now
            ),
            None,
        )

    @property
    def native_value(self) -> datetime | None:
        """When the next departure leaves."""
        return departure.departure if (departure := self._next()) else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """The next departure's line, headsign and realtime flag."""
        if (departure := self._next()) is None:
            return {}
        return {
            "line": departure.line,
            "headsign": departure.headsign,
            "is_realtime": departure.is_realtime,
        }


class StopsAwaySensor(TransitCommuteEntity[VehiclesCoordinator], SensorEntity):
    """How many stops the tracked vehicle is from the person's stop."""

    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: VehiclesCoordinator, subentry_id: str, title: str) -> None:
        super().__init__(coordinator, subentry_id, title, "stops_away")
        self._subentry_id = subentry_id

    @property
    def native_value(self) -> int | None:
        """Stops away, or unknown without tracking."""
        tracking = (self.coordinator.data or {}).get(self._subentry_id)
        return tracking.stops_away if tracking else None
