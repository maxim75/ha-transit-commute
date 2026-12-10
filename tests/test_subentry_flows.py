"""Journey and stop-board sub-entry flow tests."""

from dataclasses import replace

import pytest
from homeassistant.config_entries import ConfigSubentry
from homeassistant.data_entry_flow import FlowResultType

from custom_components.transit_commute.journey_config import StopBoardConfig
from custom_components.transit_commute.models import Mode, Place
from custom_components.transit_commute.providers import ProviderConnectionError
from tests.helpers import (
    T,
    bus,
    configure,
    details,
    make_departure,
    make_leg,
    make_option,
    return_details,
    start_flow,
    start_journey_flow,
)

RAILWAY = Place("200812", "Railway Square", -33.8840, 151.2010)
TOWN_HALL = Place("202210", "Town Hall", -33.8732, 151.2061)


def _journeys(entry):
    return [s for s in entry.subentries.values() if s.subentry_type == "journey"]


async def _to_destination_pick(hass, entry):
    r = await start_journey_flow(hass, entry)
    r = await configure(hass, r, {"query": "railway"})
    r = await configure(hass, r, {"stop": "200812"})
    r = await configure(hass, r, {"query": "town"})
    return await configure(hass, r, {"stop": "202210"})


async def test_add_journey_with_return(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.options = [
        bus(T(8, 6), T(8, 30)),
        make_option(make_leg(mode=Mode.TRAIN, line="T1", line_id="nsw:020T1")),
    ]
    r = await _to_destination_pick(hass, loaded_entry)
    assert r["step_id"] == "lines"
    r = await configure(hass, r, {"lines": ["nsw:74440"]})
    assert r["step_id"] == "details"
    r = await configure(hass, r, details(add_return=True))
    assert r["step_id"] == "return_details"
    r = await configure(hass, r, return_details())
    assert r["type"] is FlowResultType.CREATE_ENTRY
    out, back = sorted(_journeys(loaded_entry), key=lambda s: s.data["direction"])
    assert out.data["direction"] == "outbound"
    assert back.data["direction"] == "return"
    assert out.data["pair_id"] == back.data["pair_id"] is not None
    assert back.data["origin"]["id"] == "202210"
    assert back.data["destination"]["id"] == "200812"
    assert out.data["allowed_lines"] == ["nsw:74440"]  # a subset is kept
    assert back.data["allowed_lines"] == []  # the return starts unfiltered
    # Alerts match every line found, whatever is ticked; the return copies them.
    assert out.data["journey_lines"] == ["nsw:020T1", "nsw:74440"]
    assert back.data["journey_lines"] == ["nsw:020T1", "nsw:74440"]
    assert back.data["days"] == out.data["days"]
    assert (back.data["window_start"], back.data["window_end"]) == ("16:30:00", "19:00:00")
    assert back.title == "Work to home" == back.data["name"]
    assert out.title == "Home to work"


async def test_add_journey_without_return(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.options = [bus(T(8, 6), T(8, 30))]
    r = await _to_destination_pick(hass, loaded_entry)
    r = await configure(hass, r, {"lines": ["nsw:74440"]})
    r = await configure(hass, r, details())
    assert r["type"] is FlowResultType.CREATE_ENTRY
    (sub,) = _journeys(loaded_entry)
    assert sub.data["allowed_lines"] == []  # every line ticked means no filter
    assert sub.data["pair_id"] is None
    assert sub.data["direction"] == "outbound"
    assert sub.data["origin"]["id"] == "200812"
    assert sub.data["owner"] is None


@pytest.mark.parametrize(
    ("ticked", "stored"),
    [
        (["nsw:74440", "nsw:020T1"], []),
        (["nsw:020T1"], ["nsw:020T1"]),
        ([], []),
    ],
)
async def test_lines_step_stores_filter(hass, loaded_entry, fake_provider, ticked, stored):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.options = [
        bus(T(8, 6), T(8, 30)),
        make_option(make_leg(mode=Mode.TRAIN, line="T1", line_id="nsw:020T1")),
    ]
    r = await _to_destination_pick(hass, loaded_entry)
    r = await configure(hass, r, {"lines": ticked})
    r = await configure(hass, r, details())
    (sub,) = _journeys(loaded_entry)
    assert sub.data["allowed_lines"] == stored
    assert sub.data["journey_lines"] == ["nsw:020T1", "nsw:74440"]


async def test_lines_step_labels_and_defaults(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.options = [
        make_option(replace(make_leg(dep=T(8, 6), arr=T(8, 30)), headsign="Bondi"))
    ]
    r = await _to_destination_pick(hass, loaded_entry)
    field = next(k for k in r["data_schema"].schema if k == "lines")
    assert field.default() == ["nsw:74440"]
    options = r["data_schema"].schema[field].config["options"]
    assert options == [{"value": "nsw:74440", "label": "440 to Bondi"}]


async def test_no_options_skips_lines_step(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.options = []
    r = await _to_destination_pick(hass, loaded_entry)
    assert r["step_id"] == "details"
    r = await configure(hass, r, details())
    assert r["type"] is FlowResultType.CREATE_ENTRY
    (sub,) = _journeys(loaded_entry)
    assert sub.data["allowed_lines"] == []


async def test_plan_error_shows_cannot_connect(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.raise_on["async_plan"] = ProviderConnectionError("x")
    r = await _to_destination_pick(hass, loaded_entry)
    assert r["step_id"] == "destination_pick"
    assert r["errors"] == {"base": "cannot_connect"}


async def test_window_order_error(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    r = await _to_destination_pick(hass, loaded_entry)
    r = await configure(hass, r, details(window_start="09:00:00", window_end="07:00:00"))
    assert r["step_id"] == "details"
    assert r["errors"] == {"base": "window_order"}


async def test_return_window_order_error(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    r = await _to_destination_pick(hass, loaded_entry)
    r = await configure(hass, r, details(add_return=True))
    r = await configure(hass, r, return_details(window_start="19:00:00", window_end="19:00:00"))
    assert r["errors"] == {"base": "window_order"}
    assert not _journeys(loaded_entry)


async def test_near_home_uses_nearby_search(hass, loaded_entry, fake_provider):
    hass.states.async_set(
        "zone.home",
        "zoning",
        {"latitude": -33.8832, "longitude": 151.2070, "friendly_name": "Home"},
    )
    fake_provider.nearby = [RAILWAY]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"near": "home"})
    assert r["step_id"] == "origin_pick"
    methods = [c[0] for c in fake_provider.calls]
    assert "async_nearby_stops" in methods
    assert "async_search_stops" not in methods
    call = next(c for c in fake_provider.calls if c[0] == "async_nearby_stops")
    assert call[1] == (-33.8832, 151.2070)


async def test_near_person(hass, loaded_entry, fake_provider):
    hass.states.async_set(
        "person.sam",
        "not_home",
        {"latitude": -33.87, "longitude": 151.2, "friendly_name": "Sam"},
    )
    fake_provider.nearby = [RAILWAY]
    r = await start_journey_flow(hass, loaded_entry)
    options = (
        r["data_schema"]
        .schema[next(k for k in r["data_schema"].schema if k == "near")]
        .config["options"]
    )
    assert {"value": "person.sam", "label": "Near Sam"} in options
    r = await configure(hass, r, {"near": "person.sam"})
    assert r["step_id"] == "origin_pick"


async def test_no_stops_error(hass, loaded_entry, fake_provider):
    fake_provider.stops = []
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "nowhere"})
    assert r["step_id"] == "user"
    assert r["errors"] == {"base": "no_stops"}


async def test_query_required_error(hass, loaded_entry, fake_provider):
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {})
    assert r["errors"] == {"base": "query_required"}


async def test_search_error_shows_cannot_connect(hass, loaded_entry, fake_provider):
    fake_provider.raise_on["async_search_stops"] = ProviderConnectionError("x")
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "x"})
    assert r["errors"] == {"base": "cannot_connect"}


