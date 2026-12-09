import { html, nothing, svg } from "lit";
import type { SVGTemplateResult, TemplateResult } from "lit";
import { fitHeight, headingAt, headingGap, makeProjector, nearestIndex, splitRoute } from "../geometry";
import type { LatLon, Range, XY } from "../geometry";
import { STRINGS } from "../strings";
import { COLORS } from "../styles";
import { ageMinutes, ageSeconds, formatClock, minutesUntil } from "../time";
import type { HomeAssistant, JourneyDetails, Option, Tracking, Vehicle } from "../types";
import { isOptionCancelled, renderHeader, renderInactive, renderNoOptions } from "./leave-by";

const W = 320;
// Map height follows the route shape: wide routes get a short strip, tall ones up to a square.
const MIN_H = 160;
const MAX_H = 320;
const PAD = 12;
const DASH = "5 4";
// Rough size of a 9px stop label, for overlap checks.
const LABEL_CHAR_W = 4.5;
const LABEL_H = 10;
// A bus heading more than this off the route's direction is going the other way.
const OPPOSITE_DEG = 100;
const GREY_AFTER_S = 60;
const STALE_AFTER_S = 180;

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

type Answer = { text: string; cancelled: boolean; late?: number | null } | null;

/** Minutes the option's first vehicle leaves behind its timetable; null if on time or unknown. */
function departureDelay(option: Option | undefined): number | null {
  const leg = (option?.legs ?? []).find((l) => l && l.mode !== "walk");
  if (!leg?.departure_planned || !leg.departure_estimated) return null;
  const diff = new Date(leg.departure_estimated).getTime() - new Date(leg.departure_planned).getTime();
  if (!Number.isFinite(diff)) return null;
  const min = Math.round(diff / 60000);
  return min >= 1 ? min : null;
}

function answerText(d: JourneyDetails, now: Date, hass: HomeAssistant): Answer {
  const t = d.tracking;
  if (t?.boarded) {
    const text = t.arrival
      ? `${STRINGS.onBoard} · ${STRINGS.arrive} ${formatClock(t.arrival, hass)}`
      : STRINGS.onBoard;
    return { text, cancelled: false };
  }
  const options = (d.options ?? []).filter(Boolean);
  let dep: string | null;
  let option: Option | undefined;
  if (t) {
    // The tracked trip is the one actually running.
    option =
      options.find((o) =>
        (o.legs ?? []).some((l) => l && l.mode !== "walk" && l.realtime_trip_id === t.trip_id),
      ) ?? options.find((o) => o.departure);
    dep = t.departure ?? option?.departure ?? null;
  } else {
    const timed = options.filter((o) => o.departure);
    if (isOptionCancelled(options[0])) return { text: STRINGS.cancelled, cancelled: true };
    option = timed.find((o) => !isOptionCancelled(o));
    dep = option?.departure ?? null;
    if (!dep && timed.length > 0) return { text: STRINGS.cancelled, cancelled: true };
  }
  if (!dep) return null;
  const stops = t && isNum(t.stops_away) ? ` · ${t.stops_away} ${STRINGS.stopsAway}` : "";
  return {
    text: `${minutesUntil(dep, now)} min${stops}`,
    cancelled: false,
    late: departureDelay(option),
  };
}

function renderAnswer(
  d: JourneyDetails,
  now: Date,
  hass: HomeAssistant,
  aside: TemplateResult | typeof nothing,
): TemplateResult {
  const answer = answerText(d, now, hass);
  if (!answer) return html`${renderNoOptions(d, now, hass)}${asideRow(aside)}`;
  const main = answer.cancelled
    ? html`<div class="answer leave-main" style="color:${COLORS.red}">${answer.text}</div>`
    : html`<div class="answer leave-main">${answer.text}${answer.late
        ? html`<span class="late" style="color:${COLORS.red}"> · ${answer.late} ${STRINGS.minLate}</span>`
        : nothing}</div>`;
  return html`<div class="answer-row">${main}${aside}</div>`;
}

const asideRow = (aside: TemplateResult | typeof nothing) =>
  aside === nothing ? nothing : html`<div class="view-toggle-row">${aside}</div>`;

const note = (text: string) => html`<div class="message map-note">${text}</div>`;

