# Transit Commute Integration Core Implementation Plan (Plan 2 of 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A HACS-installable Home Assistant integration `transit_commute` that sets up a TfNSW API key in the UI. It lets users add journeys (with an optional linked return trip) and stop boards, and exposes leave-by, status, delay, disruption and connection-risk entities. It adds a mute switch, an update event, a `transit_commute/details` websocket command and a `plan_trip` response service.

**Architecture:** A provider layer (`providers/`) turns `tfnsw-trip-planner` 1.6.0 objects into provider-neutral models (`models.py`). Everything above the provider (pure logic modules, coordinators, entities, websocket) sees only those models. Pure modules (`schedule.py`, `position.py`, `planning.py`, `disruption.py`) hold every rule from the spec and are unit-tested without HA. Coordinators call the provider only inside a journey's active window. The provider serialises synchronous library calls through the executor with one lock per API key.

**Tech Stack:** Python 3.14, Home Assistant 2026.10+, config sub-entries, DataUpdateCoordinator, `tfnsw-trip-planner[realtime]==1.6.0`, pytest with `pytest-homeassistant-custom-component`, ruff, uv.

**Spec:** `docs/superpowers/specs/2026-12-09-transit-commute-design.md` (approved). Library behaviour: `~/code/tfnsw_trip_planner/docs/notes/2026-12-realtime-join-findings.md`.

**This plan covers** spec §7, §7.1 (except boarded detection), §8, §9 (except `stops_away` and `device_tracker`), §10 (journey, stop board and alert polling, the disruption rule, mute), and §14 `plan_trip`.
**Later plans:**
- Plan 3: timetable store, vehicle tracking, `stops_away`, `device_tracker`, `boarded` and `vehicle_approaching` firing, `refresh_timetables`, and route-outline cleanup on journey removal.
- Plan 4: the card.
- Plan 5: blueprints, docs site and HACS release.

## Global Constraints

- Repository root: `/Users/maksym/code/hass_tfnsw`. It isn't a git repo yet; Task 1 runs `git init -b main`. No remote is added and nothing is pushed in this plan.
- Integration path `custom_components/transit_commute/`, domain `transit_commute`, display name `Transit Commute`.
- `manifest.json` `requirements` is exactly `["tfnsw-trip-planner[realtime]==1.6.0"]`. The manifest pins PyPI releases only.
- Python 3.14. Test harness: `pytest-homeassistant-custom-component==0.13.375`, which pins `homeassistant==2026.10.4`. `hacs.json` `"homeassistant": "2026.10.0"`.
- `tfnsw_trip_planner` is imported only in `providers/tfnsw.py`. No other module imports it. Entities, coordinators, websocket and services use only `models.py` types.
- Every library call runs through `hass.async_add_executor_job`, under one `asyncio.Lock` per provider instance (one per API key).
- **The person's position is never sent to TfNSW.**
  - `Provider.async_plan` takes stop IDs only.
  - The only call that sends coordinates is `async_nearby_stops`. It runs only in setup, when the user picks "near …".
  - Coordinates in that call are rounded to 3 decimal places.
- **No Trip Planner or alert calls outside an active window.** A window is active from 15 minutes before its start to its end, on an active day. The one exception is the daily capability check.
- Live and scheduled are never conflated: every leg and departure carries `is_realtime`, and scheduled-only journeys get status `scheduled_only`.
- State attributes hold scalars only. Any list-shaped attribute must be listed in the entity's `_unrecorded_attributes`.
- Every entity sets `_attr_attribution = "Data: Transport for NSW, CC BY 4.0"`.
- **Constants live in `const.py`** with these exact values:
  - `WINDOW_LEAD = 15 min`; `JOURNEY_INTERVAL = 60 s`; `BOARD_INTERVAL = 60 s`; `ALERTS_INTERVAL = 5 min`; `CAPABILITY_INTERVAL = 24 h`
  - `BOARD_WATCH = 2 min`; `USUAL_OPTION_TTL = 5 min`; `STALE_AFTER = 5 min`
  - `MAX_OPTIONS = 3`; `LATE_MINUTES = 3`; `DEFAULT_MIN_TRANSFER_MIN = 3`; `DEFAULT_WALK_MIN = 5`
  - `WALK_DETOUR = 1.3`; `WALK_SPEED_M_PER_MIN = 80.0` (4.8 km/h); `GPS_ACCURACY_MAX_M = 100`; `LOCATION_WALK_MAX_M = 3000`; `NEARBY_RADIUS_M = 800`
  - `DEFAULT_DAYS = ("mon","tue","wed","thu","fri")`; `DEFAULT_OUTBOUND_WINDOW = ("07:00:00","09:30:00")`; `DEFAULT_RETURN_WINDOW = ("16:30:00","19:00:00")`
  - `LOW_PRIORITIES = frozenset({"veryLow","low"})`
  - `FACILITY_PATTERN = r"\b(lifts?|escalators?|toilets?|parking|car ?park)\b"` (case-insensitive)
  - `ATTRIBUTION = "Data: Transport for NSW, CC BY 4.0"`
- Tests never touch the network: the harness blocks sockets. The API key is never committed. `.env` is git-ignored.
- Each task ends with these passing:
  - `.venv/bin/pytest -q`
  - `.venv/bin/ruff check . && .venv/bin/ruff format --check .`
- Commit messages are conventional (`feat:`, `test:`, `chore:`) and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Every flow step, error and abort key, entity translation key and repair issue key used in code exists in `strings.json`.** `translations/en.json` is a byte-identical copy of `strings.json`.

### Calls this plan makes (not decided in the spec)

These are also recorded in the ledger as rulings.

- **Walk time from location.** It's used only when the straight-line distance is ≤ `LOCATION_WALK_MAX_M` (3 km). Farther away, leave-by would be meaningless, so the configured walk time is used.
- **Linked pair: the zone never activates a journey outside its window.** If the person is in the partner's start zone and not in this journey's start zone, this journey is suppressed (shown as inactive). This keeps the quota anti-goal intact.
- **Overnight windows are rejected in setup.** The end must be after the start.
- **`late` means arrival delay ≥ `LATE_MINUTES` (3).** The delay is clamped at 0.
- **Cancelled options are never catchable.** Status is `cancelled` when a cancelled option would have departed before the first catchable one.
- **Stop board polling.** A board polls while a client has asked for its details in the last 2 minutes, or while an active journey starts at its stop.
- **Reconfiguring a journey edits details and lines, not stops.** Changing stops means deleting the journey and adding a new one.
- **Facility alerts** are those whose title matches `FACILITY_PATTERN`, or whose `announcement_type` contains `lift` or `facilit`.
- **Line identity** across planner, departures and alerts is the first two `:`-segments of the TfNSW line id. For example, `nsw:74440: :H:sj2` becomes `nsw:74440`.
- **Capability probes:**
  - Vehicle positions: `vehicle_positions("lightrail/innerwest")`, the smallest feed.
  - Timetables: `download_schedule("lightrail/innerwest", …, max_bytes=1, chunk_size=1024)`. A `ScheduleTooLargeError` here means the key has access.

## Review Focus

1. **A transient network or API failure mid-commute must not blank the commuter's leave-by.** For up to `STALE_AFTER` after the last success, the journey coordinator keeps returning the last snapshot, so entities stay available. After that, entities become unavailable. Test: Task 8, `test_transient_failure_keeps_last_snapshot`.
2. **Starting up or reloading must not fire events.** The first snapshot is a baseline. A restart during a disruption must not re-notify `disruption_started`. Test: Task 9, `test_first_snapshot_fires_nothing`.
3. **The mute switch must not stay on after a midnight HA restart.** A restored "on" state from an earlier date comes back off. Test: Task 9, `test_mute_restored_from_yesterday_is_off`.
4. **No services found must not break anything.** This covers setup at night or on a line with no service. The lines step is skipped and all lines are allowed. While polling, the status is `no_service` and the time sensors are unknown. Tests: Task 7, `test_no_options_skips_lines_step`; Task 9, `test_no_service_state`.
5. **Missing or poor person data falls back to the configured walk time.** This covers:
   - an owner `person` entity that was deleted;
   - a person with no GPS, or accuracy > 100 m;
   - a person farther than 3 km away.

   Test: Task 4, `test_resolve_walk_fallbacks`.

---

### Task 1: Repository scaffold and a loadable integration

**Files:**
- Create: `.gitignore`, `pyproject.toml`, `requirements_test.txt`, `hacs.json`
- Create: `custom_components/transit_commute/__init__.py`, `manifest.json`, `const.py`, `strings.json`, `translations/en.json`
- Create: `tests/__init__.py`, `tests/conftest.py`, `tests/test_init.py`

**Interfaces:**
- Produces:
  - `const.py` with `DOMAIN`, `SUBENTRY_JOURNEY = "journey"`, `SUBENTRY_STOP_BOARD = "stop_board"`, and every constant in Global Constraints.
  - `PLATFORMS: list[Platform] = []`. It's filled in Task 9.
  - `async_setup_entry` / `async_unload_entry`.

