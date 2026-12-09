import { describe, expect, it } from "vitest";
import { render } from "lit";
import { isOptionCancelled, optionDepartsLive, renderLeaveBy } from "../src/layouts/leave-by";

const hass: any = {
  callWS: async () => ({}),
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { time_zone: "UTC" },
};
const now = new Date("2026-12-09T08:00:00Z");
const at = (min: number, sec = 0) => new Date(now.getTime() + min * 60000 + sec * 1000).toISOString();

const leg = (over: Record<string, unknown> = {}) => ({
  mode: "train", line: "T4 Eastern Suburbs & Illawarra Line", is_realtime: true, is_cancelled: false,
  ...over,
});
const option = (dep: string, arr: string, rt = true, legs: any[] = [leg({ is_realtime: rt })]) => ({
  departure: dep, arrival: arr, is_realtime: rt, legs,
});
const details = (over: Record<string, unknown> = {}): any => ({
  type: "journey", name: "Home to Work", active: true, next_active: null, status: "on_time",
  leave_by: at(10), walk_minutes: 5, walk_source: null, delay_minutes: null,
  impact_minutes: null, options: [option(at(15), at(45))], alerts: [], ...over,
});
const draw = (d: any) => {
  const el = document.createElement("div");
  render(renderLeaveBy(d, now, hass), el);
  return el;
};
const txt = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");

