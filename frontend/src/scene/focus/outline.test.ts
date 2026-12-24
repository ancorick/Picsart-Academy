import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../config/types";
import { buildFloor } from "../../office/floor";
import { makeTurn, project, setTurn } from "../../view/camera/projection";
import { inside } from "./cut";
import { MAX_PIECES, RoomOutline, UP } from "./outline";

const floor = buildFloor(1),
  second = buildFloor(2),
  turn = makeTurn();
const at = (i: number, j: number, h = 0): Vec2 => project(turn, i, j, h, [0, 0]);
const roomOf = (name: string) => floor.rooms.filter((r) => r.name === name);
/** the middles of the line's pieces */
const middles = (o: RoomOutline): Vec2[] =>
  Array.from({ length: o.line.n }, (_, k) => {
    const a = o.line.at;
    return [(a[k * 12]! + a[k * 12 + 6]!) / 2, (a[k * 12 + 1]! + a[k * 12 + 7]!) / 2];
  });

describe("the outline of a room", () => {
  it("the Hall: its pieces, less the rooms inside it", () => {
    const hall = new RoomOutline(floor, "Hall");
    expect(hall.pieces).toBe(roomOf("Hall").length);
    expect(hall.shapes.n - hall.pieces).toBe(5); // (Green Space is three pieces)
    for (const a of [0, 0.4, Math.PI / 2, Math.PI, -2]) {
      setTurn(turn, a, floor.centre);
      hall.update(turn, 2.5);
      const [r] = roomOf("Grace Hopper"),
        [x, y] = at(r!.i0 + r!.w / 2, r!.j0 + r!.d / 2);
      expect(hall.lit(x, y)).toBe(false);
      expect(hall.line.n).toBeGreaterThan(8);
      expect(hall.line.n).toBeLessThan(MAX_PIECES);
      // nowhere through the middle of another piece
      for (const [mx, my] of middles(hall)) {
        let deep = 0;
        for (let k = 0; k < hall.pieces; k++)
          if ([-0.5, 0.5].every((d) => inside(hall.shapes, k, mx + d, my) && inside(hall.shapes, k, mx, my + d))) deep++;
        let hole = false;
        for (let k = hall.pieces; k < hall.shapes.n; k++) hole ||= inside(hall.shapes, k, mx + 0.01, my + 0.01) || inside(hall.shapes, k, mx - 0.01, my - 0.01);
        expect(deep === 0 || hole).toBe(true);
      }
    }
  });
  it.each([floor, second])("every room of a floor, at every quarter: its floor and who stands there are inside", (plan) => {
    for (const name of new Set(plan.rooms.map((r) => r.name).filter(Boolean)))
      for (let q = 0; q < 4; q++) {
        setTurn(turn, (q * Math.PI) / 2, plan.centre);
        const o = new RoomOutline(plan, name);
        o.update(turn, 2.5);
        expect(o.line.n).toBeGreaterThan(2);
        for (const r of plan.rooms)
          if (r.name === name) {
            const [x, y] = at(r.i0 + r.w / 2, r.j0 + r.d / 2);
            expect(x > o.box[0]! && x < o.box[2]! && y - UP + 1 > o.box[1]! && y < o.box[3]!).toBe(true);
          }
        expect([...o.line.at.subarray(0, o.line.n * 12), ...o.line.off.subarray(0, o.line.n * 8)].every(Number.isFinite)).toBe(true);
      }
  });
  it("one room by itself is one closed line round it", () => {
    setTurn(turn, 0, floor.centre);
    const name = floor.rooms.find((r) => r.classroom && !r.nested && floor.rooms.every((q) => q.nested !== r.id) && roomOf(r.name).length === 1)!.name,
      o = new RoomOutline(floor, name);
    o.update(turn, 2.5);
    expect([o.pieces, o.shapes.n]).toEqual([1, 1]);
    expect(o.line.n).toBe(o.shapes.start[1]);
    for (let k = 0; k < o.line.n; k++) {
      const next = ((k + 1) % o.line.n) * 12;
      expect(o.line.at[k * 12 + 6]).toBeCloseTo(o.line.at[next]!, 3);
      expect(o.line.off[k * 8 + 4]).toBeCloseTo(o.line.off[((k + 1) % o.line.n) * 8]!, 4);
    }
  });
  it("no such room: nothing", () => {
    const o = new RoomOutline(floor, "нет такой");
    o.update(turn, 2.5);
    expect([o.pieces, o.line.n]).toEqual([0, 0]);
  });
});
