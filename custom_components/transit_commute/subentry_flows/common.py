"""Shared sub-entry flow helpers: selectors, line lists and stop search."""

from __future__ import annotations

from datetime import time
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntryState,
    ConfigSubentryFlow,
    SubentryFlowResult,
)
from homeassistant.helpers.selector import (
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
)

from ..models import LineRef, Mode, Place
from ..providers import Provider, ProviderError
from ..runtime import TransitCommuteConfigEntry
from ..schedule import WEEKDAYS

HOME = "zone.home"
# Search results to offer: enough to cover a busy name, e.g. every "Town Hall" stop.
SEARCH_LIMIT = 20

# How each mode reads next to a stop name, in the order they are listed.
MODE_LABELS: dict[Mode, str] = {
    Mode.TRAIN: "Train",
    Mode.METRO: "Metro",
    Mode.LIGHT_RAIL: "Light rail",
    Mode.FERRY: "Ferry",
    Mode.BUS: "Bus",
    Mode.COACH: "Coach",
    Mode.SCHOOL_BUS: "School bus",
    Mode.ON_DEMAND: "On demand",
}
NEAR_HOME = "home"


def select(options: list[SelectOptionDict], *, multiple: bool = False) -> SelectSelector:
    return SelectSelector(
        SelectSelectorConfig(
            options=options,
            multiple=multiple,
            mode=SelectSelectorMode.LIST if multiple else SelectSelectorMode.DROPDOWN,
        )
    )


def minutes(maximum: int) -> NumberSelector:
    return NumberSelector(
        NumberSelectorConfig(min=0, max=maximum, step=1, mode=NumberSelectorMode.BOX)
    )


def place_label(place: Place) -> str:
    """A stop's name with the modes serving it, e.g. "Town Hall Station · Train, Bus"."""
    modes = [label for mode, label in MODE_LABELS.items() if mode in place.modes]
    return f"{place.name} · {', '.join(modes)}" if modes else place.name


def window_errors(user_input: dict[str, Any]) -> dict[str, str]:
    """Form errors for a window whose end is not after its start."""
    start, end = user_input["window_start"], user_input["window_end"]
    if time.fromisoformat(end) > time.fromisoformat(start):
        return {}
    return {"base": "window_order"}


def trip_fields(user_input: dict[str, Any]) -> dict[str, Any]:
    """Stored fields every journey form asks for: name, walk, window and zone."""
    return {
        "name": user_input["name"],
        "walk_minutes": int(user_input["walk_minutes"]),
        "window_start": user_input["window_start"],
        "window_end": user_input["window_end"],
        "start_zone": user_input.get("start_zone"),
    }


def details_fields(user_input: dict[str, Any]) -> dict[str, Any]:
    """Stored fields of the full details form: trip fields, transfer, days and owner."""
    return trip_fields(user_input) | {
        "min_transfer_minutes": int(user_input["min_transfer_minutes"]),
        "days": [d for d in WEEKDAYS if d in user_input["days"]],
        "owner": user_input.get("owner"),
    }


def lines_from_options(options: list) -> dict[str, str]:
    """Distinct transit lines of trip options as {line_id: label}."""
    lines: dict[str, str] = {}
    for option in options:
        for leg in option.transit_legs:
            if leg.line_id is None or leg.line_id in lines:
                continue
            name = leg.line or leg.line_id
            lines[leg.line_id] = f"{name} to {leg.headsign}" if leg.headsign else name
    return lines


def line_refs_from_options(options: list) -> list[dict]:
    """One line ref per distinct transit line of trip options, sorted by line id."""
    refs: dict[str, LineRef] = {}
    for option in options:
        for leg in option.transit_legs:
            ref = LineRef.of_leg(leg)
            if ref is not None and ref.line_id not in refs:
                refs[ref.line_id] = ref
    return [refs[line_id].to_dict() for line_id in sorted(refs)]


def lines_from_departures(departures: list) -> dict[str, str]:
    """Distinct lines of departures as {line_id: label}."""
    lines: dict[str, str] = {}
    for dep in departures:
        if dep.line_id is None or dep.line_id in lines:
            continue
        name = dep.line or dep.line_id
        lines[dep.line_id] = f"{name} to {dep.headsign}" if dep.headsign else name
    return lines


def line_options(lines: dict[str, str]) -> list[SelectOptionDict]:
    return [SelectOptionDict(value=k, label=v) for k, v in lines.items()]


