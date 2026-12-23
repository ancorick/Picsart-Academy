import { describe, expect, it } from "vitest";
import { M } from "../../config/types";
import { FLOOR2_AT, HEIGHT_SCALE, LOWER_PART, STOREY } from "../../office/storeys";
import { INTRO_END, PLAN } from "../../view/timeline";
import { unfitTiles } from "../../view/storeys";
import * as S from "./snowField";

/** the same numbers every time */
function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}
const floor = (...rooms: [number, number, number, number][]): S.SnowFloor => ({
  rooms: rooms.map(([i0, j0, w, d]) => ({ i0, j0, w, d })),
  reach: { centre: [20, 15], reach: 25 },
});
// 300 and 100 tiles; floor 2 : a small room far from the void
const FLOORS = { 1: floor([0, 0, 20, 15], [30, 0, 10, 10]), 2: floor([0, 0, 10, 10], [10, 0, 0, 10]) };
const land = (mode: "one" | "two" | "both", shown: 1 | 2, floors = FLOORS): Float32Array => {
  const out = new Float32Array(S.LAND * 8);
  S.landing(mode, shown, floors, dice(7), out);
  return out;
};
const rows = (l: Float32Array): number[][] => Array.from({ length: S.LAND }, (_, k) => [...l.subarray(k * 4, k * 4 + 4)]);

describe("makeFlakes", () => {
  const all = S.makeFlakes(4000, dice(3)),
    col = (k: number): number[] => Array.from({ length: 4000 }, (_, i) => all[i * S.STRIDE + k]!);
  it("makes about 53% of them far specks, the rest one of three flakes", () => {
    const far = col(0).filter((k) => k < S.FAR).length / 4000;
    expect(far).toBeCloseTo(0.3 ** (1 / 1.9), 1);
    expect(col(1).every((cell, i) => (col(0)[i]! < S.FAR ? cell === 0 : cell >= 1 && cell <= 3 && Number.isInteger(cell)))).toBe(true);
    expect(new Set(col(1)).size).toBe(4);
  }, 20000);
  it("starts them anywhere on their way", () => {
    expect(col(2).every((from) => from >= 110 && from <= 250)).toBe(true);
    expect(col(3).every((gone, i) => gone >= 0 && gone <= all[i * S.STRIDE + 2]!)).toBe(true);
  });
  it("takes the first n, the far ones first", () => {
    const some = new Float32Array(150 * S.STRIDE);
    S.farFirst(all, 150, some);
    const k = Array.from({ length: 150 }, (_, i) => some[i * S.STRIDE]!);
    expect(k).toEqual([...col(0).slice(0, 150)].sort((a, b) => a - b));
  });
  it("gives 150 to 400 for a screen", () => {
    expect([S.flakesFor(390, 844), S.flakesFor(1280, 800), S.flakesFor(3840, 2160)]).toEqual([150, 269, 400]);
  });
});

