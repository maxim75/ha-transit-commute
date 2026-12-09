import { describe, expect, it } from "vitest";
import { render } from "lit";
import { renderBoard } from "../src/layouts/board";

const hass: any = {
  callWS: async () => ({}),
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { time_zone: "UTC" },
};
const now = new Date("2026-12-09T08:00:00Z");
const at = (min: number) => new Date(now.getTime() + min * 60000).toISOString();
const dep = (over: Record<string, unknown> = {}) => ({
  mode: "train", line: "T4 Eastern Suburbs Line", line_id: "x", headsign: "Bondi Junction",
  planned: at(5), estimated: at(5), is_realtime: true, is_cancelled: false,
  occupancy: null, platform: null, realtime_trip_id: null, ...over,
});
const board = (departures: any[], over: Record<string, unknown> = {}): any => ({
  type: "board", name: "Central board", stop: { name: "Central Station" },
  departures, updated: null, capabilities: [], ...over,
});
const draw = (d: any, max: unknown = 8) => {
  const el = document.createElement("div");
  render(renderBoard(d, now, hass, max), el);
  return el;
};
const txt = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");

describe("board layout", () => {
  it("rows with minutes, platform and occupancy", () => {
    const el = draw(board([dep({ platform: "16", occupancy: "FEW_SEATS" })]));
    expect(txt(el)).toContain("Central Station");
    const row = el.querySelector(".board-row")!;
    expect(txt(row)).toContain("T4");
    expect(txt(row)).toContain("Bondi Junction");
    expect(txt(row)).toContain("5 min");
    expect(row.querySelector(".platform")!.textContent).toBe("Platform 16");
    expect(row.querySelector(".occupancy")!.textContent).toBe("Few seats");
    expect(row.querySelector(".live-dot")).not.toBeNull();
  });
  it("keeps a platform that already has a word", () => {
    const el = draw(board([dep({ platform: "Stand B" })]));
    expect(el.querySelector(".platform")!.textContent).toBe("Stand B");
  });
  it("falls back to board name for header", () => {
    expect(txt(draw(board([dep()], { stop: null })))).toContain("Central board");
  });
  it("cancelled stays listed and scheduled has no live dot", () => {
    const el = draw(board([dep({ is_cancelled: true }), dep({ is_realtime: false, estimated: null })]));
    const rows = el.querySelectorAll(".board-row");
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector(".struck")).not.toBeNull();
    expect(txt(rows[0])).toContain("Cancelled");
    expect(txt(rows[0])).not.toContain("min");
    expect(rows[0].querySelector(".live-dot")).toBeNull();
    expect(rows[0].querySelector(".headsign.struck")).not.toBeNull();
    expect(rows[1].querySelector(".live-dot")).toBeNull();
    expect(rows[1].querySelector(".scheduled")).not.toBeNull();
  });
  it("respects max departures", () => {
    const el = draw(board([dep(), dep(), dep(), dep()]), 2);
    expect(el.querySelectorAll(".board-row").length).toBe(2);
  });
  it("empty board message", () => {
    expect(txt(draw(board([])))).toContain("No departures in the next hour");
  });
  it("Now at zero minutes", () => {
    const el = draw(board([dep({ planned: at(0), estimated: at(0) })]));
    expect(txt(el.querySelector(".board-row")!)).toContain("Now");
    expect(txt(el)).not.toContain("0 min");
  });
  it("normalises max departures", () => {
    const many = board(Array.from({ length: 30 }, () => dep()));
    const count = (m: unknown) => draw(many, m).querySelectorAll(".board-row").length;
    expect(count(0)).toBe(8);
    expect(count(-3)).toBe(8);
    expect(count("abc")).toBe(8);
    expect(count(NaN)).toBe(8);
    expect(count("5")).toBe(5);
    expect(count(50)).toBe(20);
  });
  it("uses estimated over planned for minutes", () => {
    const el = draw(board([dep({ planned: at(5), estimated: at(9) })]));
    expect(txt(el.querySelector(".board-row")!)).toContain("9 min");
    expect(txt(el)).not.toContain("5 min");
  });
  it("tolerates null departures and null entries", () => {
    expect(txt(draw(board(null as any)))).toContain("No departures in the next hour");
    expect(draw(board([null, dep()])).querySelectorAll(".board-row").length).toBe(1);
  });
});
