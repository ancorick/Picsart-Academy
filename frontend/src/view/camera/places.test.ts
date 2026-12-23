// The boxes, the flights to rooms and people, both floors and the change of floors against what the old page itself
// said (places.golden.json: taken from it in a browser, two windows, both floors, several turns).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { FloorNo, Vec2 } from "../../config/types";
import { BACK_H, STOREY } from "../../office/storeys";
import type { FloorModel, WallBox } from "../../office/types";
import { marksOf } from "../floorChange";
import { bothBoxes, fitOf, floorHull, gapFull, hullBox, hullInBuilding, makeBothBoxes, roundBoth, swapShift } from "./bounds";
import { CameraModel, type Cam } from "./model";
import { cardSide, findRoom, floorOfPerson, personPoint, personZoom, pointOn, roomGoal } from "./places";
import { makeTurn, setTurn, ZPX, type Turn } from "./projection";

type Box = [number, number, number, number];
type Both = { b1: Box; b2: Box; full: number };
interface Look {
  n: FloorNo;
  a: number;
  fit: { x: number; y: number; z: number };
  bb: Box;
  fitZ: number;
  homeZ: number;
  minZ: number;
  marks: Vec2[];
  /** the zoom before; the name; what goRoom said; where it flew */
  rooms: [number, string, string, number, number, number][];
  /** i, j, h; where trackPerson(…, 1.8) flew at zoom .7 */
  people: [number, number, number, number, number, number][];
  /** at full lift, at 100, at 0 */
  both: [Both, Both, Both];
}
interface Golden {
  floors: Record<FloorNo, { centre: Vec2; rooms: [string, number, number, number, number][]; walls: number[] }>;
  sizes: { W: number; H: number; looks: Look[]; swaps: [FloorNo, number, number, number, number][] }[];
}
const golden = JSON.parse(readFileSync(resolve(import.meta.dirname, "places.golden.json"), "utf8")) as Golden;

type Plan = Pick<FloorModel, "rooms" | "walls">;
const planOf = (n: FloorNo): Plan => {
  const { rooms, walls } = golden.floors[n],
    boxes: WallBox[] = [];
  for (let k = 0; k < walls.length; k += 4)
    boxes.push({ b: [walls[k]!, walls[k + 1]!, walls[k + 2]!, walls[k + 3]!, 0, 1.6], c: [0, 0, 0], grain: false, n: null, n2: null, tall: false, raise: 0, cut: 0, itemId: null });
  return { rooms: rooms.map(([name, i0, j0, w, d]) => ({ name, i0, j0, w, d }) as FloorModel["rooms"][number]), walls: boxes };
};
const plans: Record<FloorNo, Plan> = { 1: planOf(1), 2: planOf(2) },
  hulls: Record<FloorNo, Float64Array> = { 1: floorHull(plans[1]), 2: floorHull(plans[2]) },
  centre = (n: FloorNo): Vec2 => golden.floors[n].centre;
const turnOf = (n: FloorNo, a: number): Turn => {
  const t = makeTurn();
  setTurn(t, a, centre(n));
  return t;
};
const near = (is: ArrayLike<number>, was: ArrayLike<number>, by = 1e-6): void => {
  expect(is.length).toBe(was.length);
  for (let k = 0; k < is.length; k++) expect(Math.abs(is[k]! - was[k]!), `${k}: ${is[k]} for ${was[k]}`).toBeLessThan(by);
};
function modelOf(n: FloorNo, W: number, H: number, a: number): CameraModel {
  const cam: Cam = { x: 0, y: 0, z: 1, a, aTo: a };
  return new CameraModel(cam, {
    W,
    H,
    whole: false,
    calm: false,
    turn: makeTurn(),
    centre: centre(n),
    box(_a, out) {
      hullBox(this.turn, hulls[n], BACK_H, out);
      return true;
    },
  });
}

