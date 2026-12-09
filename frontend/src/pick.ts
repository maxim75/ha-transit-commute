import type { JourneyDetails } from "./types";

export function pickJourney(list: JourneyDetails[]): JourneyDetails | null {
  const active = list.find((j) => j.active);
  if (active) return active;
  const ts = (j: JourneyDetails) => {
    const v = j.next_active ? Date.parse(j.next_active) : NaN;
    return Number.isNaN(v) ? Infinity : v;
  };
  let best: JourneyDetails | null = null;
  for (const j of list) if (best === null || ts(j) < ts(best)) best = j;
  return best;
}
