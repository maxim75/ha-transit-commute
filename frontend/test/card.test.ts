import { describe, expect, it } from "vitest";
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
