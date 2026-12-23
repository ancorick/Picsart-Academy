// The ground against the old map's numbers: those worked out by running the old code (docs/port/02-ground.md 2.2-2.8).
import { describe, expect, it } from "vitest";
import { M, rgbOf, SIDES, type FloorNo, type Rect, type Rgb } from "../../config/types";
import { STOREY } from "../storeys";
import type { Flat, PlanObject } from "../types";
import { contacts, ledStrip, marksMesh } from "./contact";
import { coveringQuads, coveringsOf, SEAM_STEP, SEAM_W, type Covering } from "./coverings";
import { common, cutFrom, cutTo, HAIR, minus } from "./cut";
import { rimLines, rimSegments, roomRects, type RimMode } from "./rim";
import { SHADE_DEEP, wallRuns } from "./shade";
import { groundBlocks, groundQuads, PART, rugsOf } from "./surfaces";
import { groundFloor } from "./testkit";
import { Y, type RimSeg } from "./types";
import { SUN, windowSpans } from "./windows";

const F = { 1: groundFloor(1), 2: groundFloor(2) } as const;
const metres = (r: Rect): number[] => r.map(v => Math.round((v / M) * 1e4) / 1e4);
const area = (r: Rect): number => (r[2] - r[0]) * (r[3] - r[1]);
const total = (list: readonly { rect: Rect }[]): number => list.reduce((s, q) => s + area(q.rect), 0);
const key = (r: Rect, c: Rgb): string => `${r.map(v => (Math.round(v * 1e7) / 1e7 || 0).toFixed(7)).join(" ")} ${c.join(",")}`;

/** the old table of the coverings: r (metres), colour, seams, where they are counted from, how many mottles and mats */
const OLD: readonly (readonly [n: FloorNo, r: readonly number[], c: string, seam: string, from: readonly [number, number], mats: number])[] = [
  [1, [5.17, 10.17, 16.33, 19.53], "#45464a", "#55565b", [5.17, 10.17], 0],
  [1, [0.07, 6.72, 3.3, 10.03], "#c9c6c0", "#b4b1ab", [0.07, 6.72], 0],
  [1, [0.07, 0.07, 5.29, 6.58], "#bdb8b1", "#aaa59e", [0.07, 0.07], 0],
  [1, [5.43, 0.07, 9.21, 6.61], "#cfcac2", "#bbb6ad", [5.43, 0.07], 0],
  [1, [25.06, 0.07, 30.63, 6.52], "#d4cec6", "#beb8b0", [25.06, 0.07], 1],
  [2, [17.83, 0.07, 24.83, 6.1], "#5f5b57", "#524e4b", [17.83, 0.07], 1],
  [2, [24.93, 0.07, 30.63, 8.86], "#57514d", "#48433f", [24.97, 0.07], 2],
  [2, [16.85, 6.17, 24.831, 10.3], "#5b5652", "#4b4643", [16.85, 6.17], 0],
  [2, [12.77, 7.75, 16.8, 11.06], "#55504c", "#46413e", [12.77, 7.75], 0],
  [2, [0.07, 9.31, 4.38, 18.02], "#57514d", "#48433f", [0.07, 9.31], 0],
  [2, [0.07, 0.07, 5.45, 6.06], "#57514d", "#48433f", [0.07, 0.07], 0],
  [2, [4.52, 7.75, 7.33, 11.03], "#57514d", "#48433f", [4.52, 7.75], 0],
  [2, [7.47, 7.75, 12.63, 11.06], "#57514d", "#48433f", [7.47, 7.75], 0],
];

