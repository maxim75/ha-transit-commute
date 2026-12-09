import { describe, expect, it } from "vitest";
import { makeProjector, nearestIndex, projectLine, splitRoute } from "../src/geometry";

const line: [number, number][] = [
  [-33.9, 151.1],
  [-33.88, 151.15],
  [-33.86, 151.2],
  [-33.85, 151.25],
  [-33.84, 151.3],
];

describe("geometry", () => {
  it("projects into box preserving aspect", () => {
    const out = projectLine(line, 320, 180, 10);
    for (const [x, y] of out) {
      expect(x).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(x).toBeLessThanOrEqual(310 + 1e-9);
      expect(y).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(y).toBeLessThanOrEqual(170 + 1e-9);
    }
    // west to east goes left to right, north is up
    expect(out[0][0]).toBeLessThan(out[4][0]);
    expect(out[0][1]).toBeGreaterThan(out[4][1]);
    // aspect preserved: dx/dy ratio matches lon*cos(meanLat) / lat
    const meanLat = line.reduce((a, p) => a + p[0], 0) / line.length;
    const k = Math.cos((meanLat * Math.PI) / 180);
    const want = ((151.3 - 151.1) * k) / (-33.84 - -33.9);
    const got = (out[4][0] - out[0][0]) / (out[0][1] - out[4][1]);
    expect(got).toBeCloseTo(want, 6);
    // wider axis fills the box, shorter axis centred
    expect(out[0][0]).toBeCloseTo(10, 6);
    expect(out[4][0]).toBeCloseTo(310, 6);
    expect((out[0][1] + out[4][1]) / 2).toBeCloseTo(90, 6);
    // degenerate input maps to centre, never NaN
    expect(projectLine([[-33.9, 151.1]], 320, 180, 10)).toEqual([[160, 90]]);
    expect(projectLine([[-33.9, 151.1], [-33.9, 151.1]], 320, 180, 10)).toEqual([[160, 90], [160, 90]]);
    const p = makeProjector(line, 320, 180, 10);
    expect(p(-33.9, 151.1)).toEqual(out[0]);
  });

  it("nearest index", () => {
    expect(nearestIndex(line, [-33.861, 151.199])).toBe(2);
    expect(nearestIndex(line, [-34, 151])).toBe(0);
    expect(nearestIndex(line, [-33.8, 151.4])).toBe(4);
  });

  it("split before origin", () => {
    expect(splitRoute(line, 1, 3)).toEqual({ travelled: [0, 1], approach: [1, 3], rest: [3, 4] });
  });

  it("split after origin", () => {
    expect(splitRoute(line, 3, 1)).toEqual({ travelled: [0, 3], approach: null, rest: [3, 4] });
    expect(splitRoute(line, 2, 2)).toEqual({ travelled: [0, 2], approach: null, rest: [2, 4] });
  });

  it("split without vehicle", () => {
    expect(splitRoute(line, null, 2)).toEqual({ travelled: null, approach: null, rest: [0, 4] });
  });
});
