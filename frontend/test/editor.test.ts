import { describe, expect, it, vi } from "vitest";
import "../src/card";
import { TransitCommuteCard } from "../src/card";
import "../src/editor";

const last = (a: any[]): any => a[a.length - 1];
const ITEMS = [
  { subentry_id: "j1", type: "journey", title: "Home to Work", direction: "outbound", pair_id: "p" },
  { subentry_id: "j2", type: "journey", title: "Work to Home", direction: "return", pair_id: "p" },
  { subentry_id: "j3", type: "journey", title: "Solo", direction: null, pair_id: null },
  { subentry_id: "b1", type: "board", title: "Central board", direction: null, pair_id: null },
];

const hassWith = (callWS: any) => ({
  callWS,
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { time_zone: "Australia/Sydney" },
});

async function mk(config: any, callWS: any = vi.fn().mockResolvedValue({ items: ITEMS })) {
  const el = document.createElement("transit-commute-card-editor") as any;
  el.setConfig(config);
  const events: any[] = [];
  el.addEventListener("config-changed", (e: any) => events.push(e));
  el.hass = hassWith(callWS);
  document.body.appendChild(el);
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
  return { el, events, callWS };
}
const sel = (el: any, name: string) =>
  el.shadowRoot.querySelector(`[data-field="${name}"]`) as HTMLSelectElement | HTMLInputElement | null;
const change = async (el: any, name: string, value: string) => {
  const s = sel(el, name)!;
  s.value = value;
  s.dispatchEvent(new Event("change"));
  await el.updateComplete;
};

describe("editor", () => {
  it("lists journeys and boards from websocket", async () => {
    const { el } = await mk({ layout: "leave_by", journeys: ["j1"] });
    const opts = (name: string) =>
      [...sel(el, name)!.querySelectorAll("option")].map((o) => [o.value, o.textContent!.trim()]);
    expect(opts("journey")).toEqual([
      ["j1", "Home to Work"], ["j2", "Work to Home"], ["j3", "Solo"],
    ]);
    expect(opts("return")).toEqual([
      ["", "None"], ["j2", "Work to Home"], ["j3", "Solo"],
    ]);
    await el.setConfig({ layout: "board", board: "b1" });
    await el.updateComplete;
    expect(sel(el, "board")!.querySelectorAll("option")).toHaveLength(1);
  });

  it("choosing a journey sets its pair as return", async () => {
    const { el, events } = await mk({ layout: "leave_by", journeys: ["j3"] });
    await change(el, "journey", "j1");
    expect(last(events).detail.config.journeys).toEqual(["j1", "j2"]);
    expect((sel(el, "return") as HTMLSelectElement).value).toBe("j2");
    await change(el, "journey", "j3");
    expect(last(events).detail.config.journeys).toEqual(["j3"]);
  });

  it("board controls only for board layout", async () => {
    const { el } = await mk({ layout: "leave_by", journeys: ["j1"] });
    expect(sel(el, "board")).toBeNull();
    expect(sel(el, "max_departures")).toBeNull();
    expect(sel(el, "journey")).not.toBeNull();
    el.setConfig({ layout: "board", board: "b1" });
    await el.updateComplete;
    expect(sel(el, "board")).not.toBeNull();
    expect(sel(el, "max_departures")).not.toBeNull();
    expect(sel(el, "journey")).toBeNull();
  });

  it("emits config-changed with journeys array", async () => {
    const { el, events } = await mk({ type: "custom:transit-commute-card", layout: "leave_by", journeys: ["j1", "j2"] });
    await change(el, "return", "");
    let c = last(events).detail.config;
    expect(c).toEqual({ type: "custom:transit-commute-card", layout: "leave_by", journeys: ["j1"] });
    expect(last(events).bubbles).toBe(true);
    expect(last(events).composed).toBe(true);
    await change(el, "layout", "board");
    c = last(events).detail.config;
    expect(c.layout).toBe("board");
    expect(c.journeys).toBeUndefined();
    expect(c.board).toBe("b1");
    expect(c.max_departures).toBe(8);
    await change(el, "max_departures", "5");
    expect(last(events).detail.config.max_departures).toBe(5);
    await change(el, "layout", "map");
    c = last(events).detail.config;
    expect(c.board).toBeUndefined();
    expect(c.max_departures).toBeUndefined();
    expect(c.journeys).toEqual(["j1", "j2"]); // re-derived: first journey + its pair
  });

  it("fetches the list once and handles empty and error", async () => {
    const { el, callWS } = await mk({ layout: "leave_by", journeys: [] });
    el.hass = hassWith(callWS);
    await el.updateComplete;
    expect(callWS).toHaveBeenCalledTimes(1);
    const empty = await mk({ layout: "leave_by", journeys: [] }, vi.fn().mockResolvedValue({ items: [] }));
    expect(empty.el.shadowRoot.textContent).toContain(
      "Add a journey or stop board in Settings → Devices & services → Transit Commute first.",
    );
    const bad = await mk({ layout: "leave_by", journeys: [] }, vi.fn().mockRejectedValue(new Error("boom")));
    expect(bad.el.shadowRoot.textContent).toContain("Add a journey or stop board");
    expect(bad.el.shadowRoot.textContent).toContain("boom");
  });
});

