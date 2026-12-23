// What the rooms of models-2.test.ts give beside their boxes, and what stands in many of them: chairs, the laptop, the
// water corner. The numbers are the old v2 files', in metres; tools/golden/models-{2,3}.mjs compare the same with them.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { M, NORMAL, SIDES } from "../../config/types";
import type { Prim } from "../types";
import { chairPrims, turnPrims } from "./chair";
import type { ChairLook } from "./chair";
import { boxOf, makeRoom } from "./kit";
import type { ModelBuilder } from "./kit";
import { kitchen, kitchenRoom } from "./kitchen";
import { knuth, knuthRoom } from "./knuth";
import { LAPTOP_SCREEN, MACBOOK, laptopPrims } from "./laptop";
import { lecture, lectureRoom } from "./lecture";
import { PROXIMA, proxima } from "./proxima";
import { shannon, shannonRoom } from "./shannon";
import { SHOCKLEY, shockley } from "./shockley";
import { SIRIUS, sirius } from "./sirius";
import { STUDIO, studio } from "./studio";
import { TECHSUPPORT, techsupport } from "./techsupport";
import { TURING, turing } from "./turing";
import { WORKSPACE2, workspace2 } from "./workspace2";
import { WORKSPACE2E, workspace2e } from "./workspace2e";
import { WORKSPACE2W, workspace2w } from "./workspace2w";

const ROOMS = { kitchen, knuth, lecture, shannon, turing, shockley, proxima, sirius, studio, techsupport, workspace2, workspace2w, workspace2e };
const metres = (a: readonly number[], old: readonly number[]): void => expect(a.map(v => Number((v / M).toFixed(6)))).toEqual(old);

describe("what the floor needs of the rooms is in tiles, as the old floor had it", () => {
  it("areas the plan's furniture goes from: x0, y0, x1, y1", () => {
    metres(kitchenRoom.extra.area, [24.99, 0, 30.7, 6.59]);
    metres(knuthRoom.extra.area, [17.76, 0, 24.9, 6.13]);
    metres(lectureRoom.extra.area, [5.1, 10.1, 16.4, 19.6]);
    metres(shannonRoom.extra.areas.flat(), [24.9, 0, 30.7, 6.13, 24.9, 6.13, 30.7, 8.93]);
    metres(TURING.area, [0, 0, 5.52, 6.13]);
    metres(SHOCKLEY.area, [0, 9.24, 4.45, 18.09]);
    metres(PROXIMA.area, [4.45, 7.7, 7.4, 11.1]);
    metres(SIRIUS.area, [12.7, 7.7, 16.85, 11.1]);
    metres(STUDIO.area, [0, 6.65, 3.37, 10.1]);
    metres(TECHSUPPORT.area, [22.97, 0, 24.97, 5.57]);
    metres(WORKSPACE2.shelves, [5.55, 0.15, 6.3, 6.1]);
    metres(WORKSPACE2.corner, [6.1, 0.15, 7.15, 0.75]);
    metres(WORKSPACE2W.area, [6.32, 1.45, 11.2, 6.1]);
    metres(WORKSPACE2E.area, [12.2, 0.15, 17.75, 6.1]);
  });
  it("the plan's glass they draw themselves", () => {
    const k = knuthRoom.extra.glassLine, s = shannonRoom.extra.glassLine;
    expect([k.ax, s.ax]).toEqual([1, 0]);
    metres([k.lo, k.hi, k.c], [17.76, 25, 6.13]);
    metres([s.c, s.lo, s.hi], [24.9, 6.13, 8.93]);
    metres(PROXIMA.glassLine, [4.52, 7.33, 11.1]);
    metres(SIRIUS.glassLine, [12.77, 16.781, 11.1]);
    metres([SIRIUS.wallFace], [12.631]);
  });
  it("teachers' places and the one at the technical support, all looking north", () => {
    for (const [seat, at] of [[lectureRoom.extra.teacherSeat, [13.58, 19.14]], [shannonRoom.extra.teacherSeat, [29.7, 8.31]], [SHOCKLEY.teacherSeat, [3.45, 17.71]], [TECHSUPPORT.seat, [24.1, 1.2]]] as const) {
      metres([seat.i, seat.j], [...at]);
      expect([seat.kind, seat.flip, seat.back, seat.teacher]).toEqual(["desk", false, true, seat !== TECHSUPPORT.seat]);
    }
  });
  it("the Work Space: the pier, the cooler, the plan's table and chairs", () => {
    metres(WORKSPACE2.pier, [5.95, 0.11, 6.03, 0.71]);
    metres(WORKSPACE2.cooler, [7.8, 0.32]);
    metres([...WORKSPACE2.table.at, WORKSPACE2.table.from], [10.105, 0.3, 8.04]);
    metres(WORKSPACE2E.noChair.flat(), [17.235, 0.28, 16.97, 5.5125, 15.37, 3.5625]);
    metres(WORKSPACE2E.moved.flatMap(m => [...m.at, m.dy]), [15.37, 2.5875, 0.2825]);
    metres([...WORKSPACE2E.shift.from, WORKSPACE2E.shift.dx], [15.12, 2.1, 17.22, 6, -0.3]);
  });
  it("the lecture room's floor goes up to the back, 20 cm a row, and nowhere outside it", () => {
    const { heightAt, front } = lectureRoom.extra, at = (x: number, y: number): number => Number((heightAt(x * M, y * M) / M).toFixed(6));
    expect([5.2, 6.5, 7.8, 9.1, 10.4, 15].map(x => at(x, 15))).toEqual([0.8, 0.6, 0.4, 0.2, 0, 0]);
    expect([at(5.2, 10), at(5.2, 19.7), at(5, 15)]).toEqual([0, 0, 0]);
    metres(front, [15.2, 15]);
  });
});

