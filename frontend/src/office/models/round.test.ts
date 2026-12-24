// The felt pod, the stairs, the hall's sofa and the reception against the old site's: counts and hashes of the OLD ones,
// printed by   node tools/golden/models-round.mjs --golden
// which also says face by face what differs when a hash here does not hold.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { M } from "../../config/types";
import { STOREY } from "../storeys";
import type { Box6, Rgb, Vec3 } from "../types";
import type { ModelBuilder, RoomModel } from "./kit";
import { makeRoom } from "./kit";
import { feltScreen, pod, podBin } from "./pod";
import { claddingFaces, reception } from "./reception";
import { hallSofa, SOFA_RESIDENT } from "./sofa";
import { counter, flight, flightTop, flightUp } from "./stairs";

// ---------------------------------------------------------------- written down the same way as in models-round.mjs
interface Face { pts: readonly Vec3[]; n: Vec3; c: Rgb }
const num = (v: number): string => (Math.round(v * 1e4) / 1e4 + 0).toFixed(4);
const digest = (lines: readonly string[]): string => createHash("sha1").update([...lines].sort().join("\n")).digest("hex").slice(0, 16);
function line({ pts, n, c }: Face, colour: boolean): string {
  const l = Math.sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2);
  return `${[...new Set(pts.map(p => p.map(num).join(" ")))].sort().join("|")}#${n.map(v => (Math.round((v / l) * 1e4) / 1e4 + 0).toFixed(3)).join()}#${colour ? c.map(Math.round).join() : ""}`;
}
function boxFaces([x0, y0, x1, y1, z0, z1]: Box6, c: Rgb): Face[] {
  const side = (ax: number, ay: number, bx: number, by: number, n: Vec3): Face => ({ pts: [[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]], n, c });
  return [side(x0, y0, x1, y0, [0, -1, 0]), side(x1, y0, x1, y1, [1, 0, 0]), side(x0, y1, x1, y1, [0, 1, 0]), side(x0, y0, x0, y1, [-1, 0, 0]), { pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], n: [0, 0, 1], c }];
}
const facesOf = (m: RoomModel): Face[] => m.things.flatMap(t => t.prims).flatMap(p => (p.k === "box" ? boxFaces(p.b, p.c) : p.k === "face" ? [p] : []));
const near = (a: readonly number[], b: readonly number[], digits = 3): void => {
  expect(a).toHaveLength(b.length);
  a.forEach((v, k) => expect(v).toBeCloseTo(b[k]!, digits));
};

// ----------------------------------------------------------------
describe("the faces are the old ones", () => {
  const STEEL = 56;
  const all = (): boolean => true;
  // (felt has no colour of its own to compare: its grooves shade it. The column under floor 2 is 5 mm lower: see stairs.ts. The bin's
  // top has a second face over it, lit as the old one)
  it.each<[string, (m: ModelBuilder) => void, boolean, (f: Face) => boolean, number, string]>([
    ["the pod", pod, false, all, 133, "406dcd61ea7f546a"],
    ["the bin", podBin, false, f => f.pts[0]![2] !== 0.801 * M, 9, "5c6823abdc74ba95"],
    ["the felt screen", feltScreen, false, all, 55, "51f0e7739593320b"],
    ["floor 1's own flight and the counter", m => (flight(m), counter(m)), true, all, 181, "c467f214d01f643e"],
    ["the flight up to floor 2", flightUp, true, f => f.c[0] !== STEEL, 165, "82351057733251d0"],
    ["its top on floor 2", flightTop, true, all, 22, "f24da833ec6240ac"],
  ])("%s", (_, build, colour, which, count, hash) => {
    const lines = facesOf(makeRoom(build)).filter(which).map(f => line(f, colour));
    expect([lines.length, digest(lines)]).toEqual([count, hash]);
  });
});

it("the stairs: floor 1's own is seen while it is itself, the other flight under floor 2 and never through it", () => {
  expect(new Set(makeRoom(m => (flight(m), counter(m))).things.map(t => t.layer))).toEqual(new Set(["own"]));
  const up = makeRoom(flightUp).things;
  expect(new Set(up.map(t => t.layer))).toEqual(new Set(["lower"]));
  expect(Math.max(...up.map(t => t.box[5]))).toBeLessThanOrEqual(STOREY + 1e-9);
  expect(makeRoom(flightTop).things.every(t => t.box[4] >= 0)).toBe(true);
});