async def test_default_walk_from_home(hass, loaded_entry, fake_provider):
    hass.states.async_set("zone.home", "0", {"latitude": -33.8832, "longitude": 151.2070})
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    r = await _to_destination_pick(hass, loaded_entry)
    assert r["step_id"] == "details"
    key = next(k for k in r["data_schema"].schema if k == "walk_minutes")
    assert key.default() == 10  # ~560 m straight line * 1.3 / 80 m/min, rounded up


async def test_add_stop_board(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    fake_provider.departures = [
        make_departure(line="440", line_id="nsw:74440"),
        make_departure(line="333", line_id="nsw:74333", headsign="Bondi"),
    ]
    r = await start_flow(hass, loaded_entry, "stop_board")
    r = await configure(hass, r, {"query": "railway"})
    r = await configure(hass, r, {"stop": "200812"})
    assert r["step_id"] == "lines"
    r = await configure(hass, r, {})
    assert r["step_id"] == "name"
    r = await configure(hass, r, {"name": "Railway Square"})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    (sub,) = [s for s in loaded_entry.subentries.values() if s.subentry_type == "stop_board"]
    assert sub.data == {"name": "Railway Square", "stop": RAILWAY.to_dict(), "lines": []}
    assert sub.title == "Railway Square"


async def test_stop_board_with_lines_and_no_departures(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    fake_provider.departures = [make_departure()]
    r = await start_flow(hass, loaded_entry, "stop_board")
    r = await configure(hass, r, {"query": "railway"})
    r = await configure(hass, r, {"stop": "200812"})
    r = await configure(hass, r, {"lines": ["nsw:74440"]})
    r = await configure(hass, r, {"name": "Board"})
    (sub,) = [s for s in loaded_entry.subentries.values() if s.subentry_type == "stop_board"]
    assert sub.data["lines"] == ["nsw:74440"]

    fake_provider.departures = []
    r = await start_flow(hass, loaded_entry, "stop_board")
    r = await configure(hass, r, {"query": "railway"})
    r = await configure(hass, r, {"stop": "200812"})
    assert r["step_id"] == "name"


async def test_departures_error_on_pick(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    fake_provider.raise_on["async_departures"] = ProviderConnectionError("x")
    r = await start_flow(hass, loaded_entry, "stop_board")
    r = await configure(hass, r, {"query": "railway"})
    r = await configure(hass, r, {"stop": "200812"})
    assert r["step_id"] == "pick"
    assert r["errors"] == {"base": "cannot_connect"}


async def test_reconfigure_journey(hass, loaded_entry_with_journey, fake_provider):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    fake_provider.options = [bus(T(8, 6), T(8, 30)), bus(T(8, 16), T(8, 40), line_id="nsw:99")]
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    assert r["step_id"] == "reconfigure"
    key = next(k for k in r["data_schema"].schema if k == "lines")
    assert key.default() == ["nsw:74440"]
    r = await configure(
        hass,
        r,
        {
            "name": "Home to work",
            "walk_minutes": 9,
            "min_transfer_minutes": 3,
            "days": ["mon", "tue"],
            "window_start": "07:00:00",
            "window_end": "09:30:00",
            "start_zone": "zone.home",
            "lines": ["nsw:99"],
        },
    )
    assert r["type"] is FlowResultType.ABORT
    assert r["reason"] == "reconfigure_successful"
    data = entry.subentries[sub.subentry_id].data
    assert data["walk_minutes"] == 9
    assert data["days"] == ["mon", "tue"]
    assert data["allowed_lines"] == ["nsw:99"]
    assert data["origin"]["id"] == "200812"
    assert data["start_zone"] == "zone.home"


async def test_reconfigure_journey_keeps_lines_when_planner_down(
    hass, loaded_entry_with_journey, fake_provider
):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    fake_provider.raise_on["async_plan"] = ProviderConnectionError("x")
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    assert "lines" not in {str(k) for k in r["data_schema"].schema}
    assert r["errors"] == {"base": "cannot_connect"}
    r = await configure(
        hass, r, {k: v for k, v in details(walk_minutes=7).items() if k != "add_return"}
    )
    assert r["type"] is FlowResultType.ABORT
    data = entry.subentries[sub.subentry_id].data
    assert data["allowed_lines"] == ["nsw:74440"]
    assert data["walk_minutes"] == 7


async def test_reconfigure_stop_board(hass, loaded_entry, fake_provider):
    sub = ConfigSubentry(
        data=StopBoardConfig("Board", RAILWAY, frozenset()).to_data(),
        subentry_type="stop_board",
        title="Board",
        unique_id=None,
    )
    hass.config_entries.async_add_subentry(loaded_entry, sub)
    fake_provider.departures = [make_departure()]
    r = await loaded_entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    assert r["step_id"] == "reconfigure"
    r = await configure(hass, r, {"name": "Renamed", "lines": ["nsw:74440"]})
    assert r["type"] is FlowResultType.ABORT
    updated = loaded_entry.subentries[sub.subentry_id]
    assert updated.title == "Renamed"
    assert updated.data["lines"] == ["nsw:74440"]
    assert updated.data["stop"]["id"] == "200812"


@pytest.mark.parametrize("subentry_type", ["journey", "stop_board"])
async def test_flows_registered(hass, loaded_entry, subentry_type):
    r = await start_flow(hass, loaded_entry, subentry_type)
    assert r["type"] is FlowResultType.FORM
    assert r["step_id"] == "user"


async def test_reconfigure_keeps_stored_lines_not_currently_found(
    hass, loaded_entry_with_journey, fake_provider
):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    hass.config_entries.async_update_subentry(
        entry, sub, data=dict(sub.data) | {"allowed_lines": ["nsw:74440", "nsw:99999"]}
    )
    fake_provider.options = [bus(T(8, 6), T(8, 30))]
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    key = next(k for k in r["data_schema"].schema if k == "lines")
    assert key.default() == ["nsw:74440", "nsw:99999"]
    values = [o["value"] for o in r["data_schema"].schema[key].config["options"]]
    assert values == ["nsw:74440", "nsw:99999"]
    payload = {k: v for k, v in details(walk_minutes=9).items() if k != "add_return"}
    r = await configure(hass, r, payload | {"lines": ["nsw:99999"]})
    assert r["type"] is FlowResultType.ABORT
    data = entry.subentries[sub.subentry_id].data
    assert data["allowed_lines"] == ["nsw:99999"]
    assert data["walk_minutes"] == 9


async def test_reconfigure_keeps_journey_lines_when_planner_finds_none(
    hass, loaded_entry_with_journey, fake_provider
):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    hass.config_entries.async_update_subentry(
        entry, sub, data=dict(sub.data) | {"allowed_lines": [], "journey_lines": ["nsw:74440"]}
    )
    fake_provider.options = []
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    payload = {k: v for k, v in details(walk_minutes=8).items() if k != "add_return"}
    r = await configure(hass, r, payload)
    assert r["type"] is FlowResultType.ABORT
    data = entry.subentries[sub.subentry_id].data
    assert data["journey_lines"] == ["nsw:74440"]
    assert data["walk_minutes"] == 8


async def test_reconfigure_offers_stored_journey_lines(
    hass, loaded_entry_with_journey, fake_provider
):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    hass.config_entries.async_update_subentry(
        entry, sub, data=dict(sub.data) | {"allowed_lines": [], "journey_lines": ["nsw:74440"]}
    )
    # The usual line is suspended; the planner only finds a replacement bus.
    fake_provider.options = [bus(T(8, 16), T(8, 40), line_id="nsw:99")]
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    key = next(k for k in r["data_schema"].schema if k == "lines")
    offered = [o["value"] for o in r["data_schema"].schema[key].config["options"]]
    assert sorted(offered) == ["nsw:74440", "nsw:99"]
    payload = {k: v for k, v in details().items() if k != "add_return"}
    r = await configure(hass, r, payload | {"lines": ["nsw:74440"]})
    data = entry.subentries[sub.subentry_id].data
    assert data["allowed_lines"] == ["nsw:74440"]
    assert data["journey_lines"] == ["nsw:74440", "nsw:99"]


async def test_reconfigure_all_lines_ticked_clears_filter(
    hass, loaded_entry_with_journey, fake_provider
):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    hass.config_entries.async_update_subentry(
        entry, sub, data=dict(sub.data) | {"allowed_lines": ["nsw:74440", "nsw:99999"]}
    )
    fake_provider.options = [bus(T(8, 6), T(8, 30)), bus(T(8, 16), T(8, 40), line_id="nsw:99")]
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    key = next(k for k in r["data_schema"].schema if k == "lines")
    offered = [o["value"] for o in r["data_schema"].schema[key].config["options"]]
    assert sorted(offered) == ["nsw:74440", "nsw:99", "nsw:99999"]
    payload = {k: v for k, v in details().items() if k != "add_return"}
    r = await configure(hass, r, payload | {"lines": offered})
    assert r["type"] is FlowResultType.ABORT
    assert entry.subentries[sub.subentry_id].data["allowed_lines"] == []
    assert entry.subentries[sub.subentry_id].data["journey_lines"] == sorted(offered)


async def test_reconfigure_window_order_error(hass, loaded_entry_with_journey, fake_provider):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    payload = {k: v for k, v in details().items() if k != "add_return"}
    r = await configure(hass, r, payload | {"window_start": "10:00:00", "window_end": "09:00:00"})
    assert r["step_id"] == "reconfigure"
    assert r["errors"] == {"base": "window_order"}


async def test_return_aborts_when_entry_not_loaded(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    r = await _to_destination_pick(hass, loaded_entry)
    r = await configure(hass, r, details(add_return=True))
    await hass.config_entries.async_unload(loaded_entry.entry_id)
    r = await configure(hass, r, return_details())
    assert r["type"] is FlowResultType.ABORT
    assert r["reason"] == "entry_not_loaded"
    assert not _journeys(loaded_entry)


@pytest.mark.parametrize("subentry_type", ["journey", "stop_board"])
async def test_first_step_aborts_when_entry_not_loaded(
    hass, loaded_entry, fake_provider, subentry_type
):
    await hass.config_entries.async_unload(loaded_entry.entry_id)
    r = await start_flow(hass, loaded_entry, subentry_type)
    assert r["type"] is FlowResultType.ABORT
    assert r["reason"] == "entry_not_loaded"


async def test_reconfigure_aborts_when_entry_not_loaded(
    hass, loaded_entry_with_journey, fake_provider
):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    await hass.config_entries.async_unload(entry.entry_id)
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    assert r["type"] is FlowResultType.ABORT
    assert r["reason"] == "entry_not_loaded"


async def test_default_walk_tolerates_bad_home_and_caps(hass, loaded_entry, fake_provider):
    hass.states.async_set("zone.home", "0", {"latitude": "bad", "longitude": 151.2})
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    r = await _to_destination_pick(hass, loaded_entry)
    key = next(k for k in r["data_schema"].schema if k == "walk_minutes")
    assert key.default() == 5


async def test_setup_stores_line_refs(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.options = [
        make_option(
            make_leg(line="422", line_id="nsw:74440"),
            make_leg(mode=Mode.TRAIN, line="T1", line_id="nsw:020T1"),
            make_leg(mode=Mode.WALK, line=None, line_id=None),
        ),
        bus(T(8, 16), T(8, 40)),  # duplicate line_id
    ]
    r = await _to_destination_pick(hass, loaded_entry)
    r = await configure(hass, r, {"lines": ["nsw:74440", "nsw:020T1"]})
    await configure(hass, r, details())
    (sub,) = _journeys(loaded_entry)
    assert sub.data["line_refs"] == [
        {"mode": "train", "line": "T1", "line_id": "nsw:020T1"},
        {"mode": "bus", "line": "422", "line_id": "nsw:74440"},
    ]


async def test_return_copies_line_refs(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY, TOWN_HALL]
    fake_provider.options = [make_option(make_leg(line="422", line_id="nsw:74440"))]
    r = await _to_destination_pick(hass, loaded_entry)
    r = await configure(hass, r, {"lines": ["nsw:74440"]})
    r = await configure(hass, r, details(add_return=True))
    await configure(hass, r, return_details())
    out, back = sorted(_journeys(loaded_entry), key=lambda s: s.data["direction"])
    expected = [{"mode": "bus", "line": "422", "line_id": "nsw:74440"}]
    assert out.data["line_refs"] == back.data["line_refs"] == expected


async def test_reconfigure_keeps_refs_when_no_lines_found(
    hass, loaded_entry_with_journey, fake_provider
):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    stored = [{"mode": "bus", "line": "422", "line_id": "nsw:74440"}]
    hass.config_entries.async_update_subentry(
        entry, sub, data=dict(sub.data) | {"line_refs": stored}
    )
    fake_provider.options = []
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    payload = {k: v for k, v in details(walk_minutes=8).items() if k != "add_return"}
    await configure(hass, r, payload)
    assert entry.subentries[sub.subentry_id].data["line_refs"] == stored


async def test_reconfigure_merges_refs_new_wins(hass, loaded_entry_with_journey, fake_provider):
    entry = loaded_entry_with_journey
    sub = next(iter(entry.subentries.values()))
    stored = [
        {"mode": "bus", "line": "old", "line_id": "nsw:74440"},
        {"mode": "bus", "line": "X", "line_id": "nsw:11"},
    ]
    hass.config_entries.async_update_subentry(
        entry, sub, data=dict(sub.data) | {"line_refs": stored}
    )
    fake_provider.options = [make_option(make_leg(line="440", line_id="nsw:74440"))]
    r = await entry.start_subentry_reconfigure_flow(hass, sub.subentry_id)
    payload = {k: v for k, v in details().items() if k != "add_return"}
    await configure(hass, r, payload | {"lines": ["nsw:74440"]})
    assert entry.subentries[sub.subentry_id].data["line_refs"] == [
        {"mode": "bus", "line": "X", "line_id": "nsw:11"},
        {"mode": "bus", "line": "440", "line_id": "nsw:74440"},
    ]


# --- typeahead-style search -------------------------------------------------

TOWN_HALL_STATION = Place(
    "10101101", "Town Hall Station, Sydney", modes=(Mode.BUS, Mode.TRAIN, Mode.METRO)
)
TOWN_HALL_LR = Place("2000449", "Town Hall Light Rail, Sydney", modes=(Mode.LIGHT_RAIL,))


def _pick_options(result):
    field = next(k for k in result["data_schema"].schema if k == "stop")
    return result["data_schema"].schema[field].config["options"]


def _suggested_query(result):
    field = next(k for k in result["data_schema"].schema if k == "query")
    return (field.description or {}).get("suggested_value")


async def test_partial_name_lists_every_mode_labelled(hass, loaded_entry, fake_provider):
    fake_provider.stops = [TOWN_HALL_STATION, TOWN_HALL_LR, RAILWAY]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "Town H"})
    assert r["step_id"] == "origin_pick"
    assert _pick_options(r) == [
        {"value": "10101101", "label": "Town Hall Station, Sydney · Train, Metro, Bus"},
        {"value": "2000449", "label": "Town Hall Light Rail, Sydney · Light rail"},
        {"value": "200812", "label": "Railway Square"},  # no modes known: name only
    ]
    assert _suggested_query(r) == "Town H"
    call = next(c for c in fake_provider.calls if c[0] == "async_search_stops")
    assert call[1] == ("Town H",)
    assert call[2] == {"limit": 20}


async def test_pick_step_searches_again_with_a_new_name(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "rail"})
    fake_provider.stops = [TOWN_HALL_STATION, TOWN_HALL_LR]
    r = await configure(hass, r, {"query": "Town H"})
    assert r["step_id"] == "origin_pick"
    assert not r["errors"]
    assert [o["value"] for o in _pick_options(r)] == ["10101101", "2000449"]
    assert _suggested_query(r) == "Town H"
    # The same name with a stop ticked picks it.
    r = await configure(hass, r, {"query": "Town H", "stop": "2000449"})
    assert r["step_id"] == "destination"


async def test_pick_step_needs_a_stop_or_a_new_name(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "rail"})
    r = await configure(hass, r, {"query": "rail"})
    assert r["step_id"] == "origin_pick"
    assert r["errors"] == {"base": "stop_required"}


async def test_pick_step_failed_search_keeps_results(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "rail"})
    fake_provider.stops = []
    r = await configure(hass, r, {"query": "zzz"})
    assert r["errors"] == {"base": "no_stops"}
    assert [o["value"] for o in _pick_options(r)] == ["200812"]
    assert _suggested_query(r) == "zzz"  # the typed name stays to edit
    r = await configure(hass, r, {"query": "rail", "stop": "200812"})
    assert r["step_id"] == "destination"


