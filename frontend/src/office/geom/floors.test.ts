// Both floors: thousands of shapes at once, and what must hold for each of them at any turn.
import { describe, expect, it } from "vitest";
import { M } from "../../config/types";
import { buildFloor } from "../floor";
import { LOWER_PART } from "../storeys";
import { compile } from "./compile";
import { common, faults, flickers, lone, quarter } from "./testkit";
import { GROW, PANE_ROWS, drawRange } from "./types";
import type { FloorBuffers, MeshBuffers } from "./types";

const SOLID = ["still", "rising", "glass"] as const, ALL = [...SOLID, "lines", "glassLines"] as const;
const FINE = { notNumbers: 0, outside: 0, tiny: 0, turned: 0 };

// (floor 2: 130 that open for somebody and three on side tables of the staff room that are always open)
const LAPTOPS = { 1: 178, 2: 133 } as const;

for (const n of [1, 2] as const)
  describe(`floor ${n}`, () => {
    const model = buildFloor(n), f: FloorBuffers = compile(model);
    it("no holes in the numbers, no triangle without a size, every one turned as its normal", () => {
      for (const name of ["still", "rising"] as const) expect(faults(f[name]), name).toEqual(FINE);
      expect({ ...faults(f.glass), turned: lone(f.glass) }).toEqual(FINE);
      for (const name of ["lines", "glassLines"] as const) expect(faults(f[name])).toMatchObject({ notNumbers: 0, outside: 0 });
      for (const name of ["rising", "glass", "lines", "glassLines"] as const) for (const a of [f[name].aZ, f[name].aWallN]) expect(a.every(Number.isFinite)).toBe(true);
    });
    it("no two colours in one plane, at any quarter turn", () => {
      for (const lower of n === 1 ? [false, true] : [false])
        for (let k = 0; k < 4; k++) {
          const found = flickers(f.still, f.rising, f.panes, quarter(k, lower));
          // (a pane's rail and the wall's end by it, both up: two spots of two pixels, of nearly one colour)
          expect(found.filter(p => common(p) > 0.006).map(([a, b]) => `${f.things[a.thing]!.room} ${a.paint} / ${f.things[b.thing]!.room} ${b.paint}`)).toEqual([]);
          expect(found.length).toBeLessThanOrEqual(2);
        }
    });
    it("things are few enough for their numbers, panes for their table", () => {
      expect(f.things.length).toBeLessThan(65536);
      expect(f.panes.length).toBe(4 * PANE_ROWS);
      for (const name of ALL) for (const t of f[name].aThing) if (t >= f.things.length) throw new Error(`${name}: thing ${t}`);
    });
    it("every thing is drawn in the views it belongs to, whole", () => {
      for (const name of ALL) {
        const m = f[name], views = [false, true].map(part => {
          const { start, count } = drawRange(m, part), by = new Map<number, number>();
          for (const v of m.index.subarray(start, start + count)) by.set(m.aThing[v]!, (by.get(m.aThing[v]!) ?? 0) + 1);
          return by;
        });
        const [whole, part] = [views[0]!, views[1]!];
        model.things.forEach((t, k) => {
          const a = whole.get(f.thingAt + k) ?? 0, b = part.get(f.thingAt + k) ?? 0, inside = f.things[f.thingAt + k]!.inPart;
          if (t.layer === "lower") expect(a).toBe(0);
          else if (n === 2 || t.layer === "own" || !inside) expect(b).toBe(0);
          else expect(b, `${name} of ${t.room}`).toBe(a);
        });
      }
    });
    it("glass is put anew for each quarter: the same triangles", () => {
      const sum = (a: Uint32Array): number => a.reduce((s, v) => s + v, 0), { a } = f.glass;
      for (const o of f.glass.orders) expect([o.length, sum(o.subarray(0, a))]).toEqual([f.glass.index.length, sum(f.glass.index.subarray(0, a))]);
    });
    it("leaves of the part come first", () => {
      expect(f.leaves.count).toBe(model.leaves.length);
      for (let k = 0; k < f.leaves.count; k++) expect(f.things[f.leaves.aThing[k]!]!.inPart).toBe(k < f.leaves.inPart);
    });
    it("has about as many triangles as the old floor", () => {
      // old: 111 321 and 102 320 with people and flats; here leaves are strips of 12 triangles and laptops of about 90,
      // most of them shut. What faces nobody sees is gone, so it may be less, but not by half
      const { triangles } = f.counts, merged = Object.values(triangles).reduce((a, b) => a + b, 0), all = merged + 12 * f.leaves.count + 90 * f.laptops.length;
      // (floor 1 has the mural on Green Space's wall besides, some 400)
      expect(merged).toBeLessThan(n === 1 ? 91_000 : 90_000);
      expect(all).toBeGreaterThan(75_000);
      // (floor 1 has the New Year tree besides, about 17 000: the old floor had none)
      expect(all).toBeLessThan(n === 1 ? 132_000 : 115_000);
      expect(f.laptops.length).toBe(LAPTOPS[n]);
    });
    it("a record is a thing's own place", () => {
      expect(f.things.length).toBe(1 + model.things.length + model.walls.length);
      model.things.forEach((t, k) => {
        const r = f.things[f.thingAt + k]!;
        expect([r.x, r.z, r.y, r.room, r.itemId, r.hops, r.grow]).toEqual([...t.at, t.room, t.itemId, t.hops, t.grow === "never" ? GROW.never : t.grow === "wall" ? GROW.wall : GROW.thing]);
      });
      for (let k = 0; k < model.walls.length; k++) expect(f.things[f.wallAt + k]!.grow).toBe(GROW.wall);
    });
    it("an item's spans are all that has its number", () => {
      const ids = new Set([...model.things, ...model.walls].flatMap(t => t.itemId ?? []));
      expect([...f.items.keys()].sort()).toEqual([...ids].sort());
      expect(ids.size).toBeGreaterThan(0);
      for (const name of ALL) {
        const owned = f[name].aThing.reduce((s, t) => s + (f.things[t]!.itemId === null ? 0 : 1), 0);
        const spans = [...f.items.values()].flatMap(r => r.spans.filter(s => s.mesh === name).map(s => ({ ...s, things: r.things })));
        expect(spans.reduce((s, x) => s + x.vertices, 0), name).toBe(owned);
        for (const s of spans) {
          expect(f[name].aThing.subarray(s.vertex, s.vertex + s.vertices).every(t => s.things.includes(t))).toBe(true);
          expect(f[name].index.subarray(s.start, s.start + s.count).every(v => v >= s.vertex && v < s.vertex + s.vertices)).toBe(true);
        }
      }
    });
    it("is made in a moment", () => {
      // (45-65 ms in bare node; here vitest wraps every import and other tests run beside: this is for a slip into squares)
      const took = Array.from({ length: 6 }, () => {
        const t = performance.now();
        compile(model);
        return performance.now() - t;
      });
      expect(Math.min(...took)).toBeLessThan(250);
    });
    it("laptops stand on the thing they were put on", () => {
      expect(f.laptops.length).toBe(model.laptops.length);
      for (const l of f.laptops) {
        const t = f.things[l.thing]!;
        expect(Math.abs(l.x - t.x) < t.hx + 0.2 && Math.abs(l.z - t.z) < t.hz + 0.2 && l.y < t.y + t.h + 0.1, `${l.x} ${l.z}`).toBe(true);
      }
    });
  });

