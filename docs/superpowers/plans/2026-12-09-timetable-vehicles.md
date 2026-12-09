# Transit Commute Timetable Store and Vehicle Tracking Implementation Plan (Plan 3 of 5)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give each journey a live vehicle and a route outline. The integration downloads the TfNSW timetable bundles its saved lines need and keeps only those lines' outlines and stop orders. It tracks the vehicle running the next catchable leg and publishes:
- `sensor.<j>_stops_away` and `device_tracker.<j>_vehicle`;
- `vehicle_approaching` and `boarded` events;
- route geometry and tracking in the `transit_commute/details` websocket payload;
- a `refresh_timetables` service.

**Architecture:**
- **Provider additions.** The provider gains four abilities: mapping a line to its vehicle feed and timetable bundle, fetching vehicle positions, conditionally downloading a bundle to a file, and reading one bundle's line outlines. All are provider-neutral, and TfNSW specifics stay in `providers/tfnsw.py`.
- **`TimetableStore`** (`timetable.py`, HA `Store` JSON per config entry):
  - decides which bundles are due;
  - streams each one to a temporary directory, with download size capped at half the free disk;
  - keeps the outlines for saved lines and deletes the temporary file;
  - prunes lines no journey uses.
- **`VehiclesCoordinator`** (20 s, polls only while some journey has a tracked trip) runs two pure modules:
  - `tracking.py`: sticky trip selection, approaching latch, boarded detection;
  - `geometry.py`: outline choice, stops-away projection.
- **Entities, event entity and websocket** read the coordinator's per-journey `Tracking`.

**Tech Stack:** Python 3.14, Home Assistant 2026.10+, `tfnsw-trip-planner[realtime]==1.6.0` (`vehicle_positions`, `download_schedule`, `read_routes` and `trip_routes` are already released), HA `Store`, `TrackerEntity`, pytest with `pytest-homeassistant-custom-component`, ruff, uv.

**Spec:** `docs/superpowers/specs/2026-12-09-transit-commute-design.md` (approved). Library behaviour: `~/code/tfnsw_trip_planner/docs/notes/2026-12-realtime-join-findings.md`. The direct join `RealtimeTripId == GTFS-RT trip_id == trips.txt trip_id` is confirmed for bus, Sydney Trains and light rail.

**This plan covers:**
- §7 tracked vehicle;
- §7.1 boarded detection;
- §8.4 outline cleanup on removal;
- §9 `stops_away` and `device_tracker`;
- §10 vehicles coordinator, timetable store, stops away;
- §12 route geometry in the websocket payload;
- §13's `vehicle_approaching` trigger source;
- §14 `refresh_timetables`.

**Later plans:** Plan 4 is the card; Plan 5 is blueprints, docs and the HACS release.

**Starting point:** `main` at 075a613 (Plan 2 merged). Work on branch `feat/timetable-vehicles` in a worktree. 238 tests pass on `main`.

## Global Constraints

Plan 2's Global Constraints still bind, with these unchanged:
- `tfnsw_trip_planner` is imported only in `providers/tfnsw.py`;
- the manifest pins `tfnsw-trip-planner[realtime]==1.6.0`;
- scalar-only attributes, with lists in `_unrecorded_attributes`;
- the attribution string;
- `strings.json` is byte-identical to `translations/en.json`;
- tests never touch the network;
- the per-task `pytest -q`, `ruff check .` and `ruff format --check .` must pass;
- the commit message trailer.

Additionally:

- **The person's position is never sent to TfNSW.** Boarded detection compares the person's GPS with the vehicle position locally.
- **Short API calls keep running under the provider's `asyncio.Lock`:** vehicle positions, plans, departures and alerts. Two things run in the executor *without* the lock, because they can take minutes and must not stall journey polling:
  - the timetable bundle download (one streamed request);
  - reading the zip.
- **No vehicle-feed calls unless some journey has a tracked trip.** That means:
  - an active journey whose best option's first transit leg departs within `TRACKING_HORIZON`;
  - or a trip kept for the departed or boarded grace (Task 6).
- **Timetable downloads happen only:**
  - for bundles a saved journey's lines need;
  - when due: never fetched, new lines to read, or `TIMETABLE_INTERVAL` since the last fetch;
  - or when forced by `refresh_timetables`.

  Each download is conditional on the stored ETag / Last-Modified unless new lines must be read or it is forced. No download runs when the key lacks the `route_shapes` capability.
- **Disk:**
  - The download goes to a fresh temporary directory, with `max_bytes = free_bytes // DISK_HEADROOM`.
  - The directory is always removed afterwards, on success, error or cancellation.
  - "Too large" raises the repair issue `timetable_disk_space_<entry_id>`, which clears after the next successful refresh and on entry removal.
- **Memory:** the zip is read as a stream (the library does this). Only the outlines of saved lines are kept, with shapes simplified to `SHAPE_MAX_POINTS`.
- **New constants in `const.py`, with these exact values:**
  - `VEHICLE_INTERVAL = 20 s`
  - `TRACKING_HORIZON = 30 min`
  - `DEPARTED_GRACE = 3 min`
  - `ARRIVED_GRACE = 2 min`
  - `BOARDED_RADIUS_M = 150`
  - `BOARDED_UPDATES = 2`
  - `APPROACHING_STOPS = 2`
  - `TIMETABLE_INTERVAL = 7 days`
  - `TIMETABLE_CHECK_INTERVAL = 24 h`
  - `DISK_HEADROOM = 2`
  - `SHAPE_MAX_POINTS = 200`
  - `ROUTE_MATCH_RADIUS_M = 300`
  - `ORIGIN_MATCH_M = 150`
  - `MAX_ROUTE_VEHICLES = 20`
  - `TIMETABLE_STORE_VERSION = 1`