describe("editor states", () => {
  const selected = (el: any, n: string) => {
    const s = sel(el, n) as HTMLSelectElement;
    return s.selectedOptions[0]?.textContent?.trim();
  };

  it("does not flash the empty message while loading", async () => {
    const el = document.createElement("transit-commute-card-editor") as any;
    el.setConfig({ layout: "leave_by", journeys: [] });
    el.hass = hassWith(vi.fn().mockReturnValue(new Promise(() => {})));
    document.body.appendChild(el);
    await el.updateComplete;
    expect(el.shadowRoot.textContent).not.toContain("Add a journey");
    expect(el.shadowRoot.textContent).toContain("Loading…");
  });

  it("shows placeholder for a stale journey and then emits a real choice", async () => {
    const { el, events } = await mk({ layout: "leave_by", journeys: ["gone"] });
    expect(selected(el, "journey")).toBe("Select…");
    expect(events).toHaveLength(0);
    await change(el, "journey", "j3");
    expect(last(events).detail.config.journeys).toEqual(["j3"]);
  });

  it("shows placeholder, not the first journey, when none is chosen", async () => {
    const { el, events } = await mk({ layout: "leave_by", journeys: [] });
    expect(selected(el, "journey")).toBe("Select…");
    expect(selected(el, "return")).toBe("None");
    expect(events).toHaveLength(0);
    const { el: none } = await mk({ layout: "leave_by" });
    expect(selected(none, "journey")).toBe("Select…");
  });

  it("shows stale board placeholder", async () => {
    const { el } = await mk({ layout: "board", board: "gone" });
    expect(selected(el, "board")).toBe("Select…");
  });

  it("shows existing pair selected and emits nothing on open", async () => {
    const { el, events } = await mk({ layout: "leave_by", journeys: ["j1", "j2"] });
    expect(selected(el, "journey")).toBe("Home to Work");
    expect(selected(el, "return")).toBe("Work to Home");
    expect(events).toHaveLength(0);
    await change(el, "journey", "j3");
    expect(last(events).detail.config.journeys).toEqual(["j3"]);
    await change(el, "journey", "j1");
    expect(last(events).detail.config.journeys).toEqual(["j1", "j2"]);
  });

  it("stale return shows placeholder, none shows None", async () => {
    const a = await mk({ layout: "leave_by", journeys: ["j1", "gone"] });
    expect(selected(a.el, "return")).toBe("Select…");
    const b = await mk({ layout: "leave_by", journeys: ["j1"] });
    expect(selected(b.el, "return")).toBe("None");
  });
});

describe("stub config", () => {
  const stub = (items: any[]) =>
    TransitCommuteCard.getStubConfig(hassWith(vi.fn().mockResolvedValue({ items })) as any);

  it("stub config uses first journey and its pair", async () => {
    expect(await stub(ITEMS)).toEqual({ layout: "leave_by", journeys: ["j1", "j2"] });
    expect(await stub([ITEMS[2], ITEMS[3]])).toEqual({ layout: "leave_by", journeys: ["j3"] });
    expect(await stub([ITEMS[3]])).toEqual({ layout: "board", board: "b1" });
  });
});