for (const { W, H, looks, swaps } of golden.sizes)
  describe(`the old page at ${W}x${H}`, () => {
    for (const look of looks)
      it(`floor ${look.n}, turn ${look.a.toFixed(2)}`, () => {
        const { n, a } = look,
          t = turnOf(n, a),
          m = modelOf(n, W, H, a);
        near(hullBox(t, hulls[n], BACK_H, new Float64Array(4)), look.bb);
        near([m.fitZ(), m.homeZ(), m.minZ()], [look.fitZ, look.homeZ, look.minZ]);
        m.fitView(true);
        near([m.cam.x, m.cam.y, m.cam.z], [look.fit.x, look.fit.y, look.fit.z]);

        // the marks of floor 1's part on the screen, seen from both floors
        const p: Vec2 = [0, 0];
        const marks = marksOf((i, j, out) => {
          pointOn(m.env.turn, n, 1, i, j, 0, n === 2 ? "two" : "one", 0, p);
          m.toScreen(p[0], p[1], out);
        }, new Float64Array(18));
        near(marks, look.marks.flat());

        // (between two quarters the old page kept the other floor's box of an earlier frame, building.js boxOf: what it said
        // there is of another turn, so only the shown floor's own box is compared)
        const settled = Math.abs(Math.sin(2 * a)) < 1e-6;
        look.both.forEach((was, k) => {
          const is = bothBoxes(t, n, hulls[1], hulls[2], [null, 100, 0][k]!, makeBothBoxes());
          if (settled || n === 1) near(is.b1, was.b1);
          if (settled || n === 2) near(is.b2, was.b2);
          if (settled) near([is.full], [was.full]);
        });
        const w1 = hullInBuilding(1, hulls[1]),
          w2 = hullInBuilding(2, hulls[2]);
        if (settled) near([gapFull(w1, w2, t.c, t.s) * ZPX], [look.both[0].full]);

        const goal = { x: 0, y: 0, z: 0 };
        for (const [z, name, said, x, y, to] of look.rooms) {
          m.cam.z = z;
          expect(findRoom(plans as Record<FloorNo, FloorModel>, n, `  ${name.toUpperCase()} `)).toEqual({ floor: n, name: said });
          expect(roomGoal(m, plans[n].rooms, name, goal)).toBe(true);
          near([goal.x, goal.y, goal.z], [x, y, to]);
        }
        for (const [i, j, h, x, y, z] of look.people) {
          personPoint(t, n, { floor: n, i, j, z: h }, p);
          near([p[0], p[1], personZoom(0.7, 1.8)], [x, y, z]);
        }
      });
    it("the shown floor swapped, the picture staying", () => {
      for (const [to, a, lift, dx, dy] of swaps) {
        const from: FloorNo = to === 1 ? 2 : 1;
        near(swapShift(turnOf(from, a), to, centre(to), lift, [0, 0]), [dx, dy]);
      }
    });
  });

