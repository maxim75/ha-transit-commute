"""The mute switch: silence disruption events until midnight."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.restore_state import RestoreEntity
from homeassistant.util import dt as dt_util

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
    """Add the mute switch of each journey."""
    data = entry.runtime_data
    for subentry_id, subentry in entry.subentries.items():
        if subentry.subentry_type == SUBENTRY_JOURNEY and subentry_id in data.journeys:
            async_add_entities(
                [MuteSwitch(data.journeys[subentry_id], subentry.title)],
                config_subentry_id=subentry_id,
            )


def _today() -> str:
    return dt_util.now().date().isoformat()


class MuteSwitch(TransitCommuteEntity[JourneyCoordinator], SwitchEntity, RestoreEntity):
    """Mutes the journey's disruption events until midnight."""

    def __init__(self, coordinator: JourneyCoordinator, title: str) -> None:
        super().__init__(coordinator, coordinator.subentry_id, title, "mute_alerts")
        self._muted_on: str | None = None

    @property
    def available(self) -> bool:
        """Always available, so the journey can be unmuted during an outage."""
        return True

    @property
    def is_on(self) -> bool:
        """Whether the journey is muted."""
        return self.coordinator.muted

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """The date the mute was set."""
        return {"muted_on": self._muted_on}

    async def async_added_to_hass(self) -> None:
        """Restore a mute set today; reset it at every midnight."""
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        today = _today()
        if last is not None and last.state == "on" and last.attributes.get("muted_on") == today:
            self._muted_on = today
            self.coordinator.muted = True
        self.async_on_remove(
            async_track_time_change(self.hass, self._async_midnight, hour=0, minute=0, second=0)
        )

    @callback
    def _async_midnight(self, _now: datetime) -> None:
        self._set(False)
        self.async_write_ha_state()

    def _set(self, muted: bool) -> None:
        self.coordinator.muted = muted
        self._muted_on = _today() if muted else None

    async def async_turn_on(self, **kwargs: Any) -> None:
        """Mute until midnight."""
        self._set(True)
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs: Any) -> None:
        """Unmute."""
        self._set(False)
        self.async_write_ha_state()
