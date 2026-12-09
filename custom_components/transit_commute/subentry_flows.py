"""Sub-entry flows: journeys and stop boards."""

from __future__ import annotations

from datetime import time
from types import MappingProxyType
from typing import Any
from uuid import uuid4

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntryState,
    ConfigSubentry,
    ConfigSubentryFlow,
    SubentryFlowResult,
)
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TimeSelector,
)

from .const import (
    DEFAULT_DAYS,
    DEFAULT_MIN_TRANSFER_MIN,
    DEFAULT_OUTBOUND_WINDOW,
    DEFAULT_RETURN_WINDOW,
    DEFAULT_WALK_MIN,
    SUBENTRY_JOURNEY,
)
from .journey_config import JourneyConfig, StopBoardConfig
from .models import LineRef, Place
from .position import distance_m, walk_minutes_from_distance
from .providers import Provider, ProviderError
from .runtime import TransitCommuteConfigEntry
from .schedule import WEEKDAYS

HOME = "zone.home"
NEAR_HOME = "home"


def _select(options: list[SelectOptionDict], *, multiple: bool = False) -> SelectSelector:
    return SelectSelector(
        SelectSelectorConfig(
            options=options,
            multiple=multiple,
            mode=SelectSelectorMode.LIST if multiple else SelectSelectorMode.DROPDOWN,
        )
    )


def _minutes(maximum: int) -> NumberSelector:
    return NumberSelector(
        NumberSelectorConfig(min=0, max=maximum, step=1, mode=NumberSelectorMode.BOX)
    )


def _window_ok(start: str, end: str) -> bool:
    return time.fromisoformat(end) > time.fromisoformat(start)


def _lines_from_options(options: list) -> dict[str, str]:
    """Distinct transit lines of trip options as {line_id: label}."""
    lines: dict[str, str] = {}
    for option in options:
        for leg in option.transit_legs:
            if leg.line_id is None or leg.line_id in lines:
                continue
            name = leg.line or leg.line_id
            lines[leg.line_id] = f"{name} to {leg.headsign}" if leg.headsign else name
    return lines


def _line_refs_from_options(options: list) -> list[dict]:
    """One line ref per distinct transit line of trip options, sorted by line id."""
    refs: dict[str, LineRef] = {}
    for option in options:
        for leg in option.transit_legs:
            ref = LineRef.of_leg(leg)
            if ref is not None and ref.line_id not in refs:
                refs[ref.line_id] = ref
    return [refs[line_id].to_dict() for line_id in sorted(refs)]


def _lines_from_departures(departures: list) -> dict[str, str]:
    """Distinct lines of departures as {line_id: label}."""
    lines: dict[str, str] = {}
    for dep in departures:
        if dep.line_id is None or dep.line_id in lines:
            continue
        name = dep.line or dep.line_id
        lines[dep.line_id] = f"{name} to {dep.headsign}" if dep.headsign else name
    return lines


def _line_options(lines: dict[str, str]) -> list[SelectOptionDict]:
    return [SelectOptionDict(value=k, label=v) for k, v in lines.items()]


def _allowed_lines(selected: list[str], offered: dict[str, str]) -> list[str]:
    """The line filter to store: none when every offered line is ticked (or none is)."""
    if set(selected) >= set(offered):
        return []
    return sorted(selected)


class _StopSubentryFlow(ConfigSubentryFlow):
    """Shared helpers: provider access and stop search."""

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
            fields[vol.Optional("near")] = _select(near_options)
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
                places = await self._provider.async_search_stops(query)
        except ProviderError:
            return [], "cannot_connect"
        return (places, None) if places else ([], "no_stops")

    @staticmethod
    def _pick_schema(places: list[Place]) -> vol.Schema:
        return vol.Schema(
            {
                vol.Required("stop"): _select(
                    [SelectOptionDict(value=p.id, label=p.name) for p in places]
                )
            }
        )