it("a laptop stands on something of the thing it belongs to", () => {
  for (const [name, build] of Object.entries(ROOMS)) {
    const { things, laptops } = makeRoom(build);
    for (const l of laptops) {
      const under = things[l.thing]!.prims.filter(p => p.k === "box" && l.i > p.b[0] && l.i < p.b[2] && l.j > p.b[1] && l.j < p.b[3] && l.z - p.b[5] > -1e-9 && l.z - p.b[5] < 0.01 * M);
      expect(under.length, `${name} ${l.i} ${l.j}`).toBeGreaterThan(0);
    }
  }
});

it("the rooms come out the same every time", () => {
  for (const build of Object.values(ROOMS)) expect(makeRoom(build)).toEqual(makeRoom(build));
});

// ---------------------------------------------------------------- chairs, the laptop, the water corner
const num = (v: number): string => String(Number(v.toFixed(4)) || 0);
const nums = (a: readonly number[]): string => a.map(num).join(" ");
const digest = (prims: readonly Prim[]): string => {
  const lines = prims.map(p => `${p.k} ${p.k === "box" ? nums(p.b) : ""} | ${nums(p.c)} | ${[p.edge ? `edge ${nums(p.edge.c)} ${p.edge.a}` : "", p.surface === "grain" ? "grain" : ""].filter(Boolean).join(",")}`);
  return createHash("sha1").update(lines.sort().join("\n")).digest("hex").slice(0, 16);
};
const AS_IT_COMES: ChairLook = { style: null, tint: null, shell: null, high: false, black: false }, GREEN = [124, 156, 40];
// (the hashes are the OLD chairs': node tools/golden/models-2.mjs --golden)
const CHAIRS: readonly (readonly [look: Partial<ChairLook>, hash: string])[] = [
  [{}, "c6a45b34008c84b5"],
  [{ tint: GREEN }, "f4d833e3fd68ff5c"],
  [{ style: "gaming" }, "d7ca3ac67422b20e"],
  [{ style: "nest" }, "53524e310d8fe080"],
  [{ style: "nest", black: true }, "ad077bb4757f9fbe"],
  [{ style: "cantilever" }, "3c402cdbdb40b208"],
  [{ style: "cantilever", black: true }, "9005fdb977792063"],
  [{ style: "shell" }, "79de96fdbf8f382f"],
  [{ style: "shell", shell: GREEN, high: true }, "d5064d78ea71a6ff"],
  [{ style: "aframe" }, "525749f07efb6313"],
];
describe("chairs", () => {
  it("are the old ones", () => {
    for (const [look, hash] of CHAIRS) expect(digest(chairPrims({ ...AS_IT_COMES, ...look })), JSON.stringify(look)).toBe(hash);
  });
  it("are made once for a look", () => {
    expect(chairPrims({ ...AS_IT_COMES })).toBe(chairPrims({ ...AS_IT_COMES, style: "office" }));
    expect(chairPrims({ ...AS_IT_COMES, tint: GREEN })).not.toBe(chairPrims(AS_IT_COMES));
  });
  it("turned to a side they look there", () => {
    // (the front is the longer end of the frame: x -0.2.. to the back)
    const own = boxOf(chairPrims(AS_IT_COMES));
    for (const s of SIDES) {
      const b = boxOf(turnPrims(chairPrims(AS_IT_COMES), 7, 9, 0.5, NORMAL[s])), [fx, fy] = NORMAL[s];
      const ahead = fx > 0 ? b[2] - 7 : fx < 0 ? 7 - b[0] : fy > 0 ? b[3] - 9 : 9 - b[1];
      expect(ahead).toBeCloseTo(own[2], 9);
      expect([b[4], b[5]]).toEqual([0.5 + own[4], 0.5 + own[5]]);
    }
  });
});