it("nothing crosses the edge of the part under floor 2", () => {
  const f = compile(buildFloor(1)), wallHalf = 0.1201;
  const inside = f.things.slice(1).filter(t => t.inPart);
  expect(inside.length).toBeGreaterThan(150);
  // (the walls round it stand with their middle on the edge, half of each outside)
  const over = (t: (typeof inside)[number], [x0, y0, x1, y1]: readonly [number, number, number, number]): number =>
    Math.max(x0 * M - (t.x - t.hx), t.x + t.hx - x1 * M, y0 * M - (t.z - t.hz), t.z + t.hz - y1 * M);
  for (const t of f.things.slice(1)) {
    const out = Math.min(...LOWER_PART.map(r => over(t, r)));
    const reach = Math.max(...LOWER_PART.map(([x0, y0, x1, y1]) => Math.min(t.x + t.hx - x0 * M, x1 * M - (t.x - t.hx), t.z + t.hz - y0 * M, y1 * M - (t.z - t.hz))));
    if (t.inPart) expect(out, `${t.room} ${t.x} ${t.z} comes out`).toBeLessThan(wallHalf);
    else expect(reach, `${t.room} ${t.x} ${t.z} reaches in`).toBeLessThan(1e-3);
  }
});
it("a mesh's arrays are as long as its vertices", () => {
  const f = compile(buildFloor(1)), sizes = (m: MeshBuffers): number[] => [m.position.length / 3, m.normal.length / 4, m.color.length / 4, m.aLook.length / 4, m.aThing.length];
  for (const name of ALL) expect(sizes(f[name]).every(s => s === f[name].vertices), name).toBe(true);
  for (const name of ["rising", "glass", "lines", "glassLines"] as const) expect([f[name].aWallN.length / 4, f[name].aRule.length / 4, f[name].aZ.length / 2]).toEqual([f[name].vertices, f[name].vertices, f[name].vertices]);
});