- [ ] **Step 1: Initialise the repo and the environment**

```bash
cd /Users/maksym/code/hass_tfnsw && git init -b main
uv venv --python 3.14 .venv
uv pip install --python .venv -r requirements_test.txt
```

- `requirements_test.txt` contains:
  - `pytest-homeassistant-custom-component==0.13.375`
  - `tfnsw-trip-planner[realtime]==1.6.0`
  - `ruff`
- `.gitignore` covers `.venv/`, `__pycache__/`, `.pytest_cache/`, `.ruff_cache/`, `.env`, `.superpowers/`.
- `pyproject.toml` holds tool configuration only (no build backend):
  - `[tool.pytest.ini_options] asyncio_mode = "auto"`, `testpaths = ["tests"]`
  - `[tool.ruff] target-version = "py314"`, `line-length = 100`, lint `select = ["E","F","I","UP","B","SIM","ASYNC"]`
- `hacs.json`: `{"name": "Transit Commute", "homeassistant": "2026.10.0", "render_readme": true}`.

- [ ] **Step 2: Write the failing test** in `tests/test_init.py`

```python
async def test_setup_and_unload(hass):
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_API_KEY: "k"}, title="TfNSW")
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.LOADED
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED
```

`tests/conftest.py` has an autouse fixture `auto_enable_custom_integrations(enable_custom_integrations)` that yields.

- [ ] **Step 3: Run it.** `.venv/bin/pytest tests/test_init.py -v`. Expected: FAIL, integration not found.

- [ ] **Step 4: Write `manifest.json`, `const.py`, a minimal `__init__.py`, and `strings.json`**
  - `__init__.py`: setup returns True and forwards `PLATFORMS`; unload unloads them.
  - `strings.json`: `config.step.user` with an `api_key` field. Copy it to `translations/en.json`.
  - `manifest.json`:
    - `"domain": "transit_commute"`, `"name": "Transit Commute"`, `"version": "0.1.0"`
    - `"config_flow": true`, `"integration_type": "service"`, `"iot_class": "cloud_polling"`
    - `"codeowners": ["@maxim75"]`, `"dependencies": ["websocket_api"]`, `"after_dependencies": ["person", "zone"]`
    - `"documentation"` and `"issue_tracker"` under `https://github.com/maxim75/ha-transit-commute`
    - the requirement from Global Constraints

- [ ] **Step 5: Run the tests and ruff.** Expected: PASS, ruff clean.

- [ ] **Step 6: Commit.** Message: `chore: scaffold transit_commute integration`. Include the `docs/` folder already in the repo in this first commit.

---

### Task 2: Provider-neutral models and the TfNSW provider

**Files:**
- Create: `custom_components/transit_commute/models.py`, `providers/__init__.py`, `providers/tfnsw.py`
- Create: `tests/helpers.py`, `tests/test_models.py`, `tests/test_provider_tfnsw.py`
- Create: `tests/fixtures/trip_sample.json`, `departure_mon_sample.json`, `add_info_sample.json`. Copy them unchanged from `~/code/tfnsw_trip_planner/tests/fixtures/`.

**Interfaces:**

Produces `models.py`. All dataclasses are `frozen=True, slots=True`, and datetimes are timezone-aware.

```python
class Mode(StrEnum): TRAIN="train"; METRO="metro"; LIGHT_RAIL="light_rail"; BUS="bus"; COACH="coach"
                     FERRY="ferry"; SCHOOL_BUS="school_bus"; ON_DEMAND="on_demand"; WALK="walk"; OTHER="other"
class Capability(StrEnum): REALTIME_TIMES="realtime_times"; VEHICLE_POSITIONS="vehicle_positions"
    TRIP_PLANNER="trip_planner"; OCCUPANCY="occupancy"; ALERTS="alerts"; CAR_GUIDANCE="car_guidance"; ROUTE_SHAPES="route_shapes"

class Place: id: str; name: str; latitude: float | None = None; longitude: float | None = None
    def to_dict(self) -> dict[str, Any]; @classmethod def from_dict(cls, d: Mapping[str, Any]) -> Place
class Leg: mode: Mode; line: str | None; line_id: str | None; headsign: str | None; origin: Place; destination: Place
    departure_planned: datetime | None; departure_estimated: datetime | None
    arrival_planned: datetime | None; arrival_estimated: datetime | None
    is_realtime: bool; is_cancelled: bool; realtime_trip_id: str | None; occupancy: str | None
    departure -> estimated or planned; arrival -> estimated or planned; is_transit -> mode is not WALK
class TripOption: legs: tuple[Leg, ...]
    transit_legs -> tuple[Leg, ...]; departure -> first transit leg's departure or None
    arrival -> last leg's arrival or None; is_realtime -> any transit leg is_realtime; is_cancelled -> any transit leg cancelled
    line_ids -> frozenset of transit legs' line_id (None excluded)
class Departure: stop: Place; mode: Mode; line: str | None; line_id: str | None; headsign: str | None
    planned: datetime | None; estimated: datetime | None; is_realtime: bool; is_cancelled: bool
    occupancy: str | None; platform: str | None; realtime_trip_id: str | None
    departure -> estimated or planned
class Alert: id: str; title: str; url: str; priority: str; alert_type: str; announcement_type: str
    line_ids: frozenset[str]; stop_ids: frozenset[str]; periods: tuple[tuple[datetime | None, datetime | None], ...]
    def is_active_between(self, start: datetime, end: datetime) -> bool
```

`Alert.is_active_between` follows the library's semantics:
- No periods means True.
- Otherwise it's True if any period has `(p_start is None or p_start <= end) and (p_end is None or p_end >= start)`.

Produces `providers/__init__.py`:

```python
class ProviderError(Exception): ...
class ProviderAuthError(ProviderError): ...
class ProviderConnectionError(ProviderError): ...
class ProviderRateLimitError(ProviderError):
    def __init__(self, message: str, retry_after: float | None = None) -> None
class Provider(Protocol):
    name: str
    async def async_validate(self) -> None
    async def async_capabilities(self) -> frozenset[Capability]
    async def async_search_stops(self, query: str, limit: int = 10) -> list[Place]
    async def async_nearby_stops(self, latitude: float, longitude: float) -> list[Place]
    async def async_plan(self, origin_id: str, destination_id: str, *, when: datetime | None = None,
                         arrive_by: bool = False, realtime: bool = True) -> list[TripOption]
    async def async_departures(self, stop_id: str) -> list[Departure]
    async def async_alerts(self) -> list[Alert]
```

Produces `providers/tfnsw.py`: `TfnswProvider(hass, api_key: str, *, client: TripPlannerClient | None = None)`, with `name = "tfnsw"`.

Produces `tests/helpers.py` builders, used by Tasks 4–10. Every argument has a default, so a test sets only what it checks:
- `make_place(id="200060", name="Central")`
- `make_leg(*, mode=Mode.BUS, line="440", line_id="nsw:74440", dep=T(8, 0), arr=T(8, 30), dep_est=None, arr_est=None, realtime=None, cancelled=False, origin=None, destination=None)`. `realtime` defaults to `dep_est is not None or arr_est is not None`.
- `make_option(*legs)`
- `make_departure(...)`
- `make_alert(id="a1", title="Delays", priority="normal", line_ids=(), stop_ids=(), periods=(), announcement_type="serviceChange")`

**TfNSW mapping rules:**

| Neutral value | Source in the library object |
|---|---|
| `line_id` | `":".join(t.id.split(":")[:2])` when `t.id` has ≥ 2 segments, else `t.id or None` |
| `line` | `t.number or None` |
| `headsign` | `t.destination_name or None` |
| Walk leg | `t.mode` is `WALK` or `WALK_ALT`, or both `t.id` and `t.number` are empty |
| `Mode` | by name from `TransportMode`. `WALK_ALT`→`WALK`, `CYCLE`/`UNKNOWN`→`OTHER` |
| Leg times | `leg.origin.departure_*` and `leg.destination.arrival_*` |
| Leg realtime and cancel fields | `leg.is_realtime`, `realtime_trip_id`, `is_cancelled`, `occupancy` |
| Departure `platform` | `event.location.properties.get("platform")` |
| Departure `stop` | built from `event.location` |
| Alert `title` | `subtitle` |
| Alert `announcement_type` | `properties.get("announcementType", "")` |
| Alert `line_ids` | normalised `affected_lines[*]["id"]` |
| Alert `stop_ids` | `affected_stops[*]["id"]` plus `affected_stops[*]["properties"]["stopId"]` where present |
| Alert `periods` | from `validity` |
| `Place` from `Location` | `id`, `name`, `coord.latitude/longitude` |