async def test_destination_pick_searches_again(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "rail"})
    r = await configure(hass, r, {"stop": "200812"})
    r = await configure(hass, r, {"query": "tow"})
    fake_provider.stops = [TOWN_HALL_LR]
    r = await configure(hass, r, {"query": "Town H"})
    assert r["step_id"] == "destination_pick"
    assert _pick_options(r) == [
        {"value": "2000449", "label": "Town Hall Light Rail, Sydney · Light rail"}
    ]


async def test_board_pick_searches_again(hass, loaded_entry, fake_provider):
    fake_provider.stops = [RAILWAY]
    r = await start_flow(hass, loaded_entry, "stop_board")
    r = await configure(hass, r, {"query": "rail"})
    assert r["step_id"] == "pick"
    fake_provider.stops = [TOWN_HALL_STATION]
    r = await configure(hass, r, {"query": "Town H"})
    assert r["step_id"] == "pick"
    assert _pick_options(r)[0]["label"] == "Town Hall Station, Sydney · Train, Metro, Bus"
    r = await configure(hass, r, {"query": "Town H"})
    assert r["errors"] == {"base": "stop_required"}


async def test_nearby_pick_has_empty_search_box(hass, loaded_entry, fake_provider):
    hass.states.async_set("zone.home", "0", {"latitude": -33.88, "longitude": 151.2})
    fake_provider.nearby = [TOWN_HALL_LR]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"near": "home"})
    assert r["step_id"] == "origin_pick"
    assert _suggested_query(r) is None
    fake_provider.stops = [RAILWAY]
    r = await configure(hass, r, {"query": "rail"})
    assert [o["value"] for o in _pick_options(r)] == ["200812"]
