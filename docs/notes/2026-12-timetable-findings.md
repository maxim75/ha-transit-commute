# Timetable bundle and vehicle feed findings (spike, 2026-12-09)

Recorded live (Wednesday daytime, Sydney) with `scripts/spike_timetables.py`, plus a small
follow-up for metro line names. Library: `tfnsw-trip-planner==1.6.0`. Trips planned:
`200812 -> 202210` (bus), `200060 -> 200070` (train), `204089` -> Dulwich Hill (light rail),
`200060` -> Gosford `225040` (intercity), Circular Quay `200020` -> Manly `209573` (ferry),
Moore Park `202195` -> Randwick `2031167` (L2), Westmead `214510` -> Carlingford `2118249` (L4),
Civic `2300133` -> Honeysuckle `2300130` (Newcastle), Tallawong `2155384` -> `206710` Chatswood (metro).
The earlier trip-id join result (`RealtimeTripId == vehicle trip_id`) is not repeated here.

**Verdict: no stop condition hit.** `buses` downloads (99,651,772 bytes in 16.4 s) and reading
route `422` from it takes 11.5 s.

## Table 1: mode/line -> vehicle feed

All nine feed paths returned HTTP 200 (v2 for `sydneytrains`, `lightrail/innerwest`; v1 otherwise,
as the library defaults). Vehicle counts at the time of the run.

| Mode / line | Vehicle feed path | HTTP | Vehicles | Vehicle `route_id` shape |
|---|---|---|---|---|
| Bus (all operators, all `buses/*`) | `buses` | 200 | 3124 | `<agency_id>_<route_short_name>`, e.g. `2459_422` |
| Sydney Trains T1-T9 | `sydneytrains` | 200 | 249 | `<pattern>_<n>`, e.g. `WST_1a`, `ESI_2a` (prefix is not `T4`) |
| Intercity (CCN, BMT, SCO, SHL, HUN) | `sydneytrains` | 200 | (same) | `CCN_*`, `BMT_*`, `SCO_*`, `SHL_*`, `HUN_*` |
| NSW TrainLink regional trains and coaches | `nswtrains` | 200 | 43 | `4T.C.<n>` (coach), `4T.T.<code>` (train) |
| Metro (M1) | `metro` | 200 | 19 | `SMNW_M` |
| Ferries F1-F10 | `ferries/sydneyferries` | 200 | 16 | `9-F<n>-sj2-1` |
| Light rail L1 (Dulwich Hill) | `lightrail/innerwest` | 200 | 13 | `IWLR-191` |
| Light rail L2, L3 (and LX) | `lightrail/cbdandsoutheast` | 200 | 17 | `1001_L2`, `1001_L3` |
| Light rail L4 (Parramatta) | `lightrail/parramatta` | 200 | 8 | `ISD-17-6720_L4` |
| Light rail NLR (Newcastle) | `lightrail/newcastle` | 200 | 2 | `NT_NLR` |

Notes:
- Some `sydneytrains` entities carry no `route_id` (11 of 249) and some use a `RTTA_DEF` placeholder prefix
  (22): out-of-service or non-timetabled runs. Treat `route_id` as optional.
- `nswtrains` also carries `4T.T.HUN`, `4T.T.SHL`, `4T.T.SCO`, `NP23`, `NT31/32/33`, `SP33/34/43`
  (regional train runs); the Hunter/Southern Highlands/South Coast lines appear in both feeds.

## Table 2: mode/line -> schedule bundle

Every schedule path in the brief returned HTTP 200. No light-rail or ferry bundle is missing:
all four light-rail bundles exist (none 404). No `Content-Length` is sent, so sizes are
downloaded bytes.

| Mode / line | Schedule path | HTTP | Bytes | Download time | `routes.txt` rows | `route_short_name` values |
|---|---|---|---|---|---|---|
| Bus | `buses` | 200 | 99,651,772 | 16.4 s | many | route number, e.g. `422` (`route_id` `2459_422`, `agency_id` `2459`) |
| Sydney Trains + intercity | `sydneytrains` | 200 | 14,079,522 | 1.7-1.8 s | 137 | `T1`-`T9`, `BMT`, `CCN`, `HUN`, `SCO`, `SHL`, plus long-distance `NRC`, `NRW`, `STH`, `WST` and `''` ("Out Of Service") |
| NSW TrainLink regional | `nswtrains` | 200 | 37,012,649 | 5.8-6.7 s | 310 | numeric codes (`135`, `2301`, `31`...), `route_id` like `4T.C.135` |
| Metro | `metro` | 200 | 1,034,619 | 0.1 s | 1 | `M` (`SMNW_M`) |
| Ferries | `ferries/sydneyferries` | 200 | 1,139,161 | 0.2-0.4 s | 10 | `F1`-`F10` (`9-F1-sj2-1`) |
| Light rail L1 | `lightrail/innerwest` | 200 | 423,812 | 0.1 s | 1 | `L1` (`IWLR-191`) |
| Light rail L2, L3, LX | `lightrail/cbdandsoutheast` | 200 | 1,129,515 | 0.3-0.4 s | 3 | `L2`, `L3`, `LX` (`1001_L2`...) |
| Light rail L4 | `lightrail/parramatta` | 200 | 208,533 | 0.1 s | 1 | `L4` (`ISD-17-6720_L4`) |
| Light rail NLR | `lightrail/newcastle` | 200 | 104,951 | 0.0-0.1 s | 1 | `NLR` (`NT_NLR`) |

