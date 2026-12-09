import { describe, expect, it } from "vitest";
import { ageMinutes, ageSeconds, formatClock, minutesUntil, nextActiveLabel } from "../src/time";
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

  it("ageMinutes floors whole minutes and clamps", () => {
    const now = new Date("2026-12-10T10:02:59Z");
    expect(ageMinutes("2026-12-10T10:00:00Z", now)).toBe(2);
    expect(ageMinutes("2026-12-10T10:01:59Z", now)).toBe(1);
    expect(ageMinutes("2026-12-10T10:05:00Z", now)).toBe(0);
    expect(ageMinutes("not a time", now)).toBe(0);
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

  // Sydney DST 2027: ends Sun 4 Apr (25h day), starts Sun 3 Oct (23h day).
  it("tomorrow on a 25-hour day", () => {
    const h = hass("Australia/Sydney");
    const now = new Date("2027-04-03T13:30:00Z"); // 4 Apr 00:30 AEDT
    expect(nextActiveLabel("2027-04-04T21:12:00Z", now, h)).toBe("tomorrow 07:12"); // 5 Apr 07:12 AEST
    expect(nextActiveLabel("2027-04-03T21:12:00Z", now, h)).toBe("today 07:12");
  });

  it("tomorrow before a 23-hour day, and the day after is a weekday", () => {
    const h = hass("Australia/Sydney");
    const now = new Date("2027-10-02T13:30:00Z"); // 2 Oct 23:30 AEST (+10)
    expect(nextActiveLabel("2027-10-02T20:12:00Z", now, h)).toBe("tomorrow 07:12"); // 3 Oct
    expect(nextActiveLabel("2027-10-03T20:12:00Z", now, h)).toBe("Mon 07:12"); // 4 Oct 07:12 AEDT
  });

  it("day boundary 23:30 to 00:30", () => {
    const h = hass("Australia/Sydney");
    expect(nextActiveLabel("2026-12-10T13:30:00Z", new Date("2026-12-10T12:30:00Z"), h)).toBe("tomorrow 00:30");
  });
});

function TZ(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