function polyline(
  pts: XY[],
  range: Range,
  cls: string,
  color: string,
  width: number,
  dashed: boolean,
  opacity?: number,
): SVGTemplateResult | typeof nothing {
  if (!range) return nothing;
  const part = pts.slice(range[0], range[1] + 1);
  if (part.length < 2) return nothing;
  return svg`<polyline class=${cls} points=${part.map((p) => p.join(",")).join(" ")}
    fill="none" stroke=${color} stroke-width=${width} stroke-linecap="round"
    stroke-linejoin="round" stroke-dasharray=${dashed ? DASH : nothing}
    opacity=${opacity ?? nothing}></polyline>`;
}

function gpsChip(
  v: Vehicle,
  now: Date,
  hass: HomeAssistant,
): { chip: TemplateResult | typeof nothing; stale: boolean } {
  if (!v.updated || !Number.isFinite(new Date(v.updated).getTime())) {
    return { chip: nothing, stale: false };
  }
  const age = ageSeconds(v.updated, now);
  if (age >= STALE_AFTER_S) {
    return {
      chip: html`<span class="gps-chip" style="color:${COLORS.red}">${STRINGS.lastSeen} ${formatClock(v.updated, hass)}</span>`,
      stale: true,
    };
  }
  if (age >= GREY_AFTER_S) {
    return {
      chip: html`<span class="gps-chip" style="color:${COLORS.grey}">${STRINGS.gps} ${ageMinutes(v.updated, now)} ${STRINGS.minAgo}</span>`,
      stale: false,
    };
  }
  return {
    chip: html`<span class="gps-chip" style="color:var(--primary-text-color)">${STRINGS.gps} ${age} ${STRINGS.secAgo}</span>`,
    stale: false,
  };
}

function renderBus(
  [x, y]: XY,
  bearing: number | null,
  stale: boolean,
): SVGTemplateResult {
  const arrow = isNum(bearing)
    ? svg`<polygon class="bus-arrow" points="${x},${y - 11} ${x - 3.5},${y - 6} ${x + 3.5},${y - 6}"
        fill=${COLORS.red} transform="rotate(${bearing} ${x} ${y})"></polygon>`
    : nothing;
  const dot = stale
    ? svg`<circle class="bus hollow" cx=${x} cy=${y} r="5" fill="none" stroke=${COLORS.red} stroke-width="2"></circle>`
    : svg`<circle class="bus" cx=${x} cy=${y} r="5" fill=${COLORS.red}></circle>`;
  return svg`${arrow}${dot}`;
}

function labelX(x: number): number {
  return Math.min(W - 30, Math.max(30, x));
}