**Searches:**
- `async_search_stops`: `find_stop(query, location_type="stop", max_results=limit)`.
- `async_nearby_stops`: `find_nearby(round(lat, 3), round(lon, 3), radius_m=NEARBY_RADIUS_M)`, keeping locations whose type value is `stop` or `platform`.
- `async_validate`: `find_stop("Central", max_results=1)`.

**Error mapping**, applied to every call:

| Library error | Provider error |
|---|---|
| `APIError` with status 401 or 403 | `ProviderAuthError` |
| `RateLimitError` | `ProviderRateLimitError(retry_after=...)` |
| `NetworkError` | `ProviderConnectionError` |
| any other `TripPlannerError` | `ProviderError` |

**`async_capabilities`:**
- Always includes `TRIP_PLANNER`, `REALTIME_TIMES`, `OCCUPANCY`, `ALERTS` and `CAR_GUIDANCE`.
- Adds `VEHICLE_POSITIONS` if the vehicle-positions probe succeeds.
- Adds `ROUTE_SHAPES` if the schedule probe returns a download, returns `None` (304), or raises `ScheduleTooLargeError`.
- A 401/403 on a probe means the product is missing. It is not an auth failure.
- The probe writes to `tempfile.gettempdir()/transit_commute_probe.zip` and deletes it afterwards.

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_models.py
def test_option_departure_skips_leading_walk():
    walk = make_leg(mode=Mode.WALK, line=None, line_id=None, dep=T(8, 0), arr=T(8, 4))
    bus = make_leg(dep=T(8, 5), arr=T(8, 30), dep_est=T(8, 7))
    opt = make_option(walk, bus)
    assert opt.departure == T(8, 7) and opt.arrival == T(8, 30) and opt.line_ids == {"nsw:74440"}

def test_alert_active_between_open_end():
    a = make_alert(periods=((T(6, 0), None),))
    assert a.is_active_between(T(7, 0), T(9, 0))
    assert not make_alert(periods=((T(10, 0), T(11, 0)),)).is_active_between(T(7, 0), T(9, 0))
    assert make_alert(periods=()).is_active_between(T(7, 0), T(9, 0))

def test_place_round_trip():
    p = Place("200060", "Central", -33.88, 151.2)
    assert Place.from_dict(p.to_dict()) == p
```

`T(h, m)` is a helper in `tests/helpers.py`: an aware datetime on 2026-12-09 in `Australia/Sydney`.

```python
# tests/test_provider_tfnsw.py: StubClient returns library objects parsed from the fixtures
async def test_plan_maps_fixture_leg(hass):
    opt = (await provider(hass, plan=fixture_journeys()).async_plan("200812", "202210"))[0]
    leg = opt.legs[0]
    assert (leg.mode, leg.line, leg.line_id) == (Mode.BUS, "440", "nsw:74440")
    assert leg.realtime_trip_id == "2037329" and leg.occupancy == "MANY_SEATS" and leg.is_realtime
    assert leg.departure == datetime.fromisoformat("2026-12-09T06:36:18+11:00")

async def test_departures_map_cancel_and_platform(hass):
    deps = await provider(hass, departures=fixture_events()).async_departures("200812")
    assert [d.line for d in deps] == ["422", "428", "501"]
    assert deps[0].platform == "L" and deps[0].realtime_trip_id == "2618621"
    assert deps[2].is_cancelled and deps[2].estimated is None and not deps[2].is_realtime

async def test_alerts_normalise_line_and_stop_ids(hass):
    alerts = await provider(hass, alerts=fixture_alerts()).async_alerts()
    stop_alert = next(a for a in alerts if a.alert_type == "stopInfo")
    assert stop_alert.line_ids == {"nsw:26064", "nsw:26065"}
    assert {"G2251165", "10124923"} <= stop_alert.stop_ids
    assert stop_alert.title == "Empire Bay Dr, Kincumber permanent bus stop closures"

@pytest.mark.parametrize(("raised", "expected"), [
    (APIError("x", status_code=401), ProviderAuthError), (APIError("x", status_code=403), ProviderAuthError),
    (RateLimitError("x", retry_after=7), ProviderRateLimitError), (NetworkError("x"), ProviderConnectionError),
    (APIError("x", status_code=500), ProviderError)])
async def test_error_mapping(hass, raised, expected): ...  # for rate limit also assert err.retry_after == 7

async def test_calls_are_serialised(hass):
    # StubClient.plan_trip sleeps 0.05 s and tracks max concurrent callers with a threading counter
    await asyncio.gather(*(p.async_plan("a", "b") for _ in range(3)))
    assert stub.max_concurrent == 1

async def test_capabilities_probe(hass):
    # vehicle_positions raises APIError(status_code=403); download_schedule raises ScheduleTooLargeError
    caps = await p.async_capabilities()
    assert Capability.VEHICLE_POSITIONS not in caps and Capability.ROUTE_SHAPES in caps
    assert Capability.TRIP_PLANNER in caps

async def test_nearby_rounds_coordinates(hass):
    await p.async_nearby_stops(-33.883456, 151.206789)
    assert stub.calls["find_nearby"][0][:2] == (-33.883, 151.207)
```

- [ ] **Step 2: Run the tests.** `.venv/bin/pytest tests/test_models.py tests/test_provider_tfnsw.py -v`. Expected: FAIL on import.
- [ ] **Step 3: Implement `models.py`, `providers/__init__.py`, `providers/tfnsw.py` and the `tests/helpers.py` builders**, following the interfaces and mapping rules above.
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: provider-neutral models and TfNSW provider`.

---

### Task 3: API key flow, reauth and runtime data

**Files:**
- Create: `custom_components/transit_commute/config_flow.py`, `runtime.py`
- Modify: `__init__.py`, `strings.json`, `translations/en.json`, `tests/helpers.py`, `tests/conftest.py`
- Test: `tests/test_config_flow.py`, `tests/test_init.py`

**Interfaces:**
- Consumes: `TfnswProvider`, the provider errors, `Capability` (Task 2).
- Produces `runtime.py`:

  ```python
  @dataclass
  class TransitCommuteData:
      provider: Provider
      capabilities: frozenset[Capability]
  type TransitCommuteConfigEntry = ConfigEntry[TransitCommuteData]
  ```

  Task 8 adds coordinator fields.
- Produces `TransitCommuteConfigFlow(ConfigFlow, domain=DOMAIN)`, with steps `user`, `products` and `reauth_confirm`. Task 7 adds sub-entry types to it.
- Produces `tests/helpers.py::FakeProvider`:
  - It implements `Provider`. It returns configurable values: `stops`, `nearby`, `options`, `usual_options`, `departures`, `alerts`, `capabilities`.
  - `raise_on: dict[str, Exception]` makes the named method raise.
  - `calls: list[tuple[str, tuple, dict]]` records every call.
  - `async_plan` returns `usual_options` when `realtime=False` and `options` otherwise.
- Produces the conftest fixture `fake_provider`. It patches both `custom_components.transit_commute.TfnswProvider` and `custom_components.transit_commute.config_flow.TfnswProvider` to return one `FakeProvider` instance.

**Behaviour:**
- **`user`** step:
  - Field `api_key` (password `TextSelector`).
  - Description placeholder `portal_url = "https://opendata.transport.nsw.gov.au/"`.
  - Unique ID: `sha256(api_key).hexdigest()[:16]`. A duplicate aborts with `already_configured`.
  - `ProviderAuthError` gives error `invalid_auth`; `ProviderConnectionError` gives `cannot_connect`.
- **`products`** step (no fields):
  - Placeholders `live_map` and `route_outlines`. Each is `"enabled"` when the capability is present, otherwise text naming the missing product.
  - The missing products are "Public Transport - Realtime Vehicle Positions" and "Public Transport - Timetables - For Realtime".
  - Submitting creates the entry, titled `"TfNSW"`, with data `{CONF_API_KEY: key}`.
- **Reauth**: re-validates the new key, then `async_update_reload_and_abort`.
- **`async_setup_entry`**:
  - Builds `TfnswProvider(hass, key)` and awaits `async_validate()`. Auth errors raise `ConfigEntryAuthFailed`; connection errors raise `ConfigEntryNotReady`.
  - Sets `entry.runtime_data = TransitCommuteData(provider, await provider.async_capabilities())`.

- [ ] **Step 1: Write the failing tests**

```python
async def test_user_flow_shows_products_then_creates(hass, fake_provider):
    fake_provider.capabilities = frozenset({Capability.TRIP_PLANNER})
    r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_API_KEY: "abc"})
    assert r["step_id"] == "products" and r["description_placeholders"]["live_map"] != "enabled"
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {})
    assert r["type"] is FlowResultType.CREATE_ENTRY and r["data"] == {CONF_API_KEY: "abc"}

@pytest.mark.parametrize(("exc", "error"), [(ProviderAuthError("x"), "invalid_auth"),
                                             (ProviderConnectionError("x"), "cannot_connect")])
async def test_user_flow_errors(hass, fake_provider, exc, error): ...  # errors == {"base": error}

async def test_duplicate_key_aborts(hass, fake_provider): ...          # reason "already_configured"
async def test_reauth_updates_key(hass, fake_provider): ...            # entry.data[CONF_API_KEY] == "new"
async def test_setup_auth_failure_starts_reauth(hass, fake_provider):  # in tests/test_init.py
    fake_provider.raise_on["async_validate"] = ProviderAuthError("x")
    # entry.state is SETUP_ERROR and a flow with source "reauth" is in progress
```

