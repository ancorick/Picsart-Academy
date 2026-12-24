// The two floors against the old site's: the lines of floor.testkit.ts made of its floors by tools/golden/old.mjs.
import { describe, expect, it } from "vitest";
import { ITEM_TYPES, defaultItems } from "../config/plan";
import type { FurnitureItem, ItemTypeId } from "../config/plan";
import { FLOORS, M, rgbOf } from "../config/types";
import type { FloorNo } from "../config/types";
import { buildFloor } from "./floor";
import { digest, objectLine, r, seatLine, spotLine } from "./floor.testkit";
import { roomAt } from "./geometry";
import { keysOf, modelOf } from "./models";
import type { FloorModel, Place } from "./types";

const GOLD: Record<FloorNo, Record<"seats" | "spots" | "objects" | "benches", [number, string]>> = {
  // (floor 1's hall has a longer sofa than the old site's: 8 places by it more)
  1: {
    seats: [89, "e25fcf9beba7204f1ca4664447dad5b63f33f95c"],
    spots: [177, "c79e577de99c906c4ae484091c758add90476f18"],
    objects: [323, "9b3f645eee2711a08df800018f5b104d7610ef2c"],
    benches: [15, "0e4299736e1fffdceb73a1292c7bb3f27ff80f6c"],
  },
  2: {
    seats: [81, "d335ee038957622e91ffcafd1b975fbfdf3da410"],
    spots: [91, "041b8d3c31840168d8f7ce1cbb66d0f998a9e217"],
    objects: [280, "2bf43f76a76ae0743c03d689f9054164d5e5c208"],
    benches: [0, "da39a3ee5e6b4b0d3255bfef95601890afd80709"],
  },
};
const floors: Record<FloorNo, FloorModel> = { 1: buildFloor(1), 2: buildFloor(2) };
const tally = (list: readonly Place[], name: (p: Place) => string): Record<string, number> => {
  const c: Record<string, number> = {};
  for (const p of list) c[name(p)] = (c[name(p)] ?? 0) + 1;
  return c;
};
const lit = (f: FloorModel): number => f.laptops.filter(l => !l.always).length;
const counts = (f: FloorModel): number[] => [f.seats.length, f.spots.length, lit(f)];
const at = (f: FloorModel, x: number, y: number, d = 0.45 * M): Place[] => f.places.filter(p => p.kind === "desk" && Math.sqrt((p.i - x * M) ** 2 + (p.j - y * M) ** 2) < d);
const item = (n: FloorNo, id: string): FurnitureItem => defaultItems(n).find(i => i.id === id)!;