class JourneySubentryFlow(_StopSubentryFlow):
    """Add or reconfigure a journey, optionally with its return trip."""

    def __init__(self) -> None:
        """Initialise the flow."""
        self._results: dict[str, Place] = {}
        self._origin: Place | None = None
        self._destination: Place | None = None
        self._line_labels: dict[str, str] = {}
        self._line_refs: list[dict] = []
        self._allowed_lines: list[str] = []
        self._outbound: dict[str, Any] = {}
        self._lines_offered = False

    # --- search and pick -------------------------------------------------

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """Search for the origin."""
        if not self._entry_loaded():
            return self.async_abort(reason="entry_not_loaded")
        errors: dict[str, str] = {}
        if user_input is not None:
            places, error = await self._search(user_input)
            if error is None:
                self._results = {p.id: p for p in places}
                return await self.async_step_origin_pick()
            errors["base"] = error
        return self.async_show_form(
            step_id="user",
            data_schema=self._search_schema(user_input, with_near=True),
            errors=errors,
        )

    async def async_step_origin_pick(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Pick the origin stop."""
        if user_input is not None:
            self._origin = self._results[user_input["stop"]]
            return await self.async_step_destination()
        return self.async_show_form(
            step_id="origin_pick", data_schema=self._pick_schema(list(self._results.values()))
        )

    async def async_step_destination(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Search for the destination."""
        errors: dict[str, str] = {}
        if user_input is not None:
            places, error = await self._search({"query": user_input["query"]})
            if error is None:
                self._results = {p.id: p for p in places}
                return await self.async_step_destination_pick()
            errors["base"] = error
        return self.async_show_form(
            step_id="destination",
            data_schema=self.add_suggested_values_to_schema(
                vol.Schema({vol.Required("query"): TextSelector()}), user_input
            ),
            errors=errors,
        )

    async def async_step_destination_pick(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Pick the destination, then look up the lines that serve the trip."""
        errors: dict[str, str] = {}
        if user_input is not None:
            destination = self._results[user_input["stop"]]
            assert self._origin is not None
            try:
                options = await self._provider.async_plan(self._origin.id, destination.id)
            except ProviderError:
                errors["base"] = "cannot_connect"
            else:
                self._destination = destination
                self._line_labels = _lines_from_options(options)
                self._line_refs = _line_refs_from_options(options)
                if self._line_labels:
                    return await self.async_step_lines()
                self._allowed_lines = []
                return await self.async_step_details()
        return self.async_show_form(
            step_id="destination_pick",
            data_schema=self._pick_schema(list(self._results.values())),
            errors=errors,
        )

    async def async_step_lines(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Choose which lines count; all are ticked to start with."""
        if user_input is not None:
            self._allowed_lines = _allowed_lines(user_input["lines"], self._line_labels)
            return await self.async_step_details()
        return self.async_show_form(
            step_id="lines",
            data_schema=vol.Schema(
                {
                    vol.Required("lines", default=list(self._line_labels)): _select(
                        _line_options(self._line_labels), multiple=True
                    )
                }
            ),
        )

    # --- details ---------------------------------------------------------

    def _default_walk(self) -> int:
        origin = self._origin
        coords = self._near_coordinates(NEAR_HOME)
        if coords is None or origin is None or origin.latitude is None or origin.longitude is None:
            return DEFAULT_WALK_MIN
        return min(
            walk_minutes_from_distance(distance_m(*coords, origin.latitude, origin.longitude)), 120
        )

    @staticmethod
    def _details_schema(
        *,
        name: str,
        walk: int,
        transfer: int,
        days: list[str],
        window: tuple[str, str],
        owner: str | None,
        start_zone: str | None,
        add_return: bool | None,
        lines: dict[str, str] | None = None,
        selected_lines: list[str] | None = None,
    ) -> vol.Schema:
        fields: dict[Any, Any] = {vol.Required("name", default=name): TextSelector()}
        if lines:
            fields[vol.Required("lines", default=selected_lines or list(lines))] = _select(
                _line_options(lines), multiple=True
            )
        fields |= {
            vol.Required("walk_minutes", default=walk): _minutes(120),
            vol.Required("min_transfer_minutes", default=transfer): _minutes(60),
            vol.Required("days", default=days): vol.All(
                _select(
                    [SelectOptionDict(value=d, label=d.capitalize()) for d in WEEKDAYS],
                    multiple=True,
                ),
                vol.Length(min=1),
            ),
            vol.Required("window_start", default=window[0]): TimeSelector(),
            vol.Required("window_end", default=window[1]): TimeSelector(),
            vol.Optional("owner", description={"suggested_value": owner}): EntitySelector(
                EntitySelectorConfig(domain="person")
            ),
            vol.Optional("start_zone", description={"suggested_value": start_zone}): EntitySelector(
                EntitySelectorConfig(domain="zone")
            ),
        }
        if add_return is not None:
            fields[vol.Optional("add_return", default=add_return)] = BooleanSelector()
        return vol.Schema(fields)

    async def async_step_details(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Name, walk, transfer, schedule, owner and zone."""
        assert self._origin is not None and self._destination is not None
        errors: dict[str, str] = {}
        if user_input is not None:
            if not _window_ok(user_input["window_start"], user_input["window_end"]):
                errors["base"] = "window_order"
            else:
                self._outbound = {
                    "name": user_input["name"],
                    "origin": self._origin.to_dict(),
                    "destination": self._destination.to_dict(),
                    "allowed_lines": sorted(self._allowed_lines),
                    # Every line found, ticked or not: alerts on them count.
                    "journey_lines": sorted(self._line_labels),
                    "line_refs": self._line_refs,
                    "walk_minutes": int(user_input["walk_minutes"]),
                    "min_transfer_minutes": int(user_input["min_transfer_minutes"]),
                    "days": [d for d in WEEKDAYS if d in user_input["days"]],
                    "window_start": user_input["window_start"],
                    "window_end": user_input["window_end"],
                    "owner": user_input.get("owner"),
                    "start_zone": user_input.get("start_zone"),
                    "direction": "outbound",
                    "pair_id": None,
                }
                if user_input.get("add_return"):
                    return await self.async_step_return_details()
                return self.async_create_entry(title=user_input["name"], data=self._outbound)
        source = user_input or {}
        schema = self._details_schema(
            name=source.get("name", f"{self._origin.name} to {self._destination.name}"),
            walk=int(source.get("walk_minutes", self._default_walk())),
            transfer=int(source.get("min_transfer_minutes", DEFAULT_MIN_TRANSFER_MIN)),
            days=source.get("days", list(DEFAULT_DAYS)),
            window=(
                source.get("window_start", DEFAULT_OUTBOUND_WINDOW[0]),
                source.get("window_end", DEFAULT_OUTBOUND_WINDOW[1]),
            ),
            owner=source.get("owner"),
            start_zone=source.get("start_zone", HOME),
            add_return=bool(source.get("add_return", False)),
        )
        return self.async_show_form(step_id="details", data_schema=schema, errors=errors)

    async def async_step_return_details(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Configure the linked return trip, then create both sub-entries."""
        assert self._origin is not None and self._destination is not None
        errors: dict[str, str] = {}
        if user_input is not None:
            if not _window_ok(user_input["window_start"], user_input["window_end"]):
                errors["base"] = "window_order"
            else:
                pair_id = uuid4().hex
                back = self._outbound | {
                    "name": user_input["name"],
                    "origin": self._destination.to_dict(),
                    "destination": self._origin.to_dict(),
                    # The lines found were for the outbound trip; narrow the
                    # return later with Reconfigure, which plans it. Line ids
                    # ignore direction, so journey_lines carry over.
                    "allowed_lines": [],
                    "walk_minutes": int(user_input["walk_minutes"]),
                    "window_start": user_input["window_start"],
                    "window_end": user_input["window_end"],
                    "start_zone": user_input.get("start_zone"),
                    "direction": "return",
                    "pair_id": pair_id,
                }
                if not self._entry_loaded():
                    return self.async_abort(reason="entry_not_loaded")
                self.hass.config_entries.async_add_subentry(
                    self._get_entry(),
                    ConfigSubentry(
                        data=MappingProxyType(back),
                        subentry_type=SUBENTRY_JOURNEY,
                        title=back["name"],
                        unique_id=None,
                    ),
                )
                return self.async_create_entry(
                    title=self._outbound["name"], data=self._outbound | {"pair_id": pair_id}
                )
        source = user_input or {}
        schema = vol.Schema(
            {
                vol.Required(
                    "name",
                    default=source.get("name", f"{self._destination.name} to {self._origin.name}"),
                ): TextSelector(),
                vol.Required(
                    "walk_minutes", default=int(source.get("walk_minutes", DEFAULT_WALK_MIN))
                ): _minutes(120),
                vol.Required(
                    "window_start", default=source.get("window_start", DEFAULT_RETURN_WINDOW[0])
                ): TimeSelector(),
                vol.Required(
                    "window_end", default=source.get("window_end", DEFAULT_RETURN_WINDOW[1])
                ): TimeSelector(),
                vol.Optional(
                    "start_zone", description={"suggested_value": source.get("start_zone")}
                ): EntitySelector(EntitySelectorConfig(domain="zone")),
            }
        )
        return self.async_show_form(step_id="return_details", data_schema=schema, errors=errors)

    # --- reconfigure -----------------------------------------------------

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Edit details and lines; stops cannot be changed."""
        if not self._entry_loaded():
            return self.async_abort(reason="entry_not_loaded")
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        stored = JourneyConfig.from_data(subentry.data)
        errors: dict[str, str] = {}
        if user_input is None:
            self._line_labels = {}
            self._line_refs = []
            try:
                options = await self._provider.async_plan(stored.origin.id, stored.destination.id)
            except ProviderError:
                errors["base"] = "cannot_connect"
            else:
                self._line_labels = _lines_from_options(options)
                self._line_refs = _line_refs_from_options(options)
                if self._line_labels:
                    # Stored lines stay on offer, a suspended usual line included.
                    self._line_labels |= {
                        line: line
                        for line in sorted(stored.allowed_lines | stored.journey_lines)
                        if line not in self._line_labels
                    }
        elif not _window_ok(user_input["window_start"], user_input["window_end"]):
            errors["base"] = "window_order"
        else:
            data = dict(subentry.data) | {
                "name": user_input["name"],
                "walk_minutes": int(user_input["walk_minutes"]),
                "min_transfer_minutes": int(user_input["min_transfer_minutes"]),
                "days": [d for d in WEEKDAYS if d in user_input["days"]],
                "window_start": user_input["window_start"],
                "window_end": user_input["window_end"],
                "owner": user_input.get("owner"),
                "start_zone": user_input.get("start_zone"),
            }
            if "lines" in user_input:
                data["allowed_lines"] = _allowed_lines(user_input["lines"], self._line_labels)
                data["journey_lines"] = sorted(self._line_labels)
                # New refs win over stored ones with the same line id.
                merged = {r["line_id"]: r for r in (d.to_dict() for d in stored.line_refs)}
                merged |= {r["line_id"]: r for r in self._line_refs}
                data["line_refs"] = [merged[line_id] for line_id in sorted(merged)]
            else:  # the planner found no lines: keep the stored ones
                data["journey_lines"] = sorted(stored.journey_lines)
            return self.async_update_and_abort(entry, subentry, title=user_input["name"], data=data)
        source = user_input or {}
        schema = self._details_schema(
            name=source.get("name", stored.name),
            walk=int(source.get("walk_minutes", stored.walk_minutes)),
            transfer=int(source.get("min_transfer_minutes", stored.min_transfer_minutes)),
            days=source.get("days", [d for d in WEEKDAYS if d in stored.window.days]),
            window=(
                source.get("window_start", stored.window.start.isoformat()),
                source.get("window_end", stored.window.end.isoformat()),
            ),
            owner=source.get("owner", stored.owner),
            start_zone=source.get("start_zone", stored.start_zone),
            add_return=None,
            lines=self._line_labels,
            selected_lines=source.get("lines", sorted(stored.allowed_lines)),
        )
        return self.async_show_form(step_id="reconfigure", data_schema=schema, errors=errors)


class StopBoardSubentryFlow(_StopSubentryFlow):
    """Add or reconfigure a stop board."""

    def __init__(self) -> None:
        """Initialise the flow."""
        self._results: dict[str, Place] = {}
        self._stop: Place | None = None
        self._line_labels: dict[str, str] = {}
        self._lines: list[str] = []

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """Search for the stop."""
        if not self._entry_loaded():
            return self.async_abort(reason="entry_not_loaded")
        errors: dict[str, str] = {}
        if user_input is not None:
            places, error = await self._search(user_input)
            if error is None:
                self._results = {p.id: p for p in places}
                return await self.async_step_pick()
            errors["base"] = error
        return self.async_show_form(
            step_id="user",
            data_schema=self._search_schema(user_input, with_near=True),
            errors=errors,
        )

    async def async_step_pick(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """Pick the stop, then look up the lines that serve it."""
        errors: dict[str, str] = {}
        if user_input is not None:
            stop = self._results[user_input["stop"]]
            try:
                departures = await self._provider.async_departures(stop.id)
            except ProviderError:
                errors["base"] = "cannot_connect"
            else:
                self._stop = stop
                self._line_labels = _lines_from_departures(departures)
                if self._line_labels:
                    return await self.async_step_lines()
                return await self.async_step_name()
        return self.async_show_form(
            step_id="pick",
            data_schema=self._pick_schema(list(self._results.values())),
            errors=errors,
        )

    async def async_step_lines(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Optionally limit the board to some lines; none means all."""
        if user_input is not None:
            self._lines = list(user_input.get("lines", []))
            return await self.async_step_name()
        return self.async_show_form(
            step_id="lines",
            data_schema=vol.Schema(
                {
                    vol.Optional("lines", default=[]): _select(
                        _line_options(self._line_labels), multiple=True
                    )
                }
            ),
        )

    async def async_step_name(self, user_input: dict[str, Any] | None = None) -> SubentryFlowResult:
        """Name the board and create it."""
        assert self._stop is not None
        if user_input is not None:
            config = StopBoardConfig(user_input["name"], self._stop, frozenset(self._lines))
            return self.async_create_entry(title=config.name, data=config.to_data())
        return self.async_show_form(
            step_id="name",
            data_schema=vol.Schema({vol.Required("name", default=self._stop.name): TextSelector()}),
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> SubentryFlowResult:
        """Edit the name and lines."""
        if not self._entry_loaded():
            return self.async_abort(reason="entry_not_loaded")
        entry = self._get_entry()
        subentry = self._get_reconfigure_subentry()
        stored = StopBoardConfig.from_data(subentry.data)
        errors: dict[str, str] = {}
        if user_input is not None:
            data = dict(subentry.data) | {"name": user_input["name"]}
            if "lines" in user_input:
                data["lines"] = sorted(user_input["lines"])
            return self.async_update_and_abort(entry, subentry, title=user_input["name"], data=data)
        labels: dict[str, str] = {}
        try:
            labels = _lines_from_departures(await self._provider.async_departures(stored.stop.id))
        except ProviderError:
            errors["base"] = "cannot_connect"
        fields: dict[Any, Any] = {vol.Required("name", default=stored.name): TextSelector()}
        if labels:
            labels |= {line: line for line in stored.lines if line not in labels}
            fields[vol.Optional("lines", default=sorted(stored.lines))] = _select(
                _line_options(labels), multiple=True
            )
        return self.async_show_form(
            step_id="reconfigure", data_schema=vol.Schema(fields), errors=errors
        )