Rate limiting: the first run got **HTTP 429** on `buses` (it came straight after 8 other
downloads and 9 feed calls in a few seconds). A second run with a 1.5 s pause between downloads
and a retry loop got 200 first time. A client must pace schedule downloads and handle 429.

`buses` zip members (uncompressed): `shapes.txt` 253 MB, `stop_times.txt` 261 MB, `trips.txt` 10 MB,
`stops.txt` 3 MB (37,761 stops), `routes.txt` 0.65 MB. Disk and zip-read cost is dominated by
`shapes.txt` and `stop_times.txt`; `read_routes` scans both.

## Line-name rules (Trip Planner `transportation.number` vs GTFS `route_short_name`)

| Mode | Trip Planner `transportation.number` (observed) | GTFS `route_short_name` | Rule |
|---|---|---|---|
| Bus | `440` | `440` | equal |
| Train | `T4 Eastern Suburbs & Illawarra Line` | `T4` | first whitespace token for `T<n>` lines |
| Intercity | `Central Coast & Newcastle Line` | `CCN` | NOT derivable (no short code in `number`); use trip id -> `routes.txt`/vehicle `route_id` prefix |
| Metro | `M1 Metro North West & Bankstown Line` | `M` | does not equal: `M1` vs `M`; map by mode (single route) |
| Ferry | `F1 Manly` | `F1` | first token |
| Light rail L1 | `L1 Dulwich Hill Line` | `L1` | first token |
| Light rail L2 | `L2 Randwick Line` | `L2` | first token |
| Light rail L4 | `L4 Westmead & Carlingford Line` | `L4` | first token |
| Light rail Newcastle | `NLR` | `NLR` | equal |

Rule: take the first whitespace-separated token of `number`, then fall back to the trip-id lookup
for intercity and metro (where the token does not match `route_short_name`).

## (d) Reading bus route 422 from the `buses` zip

- `routes.txt` scan for `route_short_name == "422"`: 0.0 s, one match: `2459_422` (agency `2459`).
- `read_routes(zip, ["2459_422"])`: **11.5 s**, 4 shapes. Far below the 10 minute stop rule.
- `trip_routes(zip, [trip_id])` (stops at first hit): 0.0 s.

## (e) Leg origin ids vs `stops.txt` `stop_id`

Yes for all modes. The leg `origin.id` / `destination.id` values equal `stops.txt` `stop_id` values
in the matching bundle (the leg ids are platform/stand level ids, e.g. train origin `2000344`
platform `CE24`, light rail `2040101`, and the bundles list those platform rows too):

| Mode | Bundle | origin id in `stops.txt` | destination id in `stops.txt` |
|---|---|---|---|
| Bus | `buses` | yes (`200017`) | yes (`202212`) |
| Train | `sydneytrains` | yes (`2000344`) | yes (`2000395`) |
| Light rail | `lightrail/innerwest` | yes (`2040101`) | yes (`220365`) |
| Ferry | `ferries/sydneyferries` | yes (`2000216`) | yes (`20951`) |
| Metro | `metro` | yes (`2155269`) | not checked |

The ids passed to `plan_trip` (e.g. `200812`) are not always the leg ids returned (the bus leg
started at `200017`, a different stop on the walk path), so compare the leg's ids, not the query's.

## (f) Which vehicle feed carries intercity trains

`sydneytrains`. The Gosford leg (`Central Coast & Newcastle Line`, `RealtimeTripId`
`N655.959.153.48.D.10.93141626`) was found in the `sydneytrains` feed and not in `nswtrains`.
`CCN` and `BMT` appear as vehicle `route_id` prefixes there (17 and 14 vehicles). The `nswtrains`
feed holds regional XPT/coach services (`4T.C.*`, `4T.T.*`). Where the other legs' `RealtimeTripId`
was found in a feed: train, intercity -> `sydneytrains`; L1 -> `lightrail/innerwest`;
L2 -> `lightrail/cbdandsoutheast`; ferry -> `ferries/sydneyferries`. Not seen at that instant:
L4 and NLR (few vehicles; trips may not have been running yet), and the bus on the second
run (one bus of 3124; present on the first run).
