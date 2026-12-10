"""The Transit Commute integration."""

from __future__ import annotations

from collections.abc import Mapping
from datetime import datetime
from typing import Any

import homeassistant.helpers.config_validation as cv
from homeassistant.const import CONF_API_KEY, Platform
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed, ConfigEntryNotReady
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.typing import ConfigType

from .capabilities import (
    async_check_capabilities,
    async_delete_product_issues,
    async_update_product_issues,
)
from .card import async_register_card
from .const import (
    CAPABILITY_INTERVAL,
    DOMAIN,
    SUBENTRY_JOURNEY,
    SUBENTRY_STOP_BOARD,
    TIMETABLE_CHECK_INTERVAL,
    TIMETABLE_SETUP_DELAY,
)
from .coordinator import (
    AlertsCoordinator,
    BoardCoordinator,
    JourneyCoordinator,
    VehiclesCoordinator,
)
from .journey_config import JourneyConfig, StopBoardConfig
from .models import Capability
from .providers import Provider, ProviderAuthError, ProviderError
from .providers.tfnsw import TfnswProvider
from .runtime import TransitCommuteConfigEntry, TransitCommuteData
from .services import async_register_services
from .timetable import TimetableRefresher, TimetableStore, async_remove_store
from .websocket import async_register_websocket

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

PLATFORMS: list[Platform] = [
    Platform.SENSOR,
    Platform.BINARY_SENSOR,
    Platform.DEVICE_TRACKER,
    Platform.EVENT,
    Platform.SWITCH,
]


def _subentry_state(entry: TransitCommuteConfigEntry) -> dict[str, tuple[str, Mapping[str, Any]]]:
    """What the coordinators are built from: each sub-entry's title and data."""
    return {sid: (sub.title, sub.data) for sid, sub in entry.subentries.items()}


def _build_journeys(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    provider: Provider,
    alerts: AlertsCoordinator,
) -> dict[str, JourneyCoordinator]:
    """One coordinator per journey; a pair partner's start zone suppresses its twin."""
    configs = {
        sid: JourneyConfig.from_data(sub.data)
        for sid, sub in entry.subentries.items()
        if sub.subentry_type == SUBENTRY_JOURNEY
    }
    journeys: dict[str, JourneyCoordinator] = {}
    for sid, config in configs.items():
        partner_zone = next(
            (
                other.start_zone
                for other_sid, other in configs.items()
                if config.pair_id and other_sid != sid and other.pair_id == config.pair_id
            ),
            None,
        )
        journeys[sid] = JourneyCoordinator(hass, entry, sid, config, provider, alerts, partner_zone)
    return journeys


def _build_runtime(
    hass: HomeAssistant,
    entry: TransitCommuteConfigEntry,
    provider: Provider,
    capabilities: frozenset[Capability],
) -> TransitCommuteData:
    """Create the entry's coordinators and stores; nothing is fetched yet."""
    journeys: dict[str, JourneyCoordinator] = {}

    def current_capabilities() -> frozenset[Capability]:
        # Read live: the daily re-check replaces the entry's capabilities.
        return entry.runtime_data.capabilities

    alerts = AlertsCoordinator(
        hass, entry, provider, lambda: any(j.is_active_now() for j in journeys.values())
    )
    journeys.update(_build_journeys(hass, entry, provider, alerts))
    boards = {
        sid: BoardCoordinator(
            hass, entry, sid, StopBoardConfig.from_data(sub.data), provider, journeys.values
        )
        for sid, sub in entry.subentries.items()
        if sub.subentry_type == SUBENTRY_STOP_BOARD
    }
    timetables = TimetableStore(
        hass,
        entry,
        provider,
        lambda: [journey.config for journey in journeys.values()],
        current_capabilities,
    )
    vehicles = VehiclesCoordinator(
        hass, entry, provider, lambda: journeys, timetables, current_capabilities
    )
    return TransitCommuteData(
        provider,
        capabilities,
        alerts,
        journeys,
        boards,
        timetables,
        vehicles,
        # Debounced: a quick run of sub-entry edits reloads the entry each time,
        # and a reload cancels the pending check before any download starts.
        TimetableRefresher(hass, entry, timetables),
    )


async def _async_first_refresh(data: TransitCommuteData) -> None:
    """Fetch alerts, then journeys and boards, so first snapshots see the alerts."""
    # Alerts are optional: a failed fetch must not hold up the entry.
    await data.alerts.async_refresh()
    for coordinator in (*data.journeys.values(), *data.boards.values()):
        await coordinator.async_config_entry_first_refresh()


async def _async_load_timetables(data: TransitCommuteData) -> None:
    """Load the stored outlines, then start tracking vehicles on them."""
    await data.timetables.async_sweep_temp()
    await data.timetables.async_load()
    await data.timetables.async_prune()
    # After the stored outlines load, so the first tracking has real stops.
    # Vehicles are optional and never block setup: async_refresh() swallows errors.
    await data.vehicles.async_refresh()


def _schedule_checks(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> None:
    """Re-check the key's products daily and the timetables periodically."""
    data = entry.runtime_data

    async def _async_recheck(_now: datetime) -> None:
        await async_check_capabilities(hass, entry)

    async def _async_timetable_check(_now: datetime) -> None:
        data.refresher.check_due()

    for action, interval, name in (
        (_async_recheck, CAPABILITY_INTERVAL, "transit_commute product re-check"),
        (_async_timetable_check, TIMETABLE_CHECK_INTERVAL, "transit_commute timetable check"),
    ):
        entry.async_on_unload(
            async_track_time_interval(hass, action, interval, name=name, cancel_on_shutdown=True)
        )
    data.refresher.schedule_check(TIMETABLE_SETUP_DELAY)


def _reload_on_subentry_change(entry: TransitCommuteConfigEntry) -> None:
    """Reload when a sub-entry is added, removed or edited, not on other updates."""
    subentries = _subentry_state(entry)

    async def _async_entry_updated(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> None:
        if _subentry_state(entry) != subentries:
            hass.config_entries.async_schedule_reload(entry.entry_id)

    entry.async_on_unload(entry.add_update_listener(_async_entry_updated))


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the websocket commands, the plan_trip service and the card."""
    async_register_websocket(hass)
    async_register_services(hass)
    await async_register_card(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> bool:
    """Set up Transit Commute from a config entry."""
    provider = TfnswProvider(hass, entry.data[CONF_API_KEY])
    try:
        await provider.async_validate()
        check = await provider.async_capabilities()
    except ProviderAuthError as err:
        raise ConfigEntryAuthFailed(str(err)) from err
    except ProviderError as err:
        raise ConfigEntryNotReady(str(err)) from err

    entry.runtime_data = data = _build_runtime(hass, entry, provider, check.available)
    await _async_first_refresh(data)
    # No entity listens to the alerts; keep them polling for the journeys.
    entry.async_on_unload(data.alerts.async_add_listener(lambda: None))
    # Setup has just fetched the products, so raise issues from those (not
    # for products that could not be checked); the daily re-check fetches
    # them again.
    async_update_product_issues(hass, entry, check.unknown)
    await _async_load_timetables(data)
    _schedule_checks(hass, entry)
    _reload_on_subentry_change(entry)

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: TransitCommuteConfigEntry) -> None:
    """Remove the entry's repair issues and stored route outlines."""
    async_delete_product_issues(hass, entry.entry_id)
    ir.async_delete_issue(hass, DOMAIN, f"timetable_disk_space_{entry.entry_id}")
    await async_remove_store(hass, entry.entry_id)