describe("coverings", () => {
  const all = { 1: coveringsOf(F[1].flats), 2: coveringsOf(F[2].flats) } as const;

  it("the 503 rectangles of the old site are here", () => {
    expect([...F[1].flats, ...F[2].flats].filter(f => f.a === 1 && !f.rug).length).toBe(503);
  });
  it.each(OLD)("floor %i, %j", (n, r, c, seam, from, mats) => {
    const it = all[n].find(q => metres(q.rect).every((v, k) => Math.abs(v - r[k]!) < 2e-4));
    expect(it, "no such covering").toBeDefined();
    expect(it!.c).toEqual(rgbOf(c));
    expect(it!.seam).toEqual(rgbOf(seam));
    expect(it!.seamAt[0] / M).toBeCloseTo(from[0], 6);
    expect(it!.seamAt[1] / M).toBeCloseTo(from[1], 6);
    expect(it!.mats.length > 0).toBe(mats > 0);
  });
  it("Ada Lovelace's doorway is laid too, and nothing else is", () => {
    const odd = [...all[1], ...all[2]].filter(q => !OLD.some(o => metres(q.rect).every((v, k) => Math.abs(v - o[1][k]!) < 2e-4)));
    expect(odd.map(q => [metres(q.rect), q.c])).toEqual([[[16.33, 10.17, 16.47, 11.3], rgbOf("#45464a")]]);
  });
  it("seams by rule, mottles and mats give the old rectangles back, one for one", () => {
    // (mats are left out: one over another is cut. Some of Claude Shannon's cross seams begin 4 cm from the wall: here all
    // go on to it, so where a seam begins is not asked for to the centimetre)
    const near = (k: string): string => k.replace(/^39\.952/, "39.888");
    const back = (c: Covering): string[] => {
      const [W, N, E, S] = c.rect, out = [key(c.rect, c.c), ...c.mottles.map(m => key(m.rect, m.c))];
      if (c.seam) {
        for (let k = 1; c.seamAt[0] + k * SEAM_STEP < E - 1e-6; k++) out.push(key([c.seamAt[0] + k * SEAM_STEP, N, c.seamAt[0] + k * SEAM_STEP + SEAM_W, S], c.seam));
        for (let k = 1; c.seamAt[1] + k * SEAM_STEP < S - 1e-6; k++) out.push(key([W, c.seamAt[1] + k * SEAM_STEP, E, c.seamAt[1] + k * SEAM_STEP + SEAM_W], c.seam));
      }
      return out;
    };
    for (const n of [1, 2] as const) {
      const old = new Set(F[n].flats.filter(f => f.a === 1).map(f => near(key(f.rect, f.c)))), mine = all[n].flatMap(back);
      expect(mine.filter(k => !old.has(k))).toEqual([]);
      const left = [...old].filter(k => !mine.includes(k));
      expect(left.length).toBe(n === 1 ? 1 : 3);
    }
  });
  it("no mat lies over another", () => {
    for (const c of [...all[1], ...all[2]]) for (const a of c.mats) for (const b of c.mats) if (a !== b) expect(common(a.rect, b.rect)).toBeNull();
  });
  it("neither shade nor sun on them, one over another by height", () => {
    for (const c of all[2]) {
      const q = coveringQuads(c);
      expect(q.every(k => !k.sun && !k.shade.some(Boolean) && !k.oak)).toBe(true);
      expect(q[0]!.y).toBe(Y.covering);
      expect(new Set(q.slice(1, 1 + c.mottles.length).map(k => k.y))).toEqual(new Set(c.mottles.length ? [Y.mottle] : []));
    }
  });
});

