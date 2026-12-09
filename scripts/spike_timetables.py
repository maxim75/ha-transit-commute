"""Spike: TfNSW timetable bundle paths, sizes, line names (not shipped).

Run: set -a; . ~/code/tfnsw_trip_planner/.env; set +a; .venv/bin/python scripts/spike_timetables.py
Reads the key from TFNSW_API_KEY. Prints results; never prints the key.
"""

from __future__ import annotations

import collections
import csv
import io
import os
import shutil
import sys
import tempfile
import time
import zipfile
from pathlib import Path

from tfnsw_trip_planner import TripPlannerClient, read_routes, trip_routes
from tfnsw_trip_planner.exceptions import APIError

PATHS = [
    "buses",
    "sydneytrains",
    "nswtrains",
    "metro",
    "ferries/sydneyferries",
    "lightrail/innerwest",
    "lightrail/cbdandsoutheast",
    "lightrail/parramatta",
    "lightrail/newcastle",
]


def p(*a):
    print(*a, flush=True)


def rows(zf, name):
    with zf.open(name) as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig", newline=""))


def status_of(exc):
    return getattr(exc, "status_code", None) or type(exc).__name__


def main() -> int:
    client = TripPlannerClient(os.environ["TFNSW_API_KEY"], timeout=120)
    tmp = Path(tempfile.mkdtemp(prefix="tt_spike_"))
    zips: dict[str, Path] = {}
    feeds: dict[str, list] = {}
    try:
        p("== (a) vehicle feeds")
        for path in PATHS:
            t = time.time()
            time.sleep(1)
            try:
                v = client.vehicle_positions(path)
                feeds[path] = v
                p(f"feed {path}: 200 vehicles={len(v)} {time.time()-t:.1f}s")
            except Exception as e:  # noqa: BLE001
                p(f"feed {path}: {status_of(e)} {str(e)[:80]}")

        p("== (a,b) schedule bundles")
        order = [x for x in PATHS if x != "buses"] + ["buses"]
        for path in order:
            dest = tmp / (path.replace("/", "_") + ".zip")
            t = time.time()
            for attempt in range(6):  # 429 = quota burst; back off and retry
                t = time.time()
                try:
                    r = client.download_schedule(path, dest, max_bytes=None)
                    el = time.time() - t
                    zips[path] = dest
                    p(f"schedule {path}: 200 bytes={r.size} time={el:.1f}s (attempt {attempt+1})")
                    break
                except Exception as e:  # noqa: BLE001
                    p(f"schedule {path}: {status_of(e)} {time.time()-t:.1f}s {str(e)[:40]}")
                    if status_of(e) != 429:
                        break
                    time.sleep(20 * (attempt + 1))
            time.sleep(1.5)

        p("== (c) route_short_name per bundle")
        for path, z in zips.items():
            if path == "buses":
                continue
            with zipfile.ZipFile(z) as zf:
                rs = list(rows(zf, "routes.txt"))
            names = collections.Counter(r["route_short_name"] for r in rs)
            ex = rs[0]
            p(f"routes {path}: n_routes={len(rs)} short_names={sorted(names)[:60]}")
            p(f"  example route_id={ex['route_id']} short={ex['route_short_name']!r} "
              f"long={ex.get('route_long_name')!r} agency={ex.get('agency_id')}")
            p(f"  route_id samples: {[r['route_id'] for r in rs[:6]]}")

        p("== vehicle feed route_id/trip_id samples")
        for path, v in feeds.items():
            p(f"feed {path}: route_id samples {[x.route_id for x in v[:5]]}; "
              f"prefixes={collections.Counter((x.route_id or '').split('_')[0] for x in v).most_common(12)}")

        p("== trips")
        def plan(label, o, d):
            try:
                js = client.plan_trip(o, d)
            except Exception as e:  # noqa: BLE001
                p(f"trip {label}: ERROR {str(e)[:100]}")
                return []
            out = []
            if not js:
                p(f"trip {label}: no journeys")
                return out
            for leg in js[0].legs:
                tr = leg.transportation
                if not tr or not getattr(tr, "number", None):
                    continue
                info = dict(label=label, number=tr.number, tid=tr.id, op=getattr(getattr(tr, 'operator', None), 'id', None),
                            rt=leg.realtime_trip_id, origin=leg.origin.id, dest=leg.destination.id,
                            origin_props={k: v for k, v in (leg.origin.properties or {}).items() if k in ('stopId','STOP_GLOBAL_ID','platform')})
                out.append(info)
                p(f"trip {label}: {info}")
            return out

        def find(q):
            try:
                r = client.find_stop(q)
                p(f"find_stop({q!r}) -> {[(x.id, x.name) for x in r[:3]]}")
                return r[0].id if r else None
            except Exception as e:  # noqa: BLE001
                p(f"find_stop({q!r}) ERROR {str(e)[:80]}")
                return None

        legs = {}
        legs["bus"] = plan("bus", "200812", "202210")
        legs["train"] = plan("train", "200060", "200070")
        dh = find("Dulwich Hill Light Rail")
        legs["lr"] = plan("lr_innerwest", "204089", dh) if dh else []
        gos = find("Gosford Station")
        legs["gosford"] = plan("intercity", "200060", gos) if gos else []
        # extra modes, best effort
        cq = find("Circular Quay Wharf")
        mw = find("Manly Wharf")
        legs["ferry"] = plan("ferry", cq, mw) if cq and mw else []
        ch = find("Cudgegong Road Station")
        tw = find("Tallawong Station")
        legs["metro"] = plan("metro", ch, tw) if ch and tw else []
        cc = find("Moore Park Light Rail")
        rw = find("Randwick Light Rail")
        legs["lr_cbd"] = plan("lr_cbd", cc, rw) if cc and rw else []
        pa = find("Westmead Station")
        cs = find("Carlingford Light Rail")
        legs["lr_para"] = plan("lr_parramatta", pa, cs) if pa and cs else []
        ni = find("Civic Light Rail")
        ps = find("Honeysuckle Light Rail")
        legs["lr_newc"] = plan("lr_newcastle", ni, ps) if ni and ps else []

        p("== (f) which feed carries each leg's RealtimeTripId")
        for k, ls in legs.items():
            for L in ls:
                hits = [path for path, v in feeds.items() if any(x.trip_id == L["rt"] for x in v)] if L["rt"] else []
                p(f"leg {L['label']} number={L['number']} rt={L['rt']} in feeds={hits}")
        for path in ("sydneytrains", "nswtrains"):
            if path in feeds:
                p(f"{path} route_id prefixes: {collections.Counter((x.route_id or '').split('_')[0] for x in feeds[path]).most_common(30)}")

        p("== (e) stop id vs stops.txt")
        stopsets = {}
        for path in ("buses", "sydneytrains", "lightrail/innerwest", "metro", "ferries/sydneyferries"):
            if path in zips:
                with zipfile.ZipFile(zips[path]) as zf:
                    stopsets[path] = {r["stop_id"]: r for r in rows(zf, "stops.txt")}
                p(f"stops.txt {path}: {len(stopsets[path])} stops sample={list(stopsets[path])[:5]}")
        for label, path in (("bus", "buses"), ("train", "sydneytrains"), ("lr", "lightrail/innerwest"),
                            ("metro", "metro"), ("ferry", "ferries/sydneyferries")):
            ss = stopsets.get(path)
            for L in legs.get(label, []):
                if ss is None:
                    continue
                for role in ("origin", "dest"):
                    sid = L[role]
                    hit = sid in ss
                    # platform/parent relation
                    par = [s for s, r in ss.items() if r.get("parent_station") == sid][:3] if not hit else []
                    p(f"  {label} {role} id={sid} in stops.txt={hit} children_with_parent={par}")

        p("== (d) route 422 in buses zip")
        if "buses" in zips:
            z = zips["buses"]
            t0 = time.time()
            with zipfile.ZipFile(z) as zf:
                rs = [r for r in rows(zf, "routes.txt") if r["route_short_name"] == "422"]
            t1 = time.time()
            ids = [r["route_id"] for r in rs]
            p(f"routes.txt scan: {t1-t0:.1f}s matches={[(r['route_id'], r.get('agency_id')) for r in rs]}")
            t2 = time.time()
            geo = read_routes(z, ids)
            t3 = time.time()
            p(f"read_routes({len(ids)} routes): {t3-t2:.1f}s shapes="
              f"{ {k: len(v.shapes) for k, v in geo.items()} }")
            if legs.get("bus"):
                tt = time.time()
                tr = trip_routes(z, [legs["bus"][0]["rt"]] if legs["bus"][0]["rt"] else [])
                p(f"trip_routes: {time.time()-tt:.1f}s {tr}")
            with zipfile.ZipFile(z) as zf:
                p(f"buses zip members: {[(i.filename, i.file_size) for i in zf.infolist()]}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
        p(f"cleanup: tmp exists={tmp.exists()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
