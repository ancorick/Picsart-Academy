import { describe, expect, it } from "vitest";
import { WEAR } from "../../config/wear";
import { isSecond } from "./deaf";
import { CLOSE, TALL, WHOLE, shotOf } from "./shot";

const FEET = 459.3;
describe("the robot on a canvas", () => {
  it("stands whole over the edge", () => {
    const a = shotOf(400, 500, 2, FEET, 26, null);
    expect([a.w, a.h, a.x, a.y]).toEqual([800, 1000, 400, 948]);
    expect(a.s * FEET).toBeCloseTo(948); // its head at the canvas's top
  });
  it("a thing is in the middle of its tile", () => {
    for (const t of WEAR) {
      const c = CLOSE[t.on],
        a = shotOf(160, 160, 1.5, FEET, 0, c);
      expect(a.y - c.up * TALL * a.s).toBeCloseTo(a.h / 2);
      expect(a.x + c.dx * TALL * a.s).toBeCloseTo(a.w / 2);
      expect(a.s).toBeCloseTo((240 / FEET) * c.zoom);
    }
    const all = shotOf(100, 100, 1, FEET, 0, WHOLE);
    expect(all.y).toBeLessThan(100);
    expect(all.y - FEET * all.s).toBeGreaterThan(0);
  });
});
describe("the second press of a double one", () => {
  it("is told by its time and its place", () => {
    expect(isSecond(1200, 10, 10, 1000, [20, 20])).toBe(true);
    expect(isSecond(1501, 10, 10, 1000, [20, 20])).toBe(false);
    expect(isSecond(1200, 10, 10, 1000, [60, 10])).toBe(false);
    expect(isSecond(5, 0, 0, -Infinity, [0, 0])).toBe(false);
  });
});
