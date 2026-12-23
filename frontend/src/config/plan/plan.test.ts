// The plans against the old site's own numbers. golden.json was written once from ../vanilla/frontend/house-floor.js in node
// (floorLayout, floorLayout2, defaultItems, defaultItems2, ITEM_TYPES), tiles rounded to 1e-6; the plan's stairs of floor 2,
// which nobody draws, and v1's side colours are left out of it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOORS } from "../types";
import type { FloorNo } from "../types";
import { ITEM_TYPES, PLANS, PT, X, Y, defaultItems, isFurnitureItem, m } from "./index";
import type { FloorSource, FurnitureItem, Look, Who } from "./index";

interface GoldRoom {
  id: string;
  group: string;
  name: string;
  plan: string;
  caption: string | null;
  noName: boolean;
  color: string;
  at: [number, number, number, number];
  walls: boolean;
  nested: string | null;
  label: [number, number] | null;
  sub: boolean;
  card: boolean;
  tiles: boolean;
  doors: [side: string, at: number, half: number, to: string | null, open: boolean][];
}
interface GoldFloor {
  rooms: GoldRoom[];
  objects: [string, number, number, number, number, boolean, string][];
  tables: { H: number; legs: number; top: string; laptops: [number, number, string][] }[];
  seats: [string, string, number, number, boolean, boolean, boolean, boolean, boolean][];
  spots: [string, string, number, number, boolean, boolean][];
  items: FurnitureItem[];
}
type Gold = Record<FloorNo, GoldFloor> & { types: [string, Record<string, unknown>][] };
const GOLD = JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8")) as Gold;
const r = (v: number): number => Math.round(v * 1e6) / 1e6;

// What office/ does with a plan, as short as it goes: rooms, then the steps with the old generator.
interface Box {
  id: string;
  i0: number;
  j0: number;
  w: number;
  d: number;
}
const boxes = (p: FloorSource): Box[] =>
  p.pieces.map(({ id, box: [x0, y0, x1, y1] }) => ({
    id,
    i0: m(X(x0)),
    j0: m(Y(y0)),
    w: m(X(x1) - X(x0)),
    d: m(Y(y1) - Y(y0)),
  }));
function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function furnished(p: FloorSource): Pick<GoldFloor, "objects" | "tables" | "seats" | "spots"> {
  const rooms = boxes(p),
    rng = mulberry(p.furnish.seed);
  const roomAt = (x: number, y: number): string => {
    const i = m(x),
      j = m(y);
    const here = rooms.filter(q => i >= q.i0 && j >= q.j0 && i <= q.i0 + q.w && j <= q.j0 + q.d);
    const best = here.sort((a, b) => a.w * a.d - b.w * b.d)[0];
    if (!best) throw new Error(`nothing at ${x},${y}`);
    return best.id;
  };
  const out: ReturnType<typeof furnished> = { objects: [], tables: [], seats: [], spots: [] };
  const count = { student: 0, teacher: 0 };
  const seat = (who: Who, x: number, y: number, room: string, flip: boolean, back: boolean, more: [boolean, boolean, boolean]) =>
    out.seats.push([`${who}-${++count[who]}`, room, r(m(x)), r(m(y)), flip, back, ...more]);
  const sit = (x: number, y: number, look: Look, who: Who | null, stay = false): void => {
    const flip = look[1] === "i",
      back = look[0] === "-",
      k = back ? -0.04 : 0.15,
      room = roomAt(x, y);
    const [px, py] = flip ? [x + k, y] : [x, y + k];
    if (who) seat(who, px, py, room, flip, back, [false, stay, false]);
    else out.spots.push(["desk", room, r(m(px)), r(m(py)), flip, back]);
  };
  const taken = p.furnish.draws.map(({ of, take }) => {
    const ids = [...Array(of).keys()];
    for (let a = of - 1; a > 0; a--) {
      const b = Math.floor(rng() * (a + 1));
      [ids[a], ids[b]] = [ids[b]!, ids[a]!];
    }
    return new Set(ids.slice(0, take));
  });
  if (p.furnish.chairsOfItems) {
    const tables = p.items.filter(i => i.type === "table" || i.type === "cowork" || i.type === "boss");
    const far = (t: FurnitureItem, x: number, y: number): number =>
      Math.max(0, Math.abs(x - t.x) - t.L / 2) + Math.max(0, Math.abs(y - t.y) - t.D / 2);
    for (const c of p.items.filter(i => i.type === "chair")) {
      const t = tables.reduce((b, q) => (far(q, c.x, c.y) < far(b, c.x, c.y) ? q : b));
      const along = Math.abs(c.x - t.x) - t.L / 2 > Math.abs(c.y - t.y) - t.D / 2;
      const look: Look = along ? (t.x > c.x ? "+i" : "-i") : t.y > c.y ? "+j" : "-j";
      const lead = t.type === "boss" || (t.type === "table" && Math.min(t.L, t.D) === 0.5 && Math.max(t.L, t.D) === 1);
      sit(c.x, c.y, look, lead ? "teacher" : rng() < 0.5 ? "student" : null, lead);
    }
  }
  for (const s of p.furnish.steps) {
    if (s.k === "piece") {
      out.objects.push([s.piece, r(m(s.x)), r(m(s.y)), r(m(s.L)), r(m(s.D)), !!s.flip, roomAt(s.x, s.y)]);
      if (s.table) out.tables.push({ ...s.table, laptops: s.table.laptops.map(([x, y, f]) => [r(m(x)), r(m(y)), f]) });
    } else if (s.k === "chair") {
      const [dx, dy] = s.tuck ?? [0, 0];
      if (!s.item) out.objects.push(["chair", r(m(s.x + dx)), r(m(s.y + dy)), r(m(0.38)), r(m(0.38)), s.look[1] === "i", roomAt(s.x, s.y)]);
      sit(s.x, s.y, s.look, s.draw ? (taken[s.draw[0]]!.has(s.draw[1]) ? p.furnish.draws[s.draw[0]]!.who : null) : s.who);
    } else if (s.k === "person") seat(s.who, s.x, s.y, roomAt(s.x, s.y), false, false, [true, true, s.patrol]);
    else out.spots.push([s.kind, roomAt(s.x, s.y), r(m(s.x)), r(m(s.y)), false, false]);
  }
  return out;
}

