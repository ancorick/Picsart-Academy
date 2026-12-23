// The light behind the house is made of the floors' outlines: every room, every wall, in the two blocks of the mode.
import { describe, expect, it } from "vitest";
import { buildFloor } from "../../office/floor";
import { PIECE, silhouette } from "../../office/ground/silhouette";
import { PART } from "../../office/ground/surfaces";
import { fieldArrays } from "./floorGlow";

const F = { 1: buildFloor(1), 2: buildFloor(2) } as const;
const area = (n: 1 | 2): number =>
  silhouette(F[n]).pieces.filter((p) => p.kind === PIECE.floor).reduce((s, { b }) => s + (b[2] - b[0]) * (b[3] - b[1]), 0);

describe("the outline of a floor", () => {
  it.each([1, 2] as const)("floor %i: all of its rooms and walls are in it", (n) => {
    const s = silhouette(F[n]);
    expect(s.a + s.b).toBe(s.pieces.length);
    expect(area(n)).toBeCloseTo(F[n].rooms.reduce((a, r) => a + r.w * r.d, 0), 6);
    expect(s.pieces.filter((p) => p.kind !== PIECE.floor).length).toBeGreaterThanOrEqual(F[n].walls.length);
  });
  it("floor 1's floors are cut along the part seen under floor 2", () => {
    const s = silhouette(F[1]);
    expect(s.b).toBeGreaterThan(0);
    for (const { b } of s.pieces.slice(s.a).filter((p) => p.kind === PIECE.floor)) {
      expect(b[0]).toBeGreaterThanOrEqual(PART[0] - 1e-9);
      expect(b[3]).toBeLessThanOrEqual(PART[3] + 1e-9);
    }
    expect(silhouette(F[2]).b).toBe(0);
  });
  it("is a quad a piece, its size never less than nothing", () => {
    for (const n of [1, 2] as const) {
      const s = silhouette(F[n]), m = fieldArrays(s);
      expect(m.index.length).toBe(s.pieces.length * 6);
      expect(m.a + m.b).toBe(m.index.length);
      expect(Math.min(...m.attributes.aSize![1])).toBeGreaterThanOrEqual(0);
    }
  });
});
