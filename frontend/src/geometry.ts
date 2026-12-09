export type LatLon = [number, number];
export type XY = [number, number];
/** Inclusive vertex index range; null when empty. */
export type Range = [number, number] | null;

const RAD = Math.PI / 180;
const finite = (p: unknown): p is LatLon =>
  Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);

/**
 * Equirectangular projection of `points` fitted into `width × height` minus
 * `pad` on each side, aspect ratio preserved and the shorter axis centred.
 * The returned function projects any lat/lon with the same transform.
 */
export function makeProjector(
  points: LatLon[],
  width: number,
  height: number,
  pad: number,
): (lat: number, lon: number) => XY {
  const pts = (points ?? []).filter(finite);
  const cx = width / 2;
  const cy = height / 2;
  if (pts.length === 0) return () => [cx, cy];
  const meanLat = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const k = Math.cos(meanLat * RAD);
  const rx = (lon: number) => lon * k;
  const ry = (lat: number) => -lat;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [lat, lon] of pts) {
    minX = Math.min(minX, rx(lon));
    maxX = Math.max(maxX, rx(lon));
    minY = Math.min(minY, ry(lat));
    maxY = Math.max(maxY, ry(lat));
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const availW = Math.max(0, width - 2 * pad);
  const availH = Math.max(0, height - 2 * pad);
  const scales: number[] = [];
  if (spanX > 0) scales.push(availW / spanX);
  if (spanY > 0) scales.push(availH / spanY);
  if (scales.length === 0) return () => [cx, cy];
  const s = Math.min(...scales);
  const offX = pad + (availW - spanX * s) / 2;
  const offY = pad + (availH - spanY * s) / 2;
  return (lat: number, lon: number): XY => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [cx, cy];
    return [offX + (rx(lon) - minX) * s, offY + (ry(lat) - minY) * s];
  };
}

/**
 * Height for a `width`-wide box that fits `points` (plus `pad` each side) without
 * wasted space, clamped to [minH, maxH]. Tall routes get a taller map.
 */
export function fitHeight(
  points: LatLon[],
  width: number,
  pad: number,
  minH: number,
  maxH: number,
): number {
  const pts = (points ?? []).filter(finite);
  if (pts.length < 2) return minH;
  const k = Math.cos((pts.reduce((a, p) => a + p[0], 0) / pts.length) * RAD);
  const lats = pts.map((p) => p[0]);
  const lons = pts.map((p) => p[1] * k);
  const spanX = Math.max(...lons) - Math.min(...lons);
  const spanY = Math.max(...lats) - Math.min(...lats);
  if (spanX <= 0) return maxH;
  const h = Math.round(((width - 2 * pad) * spanY) / spanX + 2 * pad);
  return Math.min(maxH, Math.max(minH, h));
}

export function projectLine(
  points: LatLon[],
  width: number,
  height: number,
  pad: number,
): XY[] {
  const project = makeProjector(points, width, height, pad);
  return (points ?? []).map((p) => project(p?.[0], p?.[1]));
}

/**
 * Compass heading (degrees, 0 = north) of the route at vertex `i`, taken from
 * the segment leaving it (the one arriving, at the last vertex); null if flat.
 */
export function headingAt(points: LatLon[], i: number): number | null {
  const pts = points ?? [];
  const a = i + 1 < pts.length ? pts[i] : pts[i - 1];
  const b = i + 1 < pts.length ? pts[i + 1] : pts[i];
  if (!finite(a) || !finite(b)) return null;
  const dy = b[0] - a[0];
  const dx = (b[1] - a[1]) * Math.cos(a[0] * RAD);
  if (dx === 0 && dy === 0) return null;
  return ((Math.atan2(dx, dy) / RAD) + 360) % 360;
}

/** Smallest angle between two headings, 0–180. */
export function headingGap(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

/** Index of the vertex nearest to `target`; 0 when there are no usable points. */
export function nearestIndex(points: LatLon[], target: LatLon): number {
  const pts = points ?? [];
  if (!finite(target)) return 0;
  const k = Math.cos(target[0] * RAD);
  let best = 0;
  let bestD = Infinity;
  pts.forEach((p, i) => {
    if (!finite(p)) return;
    const dy = p[0] - target[0];
    const dx = (p[1] - target[1]) * k;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

export function splitRoute(
  points: LatLon[],
  vehicleIdx: number | null,
  originIdx: number,
): { travelled: Range; approach: Range; rest: Range } {
  const end = Math.max(0, (points?.length ?? 0) - 1);
  const clamp = (i: number) => Math.min(end, Math.max(0, Math.round(i)));
  const o = clamp(Number.isFinite(originIdx) ? originIdx : 0);
  if (vehicleIdx == null || !Number.isFinite(vehicleIdx)) {
    return { travelled: null, approach: null, rest: [0, end] };
  }
  const v = clamp(vehicleIdx);
  if (v < o) return { travelled: [0, v], approach: [v, o], rest: [o, end] };
  return { travelled: [0, v], approach: null, rest: [Math.max(v, o), end] };
}