- **Storage key** `f"{DOMAIN}.{entry_id}.routes"`. The file is removed in `async_remove_entry`.
- **Translation keys:**
  - `entity.sensor.stops_away` ("Stops away")
  - `entity.device_tracker.vehicle` ("Vehicle")
  - `issues.timetable_disk_space` (placeholder `{bundle}`)
  - `services.refresh_timetables`

### Calls this plan makes (not decided in the spec)

These are also recorded in the ledger as rulings.

- **Join.** Vehicles are matched only by `trip_id == leg.realtime_trip_id`; the spike confirmed the direct join. A leg with no realtime trip id is not tracked. The spec's "nearest vehicle on the route" fallback is not built: the card shows "Live position unavailable".
- **Lines to bundles.** `routes.txt` rows whose `route_short_name` equals the leg's line number (case-insensitive) in that mode's bundle. All matching routes are kept, and the right shape is chosen at query time (exact trip first, then direction-aware spatial match). There is no operator check.
- **Line refs.** Journeys store `line_refs` (mode, line number, line id) for every transit line found when the journey was set up or reconfigured. The return trip copies the outbound's refs. The store wants the refs whose `line_id` is in `allowed_lines`, or `journey_lines` if that is empty, or all refs when both are empty.
- **Sticky tracked trip:**
  - A not-yet-departed trip follows the best option.
  - A departed trip that hasn't been boarded is kept for `DEPARTED_GRACE`, so boarded detection gets its two readings.
  - A boarded trip is kept until its leg's arrival plus `ARRIVED_GRACE`, even after the window ends.
