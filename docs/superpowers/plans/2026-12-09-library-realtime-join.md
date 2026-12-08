# Library: Real-time Join and GTFS Route Reader — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend `tfnsw_trip_planner` so a Home Assistant integration can join a departure to its live vehicle and route outline, judge cancellations, crowding and disruptions, and read only the needed routes from TfNSW GTFS timetable files.

**Architecture:** First a spike against the live API records the exact JSON field names and the departure → vehicle → shape join rule, and saves trimmed fixtures. Then model fields are added in each model's `from_dict` (the library's convention), and a stdlib-only streaming GTFS reader plus a streaming download method are added. Released as v1.6.0.

**Tech Stack:** Python 3.10–3.15, `requests`, stdlib `zipfile`/`csv`/`io`, `gtfs-realtime-bindings` (existing `realtime` extra, spike only), pytest, ruff, mypy.

**Spec:** `/Users/maksym/code/hass_tfnsw/docs/superpowers/specs/2026-12-09-transit-commute-design.md` (§10 join and disruption rule, §11 library changes). Part 1 of 5; the later parts are integration core, timetable store + vehicle tracking, card, blueprints + release.

**Repository:** `maxim75/tfnsw_trip_planner` (work on a branch, e.g. `feat/realtime-join`). Read its `CLAUDE.md` before starting.

**Prerequisite:** the library's own `docs/plans/2026-12-08-simplify-package.md` is executed and merged first (spec §15.1). It touches `stop_event.py`, `leg.py` and `service_alert.py`; line numbers below are deliberately not given, so locate code by name.

## Global Constraints

- Line length 100; `ruff check . && ruff format . && mypy tfnsw_trip_planner` must pass; mypy targets Python 3.10.
- Core install stays `requests`-only (plus `tzdata` on Windows). The GTFS reader uses the standard library only; no new runtime dependency and no new extra.
- New fields are parsed in the model's `from_dict`, never in the client. Read nested values as `data.get("k") or {}` / `or []` (the API sends `null`).
- All datetimes are `Australia/Sydney`; each model file keeps its own `_parse_dt` helper (the convention in `CLAUDE.md`).
- New public models and functions are exported from `models/__init__.py` (models) and the package `__init__.py`, and listed in the README tables.
- Version `1.6.0`, bumped in both `pyproject.toml` and `tfnsw_trip_planner/__init__.py`; commit messages for the release are prefixed `v1.6.0:`.
- The API key comes from `TFNSW_API_KEY` in `.env` (loaded by `tests/conftest.py`); it is never committed, and recorded fixtures must not contain it.
- Publishing to PyPI is done by the author, not by the executor.

## Review Focus

1. **`null` or missing new fields** (`properties: null`, no `isCancelled`, no occupancy): parse to `None`/`False`, never raise. Tests in Tasks 2 and 3.
2. **Open-ended alert validity** (a period with no `to`): treated as active from `from` onwards. Test in Task 3.
3. **GTFS CSV headers with a UTF-8 BOM** (common in TfNSW files): first column still found. Test in Task 4.
4. **Trips with an empty `shape_id`**: skipped without error; the route is returned with no shapes. Test in Task 4.
5. **Download answered with 304, or interrupted mid-stream**: 304 returns `None`; an exception leaves no partial file at the destination. Tests in Task 5.

---

### Task 1: Spike — confirm the real-time join and record fixtures

Not TDD: this task produces findings and fixtures, not library code. **If the join in Step 3 fails both ways (direct and fallback), stop and report to the author before Task 2** — spec §10 depends on it.

**Files:**
- Create: `scripts/spike_realtime_join.py` (not packaged; `scripts/` is outside `tfnsw_trip_planner/`)
- Create: `docs/notes/2026-12-realtime-join-findings.md`
- Create: `tests/fixtures/departure_mon_sample.json`, `tests/fixtures/trip_sample.json`, `tests/fixtures/add_info_sample.json`

**Interfaces:**
- Produces: the findings doc, which later tasks read for: (a) the JSON path of the real-time trip ID on a stop event and on a trip leg, (b) whether it equals GTFS-RT `trip.trip_id`, (c) the rule mapping `Transport.id` to a GTFS `route_id`, (d) the GTFS schedule URL per mode/operator and its `Content-Length`, (e) the JSON paths of cancellation and occupancy, (f) the JSON keys for alert id, priority, type and validity periods.

