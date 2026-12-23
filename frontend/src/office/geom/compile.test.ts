import { describe, expect, it } from "vitest";
import { rise, wallTop } from "../heights";
import { makeRoom } from "../models/kit";
import { BACK_H, WALL_H } from "../storeys";
import type { Rule, Vec3 } from "../types";
import { compile, inPart } from "./compile";
import { faults, heightNow, modelOf, quarter, box, thing, wall } from "./testkit";
import { GROW, MODE, PANE_PART, ROLE, SHADE, SURFACE, drawRange } from "./types";
import type { Blocks, FloorBuffers, MeshBuffers } from "./types";

const NONE = { notNumbers: 0, outside: 0, tiny: 0, turned: 0 };
/** Vertices of a mesh that belong to a thing. */
const of = (m: MeshBuffers, t: number): number[] => Array.from(m.aThing.keys()).filter(v => m.aThing[v] === t);
const looks = (m: MeshBuffers, v: number): number[] => [...m.normal.subarray(4 * v, 4 * v + 3)].map(x => Math.round(x / 127));
/** Things seen in a draw range. */
const seen = (m: MeshBuffers & Blocks, part: boolean): number[] => {
  const { start, count } = drawRange(m, part);
  return [...new Set([...m.index.subarray(start, start + count)].map(v => m.aThing[v]!))].sort((a, b) => a - b);
};
const one = (...prims: Parameters<typeof thing>[0][number][]): FloorBuffers => compile(modelOf(1, { things: [thing(prims)] }));

describe("a box", () => {
  const { still, counts, things } = one(box([1, 2, 3, 5, 0, 0.5], [100, 150, 200]));
  it("has four sides and a top, turned outwards, i height j", () => {
    expect([still.vertices, still.index.length / 3]).toEqual([20, 10]);
    expect(faults(still)).toEqual(NONE);
    expect([0, 4, 8, 12, 16].map(v => looks(still, v))).toEqual([[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0]]);
    expect([0, 1, 2].map(k => [Math.min(...of(still, 1).map(v => still.position[3 * v + k]!)), Math.max(...of(still, 1).map(v => still.position[3 * v + k]!))])).toEqual([[1, 3], [0, 0.5], [2, 5]]);
  });
  it("sides are lit by the shader, the top has its factor in its colour", () => {
    expect([...still.color.subarray(0, 4)]).toEqual([100, 150, 200, 255]);
    expect([...still.aLook.subarray(0, 4)]).toEqual([SHADE.thing, 0, SURFACE.none, ROLE.foot]);
    expect([...still.color.subarray(64, 68)]).toEqual([98, 147, 196, 255]);
    expect(still.aLook[64]).toBe(SHADE.asis);
  });
  it("is a thing of the table", () => {
    expect(counts.things).toBe(1);
    expect(things[1]).toEqual({ x: 2, y: 0, z: 3.5, grow: GROW.thing, inPart: false, hops: true, hx: 1, hz: 1.5, h: 0.5, room: null, itemId: null });
  });
});

