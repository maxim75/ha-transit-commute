# Transit Commute for Home Assistant — Design

Date: 2026-12-09
Status: draft for approval (builder check done; author confirmed: HACS for all NSW users, schematic map, timetable download inside HA, two linked journeys, person position may be used, API key available)
Working name: **Transit Commute**, domain `transit_commute` (placeholder; the name avoids NSW because more networks come later, and avoids the core `transport_nsw` domain).

Related material:
- Research and UX concepts: `docs/research/commute-ux.html` (published: https://claude.ai/artifact/Sp99CXmwsnRCymtdr98FtG)
- Map options, A chosen: `docs/research/map-options.html` (published: https://claude.ai/artifact/8eHsdZ5ckxSQnAuhNoKd7p)
- Data library: https://github.com/maxim75/tfnsw_trip_planner (owned by the same author; changes go there)

## 1. Intent

Every transit integration for Home Assistant today models a *stop* ("what leaves stop X next?"). A commuter's real question is "**when do I need to leave, and is my trip OK?**". Transit Commute is built around the *journey* (home → office, and the reverse trip in the evening). Stops, departure boards and the live map sit underneath that.

Audience: **any Home Assistant user in NSW, installed through HACS.** They judge it in the first ten minutes, so setup must be easy: search for stops by name, nothing typed by hand, no YAML.

Why now: no NSW integration covers journeys, live vehicles or disruptions well. The core `transport_nsw` sensor is stop-based, YAML-configured, and its destination filter breaks when trains short-run. The HA iOS app (2026.9) added Live Activities, Android has Live Updates, and nobody in transit uses them yet.

## 2. Goals (v1)

1. **Leave-by** for each saved journey: the next departure you can still catch, minus your walk time to the stop, plus the next two options as fallbacks.
2. **Journey status**: departure, arrival, delay, on-time/late/cancelled/disrupted, and connection risk at an interchange.
3. **Disruptions filtered to saved journeys**, with the impact in minutes, as first-class entities (a binary sensor and an event), not attributes.
4. **Live vehicle on a schematic map** for the departure you are about to catch: the route outline, the bus position and direction, stops away, and the age of the GPS reading.
5. **Departure board** for any saved stop: line, destination, minutes, live/scheduled marker, occupancy, cancellations shown.
6. **One HACS install** gives both the integration and its dashboard card.
7. **Ready-made automations** (blueprints): lock-screen live countdown, "leave in N min" alert, "bus is N stops away" trigger, disruption notification with actions.
8. **Extensible**: a provider layer with capability flags. NSW is the only provider in v1, but cards and entities never depend on NSW specifics.

## 3. Non-goals (v1)

- Networks other than NSW (the provider layer exists, but only TfNSW is implemented).
- A street-map background (options B and C in the map comparison). The map is schematic only.
- The hallway wall-view layout (concept G). Planned as a later card layout.
- Fares, Opal, cycling trips, Opal reseller lookups.
- A general "plan any trip" interface. A `plan_trip` response service exists for scripts and voice, but there's no screen for it.
- A separate HACS card repository.

## 4. Anti-goals (failure even if it works)

- Setup that requires stop IDs, YAML or knowing the line's terminus name.
- Two numbers on screen that disagree (as in the current prototype card: "7 min" vs "8m").
- Scheduled times shown as if they were live. Live and scheduled must always look different.
- Using up a user's API quota by polling when nobody is commuting.
- Holding hundreds of MB in memory on a Raspberry Pi, or leaving large files on disk. A large *streamed* download to a temporary file is acceptable (see §10), as long as there's enough free disk and the file is deleted straight after.
- A card that breaks or goes blank when GPS, the vehicle feed or the timetable data is missing. It must fall back to less detail, never to an error.
- Recorder/database bloat from large state attributes (legs, geometry, option lists).

## 5. Constraints

- **API key**: each user brings their own free TfNSW Open Data key. The key needs the *Trip Planner* product. The map needs two more products on the same key: *Public Transport – Realtime Vehicle Positions* and *Public Transport – Timetables – For Realtime*. Missing products disable features with a clear message; they never fail setup.
- **Quota**: TfNSW keys are rate-limited (about 5 requests/s and 60,000 requests/day by default; verify on the portal). Polling must stay well inside that for one user with several journeys.
- **HA platform**: async I/O. The library is synchronous (`requests`), so either wrap calls in the executor or add an async client (builder's call; see §11).
- **Hardware**: must run comfortably on a Raspberry Pi 4 class machine. Timetable files are read as a stream, never loaded whole.
- **Licence**: TfNSW open data is CC BY 4.0, so show attribution in the card's info and in the integration docs.
- **HACS**: one repository of type *integration*, containing the card's built JavaScript.

## 6. Approaches considered

### 6.1 Product shape
| Option | Trade-off | Decision |
|---|---|---|
| **Journey-centric integration + bundled custom card** | Most work; answers the real question; one install | **Chosen** |
| Stop-centric sensors, use HA's built-in cards | Least work; same as every existing integration; no leave-by, no map | Rejected: no better than what exists |
| Integration + card in separate HACS repos | Common in HACS; two installs, versions drift | Rejected: a worse first ten minutes |

### 6.2 Map
| Option | Trade-off | Decision |
|---|---|---|
| **A. Schematic outline, no street map** | Answer first, light, no tile provider; no street names or zoom | **Chosen by the author** |
| B. Street map with a bottom panel | Recognisable streets; tile provider, heavy, cramped as a tile | Rejected for v1 |
| C. Stops-away strip + street map on tap | Best of both; about twice the map work | Possible later |

### 6.3 Route outline data
| Option | Trade-off | Decision |
|---|---|---|
| **Download timetable files inside HA, keep only saved routes** | Big first download per operator, minutes on a Pi; depends only on TfNSW and the user's key | **Chosen by the author** |
| Project-hosted per-route index built weekly by CI | Tiny and fast; every user depends on the maintainer's infrastructure and key; up to a week stale | Rejected |
| No timetable data (draw from API stops only) | The trip planner and departures APIs don't return stops *before* the user's stop, so nothing to draw where the bus is | Dropped |

The author's existing prototype card already uses GTFS static shapes from the TfNSW bundle. This design moves that into the integration.

## 7. Domain model

- **Provider**: an adapter for one data source. It declares capabilities: `realtime_times`, `vehicle_positions`, `trip_planner`, `occupancy`, `alerts`, `car_guidance`, `route_shapes`. v1 has one provider, TfNSW, built on `tfnsw_trip_planner`. Cards and entities read capabilities and hide what is unavailable.
- **Stop**: a stop or platform found by name search or by "near my home zone". Stored with the provider's ID, name and coordinates.
- **Journey**: name; owner (optional `person` entity); start zone (default: home for outbound, none for return); origin stop; destination stop; allowed lines (optional, picked from lines actually seen in planner results); walk time to the origin stop in minutes (default estimated from distance to the start zone, editable); minimum transfer time (default 3 min); active days; active time window. A journey has **one direction**. During setup, "Add return trip" creates a linked reverse journey with its own window and start zone (confirmed by the author).
- **Option**: one concrete planned trip for a journey (legs, times, live/scheduled, trip IDs). The journey keeps the next three.
- **Tracked vehicle**: the vehicle running the first transit leg of the current best option, once it is within the tracking horizon (default 30 min before departure).

### 7.1 Using the person's position from HA (confirmed by the author)

The journey's owner `person` entity (its GPS location and zone) is used in these ways:
- **Walk time.** In the home zone (or any zone set as the journey's start zone), the configured walk time applies. Outside those zones, and when GPS accuracy is better than 100 m, walk time = straight-line distance to the origin stop × 1.3 ÷ 4.8 km/h, rounded up to a whole minute. Leave-by then means "leave where you are now". The card shows "from your location" when this applies.
- **Direction.** Linked outbound and return journeys: the one whose start zone the person is in becomes active. Outside both zones, the time window decides.
- **Setup.** Stop search offers stops near the person's current position as well as near the home zone.
- **Boarded detection.** If the person's GPS is within 150 m of the tracked vehicle for two consecutive vehicle updates after departure, the journey is marked boarded. `event.<j>_update` fires `boarded`, and the live countdown switches to "arrive HH:MM".
- **Fallbacks.** No owner, no GPS or poor accuracy: use the configured walk time and the time window. Nothing breaks.
- **Privacy.** The person's position stays inside HA. It's never sent to TfNSW; all distance calculations are local (my call: no `plan_trip_from_coordinate` calls).

## 8. Setup flow (UI only)

1. **Add integration → API key.** Link to the portal, with short steps for getting a key. Check the key with a cheap call (stop search). Then probe the vehicle-positions and timetable products and show which features are enabled ("Live map needs the Realtime Vehicle Positions product: how to add it"). Store the result and re-check daily.
2. **Add journey** (a config sub-entry of the key entry):
   - Origin: search by name, or choose from stops near the home zone.
   - Destination: search by name.
   - The integration runs one trip plan and offers the lines it found as checkboxes (all ticked by default).
   - Walk time (pre-filled), active days and window, owner, "add return trip".
3. **Add stop board** (a separate sub-entry type, optional): stop search plus an optional line filter.
4. **Options** on each sub-entry edit the same fields. Removing a journey also removes its stored route outlines if no other journey uses them.

## 9. Entities

One HA device per journey and per stop board. Large data (legs, options, geometry) stays out of state attributes; the card reads it through a websocket command (§10).

Per journey:
| Entity | Type | Notes |
|---|---|---|
| `sensor.<j>_leave_by` | timestamp | First catchable departure minus walk time |
| `sensor.<j>_next_departure` | timestamp | First transit leg departure, live if available |
| `sensor.<j>_arrival` | timestamp | At the destination |
| `sensor.<j>_delay` | duration (min) | Arrival delay against the timetable |
| `sensor.<j>_status` | enum | `on_time`, `late`, `cancelled`, `disrupted`, `scheduled_only`, `no_service`, `inactive` |
| `sensor.<j>_stops_away` | int | Tracked vehicle's stops before the origin; unknown when not tracking |
| `binary_sensor.<j>_disruption` | problem | An alert touches this journey's stops or lines |
| `binary_sensor.<j>_connection_risk` | problem | Interchange gap below the minimum transfer time |
| `event.<j>_update` | event | Types: `delayed`, `cancelled`, `connection_at_risk`, `disruption_started`, `disruption_ended`, `vehicle_approaching`, `boarded` |
| `device_tracker.<j>_vehicle` | GPS | The tracked vehicle, so HA's own map and zones also work |
| `switch.<j>_mute_alerts` | switch | Mutes disruption events and notifications until midnight |

Per stop board: `sensor.<s>_next` (timestamp of the next departure). The departure list is served by websocket, not attributes.

Small attributes are fine (line number, mode, platform, `is_realtime`, GPS age). Anything list-shaped is excluded from the recorder.

## 10. Data flow and polling

All polling is per API key, shared across journeys, and **active only inside a journey's window** (plus 15 minutes before it). Outside every window there are no Trip Planner calls except the daily product check. Starting proposal; the builder tunes it within quota:

| Coordinator | Call | Active-window interval | Notes |
|---|---|---|---|
| Journey | `plan_trip(origin, dest, when=now+walk)` | 60 s | Derives leave-by, options, delay, connection risk |
| Stop board | `get_departures(stop)` | 60 s | Only while a card showing it is open, or during an owning journey's window (builder's call) |
| Vehicles | `vehicle_positions(mode)` | 20 s | One fetch per mode shared by all tracked trips; only while at least one trip is inside the tracking horizon |
| Alerts | `get_alerts()` | 5 min | Filtered locally to the stops and lines of saved journeys |
| Timetable store | GTFS "for realtime" file per operator | weekly | Download only if Last-Modified/ETag changed |

**Joining a departure to its vehicle**: the departure's real-time trip ID (to be added to the library, §11) is matched to `trip_id` in the GTFS-Realtime vehicle feed, and to `trips.txt → shape_id` in the stored timetable data. **Risk:** if the Trip Planner's real-time trip ID doesn't equal the GTFS-RT `trip_id`, fall back to matching on route plus the nearest vehicle approaching the origin stop in the right direction. The builder confirms this with a spike before building the map.

**Timetable store** (approach 6.3):
- Work out the operator or mode bundles needed for each saved route.
- Stream-download to a temporary file, then stream-read `routes.txt`, `trips.txt`, `shapes.txt` and `stop_times.txt`, keeping rows for saved routes only.
- Store per route: shapes (simplified to around 200 points), trip → shape, and ordered stops with coordinates.
- Save to HA storage (`.storage/transit_commute.routes` or a small SQLite file, builder's call) and delete the temporary file.
- Before downloading, check free disk space against the bundle size (HEAD request or Content-Length) and require at least twice that. If space is short, skip the download, keep the "approximate" outline and raise an HA repair issue that explains why. There's no fixed size cap.
- Run in the background after a journey is added. Until it finishes, the map draws straight lines between the journey's known stops and labels the outline "approximate".

**Stops away** is calculated by projecting the vehicle onto the stored stop order for its trip.

**What counts as a disruption** (my call):
- An alert counts only if it is in force during the journey's active window today and affects one of the journey's lines, or its origin, interchange or destination stop.
- Facility alerts (lifts, escalators, toilets, parking) and planned works outside today's window never count. They're still shown in the card's alert list as information.
- If the API marks an alert's priority, low-priority alerts are information only.
- **Impact in minutes** = arrival of the best current option minus the scheduled arrival of the journey's usual option (the first option planned for the same departure time without real-time data). If there's no comparison, the card shows the alert without a number.
- **"Show alternative"** opens the journey card on its options list. The planner already accounts for cancellations, so no line exclusion is needed.
- **"Mute today"** turns on `switch.<j>_mute_alerts`, which resets at midnight. While it's on, no disruption events or notifications fire; entities still update.

## 11. Library changes (`tfnsw_trip_planner`)

1. Expose the real-time trip ID on `StopEvent` and on `Leg` (from the departure's and leg's transportation properties).
2. Expose `is_cancelled` and occupancy on `StopEvent` and `Leg`/`Stop` where the API returns them.
3. Async use from HA: either an async client or documented thread-safety for running in the executor (builder's call; executor is acceptable for v1).
4. Optional extra `tfnsw-trip-planner[gtfs]`: a streaming reader for the TfNSW GTFS files that returns shapes, trip → shape and stop order for a given set of route IDs.
5. Keep the vehicle bearing on `VehiclePosition` (already present) and document that latitude/longitude of 0 means no fix.
6. Expose priority, alert type/category and validity periods on `ServiceAlert`, which the disruption rule in §10 needs.

## 12. Card (`custom:transit-commute-card`)

Built with TypeScript + Lit and shipped as one JS file inside the integration, which registers it as a dashboard resource automatically. Data comes from the entities plus a websocket command `transit_commute/details` (options, legs, alerts, route geometry, departure lists).

Layouts (`layout:` option):
- **`leave_by`** (default): line badges, "Leave in N min", departure and arrival times, status chip, then the next options as fallbacks. The number turns orange under 3 min and shows "Run" (red) under 1 min.
- **`journey`**: the proportional journey strip with legs in line colours. Interchanges with a gap under the minimum transfer time are drawn red. Train car guidance is shown when the API provides it.
- **`board`**: departure list. Green dot only for live times; occupancy in words; cancellations kept with "Cancelled".
- **`map`**: the schematic map from map option A:
  - Answer first ("7 min · 3 stops away", arrival at your stop, status).
  - Route outline with no basemap: travelled part faded, bus-to-your-stop part in orange, the rest navy and thin.
  - Stops as small rings, your stop as an orange square, the bus as a red dot with a direction arrow.
  - "GPS 12 s ago" chip: grey after 60 s; after 3 min the bus is hollow and labelled "last seen".
  - Two or three faint labels (start, your stop, end).
  - With several vehicles on the route, the one reaching your stop first is in full colour and the others muted.
  - Tap opens the `journey` layout.
- A journey card accepts a pair `journeys: [outbound, return]` and shows whichever is active by time window. If a `person` is set, being in a non-home zone switches it to the return trip.

Fallbacks:
- No vehicle feed: hide the map section and show "Live position unavailable".
- No timetable data yet: draw approximate straight lines between stops.
- Scheduled only: times in grey with "scheduled", never the green dot.
- Inactive window: show the next active time ("Next: tomorrow 07:12").

Visual language: white surfaces, navy ink, the orange route badge, teal for on time, red for late or bus. Dark-theme variants use HA theme variables where possible. Mode colours: the card uses its own palette per mode (not TfNSW branding assets).

## 13. Blueprints (shipped in the repo)

1. **Lock-screen live countdown**: starts when the owner leaves the home zone, or at leave-by − 10 min inside the window. It updates every 30–60 s with the HA companion app's live-update notification (same `tag`), shows "N min · bus is K stops away", and switches to "arrive HH:MM" after departure. It ends at arrival time or when the window ends.
2. **Leave-by alert**: notify N minutes before leave-by on active days.
3. **Vehicle approaching**: trigger when `stops_away` ≤ N.
4. **Disruption notification**: on `disruption_started` or `connection_at_risk`, with actions "Show alternative" and "Mute today".

## 14. Services

- `transit_commute.plan_trip` (response service): origin and destination (stop ID or a name to search), optional time and arrive-by. Returns options in the same shape as the websocket details.
- `transit_commute.refresh_timetables`: force a timetable-store refresh.

## 15. Repository layout (proposal)

```
custom_components/transit_commute/   integration (manifest, config_flow, coordinators, providers/tfnsw.py, timetable store, websocket, entities)
custom_components/transit_commute/frontend/transit-commute-card.js   built card
frontend/                             card source (TypeScript + Lit)
blueprints/automation/transit_commute/
tests/
hacs.json
```

## 15.1 Development order and the library

- The author has a TfNSW API key. Task 1 is a spike with it: confirm that the Trip Planner's real-time trip ID equals the GTFS-RT `trip_id`, and map a Trip Planner line (`transportation.id`) to a GTFS `route_id` and its operator bundle. Record API fixtures for tests during the spike. The key comes from an environment variable and is never committed.
- The library changes (§11) are released to PyPI before the integration release that needs them. During development the integration runs against a local checkout or branch of the library. `manifest.json` always pins a released PyPI version, because HACS validation and HA installs expect that (my call).
- The library's draft `docs/plans/2026-12-08-simplify-package.md` touches the same files (`stop_event.py`, `leg.py`). Proposal: land it first, then the §11 changes on top (my call; the author may say otherwise).

## 16. Left to the builder

- Exact polling numbers within the quota, and the stop-board polling rule.
- Executor vs async client for the library.
- Storage format for route outlines (JSON in `.storage` vs SQLite) and the shape simplification method.
- Card build tooling and its tests; integration test approach (recorded API fixtures are expected).
- Exact entity naming and translation strings.
- The fallback vehicle-matching rule if the trip-ID spike fails.

## 17. Calls made by Claude (not explicitly decided by the author)

- Name and domain `transit_commute`; HACS repo proposed as `maxim75/ha-transit-commute`. Hard to change after the first HACS release.
- Use of person position details (§7.1): 1.3 detour factor, 4.8 km/h, 100 m accuracy, 150 m boarded radius, no position sent to TfNSW.
- Library release order: the simplify plan first, the §11 changes after; the manifest pins PyPI releases only.
- v1 scope: concepts A, B, C, the schematic map and F are in; E ships as blueprints; G comes later.
- The card is bundled in the integration and registered automatically; TypeScript + Lit.
- Library changes go into `tfnsw_trip_planner`, including an optional GTFS reader.
- Using the "Timetables for Realtime" bundles rather than "Complete GTFS".
- Default numbers: 3 min minimum transfer, 30 min tracking horizon, polling intervals in §10.
- Timetable download: no size cap; streamed to a temp file with a free-disk check, and a repair issue if space is short.
- The disruption rule, impact-in-minutes definition, "Show alternative" and "Mute today" behaviour in §10, and the library alert fields in §11.6.
