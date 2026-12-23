// The ground's meshes as numbers: every quad looks up, the blocks follow the part's edge, the fades run as on the old canvas.
import { describe, expect, it } from "vitest";
import type { FloorNo, Vec2 } from "../../config/types";
import { buildFloor } from "../../office/floor";
import { contacts } from "../../office/ground/contact";
import { rimLines, roomRects } from "../../office/ground/rim";
import { SHADE_DEEP, wallRuns } from "../../office/ground/shade";
import { groundBlocks, PART } from "../../office/ground/surfaces";
import type { Flat } from "../../office/types";
import { groundArrays, quadIndex, rimArrays } from "./arrays";
import { RUG_PICTURES, rugArrays } from "./rugs";

const F = { 1: buildFloor(1), 2: buildFloor(2) } as const;
const BOTH = [1, 2] as const;
const lean = (c: number, s: number): readonly [number, number, number, number] => {
  // (groundMaterial.ts's own sum, n e s w)
  const I: Vec2 = [c - s, 0.5 * (c + s)], J: Vec2 = [-c - s, 0.5 * (c - s)], ij = I[0] * J[0] + I[1] * J[1];
  const n = ij / (J[0] ** 2 + J[1] ** 2), e = ij / (I[0] ** 2 + I[1] ** 2);
  return [n, -e, -n, e];
};