- [ ] **Step 1: Write the spike script**

`python scripts/spike_realtime_join.py --stop <stop_id> --mode buses` does, with `TripPlannerClient(os.environ["TFNSW_API_KEY"])`:
- calls `departure_mon` and `trip` through `client._get(...)` with the same params the public methods use, and dumps the raw JSON;
- calls `client.vehicle_positions(mode)`;
- for each of the next 5 stop events, prints every key under the stop event, its `properties`, `transportation.properties` and `location.properties`, and every vehicle whose `trip_id` equals any candidate ID found there;
- sends `HEAD https://api.transport.nsw.gov.au/v1/gtfs/schedule/<mode>` (and one bus operator sub-path if `buses` is large) with the same auth header and prints status and `Content-Length`;
- calls `add_info` and prints the keys of the first 3 alerts.

- [ ] **Step 2: Run it at a busy time for one bus stop, one train station and one light-rail stop**

Run: `python scripts/spike_realtime_join.py --stop <id> --mode buses` (then `sydneytrains`, `lightrail/innerwest`)
Expected: raw JSON printed; at least one stop event shows a candidate real-time trip ID.

- [ ] **Step 3: Establish the join**

Direct: a stop event's real-time trip ID equals a GTFS-RT vehicle `trip_id`. Fallback (spec §10): vehicles whose `route_id` suffix equals `transportation.number`, nearest to the origin stop and approaching it. Record which works per mode.
Expected: direct join confirmed for buses at least, or the fallback documented as the rule.

- [ ] **Step 4: Establish the `Transport.id` → GTFS `route_id` rule**

Download one schedule zip, read `routes.txt`, and match the departure's `transportation.id` / `number` to `route_id`. Record the rule as a one-line function description in the findings doc, plus the vehicle feed's `route_id` format for comparison (README says `<prefix>_<routeShortName>`).

- [ ] **Step 5: Write the findings doc and trimmed fixtures**

Findings doc has sections (a)–(f) above with exact JSON paths and one real example value each. Fixtures keep 3 stop events / 1 journey / 3 alerts; strip nothing structural, and grep them for the key before saving.
Run: `grep -r "$TFNSW_API_KEY" tests/fixtures docs/notes || echo clean`
Expected: `clean`

- [ ] **Step 6: Commit**

```bash
git add scripts/spike_realtime_join.py docs/notes/2026-12-realtime-join-findings.md tests/fixtures/
git commit -m "chore: spike real-time trip join and record API fixtures"
```

---

### Task 2: Trip ID, cancellation and occupancy on departures and legs

**Files:**
- Modify: `tfnsw_trip_planner/models/stop_event.py` (`StopEvent`)
- Modify: `tfnsw_trip_planner/models/leg.py` (`Leg`)
- Test: `tests/test_models.py` (`TestStopEvent`, `TestLeg`), new `tests/test_fixtures.py`

**Interfaces:**
- Consumes: findings (a) and (e). The paths below are the expected ones; **use the paths in the findings doc where they differ**, and adjust the test dicts to match.
- Produces:
  - `StopEvent.realtime_trip_id: str | None`, `StopEvent.is_cancelled: bool`, `StopEvent.occupancy: str | None`, `StopEvent.properties: dict[str, Any]`
  - `Leg.realtime_trip_id: str | None`, `Leg.is_cancelled: bool`, `Leg.occupancy: str | None`
  - Occupancy is the API's raw value (e.g. `"MANY_SEATS"`, `"FEW_SEATS"`, `"STANDING_ONLY"`); empty string → `None`.

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_models.py, class TestStopEvent
def test_realtime_trip_cancel_occupancy(self):
    ev = StopEvent.from_dict({
        "isCancelled": True,
        "properties": {"RealtimeTripId": "1234567_20261209_A"},
        "location": {"properties": {"occupancy": "FEW_SEATS"}},
    })
    assert ev.realtime_trip_id == "1234567_20261209_A"
    assert ev.is_cancelled is True
    assert ev.occupancy == "FEW_SEATS"

def test_new_fields_null_tolerant(self):
    ev = StopEvent.from_dict({"properties": None, "location": {"properties": None}})
    assert ev.realtime_trip_id is None
    assert ev.is_cancelled is False
    assert ev.occupancy is None

