import { STRINGS } from "../strings";
import { formatClock, minutesUntil } from "../time";
import type { HomeAssistant, JourneyDetails, Option } from "../types";
import { isOptionCancelled } from "./leave-by";

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export type Answer = { text: string; cancelled: boolean; late?: number | null } | null;

/** Minutes the option's first vehicle leaves behind its timetable; null if on time or unknown. */
export function departureDelay(option: Option | undefined): number | null {
  const leg = (option?.legs ?? []).find((l) => l && l.mode !== "walk");
  if (!leg?.departure_planned || !leg.departure_estimated) return null;
  const diff = new Date(leg.departure_estimated).getTime() - new Date(leg.departure_planned).getTime();
  if (!Number.isFinite(diff)) return null;
  const min = Math.round(diff / 60000);
  return min >= 1 ? min : null;
}

export function answerText(d: JourneyDetails, now: Date, hass: HomeAssistant): Answer {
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
