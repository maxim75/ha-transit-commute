"""Follow-up spike (not shipped): intercity line names, HUN/SHL/SCO feed, trip-id lookup.

Run: set -a; . ~/code/tfnsw_trip_planner/.env; set +a; .venv/bin/python scripts/spike_timetables_followup.py
Also covers the metro follow-up (Tallawong -> Chatswood) and the buses routes.txt row count.
"""
from __future__ import annotations

import csv, io, os, shutil, tempfile, time, zipfile
from pathlib import Path

from tfnsw_trip_planner import TripPlannerClient


def p(*a):
    print(*a, flush=True)


def call(fn, *a, **k):
    for i in range(5):
        time.sleep(1.5)
        try:
            return fn(*a, **k)
        except Exception as e:  # noqa: BLE001
            if getattr(e, "status_code", None) == 429:
                time.sleep(20 * (i + 1))
                continue
            p("  ERR", str(e)[:90])
            return None


c = TripPlannerClient(os.environ["TFNSW_API_KEY"], timeout=120)
feeds = {m: call(c.vehicle_positions, m) or [] for m in ("sydneytrains", "nswtrains", "metro")}


def stop(q):
    r = call(c.find_stop, q)
    p(f"find_stop({q!r}) -> {[(x.id, x.name) for x in (r or [])[:2]]}")
    return r[0].id if r else None


def plan(label, o, d):
    js = call(c.plan_trip, o, d)
    out = []
    for leg in (js[0].legs if js else []):
        t = leg.transportation
        if t and t.number:
            hits = [m for m, v in feeds.items() if leg.realtime_trip_id and any(x.trip_id == leg.realtime_trip_id for x in v)]
            p(f"{label}: number={t.number!r} id={t.id} rt={leg.realtime_trip_id} feeds={hits}")
            out.append((t.number, leg.realtime_trip_id))
    if not out:
        p(f"{label}: no transit legs")
    return out


central = "200060"
ccn = plan("CCN", central, stop("Gosford Station"))
plan("BMT", central, stop("Katoomba Station"))
plan("SCO", central, stop("Wollongong Station"))
plan("SCO2", central, stop("Kiama Station"))
plan("SHL", central, stop("Moss Vale Station"))
plan("HUN", stop("Newcastle Interchange"), stop("Maitland Station"))
plan("HUN2", stop("Newcastle Interchange"), stop("Dungog Station"))
plan("regional", central, stop("Goulburn Station"))
plan("regional2", central, stop("Canberra Station"))
plan("metro", "2155384", "206710")

tmp = Path(tempfile.mkdtemp())
try:
    for path in ("sydneytrains", "buses"):
        call(c.download_schedule, path, tmp / (path + ".zip"))
    with zipfile.ZipFile(tmp / "sydneytrains.zip") as zf:
        rows = csv.DictReader(io.TextIOWrapper(zf.open("trips.txt"), encoding="utf-8-sig"))
        tids = {r["trip_id"]: r["route_id"] for r in rows}
        rr = list(csv.DictReader(io.TextIOWrapper(zf.open("routes.txt"), encoding="utf-8-sig")))
    p(f"sydneytrains trips.txt rows={len(tids)}")
    for n, rt in ccn:
        p(f"CCN trip id {rt} in sydneytrains trips.txt: {rt in tids} -> {tids.get(rt)}")
    for r in rr:
        if r["route_short_name"] in ("CCN", "BMT", "SCO", "SHL", "HUN", "T4"):
            p(f"  routes.txt {r['route_id']} short={r['route_short_name']} long={r['route_long_name']!r}")
    with zipfile.ZipFile(tmp / "buses.zip") as zf:
        n = sum(1 for _ in csv.DictReader(io.TextIOWrapper(zf.open("routes.txt"), encoding="utf-8-sig")))
    p(f"buses routes.txt rows={n}")
finally:
    shutil.rmtree(tmp, ignore_errors=True)
