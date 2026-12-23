import { beforeEach, describe, expect, it } from "vitest";
import type { Vec2 } from "../../config/types";
import { POSE, type Body } from "../../sim/types";
import { makeTurn, project, setTurn } from "../../view/camera/projection";
import { KIND, marksOf, MAX_MARKS, STEP, wayMarks } from "./trail";

const turn = makeTurn(),
  out = new Float32Array(MAX_MARKS * 4),
  flat = (): number => 0;
const way = (pts: number[], pathAt: number, moving = true) => ({ moving, path: Float64Array.from([...pts, 99, 99]), pathAt, pathN: pts.length / 2 });
const seen = (k: number): Vec2 => project(turn, out[k * 4]!, out[k * 4 + 2]!, 0, [0, 0]);
beforeEach(() => setTurn(turn, 0.3, [20, 20]));

describe("the way of the one followed", () => {
  it("dots a step apart on the screen, from the end to the feet, round the corners", () => {
    const n = wayMarks(way([2, 2, 10, 2, 10, 9], 1), 4, 2, turn, flat, out);
    expect([out[0], out[2]]).toEqual([10, 9]);
    const legs = [[10, 9, 10, 2], [10, 2, 4, 2]].map(([a, b, c, d]) => {
      const p = project(turn, a!, b!, 0, [0, 0]), q = project(turn, c!, d!, 0, [0, 0]);
      return Math.hypot(p[0] - q[0], p[1] - q[1]);
    });
    // (and the ring at the end)
    expect(n).toBe(Math.ceil((legs[0]! + legs[1]!) / STEP) + 1);
    const a = seen(3), b = seen(4);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(STEP, 3);
    expect([out[(n - 1) * 4], out[(n - 1) * 4 + 2], out[(n - 1) * 4 + 3]]).toEqual([10, 9, KIND.end]);
  });
  it("they lie still while the feet come nearer, and the last goes from under them", () => {
    const p = way([2, 2, 10, 2, 10, 9], 1),
      n = wayMarks(p, 4, 2, turn, flat, out),
      were = out.slice(0, (n - 1) * 4),
      m = wayMarks(p, 6.5, 2, turn, flat, out);
    expect(m).toBeLessThan(n);
    expect(out.slice(0, (m - 1) * 4)).toEqual(were.slice(0, (m - 1) * 4));
  });
  it("standing, or there already: none", () => {
    expect(wayMarks(way([2, 2, 10, 2], 1, false), 2, 2, turn, flat, out)).toBe(0);
    expect(wayMarks(way([2, 2, 10, 2], 2), 10, 2, turn, flat, out)).toBe(0);
  });
  it("lies as high as the floor there, and no more marks than there is place", () => {
    const long = Array.from({ length: 80 }, (_, k) => [k % 2 ? 40 : 2, 5]).flat();
    const n = marksOf(way(long, 0), { i: 2, j: 5, z: 0.5, pose: POSE.walk } as Body, turn, (i) => i / 10, out);
    expect(n).toBe(MAX_MARKS);
    expect(out[1]).toBeCloseTo(4);
    expect(out[(n - 1) * 4 + 3]).toBe(KIND.feet);
    expect(out[(n - 1) * 4 + 1]).toBe(0.5);
  });
  it("a ring under the feet but not under a seat", () => {
    const still = way([], 0, false),
      at = (pose: number): Body => ({ i: 1, j: 2, z: 0, pose }) as Body;
    expect(marksOf(still, at(POSE.stand), turn, flat, out)).toBe(1);
    expect(marksOf(still, at(POSE.sit), turn, flat, out)).toBe(0);
    expect(marksOf(still, at(POSE.sofa), turn, flat, out)).toBe(0);
  });
});