Update `test_setup_and_unload` to use `fake_provider`, and assert `entry.runtime_data.capabilities == fake_provider.capabilities`.

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `runtime.py`, `config_flow.py`, the `__init__.py` changes and the strings.
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: API key setup, product check and reauth`.

---

### Task 4: Active windows and the person's position

**Files:**
- Create: `custom_components/transit_commute/schedule.py`, `position.py`
- Test: `tests/test_schedule.py`, `tests/test_position.py`

**Interfaces:**

Produces `schedule.py`:

```python
WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")  # index == date.weekday()
@dataclass(frozen=True, slots=True)
class Window:
    days: frozenset[str]; start: time; end: time
def window_bounds(window: Window, day: date, tz: tzinfo) -> tuple[datetime, datetime]
def is_active(window: Window, now: datetime) -> bool
def next_start(window: Window, now: datetime) -> datetime | None
```

- `is_active` is True when `now.date()` is an active day and `start - WINDOW_LEAD <= now <= end`.
- `next_start` returns the next window start strictly after `now`, within 8 days. It returns `None` if `days` is empty.

Produces `position.py`:

```python
def distance_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float  # haversine, R = 6_371_008.8 m
def walk_minutes_from_distance(distance: float) -> int  # ceil(distance * WALK_DETOUR / WALK_SPEED_M_PER_MIN)
def in_zone(person: State | None, zone: State | None) -> bool
def resolve_walk(person: State | None, start_zone: State | None, origin: Place,
                 configured: int) -> tuple[int, Literal["configured", "location"]]
def suppressed_by_zone(person: State | None, own_zone: State | None, partner_zone: State | None) -> bool
```

- **`in_zone`**: `person.state == "home"` when `zone.entity_id == "zone.home"`; otherwise `person.state == zone.name`. `None` for either argument gives False.
- **`resolve_walk`** returns `"location"` only when all of these hold:
  - the person is not in the start zone;
  - the person has `latitude`, `longitude` and `gps_accuracy` attributes;
  - accuracy is below `GPS_ACCURACY_MAX_M`;
  - the origin has coordinates;
  - the distance is ≤ `LOCATION_WALK_MAX_M`.

  Otherwise it returns `(configured, "configured")`.
- **`suppressed_by_zone`**: True when the person is in the partner's zone and not in its own zone.

- [ ] **Step 1: Write the failing tests**

```python
SYD = ZoneInfo("Australia/Sydney"); WD = Window(frozenset(DEFAULT_DAYS), time(7), time(9, 30))
def test_active_from_lead_to_end():
    assert is_active(WD, datetime(2026, 12, 9, 6, 45, tzinfo=SYD))       # Wednesday, start - 15 min
    assert not is_active(WD, datetime(2026, 12, 9, 6, 44, tzinfo=SYD))
    assert is_active(WD, datetime(2026, 12, 9, 9, 30, tzinfo=SYD))
    assert not is_active(WD, datetime(2026, 12, 12, 8, 0, tzinfo=SYD))   # Saturday
def test_next_start_skips_weekend():
    assert next_start(WD, datetime(2026, 12, 11, 18, 0, tzinfo=SYD)) == datetime(2026, 12, 14, 7, 0, tzinfo=SYD)
def test_next_start_across_dst():  # Sydney DST starts 2026-10-04 02:00
    w = Window(frozenset(WEEKDAYS), time(7), time(9))
    n = next_start(w, datetime(2026, 10, 3, 20, 0, tzinfo=SYD))
    assert n == datetime(2026, 10, 4, 7, 0, tzinfo=SYD) and n.utcoffset() == timedelta(hours=11)
def test_next_start_no_days():
    assert next_start(Window(frozenset(), time(7), time(9)), datetime(2026, 12, 9, tzinfo=SYD)) is None

def test_walk_minutes_from_distance():
    assert walk_minutes_from_distance(800) == 13 and walk_minutes_from_distance(801) == 14
def test_resolve_walk_from_location():  # person 400 m from origin, outside home, accuracy 50 -> ceil(6.5)
    assert resolve_walk(person_at(400, acc=50), home_zone(), ORIGIN, 5) == (7, "location")
@pytest.mark.parametrize("person", [None, person_at(400, acc=150), person_at(3500, acc=10),
                                    person_without_gps("not_home"), person_home()])
def test_resolve_walk_fallbacks(person):
    assert resolve_walk(person, home_zone(), ORIGIN, 5) == (5, "configured")
def test_in_zone_named_zone():
    assert in_zone(State("person.max", "Work"), State("zone.work", "0", {"friendly_name": "Work"}))
def test_suppressed_by_zone():
    at_work = State("person.max", "Work")
    assert suppressed_by_zone(at_work, home_zone(), work_zone())
    assert not suppressed_by_zone(at_work, work_zone(), home_zone())
    assert not suppressed_by_zone(State("person.max", "not_home"), home_zone(), work_zone())
```

`person_at(distance_m, acc)` puts a person due north of `ORIGIN` (`Place("200060", "Central", -33.8832, 151.2070)`), with state `not_home`.

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `schedule.py` (combine dates and times with `datetime.combine(day, t, tzinfo=tz)`) and `position.py`.
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: active windows and person-based walk time`.

---

### Task 5: Options, leave-by, delay, connection risk and status

**Files:**
- Create: `custom_components/transit_commute/planning.py`
- Test: `tests/test_planning.py`

**Interfaces:**
- Consumes: `TripOption`, `Leg` (Task 2).
- Produces:

```python
class Status(StrEnum): ON_TIME="on_time"; LATE="late"; CANCELLED="cancelled"; DISRUPTED="disrupted"
                       SCHEDULED_ONLY="scheduled_only"; NO_SERVICE="no_service"; INACTIVE="inactive"
def catchable_options(options: Sequence[TripOption], *, now: datetime, walk_minutes: int,
                      allowed_lines: frozenset[str]) -> tuple[tuple[TripOption, ...], bool]
def leave_by(option: TripOption, walk_minutes: int) -> datetime | None
def arrival_delay_minutes(option: TripOption) -> int | None
def has_connection_risk(option: TripOption, min_transfer_minutes: int) -> bool
def journey_status(*, active: bool, options: Sequence[TripOption], cancelled_ahead: bool,
                   delay_minutes: int | None, disrupted: bool) -> Status
```

**`catchable_options`:**
- Keeps an option only if all of these hold:
  - it has a transit leg;
  - when `allowed_lines` is non-empty, its `line_ids` are a subset of `allowed_lines`;
  - its departure minus the walk time is ≥ `now`.
- Allowed but cancelled options are excluded too.
- The result is sorted by departure and capped at `MAX_OPTIONS`.
- The second value is True when an allowed, catchable-in-time but cancelled option departs before the first kept option.

**`arrival_delay_minutes`:**
- Uses the last transit leg.
- Returns `None` when `arrival_estimated` or `arrival_planned` is missing.
- Otherwise returns `max(0, int((est - planned).total_seconds() + 30) // 60)`.

**`has_connection_risk`:** for each pair of consecutive transit legs, the gap is the next leg's `departure` minus the previous leg's `arrival`. It returns True if any gap is shorter than `min_transfer_minutes`.

**`journey_status`** uses this precedence:
1. not active → `INACTIVE`
2. no options → `NO_SERVICE`
3. `cancelled_ahead` → `CANCELLED`
4. `disrupted` → `DISRUPTED`
5. delay ≥ `LATE_MINUTES` → `LATE`
6. best option not realtime → `SCHEDULED_ONLY`
7. otherwise → `ON_TIME`

- [ ] **Step 1: Write the failing tests**

