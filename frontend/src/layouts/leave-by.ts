import { html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { lineBadge, modeColor, statusChip } from "../labels";
import { STRINGS } from "../strings";
import { COLORS } from "../styles";
import { formatClock, minutesUntil, nextActiveLabel } from "../time";
import type { HomeAssistant, JourneyDetails, Leg, Option } from "../types";

export function renderLiveMark(isRealtime: boolean): TemplateResult {
  return isRealtime
    ? html`<span class="live-dot" aria-label=${STRINGS.live}></span>`
    : html`<span class="scheduled">${STRINGS.scheduled}</span>`;
}

export function renderHeader(d: JourneyDetails): TemplateResult {
  const chip = statusChip(d.status, d.delay_minutes);
  return html`<div class="header">
    <span class="title">${d.name}</span>
    <span class="chip" style="background:${chip.color}">${chip.label}</span>
  </div>`;
}

export function isOptionCancelled(option: Option | null | undefined): boolean {
  return (option?.legs ?? []).some((l) => l && l.mode !== "walk" && l.is_cancelled === true);
}

// Whether an option's departure time is live: the first non-walk leg decides,
// since `option.is_realtime` is true when any leg is live.
export function optionDepartsLive(option: Option | null | undefined): boolean {
  const first = (option?.legs ?? []).find((l) => l && l.mode !== "walk");
  return first?.is_realtime === true;
}

export function renderLineBadge(
  mode: string,
  line: string | null | undefined,
  struck = false,
): TemplateResult | typeof nothing {
  const text = lineBadge(line);
  return text
    ? html`<span class="badge ${struck ? "struck" : ""}" style="background:${modeColor(mode)}">${text}</span>`
    : nothing;
}

export function renderBadges(legs: Leg[] | null | undefined): TemplateResult {
  const badges = (legs ?? [])
    .filter((l) => l && l.mode !== "walk")
    .map((l) => renderLineBadge(l.mode, l.line, !!l.is_cancelled));
  return html`${badges}`;
}

export function renderOptionRow(
  option: Option,
  now: Date,
  hass: HomeAssistant,
): TemplateResult {
  if (isOptionCancelled(option)) {
    return html`<div class="option-row cancelled">
      ${renderBadges(option.legs)}
      ${option.departure
        ? html`<span class="struck">dep ${formatClock(option.departure, hass)}</span>`
        : nothing}
      <span class="cancelled-label" style="color:${COLORS.red}">${STRINGS.cancelled}</span>
    </div>`;
  }
  return html`<div class="option-row">
    ${renderBadges(option.legs)}
    ${option.departure ? html`<span>dep ${formatClock(option.departure, hass)}</span>` : nothing}
    ${option.departure
      ? html`<span>${minutesUntil(option.departure, now)} min</span>`
      : nothing}
    ${renderLiveMark(optionDepartsLive(option))}
  </div>`;
}

export function renderInactive(
  d: JourneyDetails,
  now: Date,
  hass: HomeAssistant,
): TemplateResult {
  return html`<div class="message">
    ${d.next_active
      ? `${STRINGS.next} ${nextActiveLabel(d.next_active, now, hass)}`
      : STRINGS.noUpcoming}
  </div>`;
}

function renderMain(d: JourneyDetails, now: Date): TemplateResult | typeof nothing {
  if (!d.leave_by) return nothing;
  const n = minutesUntil(d.leave_by, now);
  const from =
    d.walk_source === "location"
      ? html`<div class="sub">${STRINGS.fromLocation}</div>`
      : nothing;
  const body =
    n < 1
      ? html`<span class="leave-num" style="color:${COLORS.red}">${STRINGS.run}</span>`
      : html`${STRINGS.leaveIn} <span class="leave-num" style=${n < 3 ? `color:${COLORS.orange}` : ""}>${n}</span> min`;
  return html`<div class="leave-main">${body}</div>${from}`;
}

function renderFirst(o: Option, hass: HomeAssistant): TemplateResult {
  const cancelled = isOptionCancelled(o);
  return html`<div class="option-main">
    ${renderBadges(o.legs)}
    <span class=${cancelled ? "struck" : ""}>
      dep ${o.departure ? formatClock(o.departure, hass) : "—"} → arr
      ${o.arrival ? formatClock(o.arrival, hass) : "—"}
    </span>
    ${cancelled
      ? html`<span class="cancelled-label" style="color:${COLORS.red}">${STRINGS.cancelled}</span>`
      : renderLiveMark(optionDepartsLive(o))}
  </div>`;
}

export function renderDisruption(d: JourneyDetails): TemplateResult | typeof nothing {
  const a = (d.alerts ?? []).find((x) => x?.counts);
  if (!a) return nothing;
  // Only show the impact when the alert actually makes the trip later.
  const impact = d.impact_minutes != null && d.impact_minutes > 0 ? html` +${d.impact_minutes} min` : nothing;
  return html`<div class="disruption">${a.title}${impact}</div>`;
}

export function renderNoOptions(
  d: JourneyDetails,
  now: Date,
  hass: HomeAssistant,
): TemplateResult {
  if (d.active === false) return renderInactive(d, now, hass);
  return html`<div class="message">${STRINGS.noServices}</div>`;
}

export function renderLeaveBy(
  d: JourneyDetails,
  now: Date,
  hass: HomeAssistant,
): TemplateResult {
  const header = renderHeader(d);
  const options = (d.options ?? []).filter(Boolean);
  if (d.active === false || options.length === 0) {
    return html`${header}${renderNoOptions(d, now, hass)}`;
  }
  return html`${header}${isOptionCancelled(options[0]) ? nothing : renderMain(d, now)}${renderFirst(options[0], hass)}
    ${options.slice(1, 3).map((o) => renderOptionRow(o, now, hass))}
    ${renderDisruption(d)}`;
}
