import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clockRunning, subscribeClock } from "../src/clock";

const visible = (v: boolean) =>
  Object.defineProperty(document, "visibilityState", {
    value: v ? "visible" : "hidden",
    configurable: true,
  });

describe("shared clock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-09T08:00:07Z"));
    visible(true);
  });
  afterEach(() => vi.useRealTimers());

  it("ticks on the wall clock's 15 s grid, so every whole minute", async () => {
    const seen: string[] = [];
    const off = subscribeClock((d) => seen.push(d.toISOString()));
    expect(seen).toEqual(["2026-12-09T08:00:07.000Z"]); // the current now, at once
    seen.length = 0;
    await vi.advanceTimersByTimeAsync(8000 - 1);
    expect(seen).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(seen).toEqual(["2026-12-09T08:00:15.000Z"]);
    await vi.advanceTimersByTimeAsync(45000);
    expect(seen).toEqual([
      "2026-12-09T08:00:15.000Z",
      "2026-12-09T08:00:30.000Z",
      "2026-12-09T08:00:45.000Z",
      "2026-12-09T08:01:00.000Z",
    ]);
    off();
  });

  it("subscribers share one now and it runs only while subscribed", async () => {
    const a: Date[] = [];
    const b: Date[] = [];
    expect(clockRunning()).toBe(false);
    const offA = subscribeClock((d) => a.push(d));
    expect(clockRunning()).toBe(true);
    await vi.advanceTimersByTimeAsync(4000);
    const nowB = subscribeClock((d) => b.push(d));
    await vi.advanceTimersByTimeAsync(60000);
    expect(b.length).toBe(5); // the shared now on subscribe, then four ticks
    expect(a.slice(-b.length).map(Number)).toEqual(b.map(Number));
    expect(b[0].toISOString()).toBe("2026-12-09T08:00:07.000Z");
    offA();
    expect(clockRunning()).toBe(true);
    nowB();
    expect(clockRunning()).toBe(false);
    const n = a.length;
    await vi.advanceTimersByTimeAsync(60000);
    expect(a.length).toBe(n);
  });

  it("pauses while hidden and emits at once when visible again", async () => {
    const seen: Date[] = [];
    const off = subscribeClock((d) => seen.push(d));
    seen.length = 0;
    visible(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(120000);
    expect(seen).toEqual([]);
    visible(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(seen.map((d) => d.toISOString())).toEqual(["2026-12-09T08:02:07.000Z"]);
    await vi.advanceTimersByTimeAsync(8000);
    expect(seen[seen.length - 1].toISOString()).toBe("2026-12-09T08:02:15.000Z");
    off();
  });
});
