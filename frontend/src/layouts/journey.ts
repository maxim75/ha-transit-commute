import { html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { modeColor, occupancyWord, statusChip } from "../labels";
import { STRINGS } from "../strings";
import { COLORS } from "../styles";
import { formatClock } from "../time";
import type { HomeAssistant, JourneyDetails, Leg, Option } from "../types";
import {
  renderLineBadge,
  renderLiveMark,
  renderNoOptions,
  renderOptionRow,
} from "./leave-by";

export interface StripSegment {
  kind: "leg" | "gap";
  mode: string;
  line: string | null;
  minutes: number;
  risky: boolean;
}

const ms = (t: string | null | undefined): number | null => {
  if (!t) return null;
  const v = new Date(t).getTime();
  return Number.isNaN(v) ? null : v;
};
const dep = (l: Leg) => ms(l.departure_estimated ?? l.departure_planned);
const arr = (l: Leg) => ms(l.arrival_estimated ?? l.arrival_planned);

export function stripSegments(option: Option, minTransfer: number): StripSegment[] {
  const legs = (option?.legs ?? []).filter(Boolean);
  const out: StripSegment[] = [];
  legs.forEach((l, i) => {
    const d = dep(l);
    const a = arr(l);
    const minutes = d != null && a != null ? Math.max(0, (a - d) / 60000) : 0;
    out.push({ kind: "leg", mode: l.mode, line: l.line ?? null, minutes, risky: false });
    const next = legs[i + 1];
    if (!next) return;
    const nd = dep(next);
    if (a == null || nd == null) return;
    const gap = (nd - a) / 60000;
    if (gap <= 0) return;
    out.push({
      kind: "gap",
      mode: "",
      line: null,
      minutes: gap,
      risky: l.mode !== "walk" && next.mode !== "walk" && gap < minTransfer,
    });
  });
  return out;
}

function segStyle(s: StripSegment, grow: number): string {
  const base = `flex-grow:${grow};flex-basis:0;`;
  if (s.kind === "gap") {
    return base + (s.risky ? `background:${COLORS.red};` : "background:transparent;");
  }
  if (s.mode === "walk") {
    return base + `background:${COLORS.grey};border:1px dashed ${COLORS.navy};`;
  }
  return base + `background:${modeColor(s.mode)};`;
}

function renderStrip(option: Option, minTransfer: number): TemplateResult {
  const segs = stripSegments(option, minTransfer);
  const total = segs.reduce((a, s) => a + s.minutes, 0);
  return html`<div class="strip">
    ${segs.map((s) => {
      const grow = total > 0 ? s.minutes : 1;
      const cls = s.kind === "gap" ? `seg gap${s.risky ? " risky" : ""}` : `seg${s.mode === "walk" ? " walk" : ""}`;
      return html`<div class=${cls} style=${segStyle(s, grow)}></div>`;
    })}
  </div>`;
}

function renderLegRow(l: Leg, hass: HomeAssistant): TemplateResult {
  const d = l.departure_estimated ?? l.departure_planned;
  const a = l.arrival_estimated ?? l.arrival_planned;
  const clock = (t: string | null) => (t ? formatClock(t, hass) : "—");
  const occ = occupancyWord(l.occupancy);
  return html`<div class="leg-row">
    ${renderLineBadge(l.mode, l.line, !!l.is_cancelled)}
    <span class=${l.is_cancelled ? "struck" : ""}>
      ${l.origin?.name ?? ""} ${clock(d)} → ${l.destination?.name ?? ""} ${clock(a)}
    </span>
    ${l.is_cancelled
      ? html`<span class="cancelled-label" style="color:${COLORS.red}">${STRINGS.cancelled}</span>`
      : html`${renderLiveMark(!!l.is_realtime)}${occ ? html`<span class="occupancy">${occ}</span>` : nothing}`}
  </div>`;
}

export function renderJourney(
  d: JourneyDetails,
  now: Date,
  hass: HomeAssistant,
): TemplateResult {
  const chip = statusChip(d.status, d.delay_minutes);
  const header = html`<div class="header">
    <span class="title">${d.name}</span>
    <span class="chip" style="background:${chip.color}">${chip.label}</span>
  </div>`;
  const options = (d.options ?? []).filter(Boolean);
  if (d.active === false || options.length === 0) {
    return html`${header}${renderNoOptions(d, now, hass)}`;
  }
  const first = options[0];
  const transit = (first.legs ?? []).filter((l) => l && l.mode !== "walk");
  return html`${header}${renderStrip(first, d.min_transfer_minutes ?? 0)}
    ${transit.map((l) => renderLegRow(l, hass))}
    ${options.slice(1, 3).map((o) => renderOptionRow(o, now, hass))}`;
}