- **Boarded.** It needs two *distinct* vehicle readings (new vehicle timestamps) taken after the leg's departure time, with the owner's GPS (accuracy < 100 m) within 150 m of the vehicle. Before departure, standing next to the bus never counts.
- **`stops_away`.** Project the vehicle onto the stored stop sequence: the segment between consecutive stops nearest the vehicle. If the vehicle is on segment k and the origin is stop o, then `stops_away = o - (k + 1)` when `k + 1 <= o`, otherwise unknown (passed). 0 means "your stop is next".
- **`vehicle_approaching`** fires once per tracked trip, when `stops_away` first becomes ≤ `APPROACHING_STOPS`. The latch is kept on the tracked trip.
- **After a restart** the sticky state is gone. A boarded rider may get a second `boarded` event after two more readings. Accepted.
- **Vehicles with latitude and longitude both 0** have no fix and are ignored.
- **Device tracker attributes** are `line`, `trip_id`, `bearing` and `gps_updated` (ISO time, not an age, so the state isn't rewritten every second).
- **Disk check without a size.** The spec checks free disk against the bundle's Content-Length, but TfNSW sends none (Plan 1 findings). The download is instead capped at half the free disk: a bundle that would leave less than its own size free fails as "too large" and raises the repair issue.
- **The `refresh_timetables` service** schedules the forced refresh as a background task and returns at once, because a bus bundle can take minutes.

## Review Focus

1. **A vehicle-feed outage or a vehicle with no fix must not jump the tracker to (0, 0) or blank `stops_away` at once.** A no-fix vehicle is ignored. Feed errors keep the last tracking for up to `STALE_AFTER`. Test: Task 7, `test_feed_failure_keeps_last_tracking` and `test_zero_fix_vehicle_ignored`.
2. **An interrupted or disk-limited download leaves no temporary files and keeps the outlines already stored.** Test: Task 4, `test_failed_download_keeps_routes_and_cleans_temp` and `test_too_large_raises_disk_issue`.
3. **Restarting HA must not re-download bundles that are fresh.** Test: Task 5, `test_setup_does_not_refresh_when_fresh`.
4. **A line that no bundle contains must not trigger a download on every refresh.** Examples: an unknown mode, or a short name not found. The map stays approximate. Test: Task 4, `test_unfound_line_not_retried_until_due`.
5. **Never boarded before departure or without a good GPS reading.** Covers a person waiting at the stop beside the arriving bus, a person with no GPS, and accuracy ≥ 100 m. Test: Task 6, `test_not_boarded_before_departure` and `test_not_boarded_without_good_gps`.

---

### Task 1: Spike: bundle paths, sizes and line names

Not TDD: this task produces findings, not integration code. **Stop and report to the author before Task 2** if either of these is true:
- the `buses` bundle can't be downloaded at all;
- reading one bus route from it takes over 10 minutes on this Mac.

Spec §6.3 depends on it.

**Files:**
- Create: `scripts/spike_timetables.py` (not shipped; outside `custom_components/`).
- Create: `docs/notes/2026-12-timetable-findings.md`.
- Modify: `.gitignore` to add `.env` if it's missing.

**Interfaces:**
- Produces the findings doc. Task 2 copies its tables verbatim. It records:
  - (a) HTTP status per vehicle-feed path and per schedule path, for: `buses`, `sydneytrains`, `nswtrains`, `metro`, `ferries/sydneyferries`, `lightrail/innerwest`, `lightrail/cbdandsoutheast`, `lightrail/parramatta`, `lightrail/newcastle`;
  - (b) downloaded size and wall time for `buses` and `sydneytrains`;
  - (c) `route_short_name` values for trains (sydneytrains), metro, ferries and each light-rail bundle, alongside the Trip Planner's `transportation.number` for one trip per mode;
  - (d) the time to scan `routes.txt` for `"422"` and run `read_routes` on its routes in the `buses` zip;
  - (e) whether Trip Planner leg origin ids equal GTFS `stops.txt` `stop_id` for one bus, train and light-rail trip;
  - (f) which vehicle feed carries intercity trains (for example `CCN`, `BMT`).

- [ ] **Step 1: Write the script.**
  - The key comes from `TFNSW_API_KEY`. Run it with `set -a; . ~/code/tfnsw_trip_planner/.env; set +a`.
  - Use `TripPlannerClient` for each feed (`vehicle_positions`), each schedule path (`download_schedule` to a temp dir, timed, `max_bytes=None`) and three `plan_trip` calls: `200812 → 202210` bus, `200060 → 200070` train, and `204089` (Lilyfield) to the stop `find_stop("Dulwich Hill Light Rail")` returns for light rail.
  - Use `zipfile`/`csv` to list `route_short_name` values and time the `routes.txt` scan plus `read_routes`.
  - Delete every downloaded zip at the end.
- [ ] **Step 2: Run it.** Use a weekday daytime so the feeds have vehicles.
- [ ] **Step 3: Write `docs/notes/2026-12-timetable-findings.md`.** It has two tables:
  - **mode/line → vehicle feed**;
  - **mode/line → schedule bundle**. This one says which light-rail and ferry bundles exist (200 vs 404).

  Plus the sizes, times and line-name rules. Grep the doc and the script for the key; neither may contain it.
- [ ] **Step 4: Commit.** Message: `docs: timetable and vehicle feed spike findings`.

---

### Task 2: Provider: vehicles, bundles and line outlines

**Files:**
- Modify: `custom_components/transit_commute/models.py`, `providers/__init__.py`, `providers/tfnsw.py`, `const.py` (add every constant from Global Constraints).
- Modify: `tests/helpers.py`, to extend `FakeProvider`.
- Test: `tests/test_provider_tfnsw.py` (extend) and `tests/test_models.py` (extend).

**Interfaces:**

Produces in `models.py` (all `frozen=True, slots=True`):

```python
class LineRef:      mode: Mode; line: str; line_id: str
                    def to_dict(self) -> dict[str, str]; @classmethod from_dict(cls, d) -> LineRef
                    @classmethod of_leg(cls, leg: Leg) -> LineRef | None   # None for walks or no line/line_id
class StopPoint:    id: str; name: str; latitude: float; longitude: float
class RouteOutline: route_id: str; line_id: str
                    shapes: Mapping[str, tuple[tuple[float, float], ...]]   # shape_id -> (lat, lon) points
                    trip_shapes: Mapping[str, str]                          # trip_id -> shape_id
                    shape_stops: Mapping[str, tuple[StopPoint, ...]]        # shape_id -> ordered stops
class Vehicle:      trip_id: str | None; route_id: str | None; latitude: float; longitude: float
                    bearing: float | None; updated: datetime | None
                    @property has_fix -> bool   # False when latitude == 0 and longitude == 0
class BundleVersion: etag: str | None; last_modified: str | None
```

Produces in `providers/__init__.py`:

```python
class ProviderTooLargeError(ProviderError): """A download would exceed the allowed size."""
class Provider(Protocol):  # adds:
    def vehicle_feed(self, ref: LineRef) -> str | None
    def schedule_bundle(self, ref: LineRef) -> str | None
    async def async_vehicles(self, feed: str) -> list[Vehicle]
    async def async_fetch_bundle(self, bundle: str, dest: Path, *, version: BundleVersion | None,
                                 max_bytes: int) -> BundleVersion | None   # None: not modified
    async def async_read_outlines(self, zip_path: Path, refs: Collection[LineRef]) -> list[RouteOutline]
```

In `providers/tfnsw.py`:
- `vehicle_feed` and `schedule_bundle` are table lookups, copied from Task 1's findings.
  - The expected tables, if the spike agrees:
    - bus and school bus → `buses`;
    - train → `sydneytrains`;
    - metro → `metro`;
    - ferry → `ferries/sydneyferries`;
    - light rail by line `L1` → `lightrail/innerwest`, `L2`/`L3` → `lightrail/cbdandsoutheast`, `L4` → `lightrail/parramatta`, `NLR` → `lightrail/newcastle`.
  - Any other mode or line → `None`.
  - A schedule bundle the spike found missing (404) → `None`.
- `async_vehicles` goes through `_call` (with the lock) and maps `VehiclePosition` to `Vehicle`.
- `async_fetch_bundle` and `async_read_outlines` call `hass.async_add_executor_job` directly, **without** the lock.
  - `ScheduleTooLargeError` → `ProviderTooLargeError`; other library errors go through `_map_error`.
  - Reading:
    - scan `routes.txt` (stdlib `zipfile` + `csv`, `encoding="utf-8-sig"`) for `route_short_name.casefold() == ref.line.casefold()`;
    - then call `read_routes(zip_path, route_ids, max_points=SHAPE_MAX_POINTS)`;
    - each outline gets the `line_id` of the ref that matched.
  - `zipfile.BadZipFile`, `KeyError` (missing member) and `ValueError` → `ProviderError("Unreadable timetable bundle")`.

`FakeProvider` gains:
- `vehicles: dict[str, list[Vehicle]]`, `feeds: dict[str, str]` (line → feed), `bundles: dict[str, str]` (line → bundle) and `outlines: list[RouteOutline]`;
- `fetch_result: BundleVersion | None | Exception`, defaulting to `BundleVersion("e1", None)`. On success, `async_fetch_bundle` writes `b"zip"` to `dest`.

Every call is recorded like the existing methods, and `raise_on` applies.

- [ ] **Step 1: Write the failing tests.** Build the GTFS zip in `tmp_path` with a helper `make_gtfs_zip(tmp_path) -> Path`. It holds routes `R422a` and `R422b` (short name `422`) and `R10` (short name `10`), trips `t1 → R422a / S1` and `t2 → R422b / S2`, three shape points each, and stops `A`, `B`, `C` with stop_times.

```python
async def test_read_outlines_matches_short_name(hass, tmp_path):
    p = TfnswProvider(hass, "k", client=MagicMock())
    out = await p.async_read_outlines(make_gtfs_zip(tmp_path), [LineRef(Mode.BUS, "422", "nsw:2459")])
    assert {o.route_id for o in out} == {"R422a", "R422b"}
    o = next(o for o in out if o.route_id == "R422a")
    assert o.line_id == "nsw:2459" and o.trip_shapes == {"t1": "S1"}
    assert [s.id for s in o.shape_stops["S1"]] == ["A", "B", "C"]
async def test_read_outlines_bad_zip(hass, tmp_path):
    bad = tmp_path / "x.zip"; bad.write_bytes(b"nope")
    with pytest.raises(ProviderError): await TfnswProvider(hass, "k", client=MagicMock()).async_read_outlines(bad, [REF_422])
async def test_fetch_bundle_too_large(hass, tmp_path):
    client = MagicMock(); client.download_schedule.side_effect = ScheduleTooLargeError("big")
    with pytest.raises(ProviderTooLargeError):
        await TfnswProvider(hass, "k", client=client).async_fetch_bundle("buses", tmp_path / "b.zip", version=None, max_bytes=10)
async def test_fetch_bundle_not_modified_passes_version(hass, tmp_path):
    client = MagicMock(); client.download_schedule.return_value = None
    got = await TfnswProvider(hass, "k", client=client).async_fetch_bundle(
        "buses", tmp_path / "b.zip", version=BundleVersion("e1", "Mon"), max_bytes=10)
    assert got is None
    assert {"etag": "e1", "last_modified": "Mon", "max_bytes": 10}.items() <= client.download_schedule.call_args.kwargs.items()
async def test_fetch_bundle_does_not_hold_lock(hass, tmp_path):  # a plan call completes while a download is running
async def test_vehicles_maps_positions(hass):  # VehiclePosition(trip_id="2618621", ..., latitude=-33.9, ...) -> Vehicle with has_fix
@pytest.mark.parametrize(("mode", "line", "feed"), [(Mode.BUS, "422", "buses"), (Mode.LIGHT_RAIL, "L1", "lightrail/innerwest"),
                                                    (Mode.TRAIN, "T1", "sydneytrains"), (Mode.COACH, "X", None)])
def test_vehicle_feed_table(hass, mode, line, feed): ...
def test_line_ref_of_walk_is_none(): assert LineRef.of_leg(make_leg(mode=Mode.WALK)) is None
def test_vehicle_without_fix(): assert not Vehicle(None, None, 0.0, 0.0, None, None).has_fix
```

In `test_fetch_bundle_does_not_hold_lock`, `download_schedule` blocks on a `threading.Event`. Start the download as a task, await `p.async_plan(...)` (fake client returns `[]`), then set the event.

- [ ] **Step 2: Run the tests.** Expected: FAIL (names not defined).
- [ ] **Step 3: Implement the models, the protocol additions, the TfNSW methods and the `FakeProvider` additions.**
- [ ] **Step 4: Run the full suite and ruff.** Expected: PASS. Also confirm `grep -rln tfnsw_trip_planner custom_components/transit_commute | grep -v providers/tfnsw.py` prints nothing.
- [ ] **Step 5: Commit.** Message: `feat: provider vehicles, timetable bundles and line outlines`.

---

### Task 3: Line refs in journey sub-entries

**Files:**
- Modify: `custom_components/transit_commute/journey_config.py`, `subentry_flows.py`.
- Test: `tests/test_journey_config.py`, `tests/test_subentry_flows.py`.

**Interfaces:**
- Consumes: `LineRef` (Task 2).
- Produces:
  - `JourneyConfig.line_refs: tuple[LineRef, ...]`, sorted by `line_id`. It is stored under `"line_refs"` as a list of `LineRef.to_dict()`. `from_data` defaults it to `()`.
  - `JourneyConfig.wanted_refs() -> tuple[LineRef, ...]`. These are the refs whose `line_id` is in `allowed_lines`, or in `journey_lines` if that is empty. If both are empty, all refs.
  - `_line_refs_from_options(options) -> list[dict]` in `subentry_flows.py`: one per transit leg with `LineRef.of_leg`, deduplicated by `line_id`.
- Where `line_refs` is written:
  - **Setup** stores `_line_refs_from_options` of the options it planned, next to `journey_lines`.
  - **The return trip** copies the outbound's `line_refs`.
  - **Reconfigure**, when the planner returns options, stores the union of the new refs and the stored refs, deduplicated by `line_id`, with new refs winning. When the planner returns none, it keeps the stored refs.

- [ ] **Step 1: Write the failing tests.**

```python
def test_line_refs_round_trip():
    cfg = JourneyConfig.from_data(JOURNEY_DATA | {"line_refs": [{"mode": "bus", "line": "422", "line_id": "nsw:74440"}]})
    assert cfg.line_refs == (LineRef(Mode.BUS, "422", "nsw:74440"),) and cfg.to_data()["line_refs"][0]["line"] == "422"
def test_line_refs_default_empty(): assert JourneyConfig.from_data(JOURNEY_DATA).line_refs == ()
def test_wanted_refs_follow_filter():  # allowed {a} -> only a; allowed {} + journey {a,b} -> a,b; both empty -> all
async def test_setup_stores_line_refs(hass, loaded_entry, fake_provider):   # options with bus 422 -> line_refs has it
async def test_return_copies_line_refs(hass, loaded_entry, fake_provider):
async def test_reconfigure_keeps_refs_when_no_lines_found(hass, loaded_entry_with_journey, fake_provider):
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the full suite and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: store each journey's line refs`.

---

### Task 4: Timetable store

**Files:**
- Create: `custom_components/transit_commute/timetable.py`.
- Modify: `strings.json` and `translations/en.json` (add `issues.timetable_disk_space`).
- Test: `tests/test_timetable.py`.

**Interfaces:**
- Consumes:
  - the Task 2 provider methods and models;
  - `JourneyConfig.wanted_refs()` (Task 3);
  - `StopPoint`.
- Produces:

```python
class TimetableStore:
    def __init__(self, hass: HomeAssistant, entry: TransitCommuteConfigEntry, provider: Provider,
                 configs: Callable[[], Iterable[JourneyConfig]],
                 capabilities: Callable[[], frozenset[Capability]]) -> None
    async def async_load(self) -> None
    def due_bundles(self, now: datetime) -> dict[str, frozenset[LineRef]]  # bundle -> wanted refs
    async def async_refresh(self, *, force: bool = False) -> None   # one at a time (asyncio.Lock)
    async def async_prune(self) -> None                             # drop unwanted routes/bundles, save if changed
    def outlines_for(self, line_id: str) -> list[RouteOutline]
    def outline_for_trip(self, trip_id: str) -> tuple[RouteOutline, str] | None  # (outline, shape_id)
    async def async_remove(self) -> None                            # delete the storage file
```

**Storage.** `Store(hass, TIMETABLE_STORE_VERSION, f"{DOMAIN}.{entry.entry_id}.routes")`, JSON:
- `bundles`: `{bundle: {"etag", "last_modified", "fetched": iso, "lines": [line_id, …]}}`
- `routes`: `{route_id: {"line_id", "bundle", "shapes": {shape_id: [[lat, lon], …]}, "trip_shapes": {trip_id: shape_id}, "shape_stops": {shape_id: [[id, name, lat, lon], …]}}}`

**`due_bundles`.** Group the wanted refs of every config by `provider.schedule_bundle(ref)`, skipping `None`. A bundle is due if any of these holds:
- it has no record;
- the record's `lines` lacks a wanted ref's `line_id`;
- `now - fetched >= TIMETABLE_INTERVAL`.

**`async_refresh`.** If `Capability.ROUTE_SHAPES` isn't in `capabilities()`, return. Otherwise, for each bundle that is due (with `force`, every wanted bundle):
1. Make a temporary directory in the executor: `tempfile.mkdtemp(prefix="transit_commute_")`.
2. Set `max_bytes = _free_bytes(tmpdir) // DISK_HEADROOM`. `_free_bytes` is a module-level function wrapping `shutil.disk_usage(path).free`, so tests can patch it.
3. Call `version = None` if `force` or there are new lines, else the stored `BundleVersion`, and fetch with it.
4. If the fetch returns `None` (not modified): update `fetched` only.
5. Otherwise, read the outlines for the bundle's wanted refs. Replace this bundle's routes for those line ids. Set the record to `(etag, last_modified, now, sorted line ids requested)`. The requested ids count as read even when nothing matched.
6. Handle errors:
   - `ProviderTooLargeError`: create issue `timetable_disk_space_<entry_id>` (`translation_key="timetable_disk_space"`, `translation_placeholders={"bundle": bundle}`, warning, not fixable). Keep the existing routes.
   - `ProviderError` or `OSError`: log a warning and keep the existing routes. The bundle is retried at the next check.
7. `finally`: remove the directory in the executor with `shutil.rmtree(tmpdir, ignore_errors=True)`.

After the loop, delete the disk issue if no bundle raised too-large in this run, then prune and save.

**`async_prune`.** Drop every route whose `line_id` no config wants, and every bundle record no wanted ref maps to.

- [ ] **Step 1: Write the failing tests.**
  - Use the `hass_storage` fixture for persistence.
  - Use `FakeProvider` with `bundles = {"422": "buses"}` and `outlines = [RouteOutline("R422a", "nsw:2459", …, trip_shapes={"t1": "S1"}, …)]`.
  - Configs come from a list the test mutates.
  - Patch `custom_components.transit_commute.timetable._free_bytes`.

```python
async def test_refresh_downloads_and_stores(hass, store):
    await store.async_refresh()
    fetches = [c for c in fake.calls if c[0] == "async_fetch_bundle"]
    assert store.outline_for_trip("t1")[1] == "S1" and fetches[0][2]["version"] is None
async def test_unfound_line_not_retried_until_due(hass, store):   # outlines = []; refresh twice -> one fetch
async def test_refresh_conditional_after_interval(hass, store, freezer):  # second fetch after 7 days passes BundleVersion("e1", None)
async def test_not_modified_keeps_routes(hass, store, freezer):  # fetch_result None -> routes kept, fetched updated
async def test_failed_download_keeps_routes_and_cleans_temp(hass, store, tmp_path): # raise_on fetch -> routes kept, no transit_commute_* dir left
async def test_too_large_raises_disk_issue(hass, store):   # fetch_result ProviderTooLargeError -> issue exists with placeholder; next ok run deletes it
async def test_max_bytes_is_half_free_disk(hass, store):   # _free_bytes -> 1000 -> max_bytes 500
async def test_no_route_shapes_capability_no_download(hass, store):
async def test_prune_drops_removed_journey_routes(hass, store):  # remove config -> prune -> outlines_for empty, saved
async def test_force_ignores_version(hass, store, freezer):
async def test_store_survives_reload(hass, hass_storage, store):  # new TimetableStore + async_load -> outline_for_trip works
```

  For the temp-directory check, `monkeypatch.setattr(tempfile, "tempdir", str(tmp_path))` and assert `list(tmp_path.glob("transit_commute_*")) == []`.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement `timetable.py` and the issue strings.**
- [ ] **Step 4: Run the full suite and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: timetable store with conditional downloads and pruning`.

---

### Task 5: Store wiring and the `refresh_timetables` service

**Files:**
- Modify: `custom_components/transit_commute/__init__.py`, `runtime.py`, `services.py`, `services.yaml`, `strings.json`, `translations/en.json`, `README.md`.
- Test: `tests/test_init.py`, `tests/test_services.py`.

**Interfaces:**
- Consumes: `TimetableStore` (Task 4).
- Produces:
  - `TransitCommuteData.timetables: TimetableStore`. Later, Task 7 adds `vehicles`.
  - Service `transit_commute.refresh_timetables`. It has no fields and no response. It raises `ServiceValidationError(translation_key="no_entry")` when no entry is loaded.
- **Setup**, after the coordinators' first refresh:
  1. `await store.async_load()`
  2. `await store.async_prune()`
  3. If `store.due_bundles(now)` is non-empty: `entry.async_create_background_task(hass, store.async_refresh(), "transit_commute timetables")`.
  4. Track an interval with `TIMETABLE_CHECK_INTERVAL` that runs the same due-check plus background refresh, using `async_on_unload`.
- **`async_remove_entry`** builds a `TimetableStore` for the entry and calls `async_remove()`, in addition to deleting issues: the product issues and `timetable_disk_space_<entry_id>`.
- **The service** calls `entry.async_create_background_task(hass, store.async_refresh(force=True), …)` for every loaded entry.

- [ ] **Step 1: Write the failing tests.**

```python
async def test_setup_refreshes_missing_outlines(hass, fake_provider):   # journey with line_refs -> fetch called once after setup
async def test_setup_does_not_refresh_when_fresh(hass, hass_storage, fake_provider):  # storage pre-filled, fetched now -> no fetch
async def test_daily_check_refreshes_when_due(hass, fake_provider, freezer):  # move 7 days -> fetch again
async def test_journey_removal_prunes_routes(hass, fake_provider):  # remove sub-entry -> reload -> store has no routes for it
async def test_remove_entry_deletes_store(hass, hass_storage, fake_provider):
async def test_refresh_timetables_service_forces(hass, fake_provider):  # call service, await background tasks -> version None
async def test_refresh_timetables_without_entry_raises(hass):
```

  To wait for the background tasks, use `await hass.async_block_till_done(wait_background_tasks=True)`.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.** In the README, add a "Route outlines" section:
  - what is downloaded and when (weekly, conditional);
  - that the bus bundle is large and can take minutes on a Raspberry Pi;
  - the free-disk rule and its repair issue;
  - the `refresh_timetables` service.
- [ ] **Step 4: Run the full suite and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: refresh route outlines in the background and on demand`.

---

### Task 6: Geometry and tracking rules (pure)

**Files:**
- Create: `custom_components/transit_commute/geometry.py`, `tracking.py`.
- Modify: `position.py` (add `gps_position`).
- Test: `tests/test_geometry.py`, `tests/test_tracking.py`.

**Interfaces:**
- Consumes:
  - `Leg`, `Place`, `StopPoint`, `RouteOutline` and `Vehicle` (Task 2);
  - `JourneySnapshot` (Plan 2);
  - `distance_m` (Plan 2).
- Produces:

```python
# position.py
def gps_position(person: State | None) -> tuple[float, float] | None  # same validity rules as resolve_walk (finite, in range, accuracy < GPS_ACCURACY_MAX_M)

# geometry.py
@dataclass(frozen=True, slots=True)
class Outline:
    points: tuple[tuple[float, float], ...]; stops: tuple[StopPoint, ...]; approximate: bool
def approximate_outline(leg: Leg) -> Outline | None          # origin and destination as two points/stops; None if either lacks coordinates
def pick_outline(leg: Leg, by_trip: tuple[RouteOutline, str] | None, candidates: Iterable[RouteOutline]) -> Outline | None
def origin_index(stops: Sequence[StopPoint], origin: Place) -> int | None
def stops_away(stops: Sequence[StopPoint], origin: Place, latitude: float, longitude: float) -> int | None

# tracking.py
@dataclass(frozen=True, slots=True)
class TrackedTrip:
    leg: Leg; trip_id: str; boarded: bool = False; close_updates: int = 0
    last_reading: datetime | None = None; approaching: bool = False
@dataclass(frozen=True, slots=True)
class Tracking:
    trip_id: str; leg: Leg; vehicle: Vehicle | None; others: tuple[Vehicle, ...]
    outline: Outline | None; stops_away: int | None; approaching: bool; boarded: bool
def select_trip(prev: TrackedTrip | None, snapshot: JourneySnapshot | None, now: datetime) -> TrackedTrip | None
def observe(trip: TrackedTrip, vehicle: Vehicle | None, person: State | None, stops_away: int | None,
            now: datetime) -> TrackedTrip
def match_vehicles(trip_id: str, vehicles: Iterable[Vehicle]) -> tuple[Vehicle | None, tuple[Vehicle, ...]]
```

Rules:
- **`pick_outline`**:
  - Given `by_trip` (the outline that contains the leg's trip), use that shape and its stops.
  - Otherwise, take the first candidate shape whose stops have one stop within `ROUTE_MATCH_RADIUS_M` of the leg origin and a later stop within that radius of the leg destination.
  - Otherwise `None`.
  - Results are `approximate=False`.
- **`origin_index`**: an exact `id` match wins; otherwise the nearest stop within `ORIGIN_MATCH_M`; otherwise `None`.
- **`stops_away`**:
  - Find the segment k (stop k to k+1) whose straight segment is nearest the vehicle. Use an equirectangular projection with `cos(lat of first stop)` scaling.
  - Return `o - (k + 1)` if `k + 1 <= o`, else `None`.
  - Return `None` if there are fewer than 2 stops or no origin index.
- **`select_trip`**, the candidate:
  - It is the first transit leg of `snapshot.options[0]`.
  - It requires `snapshot.active`, a `realtime_trip_id` and a departure, and `departure - now <= TRACKING_HORIZON`.
- **`select_trip`**, keeping or replacing the previous trip:
  - A boarded `prev` is kept while `now <= (prev.leg.arrival or prev.leg.departure) + ARRIVED_GRACE`.
  - A departed, not-boarded `prev` is kept while `now <= prev.leg.departure + DEPARTED_GRACE`.
  - A not-departed `prev` follows the candidate: same trip id → `replace(prev, leg=candidate)`; a different id → a new `TrackedTrip`; no candidate → `None`.
  - With no `prev`, the result is a new trip from the candidate, or `None`.
- **`observe`**:
  - It latches `approaching` once `stops_away` is not None and `<= APPROACHING_STOPS`.
  - A reading counts only if the vehicle `has_fix`, `vehicle.updated` is set and differs from `last_reading`.
  - A counted reading is "close" when `now >= leg.departure`, `gps_position(person)` is not None and the distance is `<= BOARDED_RADIUS_M`.
  - `close_updates` goes to `close_updates + 1` on a close reading, or to 0 on a counted reading that isn't close.
  - `boarded` becomes True at `BOARDED_UPDATES`, and stays True.
- **`match_vehicles`**:
  - It ignores vehicles without a fix.
  - It returns the vehicle whose `trip_id` matches, plus up to `MAX_ROUTE_VEHICLES` others with the same `route_id` as the matched one. With no match, there are no others.

- [ ] **Step 1: Write the failing tests.** Stops `A`, `B`, `C`, `D` lie 500 m apart, due north of `ORIGIN = Place("C", "Stop C", …)`, which is stop index 2.

```python
def test_stops_away_counts_stops_before_origin():
    assert stops_away(STOPS, ORIGIN, *between("A", "B")) == 1 and stops_away(STOPS, ORIGIN, *between("B", "C")) == 0
def test_stops_away_passed_is_none(): assert stops_away(STOPS, ORIGIN, *between("C", "D")) is None
def test_origin_index_by_distance(): assert origin_index(STOPS, Place("x", "near C", *offset("C", 100))) == 2
def test_pick_outline_direction_aware():  # a reversed candidate (D..A) is not picked for a leg C -> D
def test_approximate_outline_needs_coordinates(): assert approximate_outline(make_leg(origin=Place("1", "no coords"))) is None
def test_select_trip_within_horizon(): # departs in 25 min -> tracked; 35 min -> None
def test_select_trip_follows_best_until_departure(): # best changes to another trip before departure -> new trip
def test_departed_trip_kept_for_grace(): # departed 2 min ago, best is next bus -> prev kept; 4 min -> next bus
def test_boarded_kept_until_arrival_even_if_inactive(): # snapshot inactive, now < arrival + 2 min -> kept
def test_not_boarded_before_departure(): # 3 close readings before departure -> boarded False
def test_boarded_after_two_new_readings(): # same timestamp twice counts once; two distinct close readings after departure -> True
def test_not_boarded_without_good_gps(): # accuracy 150 or no attrs -> never
def test_approaching_latches(): # stops_away 2 -> True; then None -> still True
def test_match_vehicles_ignores_no_fix_and_lists_route_others():
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the full suite and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: outline choice, stops away and sticky vehicle tracking rules`.

---

### Task 7: Vehicles coordinator

**Files:**
- Modify: `custom_components/transit_commute/coordinator.py`, `runtime.py`, `__init__.py`.
- Test: `tests/test_vehicles.py`.

**Interfaces:**
- Consumes:
  - Task 6 (`select_trip`, `observe`, `match_vehicles`, `pick_outline`, `approximate_outline`, `stops_away`);
  - `TimetableStore.outline_for_trip` and `outlines_for` (Task 4);
  - the provider's `vehicle_feed` and `async_vehicles`.
- Produces:

```python
class VehiclesCoordinator(_ProviderCoordinator[dict[str, Tracking]]):
    def __init__(self, hass, entry, provider: Provider,
                 journeys: Callable[[], Mapping[str, JourneyCoordinator]],
                 timetables: TimetableStore,
                 capabilities: Callable[[], frozenset[Capability]]) -> None   # interval VEHICLE_INTERVAL
```

`TransitCommuteData.vehicles: VehiclesCoordinator` is created in setup after the journeys. Its first refresh is `async_refresh()`, which never blocks setup.

`_async_fetch`:
1. For each journey: `trip = select_trip(self._trips.get(sid), coord.data, now)`, and drop journeys that return `None`.
2. Feeds needed: `provider.vehicle_feed(LineRef.of_leg(trip.leg))` for each trip, skipping `None`. They are fetched only if `Capability.VEHICLE_POSITIONS` is in `capabilities()`, one `async_vehicles` call per distinct feed.
3. Per trip:
   - `vehicle, others = match_vehicles(...)`;
   - `outline = pick_outline(leg, timetables.outline_for_trip(trip_id), timetables.outlines_for(leg.line_id) if leg.line_id else []) or approximate_outline(leg)`;
   - `away = stops_away(outline.stops, leg.origin, vehicle.latitude, vehicle.longitude)` when there is a vehicle and a non-approximate outline, else `None`;
   - `trip = observe(trip, vehicle, hass.states.get(config.owner), away, now)`.
   Store the trip back and emit `Tracking(...)`.
4. Return `{sid: Tracking}`. With no trips, return `{}` and make no provider call.

`_stale_data` returns the previous data while `last_success` is within `STALE_AFTER`, the same rule as journeys.

- [ ] **Step 1: Write the failing tests.** Use the `setup_journey` helper with a bus leg (`realtime_trip_id="2618621"`, departing in 10 min) and `fake.vehicles = {"buses": [Vehicle("2618621", "2459_422", …)]}`.

```python
async def test_no_calls_without_tracked_trip(hass, ...): # journey inactive -> async_vehicles never called
async def test_tracks_vehicle_of_best_option(hass, ...): # data[sid].vehicle.trip_id == "2618621", stops_away from stored outline
async def test_one_call_per_feed(hass, ...):  # two journeys on buses -> one async_vehicles("buses")
async def test_no_vehicle_capability_no_calls(hass, ...):  # Tracking present with vehicle None, outline approximate or stored
async def test_feed_failure_keeps_last_tracking(hass, ..., freezer): # raise_on async_vehicles -> same data; after STALE_AFTER -> unavailable
async def test_zero_fix_vehicle_ignored(hass, ...): # Vehicle(..., 0.0, 0.0) -> vehicle None
async def test_boarded_after_departure(hass, ..., freezer): # person 50 m from bus, two readings after departure -> boarded True
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the full suite and ruff.** Expected: PASS.
- [ ] **Step 5: Commit.** Message: `feat: vehicles coordinator tracks each journey's next vehicle`.

---

### Task 8: Stops-away sensor, vehicle tracker and tracking events

**Files:**
- Create: `custom_components/transit_commute/device_tracker.py`.
- Modify: `sensor.py`, `event.py`, `__init__.py` (add `Platform.DEVICE_TRACKER`), `strings.json`, `translations/en.json`.
- Test: `tests/test_entities.py`, `tests/test_events.py`.

**Interfaces:**
- Consumes:
  - `runtime_data.vehicles`;
  - `Tracking`;
  - `TransitCommuteEntity` (Plan 2): device per sub-entry, key-based translation and unique id.
- Produces:
  - **`sensor.<j>_stops_away`** (key `stops_away`): a `TransitCommuteEntity[VehiclesCoordinator]`. Its value is the journey's `Tracking.stops_away`, or `None` when the journey has no tracking.
  - **`device_tracker.<j>_vehicle`** (key `vehicle`): a `TrackerEntity`.
    - `source_type` is GPS and `location_accuracy` is 0.
    - `latitude` and `longitude` come from `Tracking.vehicle`; with no vehicle they are `None`, so the state is unknown.
    - `extra_state_attributes`: `line`, `trip_id`, `bearing`, `gps_updated` (ISO). These are scalars only.
  - **`tracking_events(prev: Tracking | None, new: Tracking | None) -> list[tuple[str, dict]]`** in `event.py`:
    - `vehicle_approaching` when `new.approaching`, unless `prev` has the same `trip_id` and was already approaching. Data: `{"trip_id", "line", "stops_away"}`.
    - `boarded` on the same rule with `boarded`. Data: `{"trip_id", "line", "arrival"}` (ISO).
    - Mute does not affect these.
  - **`JourneyUpdateEvent`**:
    - In `async_added_to_hass`, it subscribes to `runtime_data.vehicles` (`self.async_on_remove(vehicles.async_add_listener(...))`).
    - The baseline is the journey's `Tracking` at add time.
    - On each vehicles update it triggers `tracking_events(baseline, current)`, then writes state and moves the baseline.

- [ ] **Step 1: Write the failing tests.**

```python
async def test_stops_away_sensor(hass, ...):    # state "1"; no tracking -> "unknown"
async def test_vehicle_tracker(hass, ...):      # state not_home with latitude attr; attributes scalar; no vehicle -> unknown
async def test_vehicle_approaching_fires_once(hass, ...): # stops_away 3 -> 2 -> 1: one event
async def test_boarded_event(hass, ...):
async def test_tracking_baseline_fires_nothing(hass, ...): # tracking already approaching at setup -> no event after first update with same trip
def test_tracking_events_new_trip_approaching(): # prev trip A approaching, new trip B approaching -> fires for B
async def test_vehicle_entities_attribution_and_device(hass, ...): # same device as the journey's other entities
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement the entities, the event hookup and the strings.**
- [ ] **Step 4: Run the full suite and ruff.** Also run `cmp` on `strings.json` and `en.json`. Expected: PASS and no output.
- [ ] **Step 5: Commit.** Message: `feat: stops away, vehicle tracker and tracking events`.

---

### Task 9: Geometry and tracking in the details websocket

**Files:**
- Modify: `custom_components/transit_commute/serialize.py`, `README.md`.
- Test: `tests/test_websocket.py`.

**Interfaces:**
- Consumes: `Tracking`, `Outline`, `TimetableStore` and `runtime_data.vehicles`.
- Produces: `journey_details(coord, capabilities, tracking: Tracking | None, outline: Outline | None)`. It replaces `"geometry": None`, keeps every Plan 2 key, and adds `"tracking"`. This shape is a contract for Plan 4's card:

```python
"geometry": None | {
    "approximate": bool,
    "points": [[lat, lon], ...],
    "stops": [{"id", "name", "latitude", "longitude"}],
    "origin_index": int | None,
},
"tracking": None | {
    "trip_id": str, "line": str | None, "mode": str,
    "departure": iso | None, "arrival": iso | None,
    "vehicle": None | {"latitude", "longitude", "bearing", "updated": iso | None},
    "others": [{"latitude", "longitude", "bearing", "updated"}],
    "stops_away": int | None, "approaching": bool, "boarded": bool,
}
```

- **Outline source**: the tracking's outline when there is a tracking. Otherwise the best option's first transit leg goes through the same `pick_outline(...) or approximate_outline(...)` as the coordinator. With no option, `None`.
- **`origin_index`**: `geometry.origin_index(outline.stops, leg.origin)`.
- **README**: in the entity table, replace "coming later" for `stops_away` and the vehicle tracker. Add the privacy note that boarded detection compares the person's GPS with the vehicle locally.

- [ ] **Step 1: Write the failing tests.**

```python
async def test_details_include_tracking_and_geometry(hass, hass_ws_client, ...): # tracked bus -> tracking.vehicle lat, geometry approximate False, origin_index 2
async def test_details_approximate_without_store(hass, hass_ws_client, ...):     # no outlines -> approximate True, 2 points
async def test_details_inactive_has_no_tracking(hass, hass_ws_client, ...):     # tracking None, geometry None
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the full suite and ruff.** Also run the boundary grep and the strings `cmp`. Expected: PASS and no output.
- [ ] **Step 5: Commit.** Message: `feat: route geometry and live tracking in journey details`.
