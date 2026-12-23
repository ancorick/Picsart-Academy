import { afterEach, describe, expect, it } from "vitest";
import { SHARED } from "../shared";
import { forShader, hopClock, passTime, PUFFS, WRAP } from "./clock";
import { putThings, thingsOf } from "./things";

/** every speed the shaders multiply uTime by: thingChunk.ts, SmallScenes.tsx, solids/laptops.ts */
const SPEEDS = [1.25, 2.9, 2.4, 0.13, 1.7, 0.9];
const thing = (x: number) => ({ x, y: 0, z: 1, grow: "thing", inPart: false, hops: true }) as never;

describe("the scene's time", () => {
  afterEach(() => {
    passTime(WRAP - SHARED.uTime.value); // (back on 0)
  });
  it("is small for the shaders after five days, and every wave is where it would be", () => {
    const from = hopClock() / 1000 - SHARED.uTime.value;
    for (let k = 0; k < 432; k++) passTime(1000);
    passTime(0.37);
    const now = hopClock() / 1000 - from,
      seen = SHARED.uTime.value;
    expect(seen).toBeGreaterThanOrEqual(0);
    expect(seen).toBeLessThan(WRAP);
    for (const v of SPEEDS) expect(Math.sin(v * seen)).toBeCloseTo(Math.sin(v * now), 6);
    expect(Math.cos((2 * Math.PI * PUFFS * seen) / WRAP)).toBeCloseTo(Math.cos((2 * Math.PI * PUFFS * now) / WRAP), 6);
  });
  it("a hop going on over the wrap goes on, one over does not come again", () => {
    const take = putThings(1, [thing(0), thing(1), thing(2)], { rooms: [], centre: [0, 0] } as never),
      { live } = thingsOf(1)!,
      at = (id: number): number => (live.texture.image.data as Float32Array)[id * 4]!;
    passTime(10);
    live.hop(1, forShader(hopClock() / 1000));
    passTime(WRAP - SHARED.uTime.value - 0.1);
    live.hop(2, forShader(hopClock() / 1000));
    passTime(0.2);
    expect(SHARED.uTime.value - at(2)).toBeCloseTo(0.2, 4);
    expect(SHARED.uTime.value - at(1)).toBeGreaterThan(600);
    take();
  });
});
