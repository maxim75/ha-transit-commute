"""Follow-up (not shipped): HUN/SHL/SCO trip-id format and which bundle/feed holds them."""
import csv, io, os, shutil, tempfile, time, zipfile
from pathlib import Path
from tfnsw_trip_planner import TripPlannerClient

c = TripPlannerClient(os.environ["TFNSW_API_KEY"], timeout=120)
planned = {"HUN": "V659.071226.31.J.2.1629", "SHL": "SN63.071226.31.N.2.1743", "SCO": "C165.959.153.16.H.8.93057494"}
st, nt = c.vehicle_positions("sydneytrains"), c.vehicle_positions("nswtrains")
for code in ("HUN", "SHL", "SCO"):
    for name, v in (("sydneytrains", st), ("nswtrains", nt)):
        m = [x for x in v if code in (x.route_id or "")]
        print(code, name, len(m), [(x.route_id, x.trip_id) for x in m[:2]])
tmp = Path(tempfile.mkdtemp())
try:
    ids = {}
    for path in ("sydneytrains", "nswtrains"):
        time.sleep(2)
        c.download_schedule(path, tmp / (path + ".zip"))
        with zipfile.ZipFile(tmp / (path + ".zip")) as zf:
            ids[path] = {r["trip_id"]: r["route_id"] for r in csv.DictReader(io.TextIOWrapper(zf.open("trips.txt"), encoding="utf-8-sig"))}
    for code, tid in planned.items():
        print(code, tid, {p: ids[p].get(tid) for p in ids})
finally:
    shutil.rmtree(tmp, ignore_errors=True)