describe("leave-by layout", () => {
  it("shows leave in minutes and times", () => {
    const el = draw(details());
    expect(el.querySelector(".leave-main")!.textContent).toContain("Leave in 10 min");
    expect(txt(el)).toContain("Home to Work");
    expect(txt(el)).toContain("On time");
    expect(txt(el)).toContain("T4");
    expect(txt(el)).toContain("dep 08:15 → arr 08:45");
    expect(el.querySelector(".live-dot")!.getAttribute("aria-label")).toBe("live");
  });

  it("orange under 3 and Run under 1", () => {
    const o = draw(details({ leave_by: at(2) }));
    expect(o.querySelector(".leave-main")!.textContent).toContain("Leave in 2 min");
    expect((o.querySelector(".leave-num") as HTMLElement).style.color).toMatch(/#e8731b|rgb\(232, 115, 27\)/i);
    const r = draw(details({ leave_by: at(0, 30) }));
    const main = r.querySelector(".leave-main")!;
    expect(txt(main).trim()).toBe("Run");
    expect(main.textContent).not.toContain("Leave in");
    expect((r.querySelector(".leave-num") as HTMLElement).style.color).toMatch(/#d7263d|rgb\(215, 38, 61\)/i);
  });

  it("from your location when walk source is location", () => {
    expect(txt(draw(details({ walk_source: "location" })))).toContain("from your location");
    expect(txt(draw(details()))).not.toContain("from your location");
  });

  it("scheduled option has no live dot", () => {
    const el = draw(details({ options: [option(at(15), at(45), false)] }));
    expect(el.querySelector(".live-dot")).toBeNull();
    expect(el.querySelector(".scheduled")!.textContent).toBe("scheduled");
  });

  it("inactive shows next active", () => {
    const el = draw(details({ active: false, status: "inactive", next_active: at(60 * 24) }));
    expect(txt(el)).toContain("Next: tomorrow 08:00");
    expect(el.querySelector(".leave-main")).toBeNull();
    expect(txt(draw(details({ active: false, next_active: null })))).toContain("No upcoming window");
  });

  it("no options shows no services", () => {
    const el = draw(details({ options: [] }));
    expect(txt(el)).toContain("On time");
    expect(txt(el)).toContain("No services found");
  });

  it("counted alert shows impact", () => {
    const alerts = [
      { id: "1", title: "Ignored", url: "", priority: "low", counts: false },
      { id: "2", title: "Signal failure", url: "", priority: "high", counts: true },
    ];
    const el = draw(details({ alerts, impact_minutes: 7 }));
    expect(txt(el)).toContain("Signal failure");
    expect(txt(el)).toContain("+7 min");
    expect(txt(el)).not.toContain("Ignored");
    expect(txt(draw(details({ alerts: [alerts[0]] })))).not.toContain("Ignored");
    // no delay: title only, no "+0 min"
    const zero = draw(details({ alerts, impact_minutes: 0 }));
    expect(txt(zero)).toContain("Signal failure");
    expect(txt(zero)).not.toContain("+0");
  });

  it("same minute count in header and fallback row", () => {
    // leave_by 10 min out, walk 5 -> first fallback departs at +15 (+30s)
    const d = details({
      options: [option(at(15), at(45)), option(at(15, 30), at(50)), option(at(25), at(60), false)],
    });
    const el = draw(d);
    expect(el.querySelector(".leave-main")!.textContent).toContain("Leave in 10 min");
    const rows = el.querySelectorAll(".option-row");
    expect(rows).toHaveLength(2);
    expect(txt(rows[0])).toContain("dep 08:15");
    expect(txt(rows[0])).toContain("15 min");
    expect(txt(rows[1])).toContain("dep 08:25");
    expect(txt(rows[1])).toContain("25 min");
    expect(rows[1].querySelector(".scheduled")).not.toBeNull();
  });

  it("null leave_by skips main line and never throws", () => {
    const el = draw(details({ leave_by: null }));
    expect(el.querySelector(".leave-main")).toBeNull();
    expect(txt(el)).toContain("dep 08:15");
    expect(() => draw({ type: "journey", active: true })).not.toThrow();
  });

  it("cancelled fallback row shows Cancelled without dot or minutes", () => {
    const c = option(at(25), at(60), true, [leg({ is_cancelled: true })]);
    const el = draw(details({ options: [option(at(15), at(45)), c] }));
    const row = el.querySelector(".option-row")!;
    expect(txt(row)).toContain("Cancelled");
    expect(row.querySelector(".live-dot")).toBeNull();
    expect(row.querySelector(".scheduled")).toBeNull();
    expect(txt(row)).not.toContain("min");
    expect(el.querySelector(".leave-main")).not.toBeNull();
  });

  it("cancelled first option suppresses main line", () => {
    const c = option(at(15), at(45), true, [leg({ is_cancelled: true })]);
    const el = draw(details({ options: [c, option(at(25), at(60))] }));
    expect(el.querySelector(".leave-main")).toBeNull();
    expect(txt(el.querySelector(".option-main")!)).toContain("Cancelled");
    expect(el.querySelector(".option-main .struck")).not.toBeNull();
    expect(el.querySelectorAll(".option-row")).toHaveLength(1);
  });

  it("cancelled leg badge is struck", () => {
    const el = draw(details({ options: [option(at(15), at(45), true, [leg({ is_cancelled: true })])] }));
    expect(el.querySelector(".badge.struck")).not.toBeNull();
    expect(draw(details()).querySelector(".badge.struck")).toBeNull();
  });

  it("boundaries 3 min, 1 min, 59 s", () => {
    const three = draw(details({ leave_by: at(3) }));
    expect(three.querySelector(".leave-main")!.textContent).toContain("Leave in 3 min");
    expect((three.querySelector(".leave-num") as HTMLElement).style.color).toBe("");
    const one = draw(details({ leave_by: at(1) }));
    expect(one.querySelector(".leave-main")!.textContent).toContain("Leave in 1 min");
    expect((one.querySelector(".leave-num") as HTMLElement).style.color).toMatch(/#e8731b|rgb\(232, 115, 27\)/i);
    expect(txt(draw(details({ leave_by: at(0, 59) })).querySelector(".leave-main")!).trim()).toBe("Run");
  });

  it("filters null options", () => {
    const el = draw(details({ options: [null, option(at(15), at(45))] }));
    expect(txt(el)).toContain("dep 08:15");
  });

  it("departure mark follows the first transit leg, not any live leg", () => {
    const legs = [
      leg({ mode: "walk", line: null, is_realtime: true }),
      leg({ is_realtime: false }),
      leg({ mode: "bus", line: "333", is_realtime: true }),
    ];
    // option.is_realtime is true because a later leg is live
    const mixed = option(at(15), at(45), true, legs);
    const el = draw(details({ options: [mixed, mixed] }));
    expect(el.querySelector(".live-dot")).toBeNull();
    expect(el.querySelector(".option-main .scheduled")!.textContent).toBe("scheduled");
    expect(el.querySelector(".option-row .scheduled")!.textContent).toBe("scheduled");
  });

  it("optionDepartsLive reads the first non-walk leg", () => {
    expect(optionDepartsLive(option(at(1), at(2), true, [leg({ is_realtime: false }), leg()]))).toBe(false);
    expect(optionDepartsLive(option(at(1), at(2), false, [leg({ mode: "walk", is_realtime: false }), leg()]))).toBe(true);
    expect(optionDepartsLive(option(at(1), at(2), true, [leg({ mode: "walk" })]))).toBe(false);
    expect(optionDepartsLive({ departure: null, arrival: null, is_realtime: true, legs: null } as any)).toBe(false);
    expect(optionDepartsLive(null)).toBe(false);
  });

  it("a cancelled walk leg does not cancel the option", () => {
    const o = option(at(15), at(45), true, [leg({ mode: "walk", line: null, is_cancelled: true }), leg()]);
    expect(isOptionCancelled(o as any)).toBe(false);
    expect(isOptionCancelled(option(at(15), at(45), true, [leg({ is_cancelled: true })]) as any)).toBe(true);
  });
});