describe("shapes that are not boxes", () => {
  const room = makeRoom(m => {
    m.cylinder(1, 1, 0, 0.5, 0.2, "#ff0000", { r1: 0.1 }).end();
    m.lathe({ at: [3, 1, 0.5], axis: [1, 0, 0], profile: [[-0.2, 0.1], [0.2, 0.1]], rgb: "#00ff00", cap: "#0000ff" }).end();
    m.lathe({ at: [3, 3, 0.5], axis: [0, 1, 0], profile: [[-0.2, 0], [0, 0.1], [0.2, 0]], rgb: "#00ff00" }).end();
    m.extrude("yz", [[0, 0], [1, 0], [1, 0.3], [0.4, 0.3], [0.4, 0.8], [0, 0.8]], 5, 5.4, "#777777").end();
    m.quad([[7, 1, 0], [8, 1, 0], [8, 1, 1], [7, 1, 1]], "#777777").end();
    m.beanBag(9, 1, (a, h) => [200 * a, 250 * h, 90]).end();
  });
  const { still } = compile(modelOf(2, { things: room.things }));
  it("are turned outwards, all numbers, nothing left over", () => expect(faults(still)).toEqual(NONE));
  it("look away from their middle", () => {
    for (const t of [1, 2, 3, 6]) {
      const b = room.things[t - 1]!.box, mid = [(b[0] + b[2]) / 2, (b[4] + b[5]) / 2, (b[1] + b[3]) / 2];
      const inwards = of(still, t).filter(v => [0, 1, 2].reduce((s, k) => s + (still.position[3 * v + k]! - mid[k]!) * still.normal[4 * v + k]!, 0) < -1);
      expect(inwards.length / of(still, t).length, `thing ${t}`).toBeLessThan(0.02);
    }
  });
  it("a quad looks where its corners say", () => expect(looks(still, of(still, 5)[0]!)).toEqual([0, 0, 1]));
  it("a face for both sides stands twice, a face from below not at all", () => {
    const pts: Vec3[] = [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
    expect(one({ k: "face", pts, n: [0, 0, 1], c: [9, 9, 9], both: true }).still.index.length).toBe(12);
    const under = one({ k: "face", pts, n: [0, 0, -1], c: [9, 9, 9] });
    expect([under.still.index.length, under.counts.hidden]).toEqual([0, 1]);
  });
});

describe("walls and what follows them", () => {
  const N = [0, -1] as const, W = [-1, 0] as const;
  const walls = [
    wall([0, 0, 4, 0.2], { n: N }),
    wall([0, 0.2, 0.2, 4], { n: W }),
    wall([5, 5, 7, 5.2]),
    wall([8, 5, 9, 5.2], { tall: true }),
    wall([10, 0, 12, 0.2], { n: N, b: [10, 0, 12, 0.2, 3.39, 1.6] }),
    wall([30, 15, 31, 15.2], { n: N, raise: 1, n2: W }),
    wall([33, 15, 34, 15.2], { raise: 2 }),
    wall([0, 5, 0.2, 5.2], { n: N, n2: W }),
  ];
  const hung = thing([box([1, 0.2, 2, 0.25, 0.5, 2.5], [9, 9, 9], { rule: { m: "cut", n: N } }), box([1.2, 0.2, 1.4, 0.21, 2, 3], [9, 90, 9], { rule: { m: "cut", n: N } })], { casts: false });
  const f = compile(modelOf(1, { walls, things: [hung] }));
  const top = (thingNo: number, k: number, lower = false): number | null => {
    const hs = of(f.rising, thingNo).map(v => heightNow(f.rising, v, f.panes, quarter(k, lower)));
    return hs.includes(null) ? null : Math.max(...(hs as number[]));
  };
  it("tops are where heights.ts has them, at every quarter, on both views", () => {
    walls.forEach((w, i) => {
      for (const lower of [false, true])
        for (let k = 0; k < 4; k++) {
          const { vc, vs } = quarter(k), want = wallTop(w, vc, vs, lower);
          const got = top(f.wallAt + i, k, lower);
          if (want <= w.b[4] + 0.01) expect(got, `wall ${i} at ${k}`).toBeNull();
          else expect(got, `wall ${i} at ${k}`).toBeCloseTo(want, 4);
        }
    });
  });
  it("faces are the right way round whatever the height", () => expect(faults(f.rising)).toEqual(NONE));
  it("what hangs ends a hair under the wall's top, or is not there", () => {
    const upper = (k: number): (number | null)[] => [[0.5, 2.5], [2, 3]].map(([z0, z1]) => {
      const vs = of(f.rising, f.thingAt).filter(v => Math.abs(f.rising.aZ[2 * v]! - z0!) < 1e-6), hs = vs.map(v => heightNow(f.rising, v, f.panes, quarter(k)));
      expect(vs.length).toBeGreaterThan(0);
      expect(f.rising.aZ[2 * vs[0]! + 1]).toBeCloseTo(z1!, 5);
      return hs.includes(null) ? null : Math.max(...(hs as number[]));
    });
    expect(rise(N, 1, 0)).toBe(BACK_H);
    expect(upper(0)).toEqual([expect.closeTo(2.5, 5), expect.closeTo(3, 5)]);
    expect(upper(2)).toEqual([expect.closeTo(WALL_H - 0.002, 5), null]);
  });
  it("a thing on a wall has no back, a flat one only its face", () => {
    const sides = (z0: number): string[] => [...new Set(of(f.rising, f.thingAt).filter(v => Math.abs(f.rising.aZ[2 * v]! - z0) < 1e-6).map(v => looks(f.rising, v).join()))].sort();
    expect(sides(0.5)).toEqual(["-1,0,0", "0,0,1", "0,1,0", "1,0,0"]);
    expect(sides(2)).toEqual(["0,0,1"]);
  });
  it("booths: posts fold, the roof fades and is glass", () => {
    const F = [0, 1] as const, fold: Rule = { m: "fold", facing: F }, roof: Rule = { m: "roof", facing: F };
    const b = compile(modelOf(1, { things: [thing([box([0, 0, 1, 1, 0, 3.5], [9, 9, 9], { rule: fold }), box([0, 0, 1, 1, 3.5, 3.6], [9, 9, 9], { rule: roof })], { casts: false })] }));
    expect([b.still.vertices, b.rising.vertices, b.glass.vertices]).toEqual([0, 20, 20]);
    expect(b.rising.aRule[0]).toBe(MODE.fold);
    expect(b.glass.aRule[0]).toBe(MODE.roof);
    const now = (k: number): number => Math.max(...Array.from({ length: 20 }, (_, v) => heightNow(b.rising, v, b.panes, quarter(k))!));
    expect([now(0), now(2)]).toEqual([expect.closeTo(3.5, 4), expect.closeTo(1.92, 4)]);
    expect([0, 2].map(k => heightNow(b.glass, 0, b.panes, quarter(k)) === null)).toEqual([false, true]);
  });
  it("glass in a wall that rises: glass, posts, top rail and letters each by their part", () => {
    const pane = (part: "glass" | "post" | "topRail" | "text"): Rule => ({ m: "pane", n: N, part, zMax: 3.5, topRail: 0.1, topFrom: 3 });
    const p = compile(modelOf(1, { things: [thing((["glass", "post", "topRail", "text"] as const).map((part, i) => box([i, 0, i + 1, 0.1, part === "text" ? 2 : 0, part === "text" ? 2.2 : 3.84], [9, 9, 9], { rule: pane(part) })), { casts: false })] }));
    const range = (part: number, k: number): (number | null)[] => {
      const hs = Array.from({ length: p.rising.vertices }, (_, v) => v).filter(v => p.rising.aRule[4 * v + 1] === part).map(v => heightNow(p.rising, v, p.panes, quarter(k)));
      return hs.includes(null) ? [null] : [Math.min(...(hs as number[])), Math.max(...(hs as number[]))].map(h => Math.round(h * 1e3) / 1e3);
    };
    expect([PANE_PART.glass, PANE_PART.post, PANE_PART.topRail, PANE_PART.text].map(q => range(q, 0))).toEqual([[0, 3.5], [0, 3.4], [3.4, 3.5], [2, 2.2]]);
    expect([PANE_PART.glass, PANE_PART.post, PANE_PART.topRail, PANE_PART.text].map(q => range(q, 2))).toEqual([[0, 1.6], [0, 1.6], [null], [null]]);
    expect(faults(p.rising)).toEqual(NONE);
  });
});

describe("the part under floor 2", () => {
  // inside, outside, seen only as the part, only by itself
  const spots = [[20, 20], [2, 2], [20, 25], [20, 28]] as const, layers = ["both", "both", "lower", "own"] as const;
  const things = spots.map(([i, j], k) => thing([box([i, j, i + 1, j + 1, 0, 1]), box([i + 2, j, i + 3, j + 1, 0, 1], [9, 9, 9], { a: 0.5 })], { layer: layers[k]!, itemId: `t${k}` }));
  const parts = { things, walls: [wall([20, 22, 21, 22.2]), wall([3, 3, 4, 3.2])] };
  const f = compile(modelOf(1, parts)), up = compile(modelOf(2, parts));
  it("is where the plan has it", () => expect([inPart(20, 20), inPart(2, 2), inPart(8, 20), inPart(8.16 - 0.3, 20), inPart(45, 20)]).toEqual([true, false, true, false, false]));
  it("each view draws its own", () => {
    for (const m of [f.still, f.glass]) {
      expect(seen(m, false)).toEqual([1, 2, 4]);
      expect(seen(m, true)).toEqual([1, 3]);
    }
    expect([seen(f.lines, false), seen(f.lines, true)]).toEqual([[5, 6], [5]]);
    expect(f.things.map(t => t.inPart)).toEqual([false, true, false, true, true, true, false]);
  });
  it("floor 2 has one list", () => {
    for (const m of [up.still, up.rising, up.lines, up.glass]) expect([m.b, m.c]).toEqual([0, 0]);
    expect(up.things.some(t => t.inPart)).toBe(false);
  });
  it("an item's spans hold its vertices and its triangles, and no others", () => {
    const span = f.items.get("t2")!;
    expect(span.things).toEqual([3]);
    for (const s of span.spans) {
      const m = f[s.mesh];
      expect([...m.aThing.subarray(s.vertex, s.vertex + s.vertices)].every(t => t === 3)).toBe(true);
      expect(of(m, 3).length).toBe(s.vertices);
      if (s.mesh === "glass") continue;
      expect([...m.index.subarray(s.start, s.start + s.count)].every(v => v >= s.vertex && v < s.vertex + s.vertices)).toBe(true);
      expect(m.index.filter(v => m.aThing[v] === 3).length).toBe(s.count);
    }
    expect(span.spans.map(s => s.mesh)).toEqual(["still", "glass"]);
  });
});

describe("glass", () => {
  // three panes along a line from the back to the front as seen at turn 0, put in no order
  const pane = (i: number): ReturnType<typeof thing> => thing([{ k: "face", pts: [[i, 0, 0], [i, 1, 0], [i, 1, 1], [i, 0, 1]], n: [1, 0, 0], c: [9, 9, 9], a: 0.5, both: true }], { casts: false });
  const f = compile(modelOf(2, { things: [pane(2), pane(1), pane(3)] }));
  it("is sorted far to near for each quarter", () => {
    const order = (k: number): number[] => {
      const list = [...f.glass.orders[k]!].map(v => f.glass.position[3 * v]!);
      return list.filter((x, i) => x !== list[i - 1]);
    };
    expect([0, 1, 2, 3].map(order)).toEqual([[1, 2, 3], [1, 2, 3], [3, 2, 1], [3, 2, 1]]);
  });
  it("each order has every triangle once", () => {
    const triangles = (a: Uint32Array): string[] => Array.from({ length: a.length / 3 }, (_, k) => a.subarray(3 * k, 3 * k + 3).join()).sort();
    for (const o of f.glass.orders) expect(triangles(o)).toEqual(triangles(f.glass.orders[0]));
  });
});

it("an empty floor is empty", () => {
  const f = compile(modelOf(1, {}));
  expect([f.still.vertices, f.rising.vertices, f.glass.vertices, f.lines.vertices, f.leaves.count, f.things.length]).toEqual([0, 0, 0, 0, 0, 1]);
});
it("the same model gives the same numbers", () => {
  const model = modelOf(2, { things: makeRoom(m => void m.beanBag(9, 1, a => [200 * a, 0, 90]).end()).things, walls: [wall([0, 0, 4, 0.2])] });
  expect(compile(model)).toEqual(compile(model));
});