```python
NOW = T(8, 0)
def bus(dep, arr, *, line_id="nsw:74440", cancelled=False, dep_est=None, arr_est=None):
    return make_option(make_leg(dep=dep, arr=arr, line_id=line_id, cancelled=cancelled, dep_est=dep_est, arr_est=arr_est))

def test_catchable_filters_time_lines_and_caps():
    opts = [bus(T(8, 4), T(8, 30)), bus(T(8, 6), T(8, 32)), bus(T(8, 10), T(8, 36), line_id="nsw:99999"),
            bus(T(8, 12), T(8, 38)), bus(T(8, 15), T(8, 41)), bus(T(8, 20), T(8, 46))]
    kept, cancelled_ahead = catchable_options(opts, now=NOW, walk_minutes=5, allowed_lines=frozenset({"nsw:74440"}))
    assert [o.departure for o in kept] == [T(8, 6), T(8, 12), T(8, 15)] and not cancelled_ahead
def test_empty_allowed_lines_means_all(): ...                    # the nsw:99999 option is kept
def test_cancelled_option_sets_cancelled_ahead():
    kept, ahead = catchable_options([bus(T(8, 6), T(8, 30), cancelled=True), bus(T(8, 16), T(8, 40))],
                                    now=NOW, walk_minutes=5, allowed_lines=frozenset())
    assert [o.departure for o in kept] == [T(8, 16)] and ahead
def test_walk_only_option_dropped(): ...
def test_leave_by():
    assert leave_by(bus(T(8, 10), T(8, 30), dep_est=T(8, 12)), 5) == T(8, 7)
@pytest.mark.parametrize(("arr_est", "expected"), [(T(8, 34), 4), (None, None), (T(8, 28), 0)])
def test_arrival_delay(arr_est, expected):
    assert arrival_delay_minutes(bus(T(8, 0), T(8, 30), arr_est=arr_est)) == expected
def test_arrival_delay_rounds_half_up():  # 90 s late -> 2
    ...
@pytest.mark.parametrize(("gap", "risk"), [(2, True), (3, False)])
def test_connection_risk(gap, risk):
    first = make_leg(dep=T(8, 0), arr=T(8, 20)); walk = make_leg(mode=Mode.WALK, line=None, line_id=None, dep=T(8, 20), arr=T(8, 21))
    second = make_leg(mode=Mode.TRAIN, line="T1", line_id="nsw:020T1", dep=T(8, 20) + timedelta(minutes=gap), arr=T(8, 50))
    assert has_connection_risk(make_option(first, walk, second), 3) is risk
def test_connection_risk_uses_estimates(): ...  # planned gap 6 min, estimated arrival 5 min late -> True
@pytest.mark.parametrize(("kwargs", "status"), [...])  # one row per precedence rule, including ties
def test_status_precedence(kwargs, status): ...
```

Add `bus(dep, arr, *, line_id="nsw:74440", cancelled=False, dep_est=None, arr_est=None)` to `tests/helpers.py`, not to the test module. Tasks 7–10 use it.

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement `planning.py`.**
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: leave-by, delay, connection risk and status rules`.

---

### Task 6: Disruption rule and impact

**Files:**
- Create: `custom_components/transit_commute/disruption.py`
- Test: `tests/test_disruption.py`

**Interfaces:**
- Consumes: `Alert`, `TripOption` (Task 2).
- Produces:

```python
def journey_keys(*, allowed_lines: frozenset[str], origin_id: str, destination_id: str,
                 options: Sequence[TripOption]) -> tuple[frozenset[str], frozenset[str]]  # (line_ids, stop_ids)
def touches(alert: Alert, line_ids: frozenset[str], stop_ids: frozenset[str]) -> bool
def is_facility(alert: Alert) -> bool
def split_alerts(alerts: Iterable[Alert], *, line_ids: frozenset[str], stop_ids: frozenset[str],
                 window_start: datetime, window_end: datetime) -> tuple[tuple[Alert, ...], tuple[Alert, ...]]
def impact_minutes(best: TripOption | None, usual: TripOption | None) -> int | None
```

**`journey_keys`:**
- `line_ids` is `allowed_lines` when non-empty; otherwise the union of `line_ids` across `options`.
- `stop_ids` is the origin and destination IDs, plus the origin and destination IDs of every transit leg in `options`. This covers interchanges.

**`split_alerts`:**
- Alerts that don't touch the journey are dropped.
- A touching alert **counts** when all of these hold:
  - it isn't a facility alert;
  - its priority isn't in `LOW_PRIORITIES`;
  - it's active between `window_start` and `window_end`.
- Every other touching alert goes to the second tuple (information).
- Both tuples keep input order.

**`impact_minutes`:** `None` if either argument is `None` or has no arrival. Otherwise `max(0, round((best.arrival - usual.arrival) / 60 s))`.

- [ ] **Step 1: Write the failing tests**

```python
LINES, STOPS = frozenset({"nsw:74440"}), frozenset({"200812", "202210", "200017"})
W = dict(window_start=T(7, 0), window_end=T(9, 30))
def test_line_alert_counts():
    counting, info = split_alerts([make_alert(line_ids={"nsw:74440"})], line_ids=LINES, stop_ids=STOPS, **W)
    assert len(counting) == 1 and info == ()
def test_stop_alert_counts_via_stop_id(): ...                          # stop_ids={"200017"}
def test_unrelated_alert_dropped(): ...                                # both tuples empty
def test_facility_alert_is_info():
    a = make_alert(title="Lifts unavailable at Central", stop_ids={"200812"})
    assert split_alerts([a], line_ids=LINES, stop_ids=STOPS, **W) == ((), (a,))
def test_low_priority_is_info(): ...                                   # priority="low"
def test_outside_todays_window_is_info(): ...                          # periods=((T(22, 0), T(23, 0)),)
def test_journey_keys_include_interchange():
    opt = make_option(make_leg(origin=make_place("200017"), destination=make_place("2000335")),
                      make_leg(mode=Mode.TRAIN, line_id="nsw:020T1", origin=make_place("2000336"), destination=make_place("2150412")))
    lines, stops = journey_keys(allowed_lines=frozenset(), origin_id="200812", destination_id="215010", options=[opt])
    assert lines == {"nsw:74440", "nsw:020T1"} and {"200812", "215010", "2000335", "2000336"} <= stops
@pytest.mark.parametrize(("best", "usual", "expected"), [(T(8, 40), T(8, 30), 10), (T(8, 25), T(8, 30), 0), (T(8, 40), None, None)])
def test_impact_minutes(best, usual, expected): ...
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement `disruption.py`.**
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: journey disruption rule and impact`.

---

### Task 7: Journey and stop-board sub-entry flows

**Files:**
- Create: `custom_components/transit_commute/journey_config.py`, `subentry_flows.py`
- Modify: `config_flow.py` (add `async_get_supported_subentry_types`), `strings.json`, `translations/en.json`
- Test: `tests/test_journey_config.py`, `tests/test_subentry_flows.py`

**Interfaces:**
- Consumes:
  - `Provider` via `entry.runtime_data.provider` (Task 3);
  - `Place`, `TripOption` (Task 2);
  - `Window`, `WEEKDAYS`, `distance_m`, `walk_minutes_from_distance` (Task 4).
- Produces `journey_config.py`:

```python
@dataclass(frozen=True, slots=True)
class JourneyConfig:
    name: str; origin: Place; destination: Place; allowed_lines: frozenset[str]; walk_minutes: int
    min_transfer_minutes: int; window: Window; owner: str | None; start_zone: str | None
    direction: Literal["outbound", "return"]; pair_id: str | None
    @classmethod
    def from_data(cls, data: Mapping[str, Any]) -> JourneyConfig
    def to_data(self) -> dict[str, Any]
@dataclass(frozen=True, slots=True)
class StopBoardConfig:
    name: str; stop: Place; lines: frozenset[str]
    @classmethod
    def from_data(cls, data: Mapping[str, Any]) -> StopBoardConfig
    def to_data(self) -> dict[str, Any]
