import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "lit";
import { renderMap } from "../src/layouts/map";
import "../src/card";
import type { TransitCommuteCard } from "../src/card";

const hass: any = {
  callWS: async () => ({}),
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { time_zone: "UTC" },
};
const now = new Date("2026-12-09T08:00:00Z");
const at = (min: number) => new Date(now.getTime() + min * 60000).toISOString();
const ago = (sec: number) => new Date(now.getTime() - sec * 1000).toISOString();

const points: [number, number][] = [
  [-33.9, 151.1],
  [-33.88, 151.15],
  [-33.86, 151.2],
  [-33.85, 151.25],
  [-33.84, 151.3],
];
const geometry = (over: Record<string, unknown> = {}) => ({
  approximate: false,
  points,
  stops: [
    { id: "s0", name: "Start St", latitude: -33.9, longitude: 151.1 },
    { id: "s1", name: "Origin Rd", latitude: -33.86, longitude: 151.2 },
    { id: "s2", name: "End Ave", latitude: -33.84, longitude: 151.3 },
  ],
  origin_index: 1,
  ...over,
});
const vehicle = (over: Record<string, unknown> = {}) => ({
  latitude: -33.88, longitude: 151.15, bearing: 90, updated: ago(20), ...over,
});
const tracking = (over: Record<string, unknown> = {}) => ({
  trip_id: "t1", line: "333", mode: "bus", departure: at(6), arrival: at(30),
  vehicle: vehicle(), others: [], stops_away: 3, approaching: true, boarded: false, ...over,
});
const details = (over: Record<string, unknown> = {}): any => ({
  type: "journey", name: "Home to Work", direction: null, pair_id: null, active: true,
  next_active: null, status: "on_time", leave_by: at(2), walk_minutes: 4, walk_source: null,
  delay_minutes: null, connection_risk: false, impact_minutes: null, min_transfer_minutes: 3,
  options: [{ departure: at(6), arrival: at(30), is_realtime: true, legs: [] }],
  alerts: [], updated: now.toISOString(), capabilities: ["vehicle_positions"],
  geometry: geometry(), tracking: tracking(), ...over,
});
const draw = (d: any) => {
  const el = document.createElement("div");
  render(renderMap(d, now, hass), el);
  return el;
};
const txt = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");