describe("the floors' mesh", () => {
  it("indexes four corners a quad, fits 16 bits, looks up", () => {
    for (const n of BOTH) {
      const g = groundBlocks(F[n]), m = groundArrays(g, n), at = m.attributes.position![1];
      expect(g.quads.length * 4).toBeLessThan(65536);
      expect(m.index.length).toBe(g.quads.length * 6);
      expect(m.a + m.b).toBe(m.index.length);
      for (let k = 0; k < m.index.length; k += 3) {
        const [a, b, c] = [m.index[k]! * 3, m.index[k + 1]! * 3, m.index[k + 2]! * 3];
        const up = (at[b + 2]! - at[a + 2]!) * (at[c]! - at[a]!) - (at[b]! - at[a]!) * (at[c + 2]! - at[a + 2]!);
        expect(up).toBeGreaterThan(0);
      }
    }
  });
  it("only floor 1 has a part under floor 2, and it is the second block", () => {
    const one = groundArrays(groundBlocks(F[1]), 1), lies = one.attributes.aLies![1];
    for (let k = 0; k < one.index.length; k++) expect(lies[one.index[k]! * 2 + 1]).toBe(k < one.a ? 0 : 1);
    expect(groundArrays(groundBlocks(F[2]), 2).b).toBe(0);
  });
  it("the walls' shade is the old canvas's at any turn: its fade ran square to a line on the screen, not to the wall", () => {
    for (const n of BOTH) {
      const m = groundArrays(groundBlocks(F[n]), n), at = m.attributes.position![1], wall = m.attributes.aWall![1], along = m.attributes.aAlong![1];
      const normals: readonly Vec2[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      let seen = 0;
      for (const a of [0, Math.PI / 2, Math.PI, 0.4, 2.5]) {
        const c = Math.cos(a), s = Math.sin(a), k4 = lean(c, s);
        const px = ([x, z]: Vec2): Vec2 => [(x * c - z * s - (x * s + z * c)) * 30, ((x * c - z * s + x * s + z * c) / 2) * 30];
        for (const r of F[n].rooms) {
          const runs = wallRuns(r);
          (["n", "e", "s", "w"] as const).forEach((side, k) => {
            for (const [p, q] of runs[side]) {
              const no = normals[k]!, lie = side === "n" || side === "s", edge = [r.j0, r.i0 + r.w, r.j0 + r.d, r.i0][k]!;
              const mid: Vec2 = lie ? [r.i0 + (p + q) / 2, edge] : [edge, r.j0 + (p + q) / 2];
              const from = px(mid), to = px([mid[0] - no[0] * SHADE_DEEP, mid[1] - no[1] * SHADE_DEEP]), d: Vec2 = [to[0] - from[0], to[1] - from[1]];
              for (let v = 0; v * 3 < at.length; v++) {
                if (wall[v * 4 + k]! > 2) continue;
                const x = at[v * 3]!, z = at[v * 3 + 2]!, l = (lie ? x : z) - (lie ? r.i0 : r.j0), deep = Math.abs((lie ? z : x) - edge);
                if (l < p - 0.003 || l > q + 0.003 || deep > SHADE_DEEP + 0.003 || x < r.i0 - 0.003 || x > r.i0 + r.w + 0.003 || z < r.j0 - 0.003 || z > r.j0 + r.d + 0.003) continue;
                const o = px([x, z]), old = ((o[0] - from[0]) * d[0] + (o[1] - from[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2);
                const mine = wall[v * 4 + k]! + along[v * 4 + k]! * k4[k]!;
                // (a corner of the room next door may lie on the same line: its own wall is another's)
                if (Math.abs(along[v * 4 + k]! * SHADE_DEEP - (l - (p + q) / 2)) > 0.01) continue;
                expect(Math.abs(mine - old)).toBeLessThan(0.02);
                seen++;
              }
            }
          });
        }
      }
      expect(seen).toBeGreaterThan(200);
    }
  });
});

describe("the light line", () => {
  it.each(BOTH)("floor %i: every set is a range of whole strokes, the one line up is a stroke more", (n: FloorNo) => {
    const lines = rimLines(n, roomRects(F[n]), roomRects(F[2])), m = rimArrays(lines);
    const sets = [...m.own, ...(m.part ?? []), m.both];
    for (const s of sets) expect(s.from % 6 + (s.count % 6)).toBe(0);
    expect(Math.max(...sets.map((s) => s.from + s.count))).toBe(m.index.length);
    expect(m.index.length / 6).toBe(lines.segs.length + lines.segs.filter((s) => s.up0).length + lines.segs.filter((s) => s.up1).length);
  });
});

describe("what lies on it", () => {
  it("the hall's sofa has its spot, from what keeps people off it", () => {
    const sofa = contacts(F[1]).filter((c) => c.kind === "sofa");
    expect(sofa.length).toBe(1);
    const x = sofa[0]!.outline.map((p) => p[0]), z = sofa[0]!.outline.map((p) => p[1]);
    // the old outline: 4.09 x 3.81 m of floor round (19.75, 15.625) m, its middle .06 tiles further both ways
    expect((Math.min(...x) + Math.max(...x)) / 2 / 1.6).toBeGreaterThan(19.5);
    expect((Math.min(...z) + Math.max(...z)) / 2 / 1.6).toBeCloseTo(15.66, 1);
    expect(contacts(F[2]).some((c) => c.kind === "sofa")).toBe(false);
  });
  it("rugs: the picture's anchor on the footprint's lowest corner, those in the part in the second block", () => {
    const rug = (x: number, z: number, h: number, kind: "round" | "square"): Flat => ({ rect: [x - h, z - h, x + h, z + h], c: [0, 0, 0], a: 1, room: null, rug: kind, itemId: "a" });
    const inside = rug((PART[0] + PART[2]) / 2, (PART[1] + PART[3]) / 2, 1, "round"), m = rugArrays([rug(2, 2, 2, "round"), inside, rug(5, 5, 1, "square")], "round", 1);
    expect([m.a, m.b]).toEqual([6, 6]);
    const off = m.attributes.aOff![1], { w, h, anchor } = RUG_PICTURES.round;
    // half as wide each way as the footprint's diagonal on the screen: 2 h * sqrt 2 / 2 tiles
    expect(off[6]! - off[0]!).toBeCloseTo(4 * Math.SQRT2, 5);
    expect(off[3]! - off[1]!).toBeCloseTo((2 * h * 4 * Math.SQRT2) / w, 5);
    expect(-off[0]! / (off[6]! - off[0]!)).toBeCloseTo(anchor[0] / w, 5);
  });
  it("two triangles a quad", () => expect([...quadIndex(1)]).toEqual([0, 1, 2, 0, 2, 3]));
});
