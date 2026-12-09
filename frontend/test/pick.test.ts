import { describe, expect, it } from "vitest";
import { pickJourney } from "../src/pick";
import type { JourneyDetails } from "../src/types";

const j = (name: string, active: boolean, next_active: string | null) =>
  ({ name, active, next_active }) as JourneyDetails;

describe("pickJourney", () => {
  it("active wins", () => {
    expect(pickJourney([j("a", false, "2026-12-10T01:00:00Z"), j("b", true, null)])?.name).toBe("b");
  });
  it("none active picks earliest next_active, nulls last", () => {
    expect(
      pickJourney([j("a", false, null), j("b", false, "2026-12-10T05:00:00Z"), j("c", false, "2026-12-10T01:00:00Z")])?.name,
    ).toBe("c");
    expect(pickJourney([j("a", false, null), j("b", false, "2026-12-10T05:00:00Z")])?.name).toBe("b");
  });
  it("empty gives null", () => {
    expect(pickJourney([])).toBeNull();
  });
});