describe("places", () => {
  it("a room is looked for on the first floor asked, then on the other", () => {
    const floors = { 1: { rooms: [{ name: "Hall" }] }, 2: { rooms: [{ name: "" }, { name: "Alan  Turing" }, { name: "hall" }] } } as unknown as Record<FloorNo, FloorModel>;
    expect(findRoom(floors, 1, "HALL")).toEqual({ floor: 1, name: "Hall" });
    expect(findRoom(floors, 2, "Hall")).toEqual({ floor: 2, name: "hall" });
    expect(findRoom(floors, 1, " alan turing")).toEqual({ floor: 2, name: "Alan  Turing" });
    expect(findRoom(floors, 1, "")).toBeNull();
    expect(findRoom(floors, 1, "Nobody")).toBeNull();
    expect(roomGoal(modelOf(1, 1600, 900, 0), floors[1].rooms, "Nobody", { x: 0, y: 0, z: 0 })).toBe(false);
  });
  it("a sheet over the foot leaves a room less height", () => {
    const m = modelOf(1, 440, 950, 0),
      goal = { x: 0, y: 0, z: 0 },
      room = plans[1].rooms.find((r) => r.name && r.w < 8)!;
    m.cam.z = 0.1;
    roomGoal(m, plans[1].rooms, room.name, goal);
    const before = goal.z;
    m.cover(700);
    roomGoal(m, plans[1].rooms, room.name, goal);
    expect(goal.z).toBeLessThan(before);
    expect(cardSide(899)).toBe(0);
    expect(cardSide(900)).toBe(330);
  });
  it("the floor somebody is on", () => {
    const body = { floor: 1, s: 0, pose: 1 } as const;
    expect(floorOfPerson({ gone: false }, body)).toBe(1);
    expect(floorOfPerson({ gone: true }, body)).toBe(0);
    expect(floorOfPerson({ gone: false }, { ...body, pose: 0 })).toBe(0);
    expect(floorOfPerson({ gone: false }, { ...body, floor: 0, s: 0.5 })).toBe(1);
    expect(floorOfPerson({ gone: false }, { ...body, floor: 0, s: 0.51 })).toBe(2);
  });
  it("somebody at the top of the flight stands on floor 2's landing", () => {
    // the old page's own two points of the flight (flights.js flightPoint): floor 1's plan and floor 2's
    const t = turnOf(2, 0.4),
      p = personPoint(t, 2, { floor: 0, i: 27.24, j: 19.6, z: STOREY }, [0, 0]),
      q = personPoint(t, 2, { floor: 2, i: 27.768, j: 10.74 * 1.6, z: 0 }, [0, 0]);
    expect(Math.abs(p[0] - q[0])).toBeLessThan(1.5);
    expect(Math.abs(p[1] - q[1])).toBeLessThan(1.5);
  });
});

describe("boxes", () => {
  it("the picture does not move when the shown floor is swapped: any point of both, at any turn", () => {
    for (const a of [0, 0.5, 1.6, 3, 5.1])
      for (const to of [1, 2] as const) {
        const from: FloorNo = to === 1 ? 2 : 1,
          gap = 3.3,
          was = turnOf(from, a),
          is = turnOf(to, a),
          shift = swapShift(was, to, centre(to), gap * ZPX, [0, 0]);
        for (const [n, i, j, h] of [[1, 3, 4, 0], [2, 40, 22, 1.5], [1, 30, 9, 3]] as const) {
          const p = pointOn(was, from, n, i, j, h, "both", gap, [0, 0]),
            q = pointOn(is, to, n, i, j, h, "both", gap, [0, 0]);
          near([q[0] - p[0], q[1] - p[1]], shift, 1e-9);
        }
        expect([was.cx, was.cy]).toEqual(centre(from));
      }
  });
  it("round both: 26 px between them at their full lift", () => {
    const b = bothBoxes(turnOf(1, 0), 1, hulls[1], hulls[2], null, makeBothBoxes()),
      all = roundBoth(b, new Float64Array(4));
    expect(b.b1[1]! - b.b2[3]!).toBeCloseTo(26, 9);
    expect(all[1]).toBe(b.b2[1]);
    expect(all[3]).toBe(b.b1[3]);
  });
  it("a hull has no point more than it needs, and an empty plan none", () => {
    expect(hulls[1].length).toBeLessThan(40);
    expect(floorHull({ rooms: [], walls: [] }).length).toBe(0);
    const square = { name: "a", i0: 0, j0: 0, w: 2, d: 1 } as FloorModel["rooms"][number];
    expect([...floorHull({ rooms: [square, { ...square, w: 0 }, { ...square, w: 1 }], walls: [] })]).toEqual([0, 0, 2, 0, 2, 1, 0, 1]);
  });
  it("fitOf finds the move that was made", () => {
    const a = [0, 0, 100, 20, 40, 300],
      b = a.map((v, k) => 1.05 * v + (k % 2 ? -7 : 12));
    const f = fitOf(a, b)!;
    near([f.s, f.tx, f.ty], [1.05, 12, -7], 1e-9);
    expect(fitOf(a, null)).toBeNull();
    expect(fitOf([1, 1, 1, 1], [1, 1, 1, 1])).toBeNull();
  });
});