describe("the hall's sofa", () => {
  const room = makeRoom(hallSofa), [thing] = room.things;
  /** by colour: how many cells, their middle, how dark on the average */
  const CELLS: readonly (readonly [c: string, n: number, x: number, y: number, z: number, puff: number])[] = [["182,115,10", 1380, 31.846, 23.408, 0.857, 0.99], ["208,133,18", 5520, 31.846, 23.409, 0.745, 1], ["50,58,38", 140, 31.838, 23.352, 1.398, 1], ["52,56,64", 755, 31.846, 23.381, 1.399, 1], ["70,44,14", 358, 31.845, 23.377, 0.032, 1], ["84,50,6", 618, 31.834, 23.021, 0.547, 1]];
  it("has its cells where they are to be", () => {
    const sums = new Map<string, number[]>();
    for (const p of thing!.prims) {
      if (p.k !== "sheet") continue;
      for (let r = 0; r < p.rows; r++)
        for (let c = 0; c < p.cols; c++) {
          const o = 4 * (r * p.cols + c), a = 3 * (r * (p.cols + 1) + c), b = a + 3 * (p.cols + 1), key = p.cells.subarray(o, o + 3).join();
          if (!p.cells[o + 3]) continue;
          const s = sums.get(key) ?? [0, 0, 0, 0, 0];
          s[0]!++;
          for (let k = 0; k < 3; k++) s[k + 1]! += (p.pos[a + k]! + p.pos[a + 3 + k]! + p.pos[b + k]! + p.pos[b + 3 + k]!) / 4;
          s[4]! += p.cells[o + 3]! / 255;
          sums.set(key, s);
        }
    }
    expect([...sums.keys()].sort()).toEqual(CELLS.map(c => c[0]));
    for (const [c, n, x, y, z, puff] of CELLS) {
      const s = sums.get(c)!;
      expect(s[0]).toBe(n);
      near(s.slice(1, 4).map(v => v / n), [x, y, z], 2);
      expect(s[4]! / n).toBeCloseTo(puff, 1);
    }
  });
  it("has its leaves, all of them its own", () => {
    expect(room.things).toHaveLength(1);
    expect(room.leaves).toHaveLength(1320);
    expect(room.leaves.every(l => l.thing === 0)).toBe(true);
    // (moss stands upright, a leaf where the old one had a ball: the rest are hashed)
    const tips = room.leaves.filter(l => l.tip[0] !== l.base[0] || l.tip[1] !== l.base[1]).map(l => l.tip.map(v => String(Number(v.toFixed(4)) || 0)).join(" "));
    expect([tips.length, digest(tips)]).toEqual([1320, "9de4d10e66e5cc63"]);
  });
  it("seats 24, and its resident", () => {
    expect(room.places).toHaveLength(24);
    expect(room.blocks).toHaveLength(21);
    near([SOFA_RESIDENT.i, SOFA_RESIDENT.j, ...SOFA_RESIDENT.face], [33.24151623429595, 24.908517790551333, 0.8332757578947351, 0.5528575868204711], 9);
  });
});

it("the reception's walls, floor and sign are where they were", () => {
  const { things, flats, signs } = makeRoom(reception), rects = things.map(t => t.box.slice(0, 4));
  const at = (r: readonly number[]): boolean => rects.some(b => b.every((v, k) => Math.abs(v - r[k]!) < 1e-3));
  expect(at([39.8003, 15.025, 39.8703, 31.36])).toBe(true);
  expect(at([34.801, 31.18, 39.8003, 31.25])).toBe(true);
  near(flats[0]!.rect, [34.801, 15.025, 39.9803, 31.36]);
  for (const { rect } of flats.slice(1)) near([(rect[0] + rect[2]) / 2, rect[1], rect[3]], [34.751, 15.075, 31.18]);
  expect(claddingFaces().east).toBeCloseTo(39.8003, 3);
  expect(signs).toHaveLength(1);
  expect(signs[0]).toMatchObject({ text: "Picsart Academy", wall: "e" });
  // (the panel is 15.175..31.18 long, the letters stand 5 cm in from its ends)
  near([signs[0]!.at[1], signs[0]!.w], [15.175 + 0.05 * M, 31.18 - 15.175 - 0.1 * M]);
});

it("only the sign's lines go over white", () => {
  const glowing = makeRoom(reception).things.flatMap(t => t.prims).filter(p => (p.glow ?? 1) > 1);
  expect(glowing).toHaveLength(3);
  expect(glowing.every(p => p.a === undefined && Math.min(...p.c) > 240)).toBe(true);
});