```

**Journey sub-entry data keys:**
- `name`
- `origin`, `destination` (as `Place.to_dict()`)
- `allowed_lines` (sorted list)
- `walk_minutes`, `min_transfer_minutes`
- `days` (list in `WEEKDAYS` order)
- `window_start`, `window_end` (`"HH:MM:SS"`)
- `owner`, `start_zone`, `direction`, `pair_id`

**Stop-board data keys:** `name`, `stop`, `lines`.

- Produces `JourneySubentryFlow` and `StopBoardSubentryFlow` (both `ConfigSubentryFlow`).
- `TransitCommuteConfigFlow.async_get_supported_subentry_types` returns `{SUBENTRY_JOURNEY: JourneySubentryFlow, SUBENTRY_STOP_BOARD: StopBoardSubentryFlow}`.

**Journey flow steps:**

1. **`user`** (origin search). Fields: `query` (text, optional) and `near` (select, optional).
   - `near` offers `home` (when `zone.home` has coordinates) and every `person.*` entity with `latitude`/`longitude`, labelled "Near <name>".
   - With `near` set: `async_nearby_stops` at those coordinates.
   - Otherwise: `async_search_stops(query)`.
   - No results: error `no_stops`.
   - Neither field filled: error `query_required`.
2. **`origin_pick`**: field `stop`, a select of results (value = place id, label = name).
3. **`destination`**: query only.
4. **`destination_pick`**: field `stop`, same as `origin_pick`.
5. **`lines`**:
   - Runs `async_plan(origin.id, destination.id)` once.
   - Offers a multi-select of the distinct transit lines found, labelled `"<line> to <headsign>"`. The value is `line_id`, and every line is ticked by default.
   - **If no lines are found**, the step is skipped and `allowed_lines` is empty.
   - Provider errors give `cannot_connect`.
6. **`details`**:
   - `name`: default `"<origin> to <destination>"`.
   - `walk_minutes`: default from the `zone.home` distance to the origin via `walk_minutes_from_distance`, else `DEFAULT_WALK_MIN`.
   - `min_transfer_minutes`: default `DEFAULT_MIN_TRANSFER_MIN`.
   - `days`: multi-select over `WEEKDAYS`, default `DEFAULT_DAYS`.
   - `window_start`, `window_end`: `TimeSelector`, defaults `DEFAULT_OUTBOUND_WINDOW`.
   - `owner`: optional person entity.
   - `start_zone`: zone entity, default `zone.home`.
   - `add_return`: bool, default False.
   - If `window_end <= window_start`: error `window_order`.
7. **`return_details`** (only when `add_return` is ticked):
   - Fields: `name` (default `"<destination> to <origin>"`), `walk_minutes` (default `DEFAULT_WALK_MIN`), `window_start` and `window_end` (default `DEFAULT_RETURN_WINDOW`), and optional `start_zone`.
   - Same `window_order` check.
   - On submit, with `pair_id = uuid4().hex`:
     - Add the return sub-entry with `hass.config_entries.async_add_subentry(entry, ConfigSubentry(...))`. It has origin and destination swapped, `direction="return"`, and the outbound journey's lines, owner and days.
     - Then `async_create_entry` for the outbound journey (`direction="outbound"`).

**`reconfigure`** (journey):
- One form with the `details` fields except `add_return`, prefilled.
- The form also has the `lines` multi-select when the planner finds lines. Its default is the stored lines.
- Saves with `async_update_and_abort`. Stops can't be edited.

**Stop-board flow:**
- `user` (query/near, as for the journey) → `pick` → `lines`.
- `lines`: an optional multi-select of distinct `line_id`s from `async_departures`. The default is none, meaning all lines.
- Then `name` (default: the stop name) → create.
- `reconfigure` edits `name` and `lines`.

Sub-entry titles are the `name` field.

- [ ] **Step 1: Write the failing tests**

```python
def test_journey_config_round_trip():
    cfg = JourneyConfig.from_data(JOURNEY_DATA)
    assert JourneyConfig.from_data(cfg.to_data()) == cfg and cfg.window.start == time(7)

async def test_add_journey_with_return(hass, loaded_entry, fake_provider):
    fake_provider.stops = [Place("200812", "Railway Square"), Place("202210", "Town Hall")]
    fake_provider.options = [bus(T(8, 6), T(8, 30)), make_option(make_leg(mode=Mode.TRAIN, line="T1", line_id="nsw:020T1"))]
    r = await start_journey_flow(hass, loaded_entry)
    r = await configure(hass, r, {"query": "railway"}); r = await configure(hass, r, {"stop": "200812"})
    r = await configure(hass, r, {"query": "town"});    r = await configure(hass, r, {"stop": "202210"})
    assert r["step_id"] == "lines"
    r = await configure(hass, r, {"lines": ["nsw:74440"]})
    r = await configure(hass, r, details(add_return=True))
    r = await configure(hass, r, return_details())
    assert r["type"] is FlowResultType.CREATE_ENTRY
    subs = [s for s in loaded_entry.subentries.values() if s.subentry_type == "journey"]
    out, back = sorted(subs, key=lambda s: s.data["direction"])
    assert out.data["direction"] == "outbound" and back.data["direction"] == "return"
    assert out.data["pair_id"] == back.data["pair_id"] is not None
    assert back.data["origin"]["id"] == "202210" and back.data["allowed_lines"] == ["nsw:74440"]

async def test_no_options_skips_lines_step(hass, loaded_entry, fake_provider):
    fake_provider.options = []  # after both picks the next step is "details"; created allowed_lines == []
async def test_window_order_error(hass, loaded_entry, fake_provider): ...  # end 07:00, start 09:00 -> {"base": "window_order"}
async def test_near_home_uses_nearby_search(hass, loaded_entry, fake_provider):
    # zone.home at (-33.8832, 151.2070); after {"near": "home"}, fake_provider.calls holds async_nearby_stops; no async_search_stops
async def test_no_stops_error(hass, loaded_entry, fake_provider): ...    # stops=[] -> {"base": "no_stops"}
async def test_add_stop_board(hass, loaded_entry, fake_provider): ...    # data == {"name": "Railway Square", "stop": {...}, "lines": []}
async def test_reconfigure_journey(hass, loaded_entry_with_journey, fake_provider): ...  # walk_minutes 5 -> 9 saved, origin unchanged
```

Add conftest fixtures:
- `loaded_entry`: a set-up entry using `fake_provider`.
- `loaded_entry_with_journey`: the same, created with one journey sub-entry from `JOURNEY_DATA`.

Put `JOURNEY_DATA` and the flow helpers (`start_journey_flow`, `configure`, `details`, `return_details`) in `tests/helpers.py`.

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `journey_config.py`, `subentry_flows.py`, the `config_flow.py` hook, and the strings: `config_subentries.journey` and `config_subentries.stop_board`, with `initiate_flow.user`, `entry_type`, every step and every error.
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: journey and stop board setup flows with linked return trip`.

---

### Task 8: Coordinators, quota gating and product re-check

**Files:**
- Create: `custom_components/transit_commute/coordinator.py`
- Modify: `runtime.py`, `__init__.py`, `strings.json`, `translations/en.json`
- Test: `tests/test_coordinator.py`

**Interfaces:**
- Consumes:
  - Tasks 2–7: `Provider` and its errors, `JourneyConfig`, `StopBoardConfig`;
  - `is_active`, `next_start`, `window_bounds`;
  - `resolve_walk`, `suppressed_by_zone`;
  - `catchable_options`, `leave_by`, `arrival_delay_minutes`, `has_connection_risk`, `journey_status`, `Status`;
  - `journey_keys`, `split_alerts`, `impact_minutes`.
- Produces:

```python
@dataclass(frozen=True, slots=True)
class JourneySnapshot:
    active: bool; next_active: datetime | None; status: Status
    options: tuple[TripOption, ...]; leave_by: datetime | None; walk_minutes: int
    walk_source: Literal["configured", "location"]; next_departure: datetime | None
    arrival: datetime | None; delay_minutes: int | None; connection_risk: bool
    alerts: tuple[Alert, ...]; info_alerts: tuple[Alert, ...]; impact_minutes: int | None; updated: datetime
class AlertsCoordinator(DataUpdateCoordinator[tuple[Alert, ...]]):
    def __init__(self, hass, entry, provider: Provider, any_active: Callable[[], bool]) -> None
class JourneyCoordinator(DataUpdateCoordinator[JourneySnapshot]):
    def __init__(self, hass, entry, subentry_id: str, config: JourneyConfig, provider: Provider,
                 alerts: AlertsCoordinator, partner_zone: str | None) -> None
    subentry_id: str; config: JourneyConfig; muted: bool  # muted is set by the switch (Task 9)
    def is_active_now(self) -> bool
class BoardCoordinator(DataUpdateCoordinator[tuple[Departure, ...]]):
    def __init__(self, hass, entry, subentry_id: str, config: StopBoardConfig, provider: Provider,
                 journeys: Callable[[], Iterable[JourneyCoordinator]]) -> None
    def mark_watched(self) -> None  # watched until now + BOARD_WATCH
async def async_check_capabilities(hass, entry: TransitCommuteConfigEntry) -> None
```

`runtime.py` adds these fields to `TransitCommuteData`: `alerts: AlertsCoordinator`, `journeys: dict[str, JourneyCoordinator]`, `boards: dict[str, BoardCoordinator]`. They are keyed by `subentry_id`.

**JourneyCoordinator update**, with `update_interval=JOURNEY_INTERVAL`:
1. `now = dt_util.now()`.
2. The journey is active when both hold:
   - `is_active(window, now)`;
   - not `suppressed_by_zone(person, start_zone_state, partner_zone_state)`.
3. **When inactive**, return a snapshot with `status=INACTIVE`, `next_active=next_start(...)`, empty options and `None` times. **No provider call.**
4. Otherwise:
   - `walk, source = resolve_walk(...)`.
   - `raw = await provider.async_plan(origin.id, destination.id, when=now + walk)`.
   - `options, cancelled_ahead = catchable_options(...)`.
   - Split `alerts.data or ()` using `journey_keys` and today's `window_bounds`.
5. **Usual option.** It's fetched only when `counting` alerts are non-empty:
   - `async_plan(..., when=same, realtime=False)`;
   - the first option of `catchable_options(usual_raw, ...)` called with the same arguments;
   - cached for `USUAL_OPTION_TTL`.
