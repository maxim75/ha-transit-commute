import { describe, expect, it } from "vitest";
import { render } from "lit";
import { renderJourney, stripSegments } from "../src/layouts/journey";

const hass: any = {
  callWS: async () => ({}),
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { time_zone: "UTC" },
};
const now = new Date("2026-12-09T08:00:00Z");
const at = (min: number) => new Date(now.getTime() + min * 60000).toISOString();

const leg = (mode: string, dep: number, arr: number, over: Record<string, unknown> = {}): any => ({
  mode, line: mode === "walk" ? null : "T4 Line",
  origin: { name: "Alpha" }, destination: { name: "Beta" },
  departure_planned: at(dep), departure_estimated: null,
  arrival_planned: at(arr), arrival_estimated: null,
  is_realtime: true, is_cancelled: false, occupancy: null, ...over,
});
const opt = (legs: any[]): any => ({
  departure: legs[0].departure_planned, arrival: legs[legs.length - 1].arrival_planned,
  is_realtime: true, legs,
});
const details = (options: any[], over: Record<string, unknown> = {}): any => ({
  type: "journey", name: "Home to Work", active: true, next_active: null, status: "on_time",
  leave_by: at(5), walk_minutes: 5, walk_source: null, delay_minutes: null, impact_minutes: null,
  min_transfer_minutes: 3, options, alerts: [], ...over,
});
const draw = (d: any) => {
  const el = document.createElement("div");
  render(renderJourney(d, now, hass), el);
  return el;
};
const txt = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");

describe("stripSegments", () => {
  it("segments proportional to minutes", () => {
    const segs = stripSegments(opt([leg("walk", 0, 10), leg("bus", 12, 32)]), 3);
    expect(segs.map((s) => s.kind)).toEqual(["leg", "gap", "leg"]);
    expect(segs.map((s) => s.minutes)).toEqual([10, 2, 20]);
  });
  it("gap under min transfer is risky", () => {
    const mk = (gap: number) =>
      stripSegments(opt([leg("train", 0, 10), leg("bus", 10 + gap, 30)]), 3).find((s) => s.kind === "gap")!;
    expect(mk(2).risky).toBe(true);
    expect(mk(3).risky).toBe(false);
  });
  it("gap next to a walk is never risky; zero gaps skipped", () => {
    const g = stripSegments(opt([leg("walk", 0, 10), leg("bus", 11, 30)]), 3).find((s) => s.kind === "gap")!;
    expect(g.risky).toBe(false);
    expect(stripSegments(opt([leg("walk", 0, 10), leg("bus", 10, 30)]), 3).some((s) => s.kind === "gap")).toBe(false);
  });
  it("uses estimated times", () => {
    const l = leg("bus", 0, 10, { arrival_estimated: at(15) });
    expect(stripSegments(opt([l]), 3)[0].minutes).toBe(15);
  });
});

describe("journey layout", () => {
  it("renders widths in ratio", () => {
    const el = draw(details([opt([leg("walk", 0, 10), leg("bus", 12, 32)])]));
    const g = Array.from(el.querySelectorAll(".strip .seg")).map((s) => parseFloat((s as HTMLElement).style.flexGrow));
    expect(g).toEqual([10, 2, 20]);
  });
  it("walk legs dashed grey", () => {
    const el = draw(details([opt([leg("walk", 0, 10), leg("bus", 12, 32)])]));
    const w = el.querySelector(".seg.walk") as HTMLElement;
    expect(w.style.background).toMatch(/#8a94a6|rgb/i);
    expect(w.style.border).toContain("dashed");
  });
  it("risky gap is marked", () => {
    const el = draw(details([opt([leg("train", 0, 10), leg("bus", 12, 30)])]));
    expect(el.querySelector(".seg.gap.risky")).not.toBeNull();
  });
  it("leg rows with times, live mark and occupancy", () => {
    const el = draw(details([opt([leg("walk", 0, 10), leg("bus", 12, 32, { occupancy: "many_seats_available" })])]));
    const rows = el.querySelectorAll(".leg-row");
    expect(rows.length).toBe(1);
    expect(txt(rows[0])).toContain("Alpha 08:12 → Beta 08:32");
    expect(rows[0].querySelector(".live-dot")).not.toBeNull();
  });
  it("cancelled leg row shows Cancelled", () => {
    const el = draw(details([opt([leg("bus", 12, 32, { is_cancelled: true })])]));
    const row = el.querySelector(".leg-row")!;
    expect(txt(row)).toContain("Cancelled");
    expect(row.querySelector(".struck")).not.toBeNull();
    expect(row.querySelector(".live-dot")).toBeNull();
  });
  it("other options listed", () => {
    const el = draw(details([opt([leg("bus", 12, 32)]), opt([leg("bus", 22, 42)])]));
    expect(el.querySelectorAll(".option-row").length).toBe(1);
  });
  it("no options fallbacks", () => {
    expect(txt(draw(details([])))).toContain("No services found");
    expect(txt(draw(details([], { active: false })))).toContain("No upcoming");
  });
  it("zero total renders equal widths", () => {
    const l = leg("bus", 0, 0, { departure_planned: null, arrival_planned: null });
    const el = draw(details([opt([l, { ...l }])]));
    const g = Array.from(el.querySelectorAll(".strip .seg")).map((s) => (s as HTMLElement).style.flexGrow);
    expect(g).toEqual(["1", "1"]);
  });

  it("shows the counted disruption like leave-by", () => {
    const alerts = [
      { id: "1", title: "Lift out", url: "", priority: "low", counts: false },
      { id: "2", title: "Signal failure", url: "", priority: "high", counts: true },
    ];
    const el = draw(details([opt([leg("train", 5, 20)])], { alerts, impact_minutes: 7 }));
    const dis = el.querySelector(".disruption")!;
    expect(txt(dis)).toContain("Signal failure");
    expect(txt(dis)).toContain("+7 min");
    expect(txt(el)).not.toContain("Lift out");
    expect(draw(details([opt([leg("train", 5, 20)])])).querySelector(".disruption")).toBeNull();
  });
});
