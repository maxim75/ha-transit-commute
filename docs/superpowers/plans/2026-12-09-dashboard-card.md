# Dashboard Card Implementation Plan (Plan 4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `custom:transit-commute-card`, the Lovelace card for Transit Commute. It has four layouts (`leave_by`, `journey`, `board`, `map`) and a visual editor. It is bundled inside the integration and registered automatically.

**Architecture:**
- **Card source:** TypeScript + Lit, in `frontend/`. It is built with esbuild into one committed file, `custom_components/transit_commute/frontend/transit-commute-card.js`.
- **Serving:** the integration serves that file and adds it as an extra JS URL, so the card works without the user adding a Lovelace resource.
- **Data:** the card reads everything through the `transit_commute/details` websocket, polled while the card is visible. A new `transit_commute/list` command lets the editor offer journeys and boards by name.
- **Code layout:** pure logic (time, picking, geometry, labels) lives in small modules with unit tests. Each layout is a render function tested by rendering into happy-dom.

**Tech Stack:**
- Frontend: TypeScript 5, Lit 3, esbuild, vitest + happy-dom, Node 22.
- Integration: Python 3.14, HA 2026.10, pytest-homeassistant-custom-component.

**Spec:** `docs/superpowers/specs/2026-12-09-transit-commute-design.md`, mainly §12 (Card), §4 (Anti-goals) and §9/§10 (data). The data the card reads is defined by `custom_components/transit_commute/serialize.py`.

## Global Constraints

### Packaging and registration
- One HACS repository of type integration. The card ships as the built file `custom_components/transit_commute/frontend/transit-commute-card.js`, and that file is committed.
- After any change under `frontend/src`, `cd frontend && npm run build` must leave `git diff --exit-code custom_components/transit_commute/frontend/` clean.
- Card type `custom:transit-commute-card`, element name `transit-commute-card`, editor element `transit-commute-card-editor`.
- Register in `window.customCards` with `{type: "transit-commute-card", name: "Transit Commute", description: "Leave-by, journey, departure board and live map", preview: true}`.
- Static URL `/transit_commute/transit-commute-card.js`. It is added with `add_extra_js_url` and a `?v=<first 8 hex of sha256 of the file>` cache-buster.
- `manifest.json`: `dependencies` becomes `["frontend", "http", "websocket_api"]`. Version `0.2.0`.

### Configuration
- Card config (YAML and editor):
  - `layout`: one of `leave_by` (default), `journey`, `board`, `map`.
  - `journeys`: one or two journey sub-entry ids, for every layout except `board`.
  - `board`: a stop-board sub-entry id, for `board`.
  - `max_departures`: integer, default `8`, for `board`.
- No YAML is ever required (anti-goal §4). The editor picks journeys and boards by name through `transit_commute/list`, and `getStubConfig` fills in the first journey and its paired return trip.

### Polling
- Poll `transit_commute/details` every 20 s per journey, and every 30 s for a board.
- Poll only while the card is connected and `document.visibilityState === "visible"`. Fetch at once when the page becomes visible again.
- Never call any TfNSW API from the browser.

### Showing times
- **One source for every minute count.** Every "N min" the card shows comes from `minutesUntil(t, now) = max(0, floor((t − now) / 60000))` in `time.ts`. No other rounding is allowed anywhere (anti-goal "two numbers that disagree").
- **Live vs scheduled.**
  - A time marked live (`is_realtime: true`) shows a green dot.
  - A scheduled time shows in grey with the word "scheduled" and never a green dot.
  - A cancelled departure or leg stays listed, struck through, with "Cancelled".
- **Clock times.**
  - Format with `Intl.DateTimeFormat(hass.locale.language, {hour: "2-digit", minute: "2-digit"})`.
  - Pass `hour12: true` when `hass.locale.time_format === "12"`, `false` when it is `"24"`, and leave it out otherwise.
  - Pass `timeZone: hass.config.time_zone` when `hass.locale.time_zone === "server"`, and the browser zone otherwise.

