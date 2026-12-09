import { describe, expect, it } from "vitest";
import { COLORS, lineBadge, modeColor, occupancyWord, statusChip } from "../src/labels";

describe("labels", () => {
  it("status table", () => {
    expect(statusChip("on_time", null)).toEqual({ label: "On time", color: COLORS.teal });
    expect(statusChip("late", 4)).toEqual({ label: "Late +4 min", color: COLORS.red });
    expect(statusChip("cancelled", null)).toEqual({ label: "Cancelled", color: COLORS.red });
    expect(statusChip("disrupted", null)).toEqual({ label: "Disrupted", color: COLORS.orange });
    expect(statusChip("scheduled_only", null)).toEqual({ label: "Scheduled", color: COLORS.grey });
    expect(statusChip("no_service", null)).toEqual({ label: "No service", color: COLORS.grey });
    expect(statusChip("inactive", null)).toEqual({ label: "Inactive", color: COLORS.grey });
    expect(statusChip("weird", null).color).toBe(COLORS.grey);
  });

  it("occupancy table", () => {
    expect(occupancyWord("MANY_SEATS")).toBe("Many seats");
    expect(occupancyWord("FEW_SEATS")).toBe("Few seats");
    expect(occupancyWord("STANDING_ONLY")).toBe("Standing only");
    expect(occupancyWord("FULL")).toBe("Full");
    expect(occupancyWord("UNKNOWN")).toBeNull();
    expect(occupancyWord(null)).toBeNull();
  });

  it("mode palette", () => {
    expect(modeColor("train")).toBe("#e8731b");
    expect(modeColor("school_bus")).toBe("#6b4fa0");
    expect(modeColor("walk")).toBe("#5f6b7a");
    expect(modeColor("zeppelin")).toBe("#5f6b7a");
  });

  it("lineBadge", () => {
    expect(lineBadge("T4 Eastern Suburbs & Illawarra Line")).toBe("T4");
    expect(lineBadge(null)).toBeNull();
    expect(lineBadge("  ")).toBeNull();
  });
});
