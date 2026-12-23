import { describe, expect, it } from "vitest";
import { onNow, talkNow, writingCycle, writingNow } from "./sceneTimes";

describe("onNow", () => {
  it("comes and goes in .9 s, on for its part of the period", () => {
    expect(onNow(0, 0, 14, 0.5)).toBe(0);
    expect(onNow(0.45, 0, 14, 0.5)).toBeCloseTo(0.5, 9);
    expect(onNow(3, 0, 14, 0.5)).toBe(1);
    expect(onNow(7 - 0.45, 0, 14, 0.5)).toBeCloseTo(0.5, 9);
    expect(onNow(7.1, 0, 14, 0.5)).toBe(0);
    expect(onNow(14 + 3, 0, 14, 0.5)).toBe(1);
  });
  it("is moved by the person's own number", () => {
    expect(onNow(0, 0.25, 14, 0.5)).toBe(1);
    expect(onNow(0, 0.75, 14, 0.5)).toBe(0);
  });
});

describe("talkNow", () => {
  it("goes from one to the other every 3.2 s", () => {
    expect(talkNow(1.6, 0)).toBe(1);
    expect(talkNow(3.2 + 1.6, 0)).toBe(-1);
    expect(talkNow(3.2, 0)).toBeCloseTo(0, 9);
    expect(talkNow(8, 0)).toBe(0);
  });
  it("is as the old one at any moment", () => {
    // scenes.js:162-170, its two halves put together
    const old = (t: number, s: number): number => {
      const p = (t / 14 + s) % 1,
        on = p > 0.5 ? 0 : Math.min(1, p / (0.9 / 14), (0.5 - p) / (0.9 / 14)),
        ph = ((t + s * 20) / 3.2) % 1,
        a = on * Math.min(1, ph / 0.15, (1 - ph) / 0.15);
      return Math.floor((t + s * 20) / 3.2) % 2 === 0 ? a : -a;
    };
    for (let t = 0; t < 200; t += 0.37) for (const s of [0, 0.123, 0.77, 0.9999]) expect(talkNow(t, s)).toBeCloseTo(old(t, s), 9);
  });
});

describe("writing", () => {
  it("is on for a little more than half of 16 s, its lines begun anew every 6", () => {
    expect([writingNow(4, 0), writingNow(9, 0), writingNow(20, 0)]).toEqual([1, 0, 1]);
    expect(writingCycle(3, 0)).toBe(0.5);
    expect(writingCycle(6, 0.1)).toBeCloseTo(0.5, 9);
  });
});