6. Build the snapshot:
   - `next_departure = best.departure`, `arrival = best.arrival`;
   - `delay_minutes = arrival_delay_minutes(best)`;
   - `connection_risk = has_connection_risk(best, min_transfer)`;
   - `impact_minutes = impact_minutes(best, usual)`;
   - status from `journey_status(disrupted=bool(counting), ...)`.

**JourneyCoordinator errors:**
- `ProviderAuthError` raises `ConfigEntryAuthFailed`.
- `ProviderRateLimitError`:
  - set `update_interval` to `max(retry_after or 60, 60)` seconds and raise `UpdateFailed`;
  - the next success restores `JOURNEY_INTERVAL`.
- Other `ProviderError` (Review Focus 1):
  - if the last success is within `STALE_AFTER`, return the previous snapshot unchanged;
  - otherwise raise `UpdateFailed`.

**AlertsCoordinator** (`ALERTS_INTERVAL`): calls `async_alerts()` only when `any_active()`; otherwise it returns the previous data (initially `()`). Errors are mapped the same way as for journeys, with no stale grace.

**BoardCoordinator** (`BOARD_INTERVAL`):
- Calls `async_departures(stop.id)` only while watched, or while any active journey has `config.origin.id == stop.id`. Otherwise it returns the previous data.
- It filters by `config.lines` when non-empty.

**`async_setup_entry`:**
- Builds the alerts coordinator, then one `JourneyCoordinator` per journey sub-entry. `partner_zone` is the `start_zone` of the other sub-entry with the same `pair_id`.
- Builds one `BoardCoordinator` per board sub-entry.
- Runs `async_config_entry_first_refresh()` on all of them.
- Adds an update listener that reloads the entry when sub-entries change.
- Calls `async_check_capabilities` once, then schedules it with `async_track_time_interval(CAPABILITY_INTERVAL)`, unsubscribed on unload.

**`async_check_capabilities`:**
- Refreshes `runtime_data.capabilities`.
- For each missing optional product, creates a non-fixable warning repair issue:
  - `missing_vehicle_positions_<entry_id>`, translation key `missing_vehicle_positions`;
  - `missing_route_shapes_<entry_id>`, translation key `missing_route_shapes`.
  - Both use `learn_more_url` set to the portal.
- Deletes each issue once the product is present.
- Provider errors are logged and ignored, keeping the previous capabilities.

- [ ] **Step 1: Write the failing tests** (use `freezer` and `async_fire_time_changed`)

```python
async def test_inactive_outside_window_makes_no_calls(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T12:00:00+11:00")
    coord = await setup_journey(hass, fake_provider)
    assert coord.data.status is Status.INACTIVE and coord.data.next_active == T(7, 0) + timedelta(days=1)
    assert not [c for c in fake_provider.calls if c[0] in ("async_plan", "async_alerts")]

async def test_active_plans_with_stop_ids_and_walk(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00"); fake_provider.options = [bus(T(8, 10), T(8, 30), arr_est=T(8, 34))]
    coord = await setup_journey(hass, fake_provider)
    name, args, kwargs = next(c for c in fake_provider.calls if c[0] == "async_plan")
    assert args == ("200812", "202210") and kwargs["when"] == T(8, 5) and kwargs.get("realtime", True)
    assert coord.data.leave_by == T(8, 5) and coord.data.delay_minutes == 4 and coord.data.status is Status.LATE

async def test_usual_option_only_with_counting_alert_and_cached(hass, fake_provider, freezer):
    # first refresh with no alerts: 0 realtime=False calls; with a counting alert: 1 call;
    # a second refresh 60 s later: still 1; after 5 min + 1 s: 2. impact_minutes == 10 for usual arrival 10 min earlier

async def test_alerts_not_fetched_when_no_journey_active(hass, fake_provider, freezer): ...
async def test_board_polls_only_when_watched_or_origin_active(hass, fake_provider, freezer):
    # 12:00, no journey active: refresh -> no async_departures; mark_watched() + refresh -> 1 call;
    # 2 min + 1 s later, not watched -> no new call
async def test_partner_zone_suppresses(hass, fake_provider, freezer):
    # paired journeys, person.max state "Work" (zone.work is the return's start_zone), 08:00:
    # outbound status INACTIVE with no plan call
async def test_transient_failure_keeps_last_snapshot(hass, fake_provider, freezer):
    # success at 08:00; raise ProviderConnectionError at 08:01 and 08:04 -> data unchanged, last_update_success True;
    # at 08:06 -> last_update_success False
async def test_rate_limit_backs_off(hass, fake_provider, freezer):
    # ProviderRateLimitError(retry_after=120) -> update_interval == timedelta(seconds=120); next success -> 60 s
async def test_auth_failure_during_update_starts_reauth(hass, fake_provider, freezer): ...
async def test_missing_product_repair_issue(hass, fake_provider):
    # capabilities without VEHICLE_POSITIONS -> issue "missing_vehicle_positions_<entry_id>" exists;
    # add it and fire 24 h later -> issue deleted
```

