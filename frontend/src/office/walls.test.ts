// The rooms' lines and the walls against the old site's (floor.testkit.ts), and how high they stand.
import { describe, expect, it } from "vitest";
import { PLANS, defaultItems } from "../config/plan";
import type { ItemTypeId } from "../config/plan";
import { FLOORS } from "../config/types";
import type { FloorNo } from "../config/types";
import { buildFloor } from "./floor";
import { digest, r, seatLine, spotLine, wallLines } from "./floor.testkit";
import { wallTop } from "./heights";
import { planLife } from "./people";
import { buildRooms, edgeOf } from "./rooms";
import { BACK_H, WALL_H, WALL_T } from "./storeys";
import type { FloorModel, Room, WallBox } from "./types";
import { columnWall, offWalls, wallPieces } from "./walls";

const roomLine = (q: Room): string => `${q.id} ${q.group} ${q.name}|${q.plan}|${q.caption} ${q.color} ${[q.i0, q.j0, q.w, q.d].map(r)} ${q.nested} ${q.sub} ${q.walls} ${q.label ? q.label.map(r) : "-"} ${q.doors.map(d => `${d.side}${r(d.at)}/${r(d.half)}>${d.to}${d.open ? "o" : ""}`).join(" ")}`;
type Gold = [number, string];
const GOLD: Record<FloorNo, Record<"rooms" | "lines" | "seats" | "spots" | "walls", Gold>> = {
  1: {
    rooms: [16, "c914e5c2fb23acaa4e29024bd53fd7e79e61b173"],
    lines: [19, "79e1a9ea4fc312c6c8155e690ed5654230f8ab3e"],
    seats: [91, "98596e40a4149d3971986c1a9ee9b1239db1af1b"],
    spots: [130, "30a290aacc1ac826011965805dbf46f3622ee60d"],
    // (one more than the old: Study Place's east wall is cut where floor 2's ends over it, VOID)
    walls: [51, "ab8434b495522bf8280a2b04639b64eafbcaedd7"],
  },
  2: {
    rooms: [16, "237385b60dd8d41cc960c8774e5b114e6fd8b10e"],
    lines: [24, "4ad7314b568dddd96ea85682d811b1e934f50927"],
    seats: [81, "ba86176827df4db38c58f156324d6956d6037d30"],
    spots: [97, "f336185ef481c668fd874b63caeed846196ac35c"],
    walls: [42, "2415dfd5f1d28c1077c06951a6a314a50631e7be"],
  },
};
const plans = { 1: buildRooms(PLANS[1]).rooms, 2: buildRooms(PLANS[2]).rooms };
const walls = { 1: buildFloor(1).walls, 2: buildFloor(2).walls };
const turns = Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).map(a => [Math.cos(a), Math.sin(a)] as const);

describe("the plan", () => {
  it.each(FLOORS)("floor %i: rooms with their doors, and the lines of walls between them", n => {
    expect(digest(plans[n].map(roomLine))).toEqual(GOLD[n].rooms);
    expect(digest(wallPieces(plans[n]).map(w => `${[...w.A, ...w.B].map(r)} ${w.n}`))).toEqual(GOLD[n].lines);
  });
  it.each(FLOORS)("floor %i: its people and free places before the rooms' models", n => {
    const life = planLife(PLANS[n], plans[n]);
    expect(digest(life.seats.map(seatLine))).toEqual(GOLD[n].seats);
    expect(digest(life.spots.map(spotLine))).toEqual(GOLD[n].spots);
  });
  it("closed rooms and classrooms", () => {
    expect(plans[1].filter(q => q.closed).map(q => q.id)).toEqual(["storage", "cleaning"]);
    expect(plans[1].filter(q => q.classroom).map(q => q.id)).toContain("kitchen");
    expect(plans[2].some(q => q.closed)).toBe(false);
  });
  it("a door off every wall is a mistake in the plan", () => {
    expect(() => edgeOf(plans[1][0]!, "v", -500, 0, 10)).toThrow(/has no wall/);
  });
});

describe("the walls", () => {
  it.each(FLOORS)("floor %i: the old boxes, colours and rises", n => {
    expect(digest(wallLines(walls[n]))).toEqual(GOLD[n].walls);
  });
  it("no box thinner than a hair, and no two in one place at any turn", () => {
    for (const n of FLOORS) {
      const list = walls[n].filter(w => w.grain === walls[n][0]!.grain);
      for (const w of list) expect(Math.min(w.b[2] - w.b[0], w.b[3] - w.b[1])).toBeGreaterThan(0.005);
      for (const [vc, vs] of turns)
        for (let k = 0; k < list.length; k++)
          for (let q = k + 1; q < list.length; q++) {
            const A = list[k]!, B = list[q]!, deep = (a: number): number => Math.min(A.b[a + 2]!, B.b[a + 2]!) - Math.max(A.b[a]!, B.b[a]!);
            const high = Math.min(wallTop(A, vc, vs), wallTop(B, vc, vs)) - Math.max(A.b[4], B.b[4]);
            if (Math.min(deep(0), deep(1), high) > 0.002) throw new Error(`floor ${n}: ${A.b} in ${B.b}`);
          }
    }
  });
  it("stand high at the back, low in front, both the same however a wall is cut", () => {
    const outer = (nx: number, ny: number): WallBox => walls[1].find(w => w.n?.[0] === nx && w.n[1] === ny && !w.n2 && !w.tall && !w.raise)!;
    expect([outer(0, -1), outer(-1, 0), outer(1, 0), outer(0, 1)].map(w => r(wallTop(w, 1, 0)))).toEqual([BACK_H, BACK_H, WALL_H, WALL_H]);
    const byStairs = walls[1].find(w => w.tall)!;
    for (const [vc, vs] of turns) expect(wallTop(byStairs, vc, vs)).toBe(BACK_H);
  });
  it("rise without a jump while the camera turns", () => {
    for (const w of [...walls[1], ...walls[2]])
      for (let a = 0, was = wallTop(w, 1, 0); a <= 360; a++) {
        const now = wallTop(w, Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180));
        expect(Math.abs(now - was)).toBeLessThan(0.2);
        was = now;
      }
  });
});

describe("the editor's walls", () => {
  const h = WALL_T / 2;
  it("are cut where a wall of the plan stands; a column is not", () => {
    const wall = [[-h, -5, h, 5]] as const;
    expect(offWalls([-3, 1, 3, 1.2], wall)).toEqual([[-3, 1, -h, 1.2], [h, 1, 3, 1.2]]);
    expect(offWalls([-0.5, 1, 0.5, 2], wall)).toEqual([[-0.5, 1, 0.5, 2]]);
  });
  it("a column by an outer wall goes to it and rises with it", () => {
    const c = columnWall([10, h + 0.05, 11, 1], wallPieces(plans[1]))!;
    expect([c.rect.map(r), c.n.map(v => v + 0)]).toEqual([[10, h, 11, 1], [0, -1]]);
    expect(columnWall([10, 3, 11, 4], wallPieces(plans[1]))).toBeNull();
  });
  it("a wall put across a room's wall stands in two pieces, glass too", () => {
    const put = (type: ItemTypeId): FloorModel => buildFloor(1, [...defaultItems(1), { id: "new", type, x: 5.1, y: 15.5, L: 2, D: 0.12 }]);
    const pieces = put("white").walls.filter(w => w.itemId === "new"), [west, east] = pieces.map(w => w.b);
    expect(pieces).toHaveLength(2);
    expect(r(east![0] - west![2])).toBe(r(WALL_T));
    expect(put("glass").things.filter(t => t.itemId === "new")).toHaveLength(2);
  });
});
