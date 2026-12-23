// The walking grid and the ways over it, on both floors of the old site; the sizes were measured there.
import { describe, expect, test } from "vitest";
import { DOOR, floorOf, gridOf } from "./fixtures/watch";
import { CELL, type Grid, cellAt, cellI, cellJ, nearestFree } from "./grid";
import { PathFinder } from "./path";
import { FloorPlaces } from "./places";
import { createRng } from "./rng";

/** what the cheapest way costs, the plain slow way: every cell asked again until nothing gets cheaper */
function plainCost(g: Grid, s: number): Float64Array {
  const cost = new Float64Array(g.ni * g.nj).fill(Infinity),
    todo = [s];
  cost[s] = 0;
  for (let k = 0; k < todo.length; k++) {
    const c = todo[k]!,
      x = c % g.ni,
      y = (c - x) / g.ni;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx,
          ny = y + dy,
          n = ny * g.ni + nx;
        if (nx < 0 || ny < 0 || nx >= g.ni || ny >= g.nj || !g.free[n]) continue;
        if (dx && dy && (!g.free[y * g.ni + nx] || !g.free[ny * g.ni + x])) continue;
        const next = cost[c]! + (dx && dy ? Math.SQRT2 : 1) + (g.soft[n] ? 8 : 0);
        if (next >= cost[n]! - 1e-9) continue;
        cost[n] = next;
        todo.push(n);
      }
  }
  return cost;
}

describe.each([
  { n: 1 as const, size: [-1, -1, 104, 68], main: 2627, places: 259 },
  { n: 2 as const, size: [-1, -1, 104, 62], main: 1970, places: 172 },
])("floor $n", ({ n, size, main, places }) => {
  const g = gridOf(n),
    L = floorOf(n),
    at = new FloorPlaces(L, n),
    open = at.list.filter((p) => !p.shut);
  test("the grid is the old one", () => {
    expect([g.i0, g.j0, g.ni, g.nj]).toEqual(size);
    expect(g.part.reduce((a, p) => a + +(p === g.main), 0)).toBe(main);
    expect(L.places.length).toBe(places);
  });
  test("every open place has its cell on the main floor; the door and the stairs are there", () => {
    for (const p of open) expect(g.part[p.cell]).toBe(g.main);
    if (n === 1) expect([at.door!.i, at.door!.j]).toEqual([...DOOR]);
    else expect(at.door).toBeNull();
    expect(g.part[at.stairs!.cell]).toBe(g.main);
  });
  test("a way between any two places, the cheapest, corner by corner over free floor", () => {
    const finder = new PathFinder(),
      rng = createRng(2),
      any = () => open[Math.floor(rng() * open.length)]!;
    for (let from = 0; from < 12; from++) {
      const a = any(),
        s = nearestFree(g, a.i, a.j),
        cost = plainCost(g, s);
      for (let k = 0; k < 40; k++) {
        const b = any();
        expect(finder.find(g, a.i, a.j, b.i, b.j)).toBe(true);
        expect(finder.cost).toBeCloseTo(cost[nearestFree(g, b.i, b.j, g.part[s]!)]!, 6);
        const { pts, n: count } = finder;
        expect([pts[count * 2 - 2], pts[count * 2 - 1]]).toEqual([b.i, b.j]);
        for (let q = 0; q < count - 1; q++) {
          const c = cellAt(g, pts[q * 2]!, pts[q * 2 + 1]!);
          expect([g.free[c], cellI(g, c % g.ni), cellJ(g, Math.floor(c / g.ni))]).toEqual([1, pts[q * 2], pts[q * 2 + 1]]);
        }
        // between two corners (but the last) no step is inside a hard thing
        for (let q = 0; q < count - 2; q++) {
          const [i0, j0, i1, j1] = [pts[q * 2]!, pts[q * 2 + 1]!, pts[q * 2 + 2]!, pts[q * 2 + 3]!],
            far = Math.hypot(i1 - i0, j1 - j0),
            straight = far > CELL * 1.5,
            steps = Math.ceil(far / (CELL / 3));
          for (let t = 1; straight && t < steps; t++) {
            const i = i0 + ((i1 - i0) * t) / steps,
              j = j0 + ((j1 - j0) * t) / steps;
            for (let h = 0; h < g.hard.length; h += 4)
              if (i > g.hard[h]! && i < g.hard[h + 2]! && j > g.hard[h + 1]! && j < g.hard[h + 3]!) expect.fail(`in a thing at ${i}, ${j}`);
          }
        }
      }
    }
  });
});