describe("map layout", () => {
  it("answer line with stops away", () => {
    const el = draw(details());
    expect(txt(el.querySelector(".answer")!)).toContain("6 min · 3 stops away");
    const el2 = draw(details({ tracking: tracking({ stops_away: null }) }));
    expect(txt(el2.querySelector(".answer")!).trim()).toBe("6 min");
    expect(el.querySelector("svg.route")!.getAttribute("viewBox")).toMatch(/^0 0 320 \d+$/);
  });

  it("shows the bus's departure delay", () => {
    const leg = (planned: number, est: number | null, trip = "t1") => ({
      mode: "bus", line: "992", realtime_trip_id: trip, is_realtime: true, is_cancelled: false,
      departure_planned: at(planned), departure_estimated: est === null ? null : at(est),
    });
    const opt = (l: any) => ({ departure: at(6), arrival: at(30), is_realtime: true, legs: [l] });
    const late = draw(details({ options: [opt(leg(2, 6))] }));
    expect(txt(late.querySelector(".answer")!)).toContain("6 min · 3 stops away · 4 min late");
    expect(late.querySelector(".late")!.getAttribute("style")).toContain("#d7263d");
    // the tracked trip's option wins over the first one
    const tracked = draw(details({ options: [opt(leg(6, 6, "t0")), opt(leg(3, 6))] }));
    expect(txt(tracked.querySelector(".answer")!)).toContain("3 min late");
    // on time, early or unknown: nothing
    for (const l of [leg(6, 6), leg(6, 5), leg(6, null)]) {
      expect(draw(details({ options: [opt(l)] })).querySelector(".late")).toBeNull();
    }
  });

  it("boarded shows arrive", () => {
    const el = draw(details({ tracking: tracking({ boarded: true }) }));
    expect(txt(el.querySelector(".answer")!)).toContain("On board · arrive 08:30");
    expect(txt(el.querySelector(".answer")!)).not.toContain("stops away");
  });

  it("approach segment orange", () => {
    const el = draw(details());
    const approach = el.querySelector("polyline.approach")!;
    expect(approach.getAttribute("stroke")).toBe("#e8731b");
    expect(approach.getAttribute("stroke-width")).toBe("4");
    const rest = el.querySelector("polyline.rest")!;
    expect(rest.getAttribute("stroke")).toBe("var(--tc-ink, #1b2a4a)");
    expect(rest.getAttribute("stroke-width")).toBe("2");
    expect(el.querySelector("polyline.travelled")!.getAttribute("opacity")).toBe("0.3");
    const origin = el.querySelector("rect.origin-stop")!;
    expect(origin.getAttribute("width")).toBe("7");
    expect(origin.getAttribute("fill")).toBe("#e8731b");
    expect(el.querySelectorAll("circle.stop").length).toBe(2);
    expect(el.querySelector("circle.stop")!.getAttribute("r")).toBe("2.5");
    const bus = el.querySelector("circle.bus")!;
    expect(bus.getAttribute("r")).toBe("5");
    expect(bus.getAttribute("fill")).toBe("#d7263d");
    expect(el.querySelector(".bus-arrow")!.getAttribute("transform")).toMatch(/^rotate\(90 /);
    expect(txt(el.querySelector(".gps-chip")!)).toContain("GPS 20 s ago");
    const labels = txt(el.querySelector("svg.route")!);
    expect(labels).toContain("Start St");
    expect(labels).toContain("Origin Rd");
    expect(labels).toContain("End Ave");
    // no approach when the vehicle is past the origin
    const past = draw(details({ tracking: tracking({ vehicle: vehicle({ latitude: -33.85, longitude: 151.25 }) }) }));
    expect(past.querySelector("polyline.approach")).toBeNull();
  });

  it("marks only the trip ends and origin, not intermediate stops", () => {
    const el = draw(details({
      geometry: geometry({
        stops: [
          { id: "s0", name: "Start St", latitude: -33.9, longitude: 151.1 },
          { id: "m1", name: "Mid A", latitude: -33.88, longitude: 151.15 },
          { id: "s1", name: "Origin Rd", latitude: -33.86, longitude: 151.2 },
          { id: "m2", name: "Mid B", latitude: -33.85, longitude: 151.25 },
          { id: "s2", name: "End Ave", latitude: -33.84, longitude: 151.3 },
        ],
        origin_index: 2,
      }),
    }));
    expect(el.querySelectorAll("circle.stop").length).toBe(2);
    expect(el.querySelectorAll("rect.origin-stop").length).toBe(1);
  });

  it("loop route labels a shared start and end stop once", () => {
    const el = draw(details({
      geometry: geometry({
        stops: [
          { id: "s0", name: "Station St", latitude: -33.9, longitude: 151.1 },
          { id: "s1", name: "Origin Rd", latitude: -33.86, longitude: 151.2 },
          { id: "s2", name: "Station St", latitude: -33.9001, longitude: 151.1002 },
        ],
      }),
    }));
    const names = Array.from(el.querySelectorAll("text.stop-label")).map((t) => t.textContent);
    expect(names).toEqual(["Origin Rd", "Station St"]);
  });

  it("degrades with null bearing, stale gps and no geometry", () => {
    const noArrow = draw(details({ tracking: tracking({ vehicle: vehicle({ bearing: null }) }) }));
    expect(noArrow.querySelector(".bus")).not.toBeNull();
    expect(noArrow.querySelector(".bus-arrow")).toBeNull();

    const grey = draw(details({ tracking: tracking({ vehicle: vehicle({ updated: ago(90) }) }) }));
    const chip = grey.querySelector(".gps-chip") as HTMLElement;
    expect(txt(chip)).toContain("GPS 1 min ago");
    expect(chip.getAttribute("style")).toContain("#8a94a6");
    expect(grey.querySelector(".bus.hollow")).toBeNull();

    const stale = draw(details({ tracking: tracking({ vehicle: vehicle({ updated: ago(200) }) }) }));
    const hollow = stale.querySelector(".bus.hollow")!;
    expect(hollow).not.toBeNull();
    expect(hollow.getAttribute("fill")).toBe("none");
    expect(hollow.getAttribute("stroke")).toBe("#d7263d");
    expect(txt(stale.querySelector(".gps-chip")!)).toContain("last seen 07:56");

    const noGeo = draw(details({ geometry: null }));
    expect(txt(noGeo)).toContain("Route not available yet");
    expect(noGeo.querySelector("svg.route")).toBeNull();
    expect(txt(noGeo.querySelector(".answer")!)).toContain("6 min · 3 stops away");

    const noTracking = draw(details({ tracking: null }));
    expect(noTracking.querySelector("svg.route")).not.toBeNull();
    expect(noTracking.querySelector(".bus")).toBeNull();
    expect(txt(noTracking)).not.toContain("Live position shows");
    expect(txt(noTracking.querySelector(".answer")!).trim()).toBe("6 min");

    const noVehicle = draw(details({ tracking: tracking({ vehicle: null }) }));
    expect(noVehicle.querySelector(".bus")).toBeNull();
    expect(txt(noVehicle)).not.toContain("Live position shows");
    expect(txt(noVehicle.querySelector(".answer")!)).toContain("6 min · 3 stops away");

    const inactive = draw(details({ active: false, next_active: null }));
    expect(txt(inactive)).toContain("No upcoming window");
    expect(inactive.querySelector("svg.route")).toBeNull();

    const bare = draw(details({ tracking: null, options: [], geometry: null }));
    expect(txt(bare)).toContain("No services found");

    const junk = draw(details({ geometry: { approximate: false, points: null, stops: null, origin_index: 9 } }));
    expect(txt(junk)).toContain("Route not available yet");
  });

  it("gps boundaries at exactly 60 s and 180 s", () => {
    const at60 = draw(details({ tracking: tracking({ vehicle: vehicle({ updated: ago(60) }) }) }));
    const c60 = at60.querySelector(".gps-chip")!;
    expect(txt(c60)).toContain("GPS 1 min ago");
    expect(c60.getAttribute("style")).toContain("#8a94a6");
    expect(at60.querySelector(".bus.hollow")).toBeNull();
    const at59 = draw(details({ tracking: tracking({ vehicle: vehicle({ updated: ago(59) }) }) }));
    expect(txt(at59.querySelector(".gps-chip")!)).toContain("GPS 59 s ago");
    const at180 = draw(details({ tracking: tracking({ vehicle: vehicle({ updated: ago(180) }) }) }));
    expect(at180.querySelector(".bus.hollow")).not.toBeNull();
    expect(txt(at180.querySelector(".gps-chip")!)).toContain("last seen 07:57");
    const at179 = draw(details({ tracking: tracking({ vehicle: vehicle({ updated: ago(179) }) }) }));
    expect(at179.querySelector(".bus.hollow")).toBeNull();
    expect(txt(at179.querySelector(".gps-chip")!)).toContain("GPS 2 min ago");
  });

  it("invalid gps time is treated as missing", () => {
    for (const updated of ["not a time", null]) {
      const el = draw(details({ tracking: tracking({ vehicle: vehicle({ updated }) }) }));
      expect(el.querySelector(".gps-chip")).toBeNull();
      const bus = el.querySelector("circle.bus")!;
      expect(bus.classList.contains("hollow")).toBe(false);
      expect(bus.getAttribute("fill")).toBe("#d7263d");
      expect(txt(el)).not.toContain("NaN");
    }
  });

  it("vehicles outside the route box stay inside the viewBox", () => {
    const el = draw(details({
      tracking: tracking({
        vehicle: vehicle({ latitude: -34.2, longitude: 150.8 }),
        others: [vehicle({ latitude: -33.5, longitude: 151.6 })],
      }),
    }));
    const h = parseFloat(el.querySelector("svg.route")!.getAttribute("viewBox")!.split(" ")[3]);
    for (const c of Array.from(el.querySelectorAll("circle.bus, circle.other-bus"))) {
      const x = parseFloat(c.getAttribute("cx")!);
      const y = parseFloat(c.getAttribute("cy")!);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(320);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(h);
    }
  });

  it("no vehicle capability hides map", () => {
    const el = draw(details({ capabilities: [] }));
    expect(el.querySelector("svg.route")).toBeNull();
    expect(txt(el)).toContain("Live position unavailable");
    expect(txt(el.querySelector(".answer")!)).toContain("6 min");
  });

  it("approximate is dashed and labelled", () => {
    const el = draw(details({ geometry: geometry({ approximate: true }) }));
    for (const p of Array.from(el.querySelectorAll("polyline"))) {
      expect(p.getAttribute("stroke-dasharray")).toBeTruthy();
    }
    expect(txt(el.querySelector(".approx-label")!)).toContain("approximate");
    const solid = draw(details());
    expect(solid.querySelector(".approx-label")).toBeNull();
    expect(solid.querySelector("polyline.rest")!.getAttribute("stroke-dasharray")).toBeNull();
  });

  it("departed buses ringed, coming ones dotted, opposite way hidden", () => {
    // route runs east; origin is vertex 2 (-33.86, 151.2)
    const el = draw(details({
      tracking: tracking({
        vehicle: null,
        others: [
          vehicle({ latitude: -33.88, longitude: 151.15, bearing: 70 }), // before origin, eastbound
          vehicle({ latitude: -33.845, longitude: 151.28, bearing: 80 }), // past origin, eastbound
          vehicle({ latitude: -33.85, longitude: 151.25, bearing: 260 }), // westbound
          vehicle({ latitude: -33.85, longitude: 151.25, bearing: null }), // past origin, no bearing
        ],
      }),
    }));
    expect(el.querySelectorAll("circle.other-bus").length).toBe(3);
    const departed = el.querySelectorAll("circle.other-bus.departed");
    expect(departed.length).toBe(2);
    expect(departed[0].getAttribute("fill")).toBe("var(--card-background-color, #fff)");
    expect(departed[0].getAttribute("stroke")).toBe("#8a94a6");
    expect(el.querySelectorAll("circle.other-bus:not(.departed)").length).toBe(1);
  });

  it("others drawn muted", () => {
    const el = draw(details({
      tracking: tracking({ others: [vehicle({ latitude: -33.85, longitude: 151.25 }), vehicle({ latitude: -33.9, longitude: 151.1 })] }),
    }));
    const others = el.querySelectorAll("circle.other-bus");
    expect(others.length).toBe(2);
    expect(others[1].getAttribute("r")).toBe("3.5");
    expect(others[1].getAttribute("fill")).toBe("#8a94a6");
  });
});

describe("map answer with cancellations", () => {
  const legs = (cancelled: boolean) => [
    { mode: "bus", line: "333", is_realtime: true, is_cancelled: cancelled },
  ];
  const opt = (min: number, cancelled: boolean) => ({
    departure: at(min), arrival: at(min + 20), is_realtime: true, legs: legs(cancelled),
  });

  it("first option cancelled and no tracking shows Cancelled in red", () => {
    const el = draw(details({ tracking: null, options: [opt(6, true), opt(12, false)] }));
    const answer = el.querySelector(".answer") as HTMLElement;
    expect(txt(answer).trim()).toBe("Cancelled");
    expect(answer.getAttribute("style")).toContain("#d7263d");
    expect(txt(answer)).not.toContain("min");
  });

  it("skips cancelled options when counting down without tracking", () => {
    const noDep = { departure: null, arrival: null, is_realtime: false, legs: legs(false) };
    const el = draw(details({ tracking: null, options: [noDep, opt(6, true), opt(12, false)] }));
    expect(txt(el.querySelector(".answer")!).trim()).toBe("12 min");
  });

  it("all options cancelled and no tracking never counts down", () => {
    const el = draw(details({ tracking: null, options: [opt(6, true)] }));
    expect(txt(el.querySelector(".answer")!).trim()).toBe("Cancelled");
  });

  it("tracking wins over a cancelled first option", () => {
    const el = draw(details({ options: [opt(4, true)] }));
    expect(txt(el.querySelector(".answer")!)).toContain("6 min · 3 stops away");
  });
});

describe("map card", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });
  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  const mount = async (layout: "map" | "journey") => {
    const el = document.createElement("transit-commute-card") as TransitCommuteCard;
    el.setConfig({ layout, journeys: ["a"] });
    el.hass = { ...hass, callWS: vi.fn().mockResolvedValue(details()) };
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(0);
    await el.updateComplete;
    return el;
  };

  it("tap toggles journey view", async () => {
    const el = await mount("map");
    const root = el.shadowRoot!;
    expect(root.querySelector("svg.route")).not.toBeNull();
    // content stays normal content for screen readers
    expect(root.querySelector('[role="button"]')).toBeNull();
    const tap = root.querySelector(".map-tap") as HTMLElement;
    expect(tap.hasAttribute("aria-label")).toBe(false);
    expect(tap.hasAttribute("tabindex")).toBe(false);
    expect(root.querySelector(".answer")!.closest('[role="button"]')).toBeNull();
    // body click toggles
    (root.querySelector(".answer") as HTMLElement).click();
    await el.updateComplete;
    expect(root.querySelector("svg.route")).toBeNull();
    expect(root.querySelector(".strip")).not.toBeNull();
    expect(root.textContent).not.toContain("Transport for NSW");
    (root.querySelector(".journey-tap") as HTMLElement).click();
    await el.updateComplete;
    expect(root.querySelector("svg.route")).not.toBeNull();
  });

  it("toggle button switches views", async () => {
    const el = await mount("map");
    const root = el.shadowRoot!;
    const btn = () => root.querySelector("button.view-toggle") as HTMLButtonElement;
    expect(btn().tagName).toBe("BUTTON");
    expect(btn().textContent!.trim()).toBe("Show journey details");
    btn().click();
    await el.updateComplete;
    expect(root.querySelector(".strip")).not.toBeNull();
    expect(root.querySelector("svg.route")).toBeNull();
    expect(btn().textContent!.trim()).toBe("Show live map");
    btn().click();
    await el.updateComplete;
    expect(root.querySelector("svg.route")).not.toBeNull();
  });

  it("map toggle sits on the answer line and toggles once", async () => {
    const el = await mount("map");
    const root = el.shadowRoot!;
    const btn = root.querySelector(".answer-row button.view-toggle") as HTMLButtonElement;
    expect(btn).not.toBeNull();
    btn.click();
    await el.updateComplete;
    expect(root.querySelector("svg.route")).toBeNull();
  });

  it("map height follows the route shape", () => {
    const h = (pts: [number, number][]) => {
      const el = draw(details({ geometry: geometry({ points: pts }), tracking: tracking({ vehicle: null }) }));
      return parseFloat(el.querySelector("svg.route")!.getAttribute("viewBox")!.split(" ")[3]);
    };
    expect(h([[-33.9, 151.0], [-33.9, 151.5]])).toBe(160); // wide: minimum
    expect(h([[-34.0, 151.0], [-33.5, 151.01]])).toBe(320); // tall: capped at square
  });

  it("journey layout is not tappable", async () => {
    const el = await mount("journey");
    expect(el.shadowRoot!.querySelector(".journey-tap")).toBeNull();
    expect(el.shadowRoot!.querySelector(".map-tap")).toBeNull();
    expect(el.shadowRoot!.querySelector("button.view-toggle")).toBeNull();
  });
});
