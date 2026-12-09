"""The journey update event entity."""

from __future__ import annotations

from typing import Any

from homeassistant.components.event import EventEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import SUBENTRY_JOURNEY
from .coordinator import JourneyCoordinator, JourneySnapshot
from .entity import TransitCommuteEntity
from .planning import Status
from .runtime import TransitCommuteConfigEntry

PARALLEL_UPDATES = 0

EVENT_TYPES = [
    "delayed",
    "cancelled",
    "connection_at_risk",
    "disruption_started",
    "disruption_ended",
    "vehicle_approaching",
    "boarded",
]


def journey_events(
    prev: JourneySnapshot | None, new: JourneySnapshot, *, muted: bool
) -> list[tuple[str, dict[str, Any]]]:
    """Events for the change from one snapshot to the next.

    The first snapshot is only a baseline. Muting drops the disruption
    events; delays, cancellations and connection risk always fire.
    ``delayed`` fires only on the transition into LATE, not while it persists.
    """
    if prev is None:
        return []
    events: list[tuple[str, dict[str, Any]]] = []
    if new.status != prev.status:
        if new.status is Status.LATE:
            events.append(("delayed", {"delay_minutes": new.delay_minutes}))
        elif new.status is Status.CANCELLED:
            events.append(("cancelled", {}))
    if new.connection_risk and not prev.connection_risk:
        events.append(("connection_at_risk", {}))
    if not muted:
        known = {alert.id for alert in prev.alerts}
        events.extend(
            (
                "disruption_started",
                {
                    "alert_id": alert.id,
                    "title": alert.title,
                    "impact_minutes": new.impact_minutes,
                },
            )
            for alert in new.alerts
            if alert.id not in known
        )
        if prev.alerts and not new.alerts:
            events.append(("disruption_ended", {}))
    return events


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the update event of each journey."""
    data = entry.runtime_data
    for subentry_id, subentry in entry.subentries.items():
        if subentry.subentry_type == SUBENTRY_JOURNEY and subentry_id in data.journeys:
            async_add_entities(
                [JourneyUpdateEvent(data.journeys[subentry_id], subentry.title)],
                config_subentry_id=subentry_id,
            )


class JourneyUpdateEvent(TransitCommuteEntity[JourneyCoordinator], EventEntity):
    """Fires when a journey's situation changes."""

    _attr_event_types = EVENT_TYPES

    def __init__(self, coordinator: JourneyCoordinator, title: str) -> None:
        super().__init__(coordinator, coordinator.subentry_id, title, "update")
        # The snapshot present when the entity is added is the baseline.
        self._previous: JourneySnapshot | None = coordinator.data

    @callback
    def _handle_coordinator_update(self) -> None:
        new = self.coordinator.data
        for event_type, data in journey_events(self._previous, new, muted=self.coordinator.muted):
            self._trigger_event(event_type, data)
        self._previous = new
        self.async_write_ha_state()