# class TestLeg
def test_realtime_trip_cancel_occupancy(self):
    leg = Leg.from_dict({
        "isCancelled": True,
        "transportation": {"properties": {"RealtimeTripId": "T1_9"}},
        "origin": {"properties": {"occupancy": "MANY_SEATS"}},
    })
    assert leg.realtime_trip_id == "T1_9"
    assert leg.is_cancelled is True
    assert leg.occupancy == "MANY_SEATS"

def test_new_fields_absent(self):
    leg = Leg.from_dict({})
    assert (leg.realtime_trip_id, leg.is_cancelled, leg.occupancy) == (None, False, None)
```

```python
# tests/test_fixtures.py — parses the recorded responses end to end
FIX = Path(__file__).parent / "fixtures"

def test_departure_fixture_has_trip_ids():
    data = json.loads((FIX / "departure_mon_sample.json").read_text())
    events = [StopEvent.from_dict(e) for e in data["stopEvents"]]
    assert any(e.realtime_trip_id for e in events)

def test_trip_fixture_has_leg_trip_id():
    data = json.loads((FIX / "trip_sample.json").read_text())
    legs = [Leg.from_dict(leg) for j in data["journeys"] for leg in j["legs"]]
    assert any(leg.realtime_trip_id for leg in legs if leg.mode != TransportMode.WALK)
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `python -m pytest tests/test_models.py tests/test_fixtures.py -v -k "trip_cancel or null_tolerant or absent or fixture"`
Expected: FAIL with `AttributeError: ... has no attribute 'realtime_trip_id'`

- [ ] **Step 3: Add the fields in `StopEvent.from_dict` and `Leg.from_dict`**

Append the new dataclass fields after the existing ones, so positional construction elsewhere is unaffected. `is_cancelled` is `bool(data.get("isCancelled"))`. Leg occupancy is read from `origin.properties`.

- [ ] **Step 4: Run the full suite**

Run: `python -m pytest tests/ -v`
Expected: PASS (all existing tests plus the new ones)

- [ ] **Step 5: Commit**

```bash
git add tfnsw_trip_planner/models/stop_event.py tfnsw_trip_planner/models/leg.py tests/test_models.py tests/test_fixtures.py
git commit -m "feat: expose realtime trip id, cancellation and occupancy"
```

---

### Task 3: Alert id, priority, type and validity

**Files:**
- Modify: `tfnsw_trip_planner/models/service_alert.py` (`ServiceAlert`)
- Create: `tfnsw_trip_planner/models/validity_period.py`
- Modify: `tfnsw_trip_planner/models/__init__.py`, `tfnsw_trip_planner/__init__.py` (export `ValidityPeriod`)
- Test: `tests/test_models.py` (`TestServiceAlert`), `tests/test_fixtures.py`

**Interfaces:**
- Consumes: findings (f). Expected keys: `id`, `priority`, `type`, `timestamps.validity` = list of `{"from", "to"}`. Use the findings doc's keys where they differ.
- Produces:
  - `@dataclass class ValidityPeriod: start: datetime | None; end: datetime | None` with `from_dict(data: dict) -> ValidityPeriod`
  - `ServiceAlert.id: str`, `ServiceAlert.priority: str` (raw, e.g. `"normal"`, `"high"`; `""` when absent), `ServiceAlert.alert_type: str` (raw `type`), `ServiceAlert.validity: list[ValidityPeriod]`
  - `ServiceAlert.is_active_between(start: datetime, end: datetime) -> bool`: true if any period overlaps `[start, end)`. A `None` start means "since forever", a `None` end means "until further notice". **No periods at all → `True`** (the API listed it as current).

- [ ] **Step 1: Write the failing tests**

```python
# class TestServiceAlert
def test_id_priority_type_validity(self):
    a = ServiceAlert.from_dict({
        "id": "ems-123", "priority": "high", "type": "lineInfo",
        "timestamps": {"validity": [{"from": "2026-12-09T19:00:00Z", "to": "2026-12-10T03:00:00Z"}]},
    })
    assert (a.id, a.priority, a.alert_type) == ("ems-123", "high", "lineInfo")
    assert a.validity[0].start == datetime(2026, 12, 10, 6, 0, tzinfo=SYDNEY)
    assert a.is_active_between(datetime(2026, 12, 10, 7, tzinfo=SYDNEY), datetime(2026, 12, 10, 9, tzinfo=SYDNEY))
    assert not a.is_active_between(datetime(2026, 12, 10, 17, tzinfo=SYDNEY), datetime(2026, 12, 10, 19, tzinfo=SYDNEY))

def test_open_ended_validity(self):
    a = ServiceAlert.from_dict({"timestamps": {"validity": [{"from": "2026-12-01T00:00:00Z"}]}})
    assert a.validity[0].end is None
    assert a.is_active_between(datetime(2027, 1, 1, tzinfo=SYDNEY), datetime(2027, 1, 2, tzinfo=SYDNEY))

def test_no_validity_is_active(self):
    a = ServiceAlert.from_dict({"timestamps": {"validity": None}})
    assert a.validity == [] and a.is_active_between(datetime(2026, 1, 1, tzinfo=SYDNEY), datetime(2026, 1, 2, tzinfo=SYDNEY))
```