describe("landing", () => {
  it("spreads over the rooms by their size, a little round them too", () => {
    const at = rows(land("one", 1));
    expect(at.every(([x, y, z, up]) => x! > -3.51 && x! < 43.51 && z! > -3.51 && z! < 18.51 && y === 0 && up === 0)).toBe(true);
    expect(at.filter(([x]) => x! > 26).length / S.LAND).toBeCloseTo(0.25, 1);
  });
  it("puts floor 2's a storey up, going with it", () => {
    const at = rows(land("both", 1));
    const second = at.filter(([, , , up]) => up === 1);
    expect(second.length / S.LAND).toBeCloseTo(0.2, 1);
    expect(second.every(([x, y]) => Math.abs(y! - STOREY * HEIGHT_SCALE) < 1e-5 && x! > FLOOR2_AT[0] - 3.51)).toBe(true);
    expect(at.filter(([, , , up]) => up === 0).every(([, y]) => y === 0)).toBe(true);
  });
  it("snows on the part under floor 2, not under its rooms", () => {
    const at = rows(land("two", 2)),
      part = LOWER_PART[0]!,
      low = at.filter(([, , , up]) => up === 0),
      size = (part[2] - part[0]) * (part[3] - part[1]) * M * M * 0.7;
    expect(low.length / S.LAND).toBeCloseTo(size / (size + 100), 1);
    const edge = 0.61;
    expect(
      low.every(([x, , z]) => {
        const i = unfitTiles(x!);
        return i > part[0] * M - edge && i < part[2] * M + edge && z! > part[1] * M - edge && z! < part[3] * M + edge;
      }),
    ).toBe(true);
    // a room of floor 2 over the whole of it: nothing falls there
    const under = rows(land("two", 2, { 1: FLOORS[1], 2: floor([-10, -10, 100, 100]) }));
    expect(under.every(([, , , up]) => up === 1)).toBe(true);
  });
  it("begins in the first moments after the people, and is all there at the end", () => {
    const l = land("one", 1);
    for (let k = 0; k < S.LAND; k++) {
      const from = l[(S.LAND + k) * 4]!;
      expect(from).toBeGreaterThanOrEqual(PLAN.snow.at);
      expect(from + PLAN.snow.time).toBeLessThanOrEqual(INTRO_END + 1e-3);
    }
  });
});

describe("flakeAt", () => {
  const flakes = S.makeFlakes(40, dice(11)),
    table = land("one", 1),
    right = { x: Math.SQRT1_2, z: -Math.SQRT1_2 },
    sky = (fall: number, clock = 0, wind = 0): S.Sky => ({ fall, clock, wind, upper: 0, right });
  it("falls from its top to its point, then to another one", () => {
    for (let i = 0; i < 40; i++) {
      const o = i * S.STRIDE,
        from = flakes[o + 2]!,
        speed = S.speedOf(flakes[o]!),
        lands = (from - flakes[o + 3]!) / speed,
        before = S.flakeAt(flakes, i, sky(lands - 0.01), table, false, []),
        after = S.flakeAt(flakes, i, sky(lands + 0.01), table, false, []),
        row = flakes[o + 7]!,
        next = (row + S.NEXT) % S.LAND;
      expect(before[3]).toBeGreaterThan(0);
      expect(before[3]).toBeLessThan(1);
      expect(before[0]).toBeCloseTo(table[row * 4]!, 1);
      expect(after[3]).toBeGreaterThan(from - 1);
      const point = S.flakeAt(flakes, i, sky(lands + 0.01), table, true, []);
      expect([point[0], point[1], point[2]]).toEqual([table[next * 4]!, 0, table[next * 4 + 2]!]);
    }
  });
  it("is as high as the walls and a little more: a camera px is as on the old map", () => {
    const at = S.flakeAt(flakes, 0, sky(0), table, false, []);
    expect(at[1]).toBeCloseTo((at[3]! / 24) * HEIGHT_SCALE, 9);
  });
  it("sways across the screen while it is high", () => {
    const calm = S.flakeAt(flakes, 3, sky(0), table, false, []),
      windy = S.flakeAt(flakes, 3, sky(0, 0, 8), table, false, []);
    const across = (windy[0]! - calm[0]!) * right.x + (windy[2]! - calm[2]!) * right.z;
    expect(across * 30 * Math.SQRT2).toBeCloseTo(8 * (0.5 + 0.5 * flakes[3 * S.STRIDE]!) * Math.min(1, calm[3]! / 40), 5);
  });
  it("goes on from the same place when its clocks begin anew", () => {
    const moved = Float32Array.from(flakes);
    S.rebase(moved, 3700, 3600);
    for (let i = 0; i < 40; i++) {
      const was = S.flakeAt(flakes, i, sky(3701, 3601, 2), table, false, []),
        is = S.flakeAt(moved, i, sky(1, 1, 2), table, false, []);
      is.forEach((v, k) => expect(v).toBeCloseTo(was[k]!, 1));
    }
  });
});
