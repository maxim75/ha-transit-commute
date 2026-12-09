import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/card";
import { TransitCommuteCard } from "../src/card";

function card(): TransitCommuteCard {
  return document.createElement("transit-commute-card") as TransitCommuteCard;
}

describe("transit-commute-card", () => {
  it("registers element and customCards entry", () => {
    expect(customElements.get("transit-commute-card")).toBeDefined();
    const entries = (window as any).customCards as { type: string }[];
    expect(entries.filter((e) => e.type === "transit-commute-card")).toHaveLength(1);
  });

  it("setConfig rejects missing journeys", () => {
    expect(() => card().setConfig({ layout: "leave_by", journeys: [] } as any)).toThrow(
      "Choose a journey",
    );
  });

  it("setConfig rejects board without board", () => {
    expect(() => card().setConfig({ layout: "board" } as any)).toThrow("Choose a stop board");
  });

  it("getCardSize by layout", () => {
    const sizes = (["leave_by", "journey", "board", "map"] as const).map((layout) => {
      const c = card();
      c.setConfig({ layout, journeys: ["a"], board: "b" });
      return c.getCardSize();
    });
    expect(sizes).toEqual([3, 4, 4, 6]);
  });
});

describe("card data states", () => {
  const journey = (name: string, over: Record<string, unknown> = {}) => ({
    type: "journey", name, active: true, next_active: null, status: "on_time",
    delay_minutes: null, options: [], alerts: [], capabilities: [], ...over,
  });
  const flush = async (el: TransitCommuteCard) => {
    await vi.advanceTimersByTimeAsync(0);
    await el.updateComplete;
  };
  const text = (el: TransitCommuteCard) => el.shadowRoot!.textContent ?? "";
  const mk = (callWS: any, config: any = { layout: "leave_by", journeys: ["a"] }) => {
    const el = card();
    el.setConfig(config);
    el.hass = { callWS, locale: { language: "en", time_format: "24", time_zone: "server" }, config: { time_zone: "Australia/Sydney" } };
    document.body.appendChild(el);
    return el;
  };
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });
  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("shows loading then data", async () => {
    let res!: (v: unknown) => void;
    const el = mk(vi.fn(() => new Promise((r) => (res = r))));
    await el.updateComplete;
    expect(text(el)).toContain("Loading…");
    res(journey("Home to Work"));
    await flush(el);
    expect(text(el)).toContain("Home to Work");
    expect(text(el)).toContain("On time");
    expect(text(el)).not.toContain("Transport for NSW");
    expect(text(el)).not.toContain("Loading…");
  });

  it("shows removed message on not_found", async () => {
    const el = mk(vi.fn().mockRejectedValue({ code: "not_found" }));
    await flush(el);
    expect(text(el)).toContain("This journey or stop board was removed. Edit the card to choose another.");
  });

  it("one removed journey of two does not show the removed message", async () => {
    const callWS = vi.fn(async (m: any) => {
      if (m.subentry_id === "a") throw { code: "not_found" };
      return journey("Return");
    });
    const el = mk(callWS, { layout: "leave_by", journeys: ["a", "b"] });
    await flush(el);
    expect(text(el)).toContain("Return");
    expect(text(el)).not.toContain("was removed");
  });

  it("keeps last data and recovers after errors", async () => {
    const callWS = vi.fn()
      .mockResolvedValueOnce(journey("Home to Work"))
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue(journey("Home to Work"));
    const el = mk(callWS);
    await flush(el);
    expect(text(el)).not.toContain("Connection lost");
    await vi.advanceTimersByTimeAsync(20000);
    await el.updateComplete;
    expect(text(el)).toContain("Connection lost");
    expect(text(el)).toContain("Home to Work");
    await vi.advanceTimersByTimeAsync(20000);
    await el.updateComplete;
    expect(text(el)).not.toContain("Connection lost");
    expect(text(el)).toContain("Home to Work");
  });

  it("shows cannot reach with no data and keeps polling", async () => {
    const callWS = vi.fn().mockRejectedValue(new Error("down"));
    const el = mk(callWS);
    await flush(el);
    expect(text(el)).toContain("Can't reach Transit Commute");
    await vi.advanceTimersByTimeAsync(20000);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it("polls board every 30s and stops when disconnected", async () => {
    const callWS = vi.fn().mockResolvedValue({ type: "board", name: "Central", stop: {}, departures: [], capabilities: [] });
    const el = mk(callWS, { layout: "board", board: "b" });
    await flush(el);
    expect(text(el)).toContain("Central");
    await vi.advanceTimersByTimeAsync(30000);
    expect(callWS).toHaveBeenCalledTimes(2);
    el.remove();
    await vi.advanceTimersByTimeAsync(90000);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it("now ticks every 15s", async () => {
    vi.setSystemTime(new Date("2026-12-09T08:00:00Z")); // on a whole minute
    const el = mk(vi.fn().mockResolvedValue(journey("J")));
    await flush(el);
    const before = (el as any)._now.getTime();
    await vi.advanceTimersByTimeAsync(15000);
    expect((el as any)._now.getTime() - before).toBeGreaterThanOrEqual(15000);
  });

  it("two cards share the same now", async () => {
    vi.setSystemTime(new Date("2026-12-09T08:00:07Z"));
    const a = mk(vi.fn().mockResolvedValue(journey("A")));
    await flush(a);
    await vi.advanceTimersByTimeAsync(9000); // the second card mounts later
    const b = mk(vi.fn().mockResolvedValue(journey("B")));
    await flush(b);
    expect((a as any)._now.getTime()).toBe((b as any)._now.getTime());
    await vi.advanceTimersByTimeAsync(60000);
    expect((a as any)._now.getTime()).toBe((b as any)._now.getTime());
    expect((a as any)._now.toISOString()).toBe("2026-12-09T08:01:15.000Z");
  });

  it("duplicate ids poll once and stop on remove", async () => {
    const callWS = vi.fn().mockResolvedValue(journey("J"));
    const el = mk(callWS, { layout: "leave_by", journeys: ["a", "a"] });
    await flush(el);
    expect(callWS).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(20000);
    expect(callWS).toHaveBeenCalledTimes(2);
    el.remove();
    await vi.advanceTimersByTimeAsync(100000);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it("setting hass repeatedly does not add fetches", async () => {
    const callWS = vi.fn().mockResolvedValue(journey("J"));
    const el = mk(callWS);
    await flush(el);
    for (let i = 0; i < 10; i++) {
      el.hass = { ...el.hass! };
      await el.updateComplete;
    }
    await vi.advanceTimersByTimeAsync(20000);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it("follows the HA dark mode for route ink", async () => {
    const el = mk(vi.fn().mockResolvedValue(journey("J")));
    await flush(el);
    expect(el.hasAttribute("dark")).toBe(false);
    el.hass = { ...el.hass!, themes: { darkMode: true } };
    await el.updateComplete;
    expect(el.hasAttribute("dark")).toBe(true);
    el.hass = { ...el.hass!, themes: { darkMode: false } };
    await el.updateComplete;
    expect(el.hasAttribute("dark")).toBe(false);
  });

  it("hass set after connect starts polling", async () => {
    const callWS = vi.fn().mockResolvedValue(journey("Late hass"));
    const el = card();
    el.setConfig({ layout: "leave_by", journeys: ["a"] });
    document.body.appendChild(el);
    await flush(el);
    expect(callWS).not.toHaveBeenCalled();
    el.hass = { callWS, locale: { language: "en", time_format: "24", time_zone: "server" }, config: { time_zone: "UTC" } };
    await flush(el);
    expect(callWS).toHaveBeenCalledTimes(1);
    await flush(el);
    expect(text(el)).toContain("Late hass");
  });

  it("setConfig mid-flight ignores the old response", async () => {
    const resolvers: Record<string, (v: unknown) => void> = {};
    const callWS = vi.fn((m: any) => new Promise((r) => (resolvers[m.subentry_id] = r)));
    const el = mk(callWS, { layout: "leave_by", journeys: ["a"] });
    await flush(el);
    el.setConfig({ layout: "leave_by", journeys: ["b"] });
    await flush(el);
    resolvers.a(journey("Old A"));
    await flush(el);
    expect(text(el)).not.toContain("Old A");
    resolvers.b(journey("New B"));
    await flush(el);
    expect(text(el)).toContain("New B");
  });

  it("now tick pauses while hidden and resumes at once on visible", async () => {
    const el = mk(vi.fn().mockResolvedValue(journey("J")));
    await flush(el);
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    const t0 = (el as any)._now.getTime();
    await vi.advanceTimersByTimeAsync(60000);
    expect((el as any)._now.getTime()).toBe(t0);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect((el as any)._now.getTime()).toBeGreaterThanOrEqual(t0 + 60000);
  });
});
