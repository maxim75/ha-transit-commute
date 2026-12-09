import { html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { occupancyWord } from "../labels";
import { STRINGS } from "../strings";
import { COLORS } from "../styles";
import { minutesUntil } from "../time";
import type { BoardDetails, Departure, HomeAssistant } from "../types";
import { renderLineBadge, renderLiveMark } from "./leave-by";

function platformLabel(p: string | null | undefined): string | null {
  const v = p?.trim();
  if (!v) return null;
  return /^[A-Za-z]{2,}\b/.test(v) ? v : `Platform ${v}`;
}

function renderRow(dep: Departure, now: Date): TemplateResult {
  const cancelled = dep.is_cancelled === true;
  const platform = platformLabel(dep.platform);
  const occupancy = occupancyWord(dep.occupancy);
  const when = dep.estimated ?? dep.planned;
  const n = when ? minutesUntil(when, now) : null;
  return html`<div class="board-row">
    ${renderLineBadge(dep.mode, dep.line, cancelled)}
    <span class="headsign ${cancelled ? "struck" : ""}">${dep.headsign ?? ""}</span>
    ${platform ? html`<span class="platform">${platform}</span>` : nothing}
    ${cancelled
      ? html`<span class="cancelled-label" style="color:${COLORS.red}">${STRINGS.cancelled}</span>`
      : html`${n != null ? html`<span class="minutes">${n === 0 ? "Now" : `${n} min`}</span>` : nothing}
        ${renderLiveMark(!!dep.is_realtime)}
        ${occupancy ? html`<span class="occupancy">${occupancy}</span>` : nothing}`}
  </div>`;
}

function normaliseMax(raw: unknown): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.min(20, Math.floor(n)) : 8;
}

export function renderBoard(
  d: BoardDetails,
  now: Date,
  _hass: HomeAssistant,
  maxDepartures: unknown,
): TemplateResult {
  const header = html`<div class="header"><span class="title">${d.stop?.name || d.name}</span></div>`;
  const rows = (d.departures ?? []).filter(Boolean).slice(0, normaliseMax(maxDepartures));
  if (rows.length === 0) {
    return html`${header}<div class="message">${STRINGS.noDepartures}</div>`;
  }
  return html`${header}${rows.map((r) => renderRow(r, now))}`;
}