def allowed_lines(selected: list[str], offered: dict[str, str]) -> list[str]:
    """The line filter to store: none when every offered line is ticked (or none is)."""
    if set(selected) >= set(offered):
        return []
    return sorted(selected)


class StopSubentryFlow(ConfigSubentryFlow):
    """Shared helpers: provider access and stop search."""

    _results: dict[str, Place]
    # The name searched for the results now held; None after a nearby search.
    _query: str | None = None

    @property
    def _provider(self) -> Provider:
        entry: TransitCommuteConfigEntry = self._get_entry()  # type: ignore[assignment]
        return entry.runtime_data.provider

    def _entry_loaded(self) -> bool:
        """Whether the API-key entry is set up, so its provider can be used."""
        entry = self.hass.config_entries.async_get_entry(self._entry_id)
        return entry is not None and entry.state is ConfigEntryState.LOADED

    def _home_state(self):
        return self.hass.states.get(HOME)

    def _near_options(self) -> list[SelectOptionDict]:
        """Where to search around: home, then each person with a position."""
        options: list[SelectOptionDict] = []
        home = self._home_state()
        if home and "latitude" in home.attributes and "longitude" in home.attributes:
            options.append(SelectOptionDict(value=NEAR_HOME, label="Near home"))
        for state in self.hass.states.async_all("person"):
            if "latitude" in state.attributes and "longitude" in state.attributes:
                options.append(SelectOptionDict(value=state.entity_id, label=f"Near {state.name}"))
        return options

    def _near_coordinates(self, near: str) -> tuple[float, float] | None:
        state = self._home_state() if near == NEAR_HOME else self.hass.states.get(near)
        if state is None:
            return None
        try:
            return float(state.attributes["latitude"]), float(state.attributes["longitude"])
        except KeyError, TypeError, ValueError:
            return None

    def _search_schema(self, user_input: dict[str, Any] | None, *, with_near: bool) -> vol.Schema:
        fields: dict[Any, Any] = {vol.Optional("query"): TextSelector()}
        near_options = self._near_options() if with_near else []
        if near_options:
            fields[vol.Optional("near")] = select(near_options)
        return self.add_suggested_values_to_schema(vol.Schema(fields), user_input)

    async def _search(self, user_input: dict[str, Any]) -> tuple[list[Place], str | None]:
        """Run the search; return (places, error key)."""
        near = user_input.get("near")
        query = (user_input.get("query") or "").strip()
        if not near and not query:
            return [], "query_required"
        try:
            if near:
                coords = self._near_coordinates(near)
                if coords is None:
                    return [], "no_stops"
                places = await self._provider.async_nearby_stops(*coords)
            else:
                places = await self._provider.async_search_stops(query, limit=SEARCH_LIMIT)
        except ProviderError:
            return [], "cannot_connect"
        return (places, None) if places else ([], "no_stops")

    async def _async_search_into(self, user_input: dict[str, Any]) -> str | None:
        """Search and keep the results to pick from; return an error key, if any."""
        places, error = await self._search(user_input)
        if error is None:
            self._results = {p.id: p for p in places}
            near = user_input.get("near")
            self._query = None if near else (user_input.get("query") or "").strip()
        return error

    async def _async_pick(self, user_input: dict[str, Any]) -> tuple[Place | None, dict[str, str]]:
        """Handle a pick form: a new search term searches again, else take the ticked stop."""
        query = (user_input.get("query") or "").strip()
        if query and query != self._query:
            error = await self._async_search_into({"query": query})
            return None, ({"base": error} if error else {})
        stop = user_input.get("stop")
        if stop in self._results:
            return self._results[stop], {}
        return None, {"base": "stop_required"}

    def _pick_form(
        self, step_id: str, errors: dict[str, str] | None = None, query: str | None = None
    ) -> SubentryFlowResult:
        """The results, labelled with their modes, and a box to search again."""
        options = [
            SelectOptionDict(value=p.id, label=place_label(p)) for p in self._results.values()
        ]
        schema = vol.Schema(
            {
                vol.Optional("stop"): SelectSelector(
                    SelectSelectorConfig(options=options, mode=SelectSelectorMode.LIST)
                ),
                vol.Optional("query"): TextSelector(),
            }
        )
        query = query or self._query
        return self.async_show_form(
            step_id=step_id,
            data_schema=self.add_suggested_values_to_schema(
                schema, {"query": query} if query else {}
            ),
            errors=errors or {},
        )
