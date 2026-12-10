"""Stop-board sub-entry flow: add or reconfigure a stop board."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import SubentryFlowResult
from homeassistant.helpers.selector import TextSelector

from ..journey_config import StopBoardConfig
from ..models import Place
from ..providers import ProviderError
from .common import StopSubentryFlow, line_options, lines_from_departures, select


class StopBoardSubentryFlow(StopSubentryFlow):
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
                self._line_labels = lines_from_departures(departures)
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
                    vol.Optional("lines", default=[]): select(
                        line_options(self._line_labels), multiple=True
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
            labels = lines_from_departures(await self._provider.async_departures(stored.stop.id))
        except ProviderError:
            errors["base"] = "cannot_connect"
        fields: dict[Any, Any] = {vol.Required("name", default=stored.name): TextSelector()}
        if labels:
            labels |= {line: line for line in stored.lines if line not in labels}
            fields[vol.Optional("lines", default=sorted(stored.lines))] = select(
                line_options(labels), multiple=True
            )
        return self.async_show_form(
            step_id="reconfigure", data_schema=vol.Schema(fields), errors=errors
        )