```python
# tests/test_fixtures.py
def test_alert_fixture_parses():
    data = json.loads((FIX / "add_info_sample.json").read_text())
    alerts = [ServiceAlert.from_dict(a) for a in data["infos"]["current"]]
    assert alerts and all(a.id for a in alerts)
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `python -m pytest tests/test_models.py::TestServiceAlert tests/test_fixtures.py -v`
Expected: FAIL with `AttributeError` / `ImportError: ValidityPeriod`

- [ ] **Step 3: Implement `ValidityPeriod` and the new `ServiceAlert` fields**

`validity_period.py` has its own `_parse_dt` (the convention). Overlap test: `(p.start is None or p.start < end) and (p.end is None or p.end > start)`.

- [ ] **Step 4: Run the full suite**

Run: `python -m pytest tests/ -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tfnsw_trip_planner/models/ tfnsw_trip_planner/__init__.py tests/
git commit -m "feat: alert id, priority, type and validity periods"
```

---

### Task 4: Streaming GTFS route reader

**Files:**
- Create: `tfnsw_trip_planner/gtfs_static.py`
- Modify: `tfnsw_trip_planner/models/transport.py` (add `gtfs_route_id`)
- Modify: `tfnsw_trip_planner/__init__.py` (export `RouteGeometry`, `StopPoint`, `read_routes`, `simplify_line`)
- Test: `tests/test_gtfs_static.py`

**Interfaces:**
- Consumes: findings (c) for `Transport.gtfs_route_id`; `Coordinate(latitude, longitude)` from `models/coordinate.py`.
- Produces:
  - `@dataclass class StopPoint: stop_id: str; name: str; coord: Coordinate`
  - `@dataclass class RouteGeometry: route_id: str; shapes: dict[str, list[Coordinate]]; trip_shapes: dict[str, str]; shape_stops: dict[str, list[StopPoint]]` (`trip_shapes` maps `trip_id → shape_id`; `shape_stops` is the ordered stops of the first trip seen for each shape)
  - `read_routes(zip_path: str | os.PathLike[str], route_ids: Iterable[str], *, max_points: int = 200) -> dict[str, RouteGeometry]`; route ids not found are absent from the result.
  - `simplify_line(points: list[Coordinate], max_points: int) -> list[Coordinate]`: keeps first and last point, returns at most `max_points`; method is the builder's call (spec §16).
  - `Transport.gtfs_route_id -> str | None` property implementing the rule from findings (c).

Memory rule: read each member with `zipfile.ZipFile(...).open(name)` wrapped in `io.TextIOWrapper(..., encoding="utf-8-sig", newline="")` and `csv.DictReader`, one row at a time, keeping only rows for the wanted route/trip/shape/stop ids. Order: `trips.txt` → `shapes.txt` (sort points by `shape_pt_sequence` as int) → `stop_times.txt` (only the first trip id per shape, ordered by `stop_sequence` as int) → `stops.txt`.

- [ ] **Step 1: Write the failing tests**

Build a small zip in `tmp_path` from CSV strings in a helper `make_gtfs(tmp_path, *, bom: bool = False) -> Path` with: two routes (`R1`, `R2`); trips `t1`, `t2` on `R1` sharing shape `S1`, trip `t3` on `R1` with empty `shape_id`, trip `t9` on `R2` with shape `S9`; shape `S1` of 5 points given out of sequence order; `stop_times` for `t1` with 3 stops; `stops.txt` for those 3 stops.

```python
def test_reads_only_requested_route(tmp_path):
    geo = read_routes(make_gtfs(tmp_path), {"R1"})
    assert set(geo) == {"R1"}
    r = geo["R1"]
    assert r.trip_shapes == {"t1": "S1", "t2": "S1"}          # t3 has no shape
    assert [round(c.latitude, 4) for c in r.shapes["S1"]] == [-33.80, -33.81, -33.82, -33.83, -33.84]
    assert [s.stop_id for s in r.shape_stops["S1"]] == ["A", "B", "C"]