### Look and feel
- **Colours.** Use HA theme variables for the surface and text (`--card-background-color`, `--primary-text-color`, `--secondary-text-color`, `--divider-color`). The card's own colours are:
  - navy `#1b2a4a`
  - orange `#e8731b`
  - teal `#0f8b8d`
  - red `#d7263d`
  - grey `#8a94a6`
  - green live dot `#2fa84f`
- **Mode palette** (the card's own, not TfNSW branding), as badge background with white text:
  - train `#e8731b`
  - metro `#0f8b8d`
  - light_rail `#b5233c`
  - bus `#1f6fb2`
  - ferry `#2b8a3e`
  - coach, school_bus, on_demand `#6b4fa0`
  - other, walk `#5f6b7a`
- **Badge text.** A line badge shows the first whitespace token of `line` (for example "T4 Eastern Suburbs & Illawarra Line" becomes "T4"). Walk legs have no badge.
- **Attribution.** Every layout has a footer reading "Data: Transport for NSW, CC BY 4.0", in secondary text at 11px.

### Labels
- **Status chip:**

  | Status | Label | Colour |
  |---|---|---|
  | `on_time` | "On time" | teal |
  | `late` | "Late +N min", N = `delay_minutes` | red |
  | `cancelled` | "Cancelled" | red |
  | `disrupted` | "Disrupted" | orange |
  | `scheduled_only` | "Scheduled" | grey |
  | `no_service` | "No service" | grey |
  | `inactive` | "Inactive" | grey |

- **Occupancy words:**

  | Raw value | Shown as |
  |---|---|
  | `MANY_SEATS` | "Many seats" |
  | `FEW_SEATS` | "Few seats" |
  | `STANDING_ONLY` | "Standing only" |
  | `FULL` | "Full" |
  | anything else, or null | nothing shown |

### Never blank (anti-goal §4)
- While loading, show the card title and "Loading…".
- On a websocket `not_found` error, show "This journey or stop board was removed. Edit the card to choose another."
- On any other error, keep the last data and add a grey "Connection lost" chip. With no data yet, show "Can't reach Transit Commute" and keep polling.
- Missing capability, geometry or vehicle data reduces what is shown, using the fallback texts in Tasks 4–7. It never raises an exception.
- The card never throws from `render()`. Render code reads every payload field as possibly null.

### Out of scope
- Train car guidance (§12) needs data the integration doesn't serve; the `car_guidance` capability is never set.
- Translations other than English: all card strings live in `frontend/src/strings.ts`.
- Blueprints (Plan 5).

## Review Focus

1. **Browser and HA server in different time zones.** Clock times follow the user's HA time-zone setting, not the browser's. → `time.test.ts::formats in server zone when locale says server` (Task 3).
2. **HA restarts while the dashboard is open.** The card keeps the last data with "Connection lost", then recovers on the next good poll, and is never blank. → `card.test.ts::keeps last data and recovers after errors` (Task 3).
3. **A journey deleted after the card was configured.** The card shows the removal message, not an empty card or a console error. → `card.test.ts::shows removed message on not_found` (Task 3).
4. **A scheduled-only or cancelled service.** It never gets a green dot. A cancelled departure stays in the board with "Cancelled". → `board.test.ts::cancelled stays listed and scheduled has no live dot` (Task 5) and `leave-by.test.ts::scheduled option has no live dot` (Task 4).
5. **A messy vehicle feed.** Bearing is null, the GPS reading is over 3 min old, or tracking has no geometry. The map drops the arrow, draws a hollow "last seen" bus, or says "Route not available yet". → `map.test.ts::degrades with null bearing, stale gps and no geometry` (Task 7).

---

## File Structure

```
frontend/
  package.json            scripts: build, test, typecheck, check (= typecheck + test + build)
  package-lock.json
  tsconfig.json
  build.mjs               esbuild: src/card.ts → ../custom_components/transit_commute/frontend/transit-commute-card.js (esm, minified, es2021)
  vitest.config.ts        environment happy-dom
  src/
    types.ts              HomeAssistant subset, CardConfig, JourneyDetails, BoardDetails, ListItem (mirrors serialize.py)
    strings.ts            every user-facing string
    time.ts               minutesUntil, formatClock, nextActiveLabel, ageSeconds
    labels.ts             statusChip, occupancyWord, modeColor, lineBadge
    pick.ts               pickJourney
    poller.ts             DetailsPoller
    geometry.ts           projectLine, nearestIndex, splitRoute
    layouts/leave-by.ts   renderLeaveBy
    layouts/journey.ts    renderJourney
    layouts/board.ts      renderBoard
    layouts/map.ts        renderMap
    card.ts               <transit-commute-card>
    editor.ts             <transit-commute-card-editor>
    styles.ts             shared css
  test/*.test.ts
custom_components/transit_commute/
  card.py                 async_register_card(hass)
  websocket.py            + transit_commute/list
  serialize.py            + min_transfer_minutes in journey details
  frontend/transit-commute-card.js   (built)
```

---

### Task 1: Frontend scaffold and an empty registered card

**Files:**
- Create: everything under `frontend/` listed above, except the layouts, `editor.ts` and `geometry.ts`.
- Create: the built `custom_components/transit_commute/frontend/transit-commute-card.js`.
- Modify: `.gitignore` (add `frontend/node_modules/`), `pyproject.toml` (ruff `extend-exclude` adds `"frontend"`).
- Test: `frontend/test/card.test.ts`.

**Interfaces:**
- Produces:
  - `types.ts`:
    - `HomeAssistant` with `callWS<T>(msg): Promise<T>`, `locale: {language, time_format, time_zone}` and `config: {time_zone}`.
    - `CardConfig`.
    - `JourneyDetails` and `BoardDetails`, field for field as in `serialize.journey_details` / `board_details` plus `min_transfer_minutes: number` (added in Task 2).
    - `ListItem = {subentry_id, type: "journey" | "board", title, direction: "outbound" | "return" | null, pair_id: string | null}`.
  - `card.ts`: class `TransitCommuteCard extends LitElement` with:
    - `setConfig(config)`, which throws `Error("Choose a journey")` when the layout needs `journeys` and it is empty, or `Error("Choose a stop board")` for `board`;
    - `set hass`;
    - `getCardSize()`, returning 3 for `leave_by`, 4 for `journey` and `board`, and 6 for `map`;
    - `static getStubConfig(hass)`, async, returning `{layout: "leave_by", journeys: [...]}` from `transit_commute/list`;
    - `static getConfigElement()`, returning `document.createElement("transit-commute-card-editor")`.
  - The card's render dispatches on `layout` to a placeholder in this task.

- [ ] **Step 1:** In `frontend/`, set up these files:
  - `package.json` with dependencies `lit@^3`, and devDependencies `typescript@^5`, `esbuild`, `vitest`, `happy-dom`.
  - Scripts:
    - `"build": "node build.mjs"`
    - `"test": "vitest run"`
    - `"typecheck": "tsc --noEmit"`
    - `"check": "npm run typecheck && npm run test && npm run build"`
  - `tsconfig.json`: strict, target ES2021, `experimentalDecorators: true`, `useDefineForClassFields: false` (Lit decorators).
  - Run `npm install`.
- [ ] **Step 2: Write the failing tests** in `test/card.test.ts`:
  - `registers element and customCards entry`: after importing `../src/card`, `customElements.get("transit-commute-card")` is defined, and `window.customCards` contains `type: "transit-commute-card"`.
  - `setConfig rejects missing journeys`: `{layout: "leave_by", journeys: []}` throws "Choose a journey".
  - `setConfig rejects board without board`: `{layout: "board"}` throws "Choose a stop board".
  - `getCardSize by layout`: 3, 4, 4, 6.
- [ ] **Step 3:** Run `cd frontend && npx vitest run test/card.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement `types.ts`, `strings.ts`, `styles.ts` and the `card.ts` skeleton. Write `build.mjs` with esbuild (`bundle: true, format: "esm", minify: true, target: "es2021"`), with the output path as in File Structure.
- [ ] **Step 5:** Run `npm run check`. Expected: PASS, and the built file exists.
- [ ] **Step 6: Commit** `feat(card): scaffold transit-commute-card`.

### Task 2: The integration serves the card and lists journeys and boards

**Files:**
- Create: `custom_components/transit_commute/card.py`.
- Modify: `__init__.py` (`async_setup` calls `await async_register_card(hass)`), `websocket.py`, `serialize.py`, `manifest.json`.
- Test: `tests/test_card.py`, `tests/test_websocket.py`.

**Interfaces:**
- Produces:
  - `card.py`:
    - `CARD_URL = "/transit_commute/transit-commute-card.js"`.
    - `async def async_register_card(hass) -> None`:
      - computes the file hash in the executor;
      - calls `hass.http.async_register_static_paths([StaticPathConfig(CARD_URL, <path>, cache_headers=True)])`;
      - calls `frontend.add_extra_js_url(hass, f"{CARD_URL}?v={hash8}")`.
    - When `hass.http` is None (some test setups), log at debug level and return.
  - Websocket `{"type": "transit_commute/list"}`:
    - returns `{"items": [ListItem, …]}` for sub-entries of loaded entries, sorted by title (case-insensitive);
    - `direction` and `pair_id` are null for boards.
  - Journey details gain `"min_transfer_minutes": config.min_transfer_minutes`.

- [ ] **Step 1: Write the failing tests:**
  - `test_card_served`: after `setup_entry`, `hass_client().get(CARD_URL)` returns 200 with a JavaScript content type, and the URL with `?v=` is in `hass.data["frontend_extra_module_url"]`.
    - Check which attribute HA 2026.10 uses: read `homeassistant/components/frontend/__init__.py` (`add_extra_js_url`) and assert against it.
  - `test_list_items`: a journey with a return trip, plus a board, gives three items sorted by title, with the journeys sharing `pair_id`.
  - `test_list_skips_unloaded`: an entry that is not loaded gives `{"items": []}`.
  - `test_details_min_transfer`: the journey details include `min_transfer_minutes == 3`.
- [ ] **Step 2:** Run `pytest tests/test_card.py tests/test_websocket.py`. Expected: FAIL.
- [ ] **Step 3:** Implement. Add `"frontend"` and `"http"` to the manifest `dependencies`, and bump the version to `0.2.0`.
- [ ] **Step 4:** Run the full suite, then `ruff check . && ruff format --check .`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: serve the dashboard card and list journeys for its editor`.

### Task 3: Data layer: time, picking, polling, card states

**Files:**
- Create: `frontend/src/time.ts`, `labels.ts`, `pick.ts`, `poller.ts`.
- Modify: `card.ts`.
- Test: `frontend/test/time.test.ts`, `labels.test.ts`, `pick.test.ts`, `poller.test.ts`, `card.test.ts`.

**Interfaces:**
- Produces:
  - **`time.ts`:**
    - `minutesUntil(t: string | Date, now: Date): number`, using the global constraint formula.
    - `formatClock(t, hass): string`.
    - `nextActiveLabel(t, now, hass): string`: "today 07:12", "tomorrow 07:12", or the short weekday plus the time ("Mon 07:12"). Day boundaries are in the same zone `formatClock` uses.
    - `ageSeconds(t, now): number`.
  - **`labels.ts`:**
    - `statusChip(status, delayMinutes): {label, color}`.
    - `occupancyWord(raw): string | null`.
    - `modeColor(mode): string`.
    - `lineBadge(line): string | null`.
  - **`pick.ts`:** `pickJourney(list: JourneyDetails[]): JourneyDetails | null`. It returns the first with `active: true`. If none is active, it returns the one with the earliest `next_active`, and nulls go last.
  - **`poller.ts`:**
    - `class DetailsPoller<T>(fetch: () => Promise<T>, intervalMs: number, onData: (d: T) => void, onError: (e: unknown) => void)`.
    - Methods `start()` and `stop()`.
    - It listens to `visibilitychange`: it pauses while hidden and fetches at once on visible.
    - Only one request is in flight at a time.
  - **`card.ts`:**
    - It owns one poller per configured sub-entry, started in `connectedCallback` once `hass` is set, and stopped in `disconnectedCallback`.
    - It has a state of `{data, error, removed}` per sub-entry.
    - It renders the never-blank states from Global Constraints.
    - For journeys it renders `pickJourney` of the fetched details.

- [ ] **Step 1: Write the failing tests:**
  - `time.test.ts`:
    - `minutesUntil floors and clamps`: 7 min 59 s → 7; −30 s → 0.
    - `formats in server zone when locale says server`: browser zone `America/New_York` (set `test.env.TZ` in `vitest.config.ts`, so every worker starts in that zone), `hass.config.time_zone = "Australia/Sydney"`, `time_format "24"`. Then `2026-12-10T20:12:00Z` → "07:12".
    - `nextActiveLabel today, tomorrow, weekday`.
  - `labels.test.ts`:
    - the status table, including `late` with 4 → "Late +4 min" red;
    - the occupancy table, where unknown → null;
    - `lineBadge("T4 Eastern Suburbs & Illawarra Line") === "T4"`, and `lineBadge(null) === null`.
  - `pick.test.ts`: active wins; none active → earliest `next_active`; empty → null.
  - `poller.test.ts`, with fake timers:
    - it fetches on start and every interval;
    - no fetch while hidden;
    - immediate fetch on becoming visible;
    - no overlapping fetch when one is slow.
  - `card.test.ts`, with a mock `hass.callWS`:
    - `shows loading then data`;
    - `shows removed message on not_found`: `callWS` rejects with `{code: "not_found"}`;
    - `keeps last data and recovers after errors`: success, then error ("Connection lost" chip, data still shown), then success (chip gone);
    - `shows cannot reach with no data`.
- [ ] **Step 2:** Run `npx vitest run`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(card): data layer, polling and never-blank states`.

### Task 4: `leave_by` layout

**Files:**
- Create: `frontend/src/layouts/leave-by.ts`.
- Modify: `card.ts` (dispatch).
- Test: `frontend/test/leave-by.test.ts`.

**Interfaces:**
- Consumes: Task 3's `time` and `labels` modules.
- Produces: `renderLeaveBy(d: JourneyDetails, now: Date, hass): TemplateResult`.

**Behaviour (spec §12):**
- **Header:** the journey `name` and the status chip.
- **Main line:** "Leave in N min", where N = `minutesUntil(leave_by)`.
  - When N < 3, the number is orange.
  - When N < 1, it shows "Run" in red instead.
  - When `walk_source === "location"`, add "from your location" under it.
- **First option:** line badges for each transit leg, then "dep HH:MM → arr HH:MM", using `formatClock` of the option `departure`/`arrival`, plus the live dot or "scheduled".
- **Fallbacks:** the next two options (`options[1..2]`), one row each: badges, "dep HH:MM", "N min" (`minutesUntil(departure)`) and the live dot or "scheduled".
- **Inactive** (`active: false`): "Next: <nextActiveLabel(next_active)>". With no `next_active`, show "No upcoming window".
- **Active with no options:** the status chip plus "No services found".
- **Disruption:** if any alert has `counts: true`, show one line with the first such alert title, and "+N min" when `impact_minutes` is set.

- [ ] **Step 1: Write the failing tests**, built from fixture details:
  - `shows leave in minutes and times`;
  - `orange under 3 and Run under 1`;
  - `from your location when walk source is location`;
  - `scheduled option has no live dot`;
  - `inactive shows next active`;
  - `no options shows no services`;
  - `counted alert shows impact`;
  - `same minute count in header and fallback row`: an option departing at leave_by + walk gives a consistent N. Both use `minutesUntil`, so assert the exact numbers.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(card): leave-by layout`.

### Task 5: `board` layout

**Files:**
- Create: `frontend/src/layouts/board.ts`.
- Modify: `card.ts`.
- Test: `frontend/test/board.test.ts`.

**Interfaces:**
- Produces: `renderBoard(d: BoardDetails, now: Date, hass, maxDepartures: number): TemplateResult`.

**Behaviour:**
- **Header:** the stop name.
- **Rows:** up to `max_departures`, in payload order. Each row shows:
  - the line badge and the headsign;
  - `platform`, when set;
  - minutes from `minutesUntil(estimated ?? planned)`, with "Now" for 0;
  - the live dot, or "scheduled" when not live;
  - the occupancy word, when there is one.
- **Cancelled rows** stay in the list, struck through, labelled "Cancelled" in red, with no minutes.
- **Empty:** "No departures in the next hour".

- [ ] **Step 1: Write the failing tests:**
  - `rows with minutes, platform and occupancy`;
  - `cancelled stays listed and scheduled has no live dot`;
  - `respects max departures`;
  - `empty board message`;
  - `Now at zero minutes`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(card): departure board layout`.

### Task 6: `journey` layout (proportional strip)

**Files:**
- Create: `frontend/src/layouts/journey.ts`.
- Modify: `card.ts`.
- Test: `frontend/test/journey.test.ts`.

**Interfaces:**
- Produces:
  - `renderJourney(d: JourneyDetails, now: Date, hass): TemplateResult`.
  - The pure helper `stripSegments(option): {kind: "leg" | "gap", mode, line, minutes, risky: boolean}[]`.

**Behaviour:**
- The first option is drawn as a horizontal strip. Each part's width is proportional to its minutes.
  - **Leg segments** take their mode colour. Walk legs are drawn as a grey dashed segment.
  - **Gap segments** fill the time between consecutive legs (next departure − previous arrival). A gap shorter than `min_transfer_minutes` between two transit legs has `risky: true` and is drawn red.
- Under the strip, one row per transit leg: the badge, "origin name HH:MM → destination name HH:MM", the live dot or "scheduled", and the occupancy word.
- The other options are listed underneath, as in `leave_by`'s fallback rows.
- With no options, show the same fallbacks as `leave_by`.

- [ ] **Step 1: Write the failing tests:**
  - `segments proportional to minutes`: a 10 min walk, a 2 min gap and a 20 min bus give the widths in that ratio.
  - `gap under min transfer is risky`: a 2 min gap with min_transfer 3 is risky; 3 is not.
  - `walk legs dashed grey`.
  - `cancelled leg row shows Cancelled`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(card): journey strip layout`.

### Task 7: `map` layout (schematic route)

**Files:**
- Create: `frontend/src/geometry.ts`, `frontend/src/layouts/map.ts`.
- Modify: `card.ts`. Tapping the map toggles an internal `showJourney` flag that renders `renderJourney`; tapping again returns to the map.
- Test: `frontend/test/geometry.test.ts`, `frontend/test/map.test.ts`.

**Interfaces:**
- Produces:
  - `projectLine(points: [number, number][], width: number, height: number, pad: number): [number, number][]`. This is an equirectangular projection:
    - x = lon · cos(mean lat);
    - y = −lat;
    - the result is fitted into the box with the aspect ratio preserved.
  - `nearestIndex(points, [lat, lon]): number`, the index of the nearest vertex.
  - `splitRoute(points, vehicleIdx: number | null, originIdx: number): {travelled, approach, rest}`, three index ranges:
    - **vehicle before origin:** travelled = [0, v], approach = [v, o], rest = [o, end];
    - **vehicle at or after origin, or null:** travelled = [0, v] (empty when null), approach is empty, rest = [max(v, o), end] (or [0, end] when null).
  - `renderMap(d: JourneyDetails, now: Date, hass): TemplateResult`.

**Behaviour (spec §12 map):**
- **Answer first:** "N min · K stops away", where:
  - N = `minutesUntil(tracking.departure)`;
  - K = `tracking.stops_away`, and the "· K stops away" part is left out when K is null;
  - "On board · arrive HH:MM" replaces the line when `tracking.boarded`.
- **Route:**
  - The SVG viewBox is 320×180.
  - The travelled part is drawn at opacity 0.3.
  - The approach part is orange, stroke 4.
  - The rest is navy, stroke 2.
  - When `geometry.approximate` is true, the line is dashed and an "approximate" label is shown.
- **Stops and labels:**
  - Stops are rings of r 2.5. The origin stop (`origin_index`) is an orange 7×7 square.
  - Faint labels show the first stop, the origin stop and the last stop.
- **The bus:**
  - It is a red dot of r 5, with an arrow rotated by `bearing`. There is no arrow when the bearing is null.
  - The chip reads "GPS N s ago", or "GPS N min ago" once 60 s or more have passed.
    - The chip turns grey at 60 s or more.
    - At 180 s or more, the bus is drawn hollow and the chip reads "last seen HH:MM".
  - Other vehicles (`tracking.others`) are grey dots of r 3.5.
- **Fallbacks:**
  - Without the `vehicle_positions` capability, hide the map and show "Live position unavailable".
  - When `geometry` is null, show "Route not available yet" and keep the answer line.
  - When `tracking` is null, draw the outline with no bus and show "Live position shows from 30 min before departure".
  - When the journey is inactive, show the same as `leave_by` inactive.

- [ ] **Step 1: Write the failing tests:**
  - `geometry.test.ts`:
    - `projects into box preserving aspect`;
    - `nearest index`;
    - `split before origin`;
    - `split after origin`;
    - `split without vehicle`.
  - `map.test.ts`:
    - `answer line with stops away`;
    - `boarded shows arrive`;
    - `approach segment orange`;
    - `degrades with null bearing, stale gps and no geometry`. This covers three cases: no arrow, a hollow bus with "last seen", and "Route not available yet".
    - `no vehicle capability hides map`;
    - `approximate is dashed and labelled`;
    - `others drawn muted`;
    - `tap toggles journey view`, run against the card.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(card): schematic live map layout`.

### Task 8: Visual editor, journey pair, README

**Files:**
- Create: `frontend/src/editor.ts`.
- Modify: `card.ts`, `README.md`.
- Test: `frontend/test/editor.test.ts`.

**Interfaces:**
- Consumes: `transit_commute/list` (Task 2).
- Produces: `TransitCommuteCardEditor extends LitElement` with `setConfig`, `set hass`, and a `config-changed` event with `detail: {config}`, following the HA editor convention.

**Behaviour:**
- **Controls.** The editor renders plain `<select>` elements. It does not use `ha-form`, which is not guaranteed loaded inside a custom editor. The controls are:
  - **Layout:** Leave by, Journey, Departure board, Live map.
  - **Journey:** lists the journey items by title.
  - **Return trip:** optional. It defaults to the item that shares the chosen journey's `pair_id`. The empty choice is "None".
  - **Stop board:** shown only for the `board` layout.
  - **Max departures:** a number input from 1 to 20, shown only for the `board` layout.
- **Changing the journey** resets the return trip to its pair partner, or none.
- **Card behaviour.** With two journeys, the card fetches both and shows `pickJourney`. This is already done in Task 3; the test here pins it through the editor's output config.
- **README.** Add a "Dashboard card" section covering:
  - the card registers itself;
  - Add card → search for "Transit Commute" → pick a layout and a journey in the editor;
  - the YAML keys from Global Constraints, for reference;
  - board polling, which happens only while a card shows the board;
  - the never-blank fallbacks.

  Remove "coming later" wording about the card.

- [ ] **Step 1: Write the failing tests:**
  - `lists journeys and boards from websocket`;
  - `choosing a journey sets its pair as return`;
  - `board controls only for board layout`;
  - `emits config-changed with journeys array`;
  - `stub config uses first journey and its pair`, run against `TransitCommuteCard.getStubConfig`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, then run `npm run check`.
- [ ] **Step 4:** Run the repo checks:
  - `cd frontend && npm run build && cd .. && git diff --exit-code custom_components/transit_commute/frontend/` (after committing the build);
  - the full `pytest -q`;
  - `ruff check . && ruff format --check .`.

  Expected: all clean.
- [ ] **Step 5: Commit** `feat(card): visual editor, journey pairs and docs`.