describe("a floor as the old site made it", () => {
  it.each(FLOORS)("floor %i: who sits where, the free places, what keeps people out", n => {
    const f = floors[n], g = GOLD[n];
    expect(digest(f.seats.map(seatLine))).toEqual(g.seats);
    expect(digest(f.spots.map(spotLine))).toEqual(g.spots);
    expect(digest(f.objects.map(objectLine).sort())).toEqual(g.objects);
    expect(digest(f.benches.map(b => `${b.rect.map(r)} ${b.flip} ${b.back}`))).toEqual(g.benches);
  });
  it("as many people and places in each room", () => {
    expect(tally(floors[1].seats, p => p.room)).toEqual({ lecture: 27, general: 2, library: 12, reception: 11, aquarium: 8, meeting: 7, managers: 19, "managers-e": 1, kitchen: 2 });
    expect(tally(floors[2].seats, p => p.room)).toEqual({ staff: 20, c3: 12, c4: 10, c2: 9, "hall2-ee": 6, c5: 6, m2: 5, m3: 5, "hall2-s": 3, "hall2-e": 2, m1: 1, "hall2-w": 1, hall2: 1 });
    const hall = tally(floors[1].spots.filter(p => p.room === "general-s"), p => `${p.kind}${p.sofa ? " sofa" : ""}`);
    expect(hall).toEqual({ stand: 3, "desk sofa": 20 });
  });
  it("laptops: one at every place at a table, three always open, each on a thing", () => {
    expect([lit(floors[1]), lit(floors[2])]).toEqual([178, 130]);
    expect(floors[2].laptops.filter(l => l.always)).toHaveLength(3);
    for (const n of FLOORS) {
      const f = floors[n], opened = new Set(f.places.flatMap(p => p.laptops));
      for (const l of f.laptops) {
        const [x0, y0, x1, y1] = f.things[l.thing]!.box;
        expect(l.i > x0 && l.i < x1 && l.j > y0 && l.j < y1).toBe(true);
      }
      // (one on floor 2 stands out of everybody's reach, on the old site too)
      expect(f.laptops.flatMap((l, k) => (l.always || opened.has(k) ? [] : [[r(l.i), r(l.j)]]))).toEqual(n === 1 ? [] : [[38.048, 1.712]]);
    }
  });
  it("numbers its places, and knows the hall's middle, plates and roofs", () => {
    for (const n of FLOORS) floors[n].places.forEach((p, k) => expect(p.id).toBe(k));
    expect(floors[1].centre.map(r)).toEqual([24.561, 15.68]);
    expect(floors[2].centre.map(r)).toEqual([24.561, 14.473]);
    expect([r(floors[1].bySofa!.i), r(floors[1].bySofa!.j), floors[2].bySofa]).toEqual([32.763, 25.165, null]);
    expect(floors[1].closed.map(c => [c.room, r(c.lock.i / M), r(c.lock.j / M), r(c.lock.z / M)])).toEqual([["storage", 2.55, 14.849, 1], ["cleaning", 27.844, 7.76, 1]]);
    expect(floors[2].closed).toEqual([]);
    expect(floors[1].plates.filter(p => p.h > 0).map(p => [p.name, p.hue])).toEqual([["CEO", "#fbbf24"], ["Technical Specialist", "#fbbf24"]]);
  });
  it("the lecture's steps, and level ground elsewhere", () => {
    const h = (x: number, y: number): number => r(floors[1].heightAt(x * M, y * M) / M);
    expect([[6, 15], [7, 15], [8.5, 15], [10, 15], [11, 15], [6, 9.5], [20, 15]].map(([x, y]) => h(x!, y!))).toEqual([0.8, 0.6, 0.4, 0.2, 0, 0, 0]);
    expect(floors[2].heightAt(6 * M, 15 * M)).toBe(0);
  });
  it("leaves the closed rooms empty", () => {
    const f = floors[1], shut = (i: number, j: number): boolean => !!roomAt(f.rooms, i, j)?.closed;
    expect(f.places.filter(p => shut(p.i, p.j))).toEqual([]);
    expect(f.objects.filter(o => shut(o.ci, o.cj) && !o.wallLike && !o.glass).map(o => o.piece)).toEqual(["closed", "closed"]);
  });
});

describe("what is drawn", () => {
  it("has no empty thing, no broken number, and leaves that know their plant", () => {
    for (const n of FLOORS) {
      const f = floors[n];
      for (const t of f.things) {
        expect(t.prims.length).toBeGreaterThan(0);
        expect([...t.at, ...t.box].every(Number.isFinite)).toBe(true);
      }
      expect(f.leaves.every(l => f.things[l.thing])).toBe(true);
    }
  });
  it("draws every chair as one thing on its place, looking as who sits there", () => {
    for (const n of FLOORS) {
      const f = floors[n], chairs = f.objects.filter(o => o.piece === "chair");
      expect(chairs).toHaveLength(n === 1 ? 157 : 165);
      for (const c of chairs) expect(f.things.some(t => Math.abs(t.at[0] - c.ci) < 0.2 && Math.abs(t.at[1] - c.cj) < 0.2)).toBe(true);
      for (const c of chairs) expect(at(f, c.ci / M, c.cj / M).length).toBeGreaterThan(0);
    }
  });
  it("is the same made twice, and the rooms' models stay as they are", () => {
    for (const n of FLOORS) {
      const models = (): string => JSON.stringify(keysOf(n).map(modelOf)), before = models(), items = defaultItems(n), given = JSON.stringify(items);
      expect(JSON.stringify(buildFloor(n, items)) === JSON.stringify(floors[n])).toBe(true);
      expect(JSON.stringify(items)).toBe(given);
      expect(models() === before).toBe(true);
      expect(Object.isFrozen(floors[n])).toBe(true);
    }
  });
});

