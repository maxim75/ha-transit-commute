import { describe, expect, it } from "vitest";
import { ageSeconds, formatClock, minutesUntil, nextActiveLabel } from "../src/time";
import type { HomeAssistant } from "../src/types";

const hass = (tz: string, fmt = "24", loc = "server"): HomeAssistant =>
  ({
    callWS: async () => ({}) as never,
    locale: { language: "en-AU", time_format: fmt, time_zone: loc },
    config: { time_zone: tz },
  }) as HomeAssistant;

describe("time", () => {
  it("minutesUntil floors and clamps", () => {
    const now = new Date("2026-12-10T10:00:00Z");
    expect(minutesUntil("2026-12-10T10:07:59Z", now)).toBe(7);
    expect(minutesUntil(new Date("2026-12-10T09:59:30Z"), now)).toBe(0);
  });

  it("ageSeconds floors", () => {
    expect(ageSeconds("2026-12-10T10:00:00Z", new Date("2026-12-10T10:00:42.9Z"))).toBe(42);
  });

  it("formats in server zone when locale says server", () => {
    expect(TZ()).toBe("America/New_York");
    expect(formatClock("2026-12-10T20:12:00Z", hass("Australia/Sydney"))).toBe("07:12");
  });

  it("formats in browser zone otherwise", () => {
    expect(formatClock("2026-12-10T20:12:00Z", hass("Australia/Sydney", "24", "local"))).toBe("15:12");
  });

  it("nextActiveLabel today, tomorrow, weekday", () => {
    const h = hass("Australia/Sydney");
    // Sydney now: Thu 10 Dec 2026 09:00
    const now = new Date("2026-12-09T22:00:00Z");
    expect(nextActiveLabel("2026-12-09T20:12:00Z", now, h)).toBe("today 07:12");
    expect(nextActiveLabel("2026-12-10T20:12:00Z", now, h)).toBe("tomorrow 07:12");
    expect(nextActiveLabel("2026-12-13T20:12:00Z", now, h)).toBe("Mon 07:12");
  });
});

function TZ(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