describe("the rooms' floors", () => {
  it("every room is laid whole, once", () => {
    for (const n of [1, 2] as const) {
      const bare = groundQuads({ rooms: F[n].rooms, flats: [] });
      expect(total(bare)).toBeCloseTo(F[n].rooms.reduce((s, r) => s + r.w * r.d, 0), 6);
      // (the plan's lines are read off a drawing: neighbours overlap by a hair, under the wall between them)
      for (const a of bare)
        for (const b of bare) {
          const c = a !== b && a.y === b.y ? common(a.rect, b.rect) : null;
          if (c) expect(Math.min(c[2] - c[0], c[3] - c[1])).toBeLessThan(HAIR);
        }
    }
  });
  it("cut into as many cells as was counted: 72 and 84", () => {
    expect(groundQuads({ rooms: F[1].rooms, flats: [] }).length).toBe(72);
    expect(groundQuads({ rooms: F[2].rooms, flats: [] }).length).toBe(84);
  });
  it("in a cell a side shades all or nothing, and no further than the shade goes", () => {
    for (const n of [1, 2] as const)
      for (const q of groundQuads({ rooms: F[n].rooms, flats: [] })) {
        const far = [q.rect[3] - q.room[1], q.room[2] - q.rect[0], q.room[3] - q.rect[1], q.rect[2] - q.room[0]];
        q.shade.forEach((on, k) => {
          if (on) expect(far[k]).toBeLessThanOrEqual(SHADE_DEEP + 1e-6);
        });
      }
  });
  it("no shade in doorways, in closed rooms, in narrow ones with an open door", () => {
    for (const n of [1, 2] as const)
      for (const r of F[n].rooms) {
        const runs = wallRuns(r), open = r.doors.filter(d => d.open);
        if (r.closed || !r.walls || (open.length && Math.min(r.w, r.d) < 2.2 * M)) {
          expect(SIDES.every(s => runs[s].length === 0)).toBe(true);
          continue;
        }
        for (const d of open) {
          const side = ({ i0: "w", i1: "e", j0: "n", j1: "s" } as const)[d.side];
          for (const [p, q] of runs[side]) expect(q <= d.at - d.half + 1e-9 || p >= d.at + d.half - 1e-9).toBe(true);
        }
      }
  });
  it("Study Place alone has the platform, and the closed rooms are two", () => {
    const dark = groundQuads(F[1]).filter(q => q.over);
    const r = F[1].rooms.find(q => q.id === "reception")!;
    expect(total(dark)).toBeCloseTo(r.w * r.d, 6);
    expect(F[1].rooms.filter(q => q.closed).map(q => metres([q.i0, q.j0, q.i0 + q.w, q.j0 + q.d]).map(v => Math.round(v * 100) / 100))).toEqual(
      expect.arrayContaining([[0, 10.1, 5.1, 19.6], [24.99, 6.59, 30.7, 8.93]]),
    );
  });
});

describe("the part under floor 2", () => {
  it("both blocks together are the floor, none goes over the edge", () => {
    const g = groundBlocks(F[1]), all = groundQuads(F[1]);
    expect(g.a + g.b).toBe(g.quads.length);
    expect(total(g.quads)).toBeCloseTo(total(all), 6);
    const grown: Rect = [PART[0] - 0.02, PART[1] - 0.02, PART[2] + 0.02, PART[3] + 0.02];
    for (const q of g.quads.slice(g.a)) expect(minus(q.rect, grown)).toEqual([]);
    for (const q of g.quads.slice(0, g.a)) {
      const c = common(q.rect, PART);
      if (c) expect(Math.min(c[2] - c[0], c[3] - c[1])).toBeLessThan(0.0201);
    }
    expect(groundBlocks(F[2]).b).toBe(0);
  });
  it("a cut quad keeps what is counted on the plan", () => {
    const q = groundQuads(F[1]).find(k => k.seam)!, cut = cutTo([q], [q.rect[0] + 1, q.rect[1] - 1, q.rect[0] + 2, q.rect[3] + 1])[0]!;
    expect([cut.seamAt, cut.room]).toEqual([q.seamAt, q.room]);
    expect(cutFrom([q], [q.rect[0] + 1, q.rect[1] - 1, q.rect[0] + 2, q.rect[3] + 1]).length).toBe(2);
  });
});

describe("the windows' light", () => {
  it("panes as on the old map", () => {
    expect(windowSpans(1).map(s => s[2])).toEqual([3, 1, 2, 3, 3, 4]);
    expect(windowSpans(2).map(s => s[2])).toEqual([4, 4]);
  });
  it("may fall on every bare floor it reaches", () => {
    for (const q of groundQuads(F[1])) if (q.oak && q.rect[1] < SUN.y + SUN.long && q.rect[3] > SUN.y) expect(q.sun).toBe(true);
  });
});

