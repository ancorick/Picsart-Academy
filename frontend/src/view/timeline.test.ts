import { describe, expect, it } from "vitest";
import {
  beat, castGrown, farOf, floorHigh, floorReach, floorWide, grown, hopOf, INTRO_END, introStart, plateBounce, plateGrown,
  shadeGrown, spring, stairStart, TAP_HIGH, WAVE_HIGH,
} from "./timeline";

const floor = floorReach([0, 0, 49.122, 31.36], [24.561, 15.68]);

describe("the timeline of the first moments", () => {
  it("springs past its size and ends on it", () => {
    expect(spring(0, 4.4)).toBe(0);
    expect(spring(-1, 4.4)).toBe(0);
    expect(spring(1, 4.4)).toBe(1);
    expect(spring(0.2, 4.4)).toBeCloseTo(1, 9);
    expect(spring(0.9999, 4.4)).toBeCloseTo(1, 3);
    for (const damp of [4.2, 4.4, 4.6, 5.2]) {
      let top = 0;
      for (let p = 0; p < 1; p += 0.001) top = Math.max(top, spring(p, damp));
      expect(top).toBeGreaterThan(1.14);
      expect(top).toBeLessThan(1.22);
    }
  });

  it("ends with the snow", () => expect(INTRO_END).toBeCloseTo(3213.6, 6));

  it("goes from the middle outwards", () => {
    expect(floor.reach).toBeCloseTo(29.14, 2);
    expect(farOf(24.561, 15.68, floor)).toBe(0);
    expect(farOf(0, 0, floor)).toBeCloseTo(1, 6);
    expect(farOf(-50, 0, floor)).toBe(1);
    expect(introStart("thing", 24.561, 15.68, floor)).toBe(1060 + beat(24.561, 15.68));
    expect(introStart("wall", 0, 0, floor)).toBeCloseTo(720 + 420, 2);
    for (let k = 0; k < 50; k++) {
      expect(beat(k * 1.7, k)).toBeGreaterThanOrEqual(0);
      expect(beat(k * 1.7, k)).toBeLessThan(80);
    }
    expect(floorReach([0, 0, 1, 1], [0, 0]).reach).toBe(1);
  });

  it("builds the stairs from the bottom up", () => expect([stairStart(0), stairStart(2)]).toEqual([1200, 1500]));

  it("lets each kind grow in its time", () => {
    expect(floorWide(320)).toBe(0);
    expect(floorHigh(320 + 850 * 0.07)).toBe(0);
    expect(floorWide(320 + 850)).toBe(1);
    expect(floorHigh(320 + 850 * 1.07)).toBe(1);
    expect(grown("person", 1600, 1600)).toBe(0);
    expect(grown("person", 2120, 1600)).toBe(1);
    expect(plateGrown(2060, 0)).toBe(0);
    expect(plateGrown(2060 + 460, 0)).toBe(1);
    expect(plateGrown(2060 + 320, 5000)).toBe(0);
    expect(shadeGrown("wall", 720 + 186, 720)).toBeCloseTo(0.5, 9);
    expect([castGrown(1500), castGrown(2100), castGrown(2700)]).toEqual([0, 0.5, 1]);
  });
});

describe("hops", () => {
  it("goes up, down, and a little up again", () => {
    expect([hopOf(0, 0.22), hopOf(0.5, 0.22), hopOf(1.25, 0.22), hopOf(1.5, 0.22)]).toEqual([0, 1, 0.22, 0]);
    expect(hopOf(1.25, 0.25)).toBe(0.25);
    expect(WAVE_HIGH).toBeCloseTo(0.448, 9);
    expect(TAP_HIGH).toBeCloseTo(0.96, 9);
  });
  it("lets the plate jump once", () => {
    expect([plateBounce(0), plateBounce(520), plateBounce(9999)]).toEqual([1, 1, 1]);
    let top = 0;
    for (let ms = 0; ms < 520; ms++) top = Math.max(top, plateBounce(ms));
    expect(top).toBeCloseTo(1.175, 2);
  });
});
