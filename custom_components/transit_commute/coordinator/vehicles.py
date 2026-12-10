"""Vehicle tracking: follows each journey's next vehicle."""

from __future__ import annotations

import logging
from collections.abc import Callable, Mapping
from datetime import datetime
from typing import TYPE_CHECKING

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from ..const import DOMAIN, VEHICLE_INTERVAL
from ..geometry import Outline, approximate_outline, pick_outline, stops_away
from ..models import Capability, Leg, LineRef, Vehicle
from ..providers import Provider, ProviderAuthError, ProviderError
from ..runtime import TransitCommuteConfigEntry
from ..tracking import TrackedTrip, Tracking, match_vehicles, observe, select_trip
from .base import ProviderCoordinator
from .journey import JourneyCoordinator

if TYPE_CHECKING:
    from ..timetable import TimetableStore

_LOGGER = logging.getLogger(__package__)


def leg_outline(leg: Leg, timetables: TimetableStore, trip_id: str | None) -> Outline | None:
    """The route outline for a leg: its trip's shape, a line match, else a straight line."""
    return pick_outline(
        leg,
        timetables.outline_for_trip(trip_id) if trip_id else None,
        timetables.outlines_for(leg.line_id) if leg.line_id else [],
    ) or approximate_outline(leg)


def leg_route_ids(leg: Leg, timetables: TimetableStore, trip_id: str | None) -> tuple[str, ...]:
    """Timetable route ids of a leg: its trip's route, else every route of its line."""
    by_trip = timetables.outline_for_trip(trip_id) if trip_id else None
    if by_trip is not None:
        return (by_trip[0].route_id,)
    return tuple(o.route_id for o in timetables.outlines_for(leg.line_id)) if leg.line_id else ()


class VehiclesCoordinator(ProviderCoordinator[dict[str, Tracking]]):
    """Follows each journey's next vehicle, calling a feed only when a trip needs it."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        provider: Provider,
        journeys: Callable[[], Mapping[str, JourneyCoordinator]],
        timetables: TimetableStore,
        capabilities: Callable[[], frozenset[Capability]],
    ) -> None:
        super().__init__(
            hass, entry, provider, name=f"{DOMAIN} vehicles", interval=VEHICLE_INTERVAL
        )
        self._journeys = journeys
        self._timetables = timetables
        self._capabilities = capabilities
        self._trips: dict[str, TrackedTrip] = {}
        # Journeys whose boarded ride has ended: no more tracking until the
        # journey goes inactive, so the next bus from home is not announced
        # mid-ride or after arrival.
        self._done: set[str] = set()

    def _stale_data(self) -> dict[str, Tracking] | None:
        if self.data is None:
            return None
        return self.data if self._recently_succeeded() else None

    async def _async_fetch(self) -> dict[str, Tracking]:
        now = dt_util.now()
        trips, done = self._select_trips(now)
        vehicles = await self._async_vehicles_for(trips)
        result: dict[str, Tracking] = {}
        new_trips: dict[str, TrackedTrip] = {}
        for sid, (trip, owner) in trips.items():
            new_trips[sid], result[sid] = self._track(trip, owner, vehicles[sid], now)
        self._trips, self._done = new_trips, done
        return result

    def _select_trips(
        self, now: datetime
    ) -> tuple[dict[str, tuple[TrackedTrip, str | None]], set[str]]:
        """Each journey's trip to follow, with its owner; and the journeys done for the window."""
        trips: dict[str, tuple[TrackedTrip, str | None]] = {}
        done: set[str] = set()
        for sid, coord in self._journeys().items():
            active = coord.data is not None and coord.data.active
            if active and sid in self._done:
                done.add(sid)
                continue
            # An inactive journey's window is over: its latch is cleared.
            prev = self._trips.get(sid)
            trip = select_trip(prev, coord.data, now)
            if prev is not None and prev.boarded and (trip is None or trip.trip_id != prev.trip_id):
                # The ride has ended: done for this window.
                if active:
                    done.add(sid)
                continue
            if trip is not None:
                trips[sid] = (trip, coord.config.owner)
        return trips, done

    async def _async_vehicles_for(
        self, trips: Mapping[str, tuple[TrackedTrip, str | None]]
    ) -> dict[str, list[Vehicle]]:
        """The vehicles on each trip's feeds, fetching each feed once."""
        feeds_of: dict[str, tuple[str, ...]] = {}
        for sid, (trip, _) in trips.items():
            ref = LineRef.of_leg(trip.leg)
            feeds_of[sid] = self.provider.vehicle_feeds(ref) if ref is not None else ()
        fetched: dict[str, list[Vehicle]] = {}
        if Capability.VEHICLE_POSITIONS in self._capabilities():
            for feed in dict.fromkeys(f for feeds in feeds_of.values() for f in feeds):
                fetched[feed] = await self._async_feed(feed)
        return {
            sid: [v for feed in feeds for v in fetched.get(feed, ())]
            for sid, feeds in feeds_of.items()
        }

    def _track(
        self, trip: TrackedTrip, owner: str | None, vehicles: list[Vehicle], now: datetime
    ) -> tuple[TrackedTrip, Tracking]:
        """Match the trip's vehicle and fold the reading into its state."""
        leg = trip.leg
        vehicle, others = match_vehicles(
            trip.trip_id, vehicles, leg_route_ids(leg, self._timetables, trip.trip_id)
        )
        outline = leg_outline(leg, self._timetables, trip.trip_id)
        away = None
        if vehicle is not None and outline is not None and not outline.approximate:
            away = stops_away(outline.stops, leg.origin, vehicle.latitude, vehicle.longitude)
        person = self.hass.states.get(owner) if owner else None
        trip = observe(trip, vehicle, person, away, now)
        return trip, Tracking(
            trip_id=trip.trip_id,
            leg=trip.leg,
            vehicle=vehicle,
            others=others,
            outline=outline,
            stops_away=away,
            approaching=trip.approaching,
            boarded=trip.boarded,
        )

    async def _async_feed(self, feed: str) -> list[Vehicle]:
        """Fetch one feed; an auth error there is not the whole key's.

        A key that loses the vehicle product is caught by the daily product
        re-check, so the error takes the stale path rather than reauth.
        """
        try:
            return await self.provider.async_vehicles(feed)
        except ProviderAuthError as err:
            _LOGGER.warning("Vehicle feed %s refused the API key: %s", feed, err)
            raise ProviderError(str(err)) from err
