import { describe, expect, it } from "vitest";
import { GROW } from "../../office/geom/types";
import { DOWN, FIRST, UP } from "../../view/intro";
import { introStart, PLAN, stairStart } from "../../view/timeline";
import { storeyU } from "../shared";
import { writeIntro } from "./introUniforms";
import { HOPS, IN_PART, LIVE_ROW, THING_ROW } from "./thingChunk";
import { isStair, LiveThings, packThings, putThings, reachOf, thingsOf, type ThingLike } from "./things";

const thing = (x: number, z: number, more: Partial<ThingLike> = {}): ThingLike => ({ x, y: 0, z, grow: GROW.thing, inPart: false, hops: false, ...more });
const floor = { centre: [10, 8] as const, reach: 20 };
const nobody = thing(0, 0, { grow: GROW.never });
const pixels = (t: { image: { data: unknown } }): Float32Array => t.image.data as Float32Array;

describe("packThings", () => {
  it("keeps a record a thing: place, flags, start, time, spring", () => {
    const t = packThings([nobody, thing(3, 5, { y: 1.2, hops: true, inPart: true }), thing(18, 2, { grow: GROW.wall })], floor, () => false),
      d = pixels(t);
    expect([...d.subarray(8, 12)]).toEqual([3, 5, 0, 0].map((_, k) => [3, Math.fround(1.2), 5, GROW.thing + IN_PART + HOPS][k]));
    expect(d[12]).toBeCloseTo(introStart("thing", 3, 5, floor), 2);
    expect([d[13], d[14]]).toEqual([PLAN.thing.time, Math.fround(PLAN.thing.damp)]);
    expect(d[19]).toBe(GROW.wall);
    expect(d[20]).toBeCloseTo(introStart("wall", 18, 2, floor), 2);
    expect(d[21]).toBe(PLAN.wall.time);
  });
  it("keeps the floor's middle and reach in the record of nobody", () => {
    const d = pixels(packThings([nobody], floor, () => false));
    expect([...d.subarray(0, 5)]).toEqual([10, 0, 8, 0, 20]);
  });
  it("is as wide as the shader reckons with once there is a second row", () => {
    const list = Array.from({ length: THING_ROW + 5 }, (_, k) => thing(k, 0)),
      t = packThings(list, floor, () => false);
    expect([t.image.width, t.image.height]).toEqual([THING_ROW * 2, 2]);
    expect(pixels(t)[(THING_ROW * 2 + 2 * 3) * 4]).toBe(THING_ROW + 3);
  });
  it("builds the stairs from the bottom up", () => {
    const low = thing(27.2, 25, { y: 0 }),
      high = thing(27.2, 20.5, { y: 2.9 });
    const d = pixels(packThings([nobody, low, high], floor, (t) => isStair(1, t)));
    expect(d[12]).toBeCloseTo(stairStart(0), 2);
    expect(d[20]).toBeCloseTo(stairStart(2.9), 2);
    expect(isStair(1, thing(30, 22))).toBe(false);
    expect(isStair(2, thing(27.8, 18.6))).toBe(true);
  });
});

describe("LiveThings", () => {
  it("goes to the card only when something began", () => {
    const live = new LiveThings(LIVE_ROW + 10),
      was = live.texture.version;
    expect([live.texture.image.width, live.texture.image.height]).toEqual([LIVE_ROW, 2]);
    expect(live.flush()).toBe(false);
    live.hop(LIVE_ROW + 3, 12.5);
    live.lit(4, true);
    expect(live.flush()).toBe(true);
    expect(live.texture.version).toBe(was + 1);
    const d = pixels(live.texture);
    expect(d[(LIVE_ROW + 3) * 4]).toBe(12.5);
    expect(d[4 * 4 + 1]).toBe(1);
    expect(d[4]).toBe(-1e4);
    live.lit(4, true);
    live.hop(0, 1); // nobody never hops
    live.hop(99999, 1);
    expect(live.flush()).toBe(false);
  });
});

describe("putThings", () => {
  const rooms = [{ i0: 0, j0: 0, w: 12, d: 16 }, { i0: 12, j0: 0, w: 8, d: 9 }] as unknown as Parameters<typeof reachOf>[0]["rooms"];
  it("gives a floor its records, and a new list before the old one goes", () => {
    const one = putThings(1, [nobody, thing(1, 1)], { rooms, centre: [10, 8] }),
      first = storeyU[1].uThings.value;
    expect(thingsOf(1)?.list.length).toBe(2);
    expect(pixels(first)[4]).toBeCloseTo(Math.hypot(20, 16) / 2, 4);
    const two = putThings(1, [nobody], { rooms, centre: [10, 8] }),
      second = storeyU[1].uThings.value;
    expect(second).not.toBe(first);
    one();
    expect(storeyU[1].uThings.value).toBe(second);
    two();
    expect(thingsOf(1)).toBeNull();
  });
});

describe("writeIntro", () => {
  const seen = (): number[] => [1, 2].flatMap((n) => [storeyU[n as 1 | 2].uIntro.value, storeyU[n as 1 | 2].uStand.value, storeyU[n as 1 | 2].uShade.value]);
  it("first moments: both storeys come", () => {
    writeIntro(1000, FIRST, 2);
    expect(seen()).toEqual([1000, 0, 0, 1000, 0, 0]);
  });
  it("up: floor 1's part stays as it is", () => {
    writeIntro(2700, UP, 2);
    expect(seen()).toEqual([-1, 0, 1, 2700, 0, 1]);
  });
  it("down: what was seen stands", () => {
    writeIntro(700, DOWN, 1);
    expect(seen().slice(0, 3)).toEqual([700, 1, 0]);
  });
  it("over", () => {
    writeIntro(-1, DOWN, 1);
    expect(seen()).toEqual([-1, 0, 1, -1, 0, 1]);
  });
});