def test_bom_header(tmp_path):
    assert "R1" in read_routes(make_gtfs(tmp_path, bom=True), {"R1"})

def test_unknown_route_absent(tmp_path):
    assert read_routes(make_gtfs(tmp_path), {"NOPE"}) == {}

def test_simplify_keeps_ends_and_limit():
    pts = [Coordinate(latitude=-33.8 - i * 1e-4, longitude=151.0 + (i % 7) * 1e-4) for i in range(1000)]
    out = simplify_line(pts, 200)
    assert len(out) <= 200 and out[0] == pts[0] and out[-1] == pts[-1]

def test_simplify_short_line_unchanged():
    pts = [Coordinate(latitude=-33.8, longitude=151.0), Coordinate(latitude=-33.9, longitude=151.1)]
    assert simplify_line(pts, 200) == pts
```

Add one `Transport.gtfs_route_id` test in `tests/test_models.py` using the example pair recorded in findings (c).

- [ ] **Step 2: Run the tests to verify they fail**

Run: `python -m pytest tests/test_gtfs_static.py -v`
Expected: FAIL with `ModuleNotFoundError: tfnsw_trip_planner.gtfs_static`

- [ ] **Step 3: Implement `gtfs_static.py`, `simplify_line`, and `Transport.gtfs_route_id`**

Shapes are simplified with `simplify_line(points, max_points)` before being stored.

- [ ] **Step 4: Run the tests, then lint and type-check**

Run: `python -m pytest tests/ -v && ruff check . && mypy tfnsw_trip_planner`
Expected: PASS, no ruff or mypy errors

- [ ] **Step 5: Commit**

```bash
git add tfnsw_trip_planner/gtfs_static.py tfnsw_trip_planner/models/transport.py tfnsw_trip_planner/__init__.py tests/test_gtfs_static.py tests/test_models.py
git commit -m "feat: streaming GTFS route reader"
```

---

### Task 5: Streaming schedule download

**Files:**
- Modify: `tfnsw_trip_planner/client.py` (constant `_GTFS_SCHEDULE_URL`, methods below)
- Create: `tfnsw_trip_planner/models/schedule_download.py`
- Modify: `tfnsw_trip_planner/models/__init__.py`, `tfnsw_trip_planner/__init__.py` (export `ScheduleDownload`)
- Test: `tests/test_client.py` (new class `TestSchedule`)

**Interfaces:**
- Consumes: findings (d) for the URL pattern; expected `https://api.transport.nsw.gov.au/v1/gtfs/schedule/` + path.
- Produces:
  - `@dataclass class ScheduleDownload: path: Path; etag: str | None; last_modified: str | None; size: int`
  - `TripPlannerClient.schedule_size(path: str) -> int | None` — `HEAD`, returns `Content-Length` as int or `None`.
  - `TripPlannerClient.download_schedule(path: str, dest: str | os.PathLike[str], *, etag: str | None = None, last_modified: str | None = None, chunk_size: int = 1 << 20) -> ScheduleDownload | None` — sends `If-None-Match` / `If-Modified-Since` when given; returns `None` on 304; streams with `stream=True` into `dest + ".part"` and renames to `dest` only after the last chunk; on any exception deletes the `.part` file and re-raises as `NetworkError` (network) or `APIError` (non-2xx), matching existing error types.
  - Constant `SCHEDULE_PATHS: tuple[str, ...]` on the client listing the mode/operator paths recorded in findings (d).