it("the laptop: 304 x 215 mm, its lit screen the one that looks at who sits at it", () => {
  const prims = laptopPrims(), b = boxOf(prims), screen = prims[LAPTOP_SCREEN]!;
  metres([b[3] - b[1], b[5]], [MACBOOK.W, MACBOOK.lid]);
  metres([-b[0]], [MACBOOK.D / 2]);
  expect(screen.c).toEqual([62, 92, 132]);
  // nothing of the lid is before it
  expect(screen.k === "box" && prims.every(p => p === screen || p.k !== "box" || p.b[5] <= MACBOOK.base * M * 1.2 || p.b[0] >= screen.b[2] - 1e-9)).toBe(true);
});

describe("the water corner stands where it is put", () => {
  const box = (build: (m: ModelBuilder) => void): number[] => [...boxOf(makeRoom(build).things.flatMap(t => t.prims))].map(v => v / M);
  it("a cooler: 31 cm across its front, 33 deep, whatever side it looks to", () => {
    for (const face of SIDES) {
      const [x0, y0, x1, y1, z0, z1] = box(m => m.cooler(2, 3, { face, bottle: false })) as [number, number, number, number, number, number], along = face === "n" || face === "s";
      expect(x1 - x0).toBeCloseTo(along ? 0.31 : 0.33, 1);
      expect(y1 - y0).toBeCloseTo(along ? 0.33 : 0.31, 1);
      expect([z0, z1]).toEqual([0, 0.98]);
      expect(Math.abs(x0 - 2) + Math.abs(y0 - 3)).toBeLessThan(0.01);
    }
    expect(box(m => m.cooler(2, 3))[5]).toBeCloseTo(1.445, 2);
    expect(box(m => m.cooler(2, 3, { scale: 0.7, bottle: false }))[5]).toBeCloseTo(0.686, 6);
  });
  it("is as light as it was painted: the body like a wall, its front as given, round sides given back what their shade takes", () => {
    const prims = makeRoom(m => m.cooler(2, 3, { white: true })).things.flatMap(t => t.prims);
    expect(prims.filter(p => p.k === "box" && p.c[0] === 232).map(p => p.shade)).toEqual(["plain"]);
    expect(prims.filter(p => p.k === "box" && p.c[0] === 12).map(p => p.shade)).toEqual(["asis"]);
    expect(prims.filter(p => p.k === "lathe").every(p => p.shade === "round" && p.glow === 1.3)).toBe(true);
  });
  it("a tube of cups hangs on its face, a bin has its middle there", () => {
    const x = box(m => m.cupHolder(2, 3, { dir: -1 })), y = box(m => m.cupHolder(2, 3, { axis: "y", lift: -0.44 }));
    expect([x[2], y[1]]).toEqual([2, 3 - 1]);
    expect((x[1]! + x[3]!) / 2).toBeCloseTo(3, 6);
    expect((y[0]! + y[2]!) / 2).toBeCloseTo(3, 6);
    expect(y[4]).toBeCloseTo(x[4]! - 0.44, 6);
    const b = box(m => m.cupBin(2, 3, { scale: 0.78 }));
    expect((b[0]! + b[2]!) / 2).toBeCloseTo(2, 1);
    expect((b[1]! + b[3]!) / 2).toBeCloseTo(3, 1);
    expect(b[4]).toBe(0);
  });
});
