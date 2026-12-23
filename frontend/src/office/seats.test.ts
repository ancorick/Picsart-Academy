import { describe, expect, it } from "vitest";
import { M } from "../config/types";
import { beanBagPrims } from "./models/bag";
import { chairPrims, turnPrims } from "./models/chair";
import { boxOf } from "./models/kit";
import type { ChairStyle } from "./models/kit";
import { nearBoxes, seatFaces } from "./seats";
import type { FloorModel, Place, Prim, Thing } from "./types";

const thing = (prims: readonly Prim[]): Thing => ({
  prims,
  at: [0, 0, 0],
  box: boxOf(prims),
  grow: "thing",
  hops: true,
  layer: "both",
  room: null,
  itemId: null,
  casts: true,
});
const box = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number): Prim => ({ k: "box", c: [0, 0, 0], b: [x0, y0, x1, y1, z0, z1] });
const place = (i: number, j: number, flip: boolean, back: boolean, more: Partial<Place> = {}): Place => ({
  id: 0,
  kind: "desk",
  room: "r",
  i,
  j,
  flip,
  back,
  teacher: false,
  standing: false,
  sofa: false,
  laptops: [],
  ...more,
});
const floor = (things: Thing[], places: Place[], more: Partial<FloorModel> = {}): FloorModel => ({
  n: 1,
  rooms: [],
  byId: new Map(),
  objects: [],
  seats: [],
  spots: [],
  places,
  benches: [],
  bySofa: null,
  walls: [],
  things,
  flats: [],
  laptops: [],
  leaves: [],
  steam: [],
  closed: [],
  signs: [],
  plates: [],
  bounds: [0, 0, 12, 10],
  centre: [6, 5],
  heightAt: () => 0,
  ...more,
});
const chair = (i: number, j: number, dir: readonly [number, number], style: ChairStyle | null = null): Thing =>
  thing(turnPrims(chairPrims({ style, tint: null, shell: null, high: false, black: false }), i, j, 0, dir));
/** where a sitter is by the middle of a chair (floor.js: .15 m before it looking to plus, .04 looking to minus) */
const K = 0.15 * M,
  KB = -0.04 * M;

describe("a seat's face", () => {
  it("is the office chair's own, whichever way it looks", () => {
    const f = floor(
      [chair(3, 3, [0, 1]), chair(6, 3, [0, -1]), chair(3, 7, [1, 0]), chair(6, 7, [-1, 0])],
      [place(3, 3 + K, false, false), place(6, 3 + KB, false, true), place(3 + K, 7, true, false), place(6 + KB, 7, true, true)],
    );
    const [south, north, east, west] = seatFaces(f).places;
    for (const [s, dirX, dirZ] of [[south, 0, 1], [east, 1, 0]] as const) {
      expect(s).toMatchObject({ dirX, dirZ });
      expect(s!.front).toBeCloseTo(0.064, 3);
      expect(s!.back).toBeCloseTo(-0.496, 3);
    }
    for (const [s, dirX, dirZ] of [[north, 0, -1], [west, -1, 0]] as const) {
      expect(s).toMatchObject({ dirX, dirZ });
      expect(s!.front).toBeCloseTo(0.24, 3);
      expect(s!.back).toBeCloseTo(-0.32, 3);
    }
  });
  it("holds the seat and leaves the back out for every chair there is", () => {
    for (const style of ["gaming", "nest", "cantilever", "shell", "aframe"] as const) {
      const s = seatFaces(floor([chair(3, 3, [0, 1], style)], [place(3, 3 + K, false, false)])).places[0]!;
      expect(s.front, style).toBeGreaterThan(0);
      expect(s.front, style).toBeLessThan(0.13);
      expect(s.back, style).toBeLessThan(-0.44);
      expect(s.back, style).toBeGreaterThan(-0.56);
    }
  });
  it("stands before a table that hangs over the seat's edge", () => {
    const table = thing([box(2, 3 + K + 0.05, 4, 5, 0.7 * M, 0.75 * M)]);
    const s = seatFaces(floor([chair(3, 3, [0, 1]), table], [place(3, 3 + K, false, false)])).places[0]!;
    expect(s.front).toBeCloseTo(0.03, 3);
  });
  it("has all of a bean bag under its sitter", () => {
    const bag = thing(beanBagPrims(3, 3, () => [200, 0, 0]));
    const s = seatFaces(floor([bag], [place(3 * M, 3 * M, true, true)])).places[0]!;
    expect(s.front).toBeCloseTo(3 * M - bag.box[0], 6);
    expect(-s.back).toBeCloseTo(bag.box[2] - 3 * M, 6);
  });
  it("is an office chair's where no seat is found, none where nobody sits", () => {
    const f = seatFaces(floor([], [place(3, 3, false, true), place(3, 3, false, true, { kind: "stand" })]));
    expect(f.places).toEqual([{ dirX: 0, dirZ: -1, front: 0.24, back: -0.32 }, null]);
  });
  it("of a bench is its two edges", () => {
    const f = seatFaces(floor([], [], { benches: [{ rect: [1, 2, 5, 2.8], flip: false, back: true }] })).benches[0]!;
    expect(f).toMatchObject({ dirX: 0, dirZ: -1 });
    expect(f.front).toBeCloseTo(0.4);
    expect(f.back).toBeCloseTo(-0.4);
  });
});

describe("what is near", () => {
  it("is listed in every cell it reaches, and nothing else", () => {
    const n = nearBoxes(floor([thing([box(5, 5, 6, 6, 0, 1)]), thing([box(8, 8, 9, 9, 0, 0.05)])], []));
    expect(n.boxes.length).toBe(6); // (a sheet of paper on the floor hides nobody)
    const at = (i: number, j: number): number[] => {
      const k = (Math.floor(j) - n.z0) * n.cols + Math.floor(i) - n.x0;
      return [...n.list.slice(n.start[k], n.start[k + 1])];
    };
    expect(at(5.5, 5.5)).toEqual([0]);
    expect(at(4.1, 7.1)).toEqual([0]);
    expect(at(2.5, 5.5)).toEqual([]);
    expect(n.start.at(-1)).toBe(n.list.length);
  });
  it("counts a booth's partitions with the walls, not its table or its roof", () => {
    const n = nearBoxes(floor([thing([box(1, 1, 6, 3, 3.1, 3.3), box(2, 1.5, 3, 3, 1.1, 1.2), box(1, 1, 1.2, 3, 0.3, 3.1)])], []));
    expect(n.walls).toBe(1);
    expect(n.boxes[2]).toBeCloseTo(1.2);
  });
  it("tells a large thing by its parts: one may stand inside of its outline", () => {
    const n = nearBoxes(floor([thing([box(1, 1, 6, 2, 0, 1), box(1, 1, 2, 6, 0, 1)])], []));
    expect(n.boxes.length).toBe(12);
  });
});