Retries: reuse the auth header and timeout; one attempt for the streamed body (a retried 100 MB download is the caller's decision). `HEAD` goes through the existing retry logic if `_request` can be given a method; otherwise add a `method: str = "GET"` parameter to `_request` (existing callers unchanged).

- [ ] **Step 1: Write the failing tests**

Extend `FakeResponse` in `tests/test_client.py` with `iter_content(chunk_size)` yielding from a list of byte chunks (raising a queued exception mid-way when given), and `FakeSession` with `head` recording calls.

```python
class TestSchedule:
    def test_download_streams_and_returns_meta(self, tmp_path):
        session = FakeSession([FakeResponse(chunks=[b"PK", b"\x03\x04"], headers={"ETag": '"abc"', "Last-Modified": "Tue, 08 Dec 2026 00:00:00 GMT"})])
        client = TripPlannerClient("k", session=session)
        out = client.download_schedule("buses", tmp_path / "b.zip")
        assert out.size == 4 and out.etag == '"abc"'
        assert (tmp_path / "b.zip").read_bytes() == b"PK\x03\x04"
        assert session.calls[-1]["url"].endswith("/gtfs/schedule/buses")

    def test_not_modified_returns_none(self, tmp_path):
        session = FakeSession([FakeResponse(status_code=304)])
        client = TripPlannerClient("k", session=session)
        assert client.download_schedule("buses", tmp_path / "b.zip", etag='"abc"') is None
        assert session.calls[-1]["headers"]["If-None-Match"] == '"abc"'
        assert not (tmp_path / "b.zip").exists()

    def test_interrupted_leaves_no_file(self, tmp_path):
        session = FakeSession([FakeResponse(chunks=[b"PK", requests.ConnectionError("reset")])])
        client = TripPlannerClient("k", session=session)
        with pytest.raises(NetworkError):
            client.download_schedule("buses", tmp_path / "b.zip")
        assert list(tmp_path.iterdir()) == []

    def test_schedule_size(self):
        session = FakeSession([FakeResponse(headers={"Content-Length": "123456"})])
        assert TripPlannerClient("k", session=session).schedule_size("buses") == 123456
```

Adjust the `session.calls[...]` keys to however `FakeSession` already records calls.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `python -m pytest tests/test_client.py::TestSchedule -v`
Expected: FAIL with `AttributeError: 'TripPlannerClient' object has no attribute 'download_schedule'`

- [ ] **Step 3: Implement `ScheduleDownload`, `schedule_size`, `download_schedule`**

- [ ] **Step 4: Run the full suite, lint and type-check**

Run: `python -m pytest tests/ -v && ruff check . && ruff format --check . && mypy tfnsw_trip_planner`
Expected: PASS

- [ ] **Step 5: Live check (skipped without a key)**

Add `tests/test_schedule_live.py` following `tests/test_vehicle_positions_live.py`'s skip pattern: `schedule_size("<smallest path from findings>")` returns an int > 0.
Run: `python -m pytest tests/test_schedule_live.py -v`
Expected: PASS with a key in `.env`, SKIPPED without

- [ ] **Step 6: Commit**

```bash
git add tfnsw_trip_planner/ tests/
git commit -m "feat: streaming GTFS schedule download"
```

---

### Task 6: Docs and v1.6.0

**Files:**
- Modify: `README.md` (new example "12. Route outlines from GTFS timetables"; `StopEvent`, `Leg`, `ServiceAlert` rows in the Key Models table; new rows for `ValidityPeriod`, `ScheduleDownload`, `RouteGeometry`, `StopPoint`; `schedule_size` / `download_schedule` in the client table; note that the schedule needs the *Public Transport – Timetables – For Realtime* product on the key)
- Modify: `CLAUDE.md` (one paragraph on `gtfs_static.py`: stdlib-only, streaming, why `utf-8-sig`)
- Modify: `README.md` "Using as a Context Manager" section: add one sentence that a client wraps one `requests.Session`, so callers running it in a thread pool (e.g. Home Assistant's executor) should serialise calls per client (spec §11.3: executor chosen for v1, no async client)
- Modify: `.env.example` (comment listing all three API products)
- Modify: `pyproject.toml`, `tfnsw_trip_planner/__init__.py` (version `1.6.0`)

- [ ] **Step 1: Update the docs and bump the version in both places**

- [ ] **Step 2: Verify the release build**

Run: `python -m pytest tests/ -v && ruff check . && mypy tfnsw_trip_planner && python -m build`
Expected: PASS; `dist/tfnsw_trip_planner-1.6.0*` created

- [ ] **Step 3: Commit and open a PR**

```bash
git add README.md CLAUDE.md .env.example pyproject.toml tfnsw_trip_planner/__init__.py
git commit -m "v1.6.0: realtime trip join, alert validity, GTFS route reader"
```

Open the PR against `main`. Publishing (`./build_and_publish.sh prod`) is left to the author after merge.
