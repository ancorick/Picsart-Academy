import { describe, expect, it } from "vitest";
import {
  bothShown, carryGap, endBoth, enterBoth, farOf, floorUnder, fullGap, gapFull, gapNow, gapPx, leaveBoth, makePull, newBoth, tickBoth,
} from "./both";

const FULL = 1000;

describe("both floors at once", () => {
  it("lifts the second floor off the first in 760 ms, and back", () => {
    const s = newBoth();
    expect(gapPx(s, FULL)).toBe(0);
    expect(tickBoth(s, 16)).toBe("settled");
    expect(enterBoth(s, 2, 0, false)).toBe(true); // the first floor is whole from now on: the frame before fades
    expect(enterBoth(s, 2, 0, false)).toBe(false);
    expect(gapPx(s, FULL)).toBe(0);
    tickBoth(s, 100);
    tickBoth(s, 90);
    expect(s.e).toBeCloseTo(0.25, 9);
    expect(gapPx(s, FULL)).toBeCloseTo(62.5, 6);
    expect(gapNow(s, FULL / 24)).toBeCloseTo(62.5 / 24, 6);
    for (let k = 0; k < 6; k++) tickBoth(s, 100);
    expect([s.e, gapPx(s, FULL), tickBoth(s, 16)]).toEqual([1, FULL, "settled"]);

    expect(leaveBoth(s, false)).toBe(2);
    expect([s.on, bothShown(s), gapPx(s, FULL)]).toEqual([false, true, FULL]);
    const seen: string[] = [];
    for (let k = 0; k < 9; k++) seen.push(tickBoth(s, 100));
    expect(seen).toEqual([...Array<string>(7).fill("parting"), "together", "settled"]);
    expect([bothShown(s), gapPx(s, FULL)]).toEqual([false, 0]);
  });

  it("brings the second floor from over the screen when it comes from the first", () => {
    const s = newBoth(),
      far = farOf(900, 2, 0.634, 1050);
    expect(far).toBeCloseTo((1.15 * 900) / 0.634 + 525, 9);
    expect(enterBoth(s, 1, far, false)).toBe(false);
    expect(gapPx(s, FULL)).toBe(FULL + far);
    for (let k = 0; k < 8; k++) tickBoth(s, 100);
    expect(gapPx(s, FULL)).toBe(FULL);
  });

  it("goes back to the floor it is told, else to the one it came from", () => {
    const s = newBoth();
    enterBoth(s, 1, 500, false);
    for (let k = 0; k < 8; k++) tickBoth(s, 100);
    s.over = 2;
    expect(leaveBoth(s, false, 2)).toBe(2);
    expect([s.from, s.over, gapPx(s, FULL)]).toEqual([2, 0, FULL]); // the picture is still in this frame
    enterBoth(s, 1, 500, false);
    expect(leaveBoth(s, false)).toBe(1);
  });

  it.each([
    ["back to where they came from", 1, 1],
    ["to the second floor instead", 1, 2],
    ["to the first floor instead", 2, 1],
  ] as const)("turned round half-way goes on from where it is: %s", (_, came, to) => {
    const s = newBoth(),
      step = (): number => {
        const was = gapPx(s, FULL);
        tickBoth(s, 10);
        return bothShown(s) ? Math.abs(gapPx(s, FULL) - was) : 0;
      };
    let worst = 0;
    enterBoth(s, came, 1500, false);
    for (let k = 0; k < 30; k++) step();
    for (const out of [true, false, true]) {
      const was = gapPx(s, FULL);
      if (out) leaveBoth(s, false, to);
      else enterBoth(s, to, 900, false);
      if (out && to === 1) s.far = 1100; // (seen from another zoom by now)
      carryGap(s, was, FULL);
      expect(gapPx(s, FULL)).toBeCloseTo(was, 6);
      for (let k = 0; k < 20; k++) worst = Math.max(worst, step());
    }
    expect(worst).toBeLessThan(110); // a hundredth of a second: no jump
    while (s.e > 0.02) step();
    expect(Math.abs(gapPx(s, FULL) - (to === 2 ? 0 : FULL + 1100))).toBeLessThan(20);
  });

  it("is at once with less motion, and ends at once when a place is flown to", () => {
    const s = newBoth();
    expect(enterBoth(s, 2, 0, true)).toBe(false);
    expect(s.e).toBe(1);
    leaveBoth(s, true);
    expect(bothShown(s)).toBe(false);
    expect(endBoth(s)).toBe(false);
    enterBoth(s, 1, 9, false);
    expect(endBoth(s)).toBe(true);
    expect([s.on, s.e]).toEqual([false, 0]);
  });

  it("knows the gap at every turn", () => {
    // the hulls and the table of 07-frame.md 2.6
    const hull1 = [-0.11, -0.11, 49.232, -0.11, 49.232, 14.391, 40.09, 31.47, -0.11, 31.47],
      hull2 = [0.93, 2.306, 50.272, 2.306, 50.272, 16.807, 8.274, 31.471, 0.93, 31.471],
      gaps = [43.14, 45.61, 50.8, 26.86, 43.79, 43.78, 51.01, 29.0];
    gaps.forEach((gap, k) => {
      const a = (k * Math.PI) / 4;
      expect(Math.abs(gapFull(hull1, hull2, Math.cos(a), Math.sin(a)) - gap)).toBeLessThan(0.006);
    });
    expect(gapFull([0, 0], [-99, -99], 1, 0)).toBe(0);
    expect(fullGap([0, -700, 0, 0], [0, 0, 0, 400])).toBe(1126);
    expect(fullGap([0, 900, 0, 0], [0, 0, 0, 400])).toBe(0);
  });

  it("finds the floor under the pointer, the second first", () => {
    const one = [0, 0, 100, 100],
      two = [50, 50, 150, 90];
    expect([floorUnder(60, 60, one, two), floorUnder(10, 60, one, two), floorUnder(60, 95, one, two), floorUnder(200, 60, one, two)]).toEqual([2, 1, 1, 0]);
  });
});

describe("the wheel on out past the furthest zoom", () => {
  it("comes in at 260 px", () => {
    const pull = makePull();
    expect([pull(200, 0, true), pull(59, 100, true), pull(1, 200, true)]).toEqual(["swallow", "swallow", "enter"]);
  });
  it("forgets after a pause, and when it is turned in", () => {
    const pull = makePull();
    pull(200, 0, true);
    expect(pull(200, 501, true)).toBe("swallow");
    expect(pull(-10, 510, true)).toBe("zoom");
    expect(pull(200, 520, true)).toBe("swallow");
    expect(pull(60, 1020, true)).toBe("enter");
  });
  it("does not zoom on with the same turn", () => {
    const pull = makePull();
    expect(pull(300, 1000, true)).toBe("enter");
    expect(pull(50, 1690, false)).toBe("swallow"); // 700 ms from the entering, then 250 from each
    expect(pull(50, 1930, false)).toBe("swallow");
    expect(pull(-50, 1950, false)).toBe("zoom");
    expect(pull(50, 2180, false)).toBe("zoom");
  });
});