/** `aside` (e.g. the view toggle) sits on the answer line to save a row for the map. */
export function renderMap(
  d: JourneyDetails,
  now: Date,
  hass: HomeAssistant,
  aside: TemplateResult | typeof nothing = nothing,
): TemplateResult {
  const header = renderHeader(d);
  if (d.active === false) return html`${header}${asideRow(aside)}${renderInactive(d, now, hass)}`;
  const answer = renderAnswer(d, now, hass, aside);
  if (!(d.capabilities ?? []).includes("vehicle_positions")) {
    return html`${header}${answer}${note(STRINGS.liveUnavailable)}`;
  }
  const g = d.geometry;
  const points: LatLon[] = (Array.isArray(g?.points) ? g!.points : []).filter(
    (p): p is LatLon => Array.isArray(p) && isNum(p[0]) && isNum(p[1]),
  );
  if (!g || points.length < 2) {
    return html`${header}${answer}${note(STRINGS.routeUnavailable)}`;
  }

  const t: Tracking | null = d.tracking ?? null;
  const v = t?.vehicle && isNum(t.vehicle.latitude) && isNum(t.vehicle.longitude) ? t.vehicle : null;
  const otherVs = (Array.isArray(t?.others) ? t!.others : []).filter(
    (o): o is Vehicle => !!o && isNum(o.latitude) && isNum(o.longitude),
  );
  // Fit route plus vehicles so a bus off the drawn shape is never clipped.
  const extent: LatLon[] = [
    ...points,
    ...(v ? [[v.latitude, v.longitude] as LatLon] : []),
    ...otherVs.map((o) => [o.latitude, o.longitude] as LatLon),
  ];
  const H = fitHeight(extent, W, PAD, MIN_H, MAX_H);
  const project = makeProjector(extent, W, H, PAD);
  const pts = points.map(([lat, lon]) => project(lat, lon));
  const stops = (Array.isArray(g.stops) ? g.stops : []).filter(Boolean);
  const originIdx = isNum(g.origin_index) ? g.origin_index : -1;
  const originStop = stops[originIdx];
  const originPt =
    originStop && isNum(originStop.latitude) && isNum(originStop.longitude)
      ? nearestIndex(points, [originStop.latitude, originStop.longitude])
      : 0;

  const vehicleIdx = v ? nearestIndex(points, [v.latitude, v.longitude]) : null;
  const split = splitRoute(points, vehicleIdx, originPt);
  const dashed = !!g.approximate;

  // Mark only the trip's ends and the rider's origin; intermediate stops stay unmarked.
  const stopMarks = stops.map((s, i) => {
    if (!isNum(s.latitude) || !isNum(s.longitude)) return nothing;
    const [x, y] = project(s.latitude, s.longitude);
    if (i === originIdx)
      return svg`<rect class="origin-stop" x=${x - 3.5} y=${y - 3.5} width="7" height="7" fill=${COLORS.orange}></rect>`;
    if (i !== 0 && i !== stops.length - 1) return nothing;
    return svg`<circle class="stop" cx=${x} cy=${y} r="2.5" fill="var(--card-background-color, #fff)" stroke=${COLORS.ink} stroke-width="1.2"></circle>`;
  });
  // Origin label first, then the trip ends; a label that would sit on top of one
  // already placed (e.g. a loop route starting and ending at the same stop) is skipped.
  const labelIdx = [...new Set([originIdx, 0, stops.length - 1])].filter(
    (i) => i >= 0 && i < stops.length,
  );
  const placed: { x: number; y: number; w: number }[] = [];
  const labels = labelIdx.map((i) => {
    const s = stops[i];
    if (!isNum(s.latitude) || !isNum(s.longitude)) return nothing;
    const [px, py] = project(s.latitude, s.longitude);
    const name = s.name ?? "";
    const x = labelX(px);
    const y = py > 24 ? py - 7 : py + 14;
    const w = name.length * LABEL_CHAR_W;
    if (placed.some((l) => Math.abs(l.x - x) < (l.w + w) / 2 && Math.abs(l.y - y) < LABEL_H)) {
      return nothing;
    }
    placed.push({ x, y, w });
    return svg`<text class="stop-label" x=${x} y=${y}
      text-anchor="middle" font-size="9" fill="var(--secondary-text-color)" opacity="0.7">${name}</text>`;
  });
  // Other buses on the route: ones past the rider's stop heading on to the
  // destination are "departed" (hollow ring); ones still to come stay grey dots.
  // A bus whose bearing runs against the route is going the other way: hidden.
  const others = otherVs.map((o) => {
    const idx = nearestIndex(points, [o.latitude, o.longitude]);
    const heading = headingAt(points, idx);
    if (isNum(o.bearing) && heading !== null && headingGap(o.bearing, heading) > OPPOSITE_DEG) {
      return nothing;
    }
    const [x, y] = project(o.latitude, o.longitude);
    return idx > originPt
      ? svg`<circle class="other-bus departed" cx=${x} cy=${y} r="4"
          fill="var(--card-background-color, #fff)" stroke=${COLORS.grey} stroke-width="2"></circle>`
      : svg`<circle class="other-bus" cx=${x} cy=${y} r="3.5" fill=${COLORS.grey}></circle>`;
  });
  const gps = v ? gpsChip(v, now, hass) : { chip: nothing, stale: false };
  const bus = v ? renderBus(project(v.latitude, v.longitude), v.bearing ?? null, gps.stale) : nothing;
  const approx = dashed
    ? svg`<text class="approx-label" x=${W - 4} y=${H - 4} text-anchor="end" font-size="9"
        fill="var(--secondary-text-color)">${STRINGS.approximate}</text>`
    : nothing;

  return html`${header}${answer}
    <svg class="route" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label=${d.name ?? ""}>
      ${polyline(pts, split.travelled, "travelled", COLORS.ink, 2, dashed, 0.3)}
      ${polyline(pts, split.rest, "rest", COLORS.ink, 2, dashed)}
      ${polyline(pts, split.approach, "approach", COLORS.orange, 4, dashed)}
      ${stopMarks}${labels}${others}${bus}${approx}
    </svg>
    ${v ? gps.chip : nothing}`;
}