describe.each(FLOORS.map(n => [n] as const))("floor %i", n => {
  const plan = PLANS[n],
    gold = GOLD[n];

  it("has the old rooms", () => {
    const at = boxes(plan);
    const rooms = plan.pieces.map((p, k) => {
      const g = plan.groups.find(q => q.id === (p.group ?? p.id))!,
        b = at[k]!;
      const doors = [...plan.doors.map(d => [d, false] as const), ...plan.open.map(d => [d, true] as const)].flatMap(
        ([[a, c, axis, line, from, to], open]) => {
          if (p.id !== a && p.id !== c) return [];
          const h = axis === "h",
            on = h ? m(Y(line)) : m(X(line)),
            first = Math.abs(on - (h ? b.j0 : b.i0)) < 0.06;
          if (!first) expect(Math.abs(on - (h ? b.j0 + b.d : b.i0 + b.w))).toBeLessThan(0.06);
          const along = h ? m(X((from + to) / 2)) - b.i0 : m(Y((from + to) / 2)) - b.j0;
          return [[`${h ? "j" : "i"}${first ? 0 : 1}`, r(along), r(m((to - from) / PT / 2)), p.id === a ? c : a, open]];
        },
      );
      return {
        id: p.id,
        group: g.id,
        name: g.name,
        plan: g.plan,
        caption: g.caption ?? null,
        noName: !!g.noName,
        color: g.color,
        at: [b.i0, b.j0, b.w, b.d].map(r),
        walls: p.walls !== false,
        nested: p.nested ?? null,
        label: p.label ? p.label.map(v => r(m(v))) : null,
        sub: !!p.sub,
        card: !!p.card,
        tiles: !!p.tiles,
        doors,
      };
    });
    expect(rooms).toEqual(gold.rooms);
  });

  it("has the old furniture of the panel, ids and order too", () => {
    expect(plan.items).toEqual(gold.items);
    expect(plan.items).toHaveLength(n === 1 ? 168 : 265);
    expect(new Set(plan.items.map(i => i.id)).size).toBe(plan.items.length);
    expect(plan.items.every(isFurnitureItem)).toBe(true);
  });

  it("sits the same people in the same places", () => {
    const f = furnished(plan);
    expect(f.objects).toEqual(gold.objects);
    expect(f.tables).toEqual(gold.tables);
    expect(f.seats).toEqual(gold.seats);
    expect(f.spots).toEqual(gold.spots);
  });

  it("counts its draws right", () => {
    const { draws, steps } = plan.furnish;
    const seen = draws.map((): number[] => []);
    for (const s of steps) if (s.k === "chair" && s.draw) seen[s.draw[0]]!.push(s.draw[1]);
    seen.forEach((ks, d) => expect(ks).toEqual([...Array(draws[d]!.of).keys()]));
  });

  it("gives a list of its own to change", () => {
    const mine = defaultItems(n);
    expect(mine).toEqual(plan.items);
    mine[0]!.x += 1;
    mine.pop();
    expect(defaultItems(n)).toEqual(gold.items);
  });
});

describe("the panel's furniture", () => {
  it("has the old types in the old order", () => {
    expect(Object.entries(ITEM_TYPES)).toEqual(GOLD.types);
    expect(Object.keys(ITEM_TYPES)).toEqual(GOLD.types.map(([id]) => id));
  });

  it("knows an item from what is none", () => {
    const ok = { type: "chair", x: 1, y: 2, L: 0.4, D: 0.4 };
    expect(isFurnitureItem(ok)).toBe(true);
    expect(isFurnitureItem({ ...ok, id: "i1", more: 1 })).toBe(true);
    for (const bad of [
      null,
      undefined,
      "chair",
      [],
      {},
      { ...ok, type: "throne" },
      { ...ok, type: "constructor" },
      { ...ok, x: NaN },
      { ...ok, y: "2" },
      { ...ok, L: 0 },
      { ...ok, D: -1 },
      { ...ok, D: Infinity },
    ])
      expect(isFurnitureItem(bad)).toBe(false);
  });
});