`setup_journey` (in `tests/helpers.py`) creates the entry with one journey from `JOURNEY_DATA` and returns `entry.runtime_data.journeys[<id>]`. `JOURNEY_DATA` uses:
- name `Home to work`, start zone `zone.home`;
- origin `200812`, destination `202210`;
- walk time 5 min;
- window 07:00–09:30, Monday to Friday;
- owner `None`.

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `coordinator.py`, the runtime fields, the setup wiring, and the issue strings (`issues.missing_vehicle_positions` and `issues.missing_route_shapes`, each with `title` and `description`).
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: journey, alert and board coordinators with quota gating`.

---

### Task 9: Entities: sensors, binary sensors, event, mute switch

**Files:**
- Create: `custom_components/transit_commute/entity.py`, `sensor.py`, `binary_sensor.py`, `event.py`, `switch.py`
- Modify: `__init__.py` (`PLATFORMS = [Platform.SENSOR, Platform.BINARY_SENSOR, Platform.EVENT, Platform.SWITCH]`), `strings.json`, `translations/en.json`
- Test: `tests/test_entities.py`, `tests/test_events.py`

**Interfaces:**
- Consumes: `JourneyCoordinator`, `BoardCoordinator`, `JourneySnapshot` (Task 8); `Status` (Task 5).
- Produces:
  - `TransitCommuteEntity(CoordinatorEntity)`:
    - `_attr_has_entity_name = True` and `_attr_attribution = ATTRIBUTION`;
    - device `DeviceInfo(identifiers={(DOMAIN, subentry_id)}, name=subentry.title, entry_type=DeviceEntryType.SERVICE, manufacturer="Transport for NSW")`;
    - `unique_id = f"{subentry_id}_{key}"`.
  - `EVENT_TYPES = ["delayed", "cancelled", "connection_at_risk", "disruption_started", "disruption_ended", "vehicle_approaching", "boarded"]`. Plan 3 fires the last two.
  - `def journey_events(prev: JourneySnapshot | None, new: JourneySnapshot, *, muted: bool) -> list[tuple[str, dict[str, Any]]]` in `event.py`.

Each platform adds entities per sub-entry with `async_add_entities(..., config_subentry_id=subentry_id)`.

**Per journey** (translation keys in brackets):

| Entity | Type | Value |
|---|---|---|
| `sensor` [`leave_by`] | TIMESTAMP | `leave_by` |
| `sensor` [`next_departure`] | TIMESTAMP | `next_departure` |
| `sensor` [`arrival`] | TIMESTAMP | `arrival` |
| `sensor` [`delay`] | DURATION, min | `delay_minutes` |
| `sensor` [`status`] | ENUM, options = `Status` values | `status` |
| `binary_sensor` [`disruption`] | PROBLEM | `bool(alerts)` |
| `binary_sensor` [`connection_risk`] | PROBLEM | `connection_risk` |
| `event` [`update`] | | fires `journey_events` |
| `switch` [`mute_alerts`] | | mute state |

**Attributes:**
- `leave_by`: `walk_minutes`, `walk_source`, `line`, `mode`, `is_realtime` (from the best option's first transit leg).
- `next_departure`: `line`, `mode`, `is_realtime`.
- `status`: `next_active`.
- `disruption`: `alert_count`, `impact_minutes`, `titles` (list). `titles` is in `_unrecorded_attributes`.

**Per stop board:** `sensor` [`next`], TIMESTAMP. The value is the `departure` of the first non-cancelled departure. Attributes: `line`, `headsign`, `is_realtime`.

**`journey_events` rules:**
- `prev is None` → `[]` (baseline).
- Status changes into `LATE` → `("delayed", {"delay_minutes": n})`.
- Status changes into `CANCELLED` → `("cancelled", {})`.
- `connection_risk` False → True → `("connection_at_risk", {})`.
- Each alert id in `new.alerts` that isn't in `prev.alerts` → `("disruption_started", {"alert_id", "title", "impact_minutes"})`.
- `prev.alerts` non-empty and `new.alerts` empty → `("disruption_ended", {})`.
- When `muted`, both `disruption_*` types are dropped. Other types still fire.

**Event entity:** keeps the previous snapshot. On each coordinator update it calls `_trigger_event` for each result, then `async_write_ha_state` once.

**Mute switch** (`RestoreEntity`):
- Turning it on sets `coordinator.muted = True` and stores attribute `muted_on` (ISO date).
- `async_track_time_change(hour=0, minute=0, second=0)` turns it off.
- On restore, it's on only if the last state was `on` and `muted_on == today`.

- [ ] **Step 1: Write the failing tests**

```python
async def test_journey_states(hass, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00"); fake_provider.options = [bus(T(8, 10), T(8, 30), arr_est=T(8, 34))]
    await setup_journey(hass, fake_provider)  # JOURNEY_DATA name "Home to work"
    assert hass.states.get("sensor.home_to_work_leave_by").state == T(8, 5).isoformat()
    assert hass.states.get("sensor.home_to_work_delay").state == "4"
    assert hass.states.get("sensor.home_to_work_status").state == "late"
    assert hass.states.get("binary_sensor.home_to_work_disruption").state == "off"
    assert hass.states.get("sensor.home_to_work_leave_by").attributes["attribution"] == ATTRIBUTION
async def test_inactive_state(hass, fake_provider, freezer):
    # 12:00 -> leave_by "unknown", status "inactive", status attribute next_active == tomorrow 07:00 ISO
async def test_no_service_state(hass, fake_provider, freezer):
    # 08:00, options [] -> status "no_service", leave_by/next_departure/arrival "unknown"
async def test_board_next_skips_cancelled(hass, fake_provider): ...
def test_titles_unrecorded():
    assert "titles" in DisruptionBinarySensor._unrecorded_attributes

# tests/test_events.py, all pure except the last two
def test_first_snapshot_fires_nothing():
    assert journey_events(None, snap(status=Status.LATE, alerts=(make_alert(),)), muted=False) == []
def test_delayed_and_cancelled_transitions(): ...
def test_connection_at_risk_transition(): ...
def test_disruption_started_per_new_alert_and_ended(): ...
def test_muted_drops_only_disruption_events():
    ev = journey_events(snap(), snap(status=Status.LATE, delay_minutes=5, alerts=(make_alert(),)), muted=True)
    assert [e[0] for e in ev] == ["delayed"]
async def test_event_entity_fires_on_second_update(hass, fake_provider, freezer): ...
    # state of event.home_to_work_update changes and attribute event_type == "delayed"
async def test_mute_resets_at_midnight(hass, fake_provider, freezer): ...
async def test_mute_restored_from_yesterday_is_off(hass, fake_provider, freezer):
    mock_restore_cache(hass, [State("switch.home_to_work_mute_alerts", "on", {"muted_on": "2026-12-08"})])
    # set up on 2026-12-09 -> state "off"; with muted_on "2026-12-09" -> "on" and coordinator.muted is True
```

`snap(**overrides)` in `tests/helpers.py` builds a `JourneySnapshot` with active, on-time defaults.

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** the platforms and entity translation strings (`entity.sensor.leave_by.name = "Leave by"`, and so on, with `state` translations for the status options).
- [ ] **Step 4: Run the tests and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: journey and stop board entities with update events and mute`.

---

### Task 10: Details websocket, `plan_trip` service and README

**Files:**
- Create: `custom_components/transit_commute/serialize.py`, `websocket.py`, `services.py`, `services.yaml`, `README.md` (repo root)
- Modify: `__init__.py`, which adds `async_setup(hass, config)`. It registers the websocket command and the service once, and declares `CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)`.
- Modify: `strings.json`, `translations/en.json`
- Test: `tests/test_websocket.py`, `tests/test_services.py`

**Interfaces:**
- Consumes: `runtime_data` coordinators (Task 8), `JourneySnapshot`, the models.
- Produces the payload shapes that Plan 4's card relies on. Datetimes are ISO 8601 strings or `null`.

```text
place     = {id, name, latitude, longitude}
leg       = {mode, line, line_id, headsign, origin: place, destination: place, departure_planned,
             departure_estimated, arrival_planned, arrival_estimated, is_realtime, is_cancelled,
             occupancy, realtime_trip_id}
option    = {departure, arrival, is_realtime, legs: [leg]}
alert     = {id, title, url, priority, counts: bool}
departure = {mode, line, line_id, headsign, planned, estimated, is_realtime, is_cancelled,
             occupancy, platform, realtime_trip_id}
journey details = {type: "journey", name, direction, pair_id, active, next_active, status, leave_by,
                   walk_minutes, walk_source, delay_minutes, connection_risk, impact_minutes,
                   options: [option], alerts: [alert], updated, capabilities: [str], geometry: null}
board details   = {type: "board", name, stop: place, departures: [departure], updated, capabilities: [str]}
```

In journey details, `alerts` lists counting alerts first (`counts: true`), then information alerts (`counts: false`).

`serialize.py` provides `place_dict`, `leg_dict`, `option_dict`, `alert_dict`, `departure_dict`, `journey_details(coord, capabilities)` and `board_details(coord, capabilities)`.

**Websocket `transit_commute/details`** (`{"subentry_id": str}`):
- Looks the sub-entry up across loaded entries.
- Unknown ID: `send_error(msg_id, "not_found", ...)`.
- **For a board:** calls `mark_watched()`. If its data was never fetched, awaits `async_request_refresh()` before replying.

**Service `transit_commute.plan_trip`** (`SupportsResponse.ONLY`):
- **Fields:**
  - `origin` (str, required), `destination` (str, required);
  - `datetime` (optional), `arrive_by` (bool, default false);
  - `config_entry_id` (optional; default is the first loaded entry).
- **Resolving a stop:** a value that is all digits is used as a stop ID. Anything else goes through `async_search_stops(value, limit=1)`. No match raises `ServiceValidationError` with translation key `stop_not_found` and placeholder `query`.
- **Returns** `{"origin": place, "destination": place, "options": [option]}`. The options are the raw planner options (not filtered by journey lines).
- Provider errors become `HomeAssistantError`.

**`README.md`:**
- Install through HACS as a custom repository.
- Getting a TfNSW key, and the three products and what each enables.
- Adding a journey and a return trip, and a stop board.
- An entity table copied from spec §9 (marking `stops_away` and the vehicle tracker as coming later).
- Privacy: position stays in HA; only the optional "near" setup search sends rounded coordinates.
- Attribution: "Data: Transport for NSW, CC BY 4.0".

- [ ] **Step 1: Write the failing tests**

```python
async def test_details_journey_payload(hass, hass_ws_client, fake_provider, freezer):
    freezer.move_to("2026-12-09T08:00:00+11:00"); fake_provider.options = [bus(T(8, 10), T(8, 30), dep_est=T(8, 10), arr_est=T(8, 30))]
    coord = await setup_journey(hass, fake_provider); client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "transit_commute/details", "subentry_id": coord.subentry_id})
    res = (await client.receive_json())["result"]
    assert res["type"] == "journey" and res["status"] == "on_time" and res["geometry"] is None
    leg = res["options"][0]["legs"][0]
    assert leg["line_id"] == "nsw:74440" and leg["departure_planned"] == T(8, 10).isoformat()
async def test_details_board_marks_watched_and_fetches(hass, hass_ws_client, fake_provider, freezer): ...
async def test_details_not_found(hass, hass_ws_client, fake_provider): ...  # error code "not_found"

async def test_plan_trip_resolves_names(hass, fake_provider):
    fake_provider.stops = [Place("200060", "Central")]; fake_provider.options = [bus(T(8, 10), T(8, 30))]
    resp = await hass.services.async_call(DOMAIN, "plan_trip", {"origin": "central", "destination": "202210"},
                                          blocking=True, return_response=True)
    assert resp["origin"]["id"] == "200060" and len(resp["options"]) == 1
    assert ("async_search_stops", ("central",), {"limit": 1}) in fake_provider.calls
async def test_plan_trip_unknown_stop(hass, fake_provider):
    fake_provider.stops = []  # raises ServiceValidationError with translation_key "stop_not_found"
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `serialize.py`, `websocket.py`, `services.py`, `services.yaml`, the `async_setup` registration, the service and exception strings, and `README.md`.
- [ ] **Step 4: Run the full suite, ruff, and the boundary check**

```bash
.venv/bin/pytest -q
.venv/bin/ruff check . && .venv/bin/ruff format --check .
grep -rln "tfnsw_trip_planner" custom_components/transit_commute | grep -v providers/tfnsw.py
cmp custom_components/transit_commute/strings.json custom_components/transit_commute/translations/en.json
```

Expected:
- all tests pass and ruff is clean;
- the `grep` prints nothing (only the provider imports the library);
- `cmp` prints nothing.

- [ ] **Step 5: Commit.** Message: `feat: details websocket, plan_trip service and README`.