describe("the editor's changes", () => {
  const items = defaultItems(1);
  it("counts as the old site after the same edits", () => {
    expect(counts(buildFloor(1, items.filter(i => i.id !== "d3")))).toEqual([87, 177, 178]); // a bench goes
    expect(counts(buildFloor(1, items.filter(i => i.id !== "d2")))).toEqual([89, 177, 176]); // a table goes
    expect(counts(buildFloor(1, [...items, { ...item(1, "d56"), id: "new", x: 18, y: 7.6 }]))).toEqual([89, 178, 178]);
  });
  it("a chair takes its place away, or along with it", () => {
    for (const n of FLOORS) {
      const list = defaultItems(n), all = floors[n].places.length, stands = new Set(floors[n].objects.map(o => o.id));
      // (many of the list are not on the map: a room's model stands there)
      const chairs = list.filter(i => i.type === "chair" && stands.has(i.id) && at(floors[n], i.x, i.y).length === 1).filter((_, k) => k % 4 === 0);
      expect(chairs.length).toBeGreaterThan(1);
      for (const c of chairs) {
        expect(buildFloor(n, list.filter(i => i !== c)).places).toHaveLength(all - 1);
        const f = buildFloor(n, list.map(i => (i === c ? { ...c, x: c.x + 0.3 } : i)));
        expect(f.places).toHaveLength(all);
        expect(at(f, c.x + 0.3, c.y, 0.3 * M)).toHaveLength(1);
      }
    }
  }, 20_000);
  it.each(Object.keys(ITEM_TYPES) as ItemTypeId[])("%s can be put down", type => {
    const t = ITEM_TYPES[type], n = 2, put: FurnitureItem = { id: "new", type, x: 13.5, y: 8.9, L: t.L ?? 0.6, D: t.D ?? 0.6 };
    const f = buildFloor(n, [...defaultItems(n), put]), o = f.objects.find(q => q.id === "new")!;
    expect(o.room).toBe("m3");
    expect([o.ci, o.cj, o.L, o.D].every(v => Number.isFinite(v) && v > 0)).toBe(true);
    const drawn = f.things.filter(q => q.itemId === "new").length + f.flats.filter(q => q.itemId === "new").length + (f.walls.length - floors[n].walls.length);
    if (t.wall) expect(drawn).toBe(0);
    else expect(drawn).toBeGreaterThan(0);
  });
  it("what is put into a room with a model of its own stays there", () => {
    const plant: FurnitureItem = { id: "new", type: "plant-t", x: 15.8, y: 11, L: 0.6, D: 0.6 }, f = buildFloor(1, [...items, plant]);
    expect(f.things.filter(t => t.itemId === "new").map(t => t.room)).toEqual(["lecture"]);
    expect(f.leaves.length).toBeGreaterThan(floors[1].leaves.length);
    expect(counts(f)).toEqual([89, 177, 178]);
  });
  it("a table in Study Place is black on black steel, in the hall white", () => {
    const top = (x: number, y: number): string[] => buildFloor(1, [...items, { id: "new", type: "table", x, y, L: 1.2, D: 0.6 }]).things.find(t => t.itemId === "new")!.prims.map(p => p.c.join());
    expect(top(20.5, 12)).toContain(rgbOf("#ffffff").join());
    expect(new Set(top(23.5, 18.8))).toEqual(new Set([rgbOf("#36383c").join(), rgbOf("#141518").join()]));
  });
});