describe("the light line round the house", () => {
  const long = (list: readonly RimSeg[]): number => list.reduce((s, q) => s + Math.abs(q.a[0] - q.b[0]) + Math.abs(q.a[1] - q.b[1]), 0);
  const upper = roomRects(F[2]), lines = (n: FloorNo, mode: RimMode, q: number) => rimSegments(roomRects(F[n]), upper, mode, q);
  it("floor 1: 16 pieces, 174.91 tiles, whatever the turn", () => {
    expect(lines(1, "whole", 0).length).toBe(16);
    expect(long(lines(1, "whole", 0))).toBeCloseTo(174.91, 2);
  });
  // (a little longer than on the old map: a cut line goes on behind what cuts it, BEHIND)
  it.each([[0, 111.24], [1, 111.04], [2, 114.31], [3, 111.04]])("floor 2 over the part, quarter %i: 12 pieces, %f tiles", (q, tiles) => {
    expect(lines(2, "over", q).length).toBe(12);
    expect(long(lines(2, "over", q))).toBeCloseTo(tiles, 2);
  });
  it.each([[0, 5, 51.29], [1, 4, 45.13], [2, 4, 39.93], [3, 5, 52.43]])("the part, quarter %i: %i pieces, %f tiles", (q, count, tiles) => {
    expect(lines(1, "part", q).length).toBe(count);
    expect(long(lines(1, "part", q))).toBeCloseTo(tiles, 2);
  });
  it("one line goes up: at the part's south-west corner, seen at the first quarter", () => {
    const up = [0, 1, 2, 3].flatMap(q => lines(1, "part", q).filter(s => s.up0 || s.up1).map(s => ({ q, s })));
    expect(up.length).toBe(1);
    expect(up[0]!.q).toBe(0);
    const { s } = up[0]!, foot = s.up1 ? s.b : s.a;
    expect(foot[0]).toBeCloseTo(8.33, 2);
    expect(foot[1]).toBeCloseTo(31.6, 2);
    expect(STOREY).toBe(3.84);
  });
  it("the sets lie one after another", () => {
    for (const n of [1, 2] as const) {
      const r = rimLines(n, roomRects(F[n]), upper), sets = [...new Set([...r.own, ...(r.part ?? []), r.both])];
      expect(sets.reduce((s, q) => s + q.count, 0)).toBe(r.segs.length);
      expect(r.part === null).toBe(n === 2);
    }
  });
});

describe("what lies on the floor", () => {
  it("the strip of light along Study Place", () => {
    const r = F[1].rooms.find(q => q.id === "reception")!, led = ledStrip(F[1])!;
    expect([led.x, led.y0, led.y1]).toEqual([r.i0 - 0.05, r.j0 + 0.05, r.j0 + r.d - 0.18]);
    expect(ledStrip(F[2])).toBeNull();
  });
  it("spots only where asked for; every one of them closed and fading out", () => {
    expect(marksMesh(F[2], false).index.length).toBe(0);
    const bags = contacts(F[2]).length + contacts(F[1]).length, m = marksMesh(F[1], true), plain = marksMesh(F[1], false);
    expect(bags).toBeGreaterThan(0);
    expect(plain.index.length).toBe(3 * 3 * 6);
    expect(m.a + m.b).toBe(m.index.length);
    expect(m.position.length / 3).toBe(m.color.length / 4);
    expect(m.spot.length).toBe(m.color.length / 4);
    expect(Math.max(...m.index)).toBe(m.spot.length - 1);
  });
  it("an editor's picture of a thing stands on a round spot, its rug is told apart", () => {
    const o: PlanObject = { piece: "plant", id: "x", custom: true, ci: 10, cj: 10, L: 1, D: 1, room: "", H: 1, z: 0, flip: false, flat: false, wallLike: false, glass: false, passable: false, seat: false, drawn: true, solid: true };
    const [c] = contacts({ n: 1, rooms: [], things: [], objects: [o] });
    expect(c).toMatchObject({ kind: "thing", alpha: 0.16 });
    const rug: Flat = { rect: [1, 1, 5, 5], c: [1, 2, 3], a: 1, room: null, rug: "round", itemId: "r" };
    expect(rugsOf({ flats: [...F[1].flats, rug] })).toEqual([rug]);
    expect(groundQuads({ rooms: [], flats: [rug] })).toEqual([]);
  });
});
