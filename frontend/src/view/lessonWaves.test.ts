import { describe, expect, it } from "vitest";
import type { Room } from "../office/types";
import { createLessonWatch, LessonWaves, TapHops, waveDelay, WAVE_END, waveOf } from "./lessonWaves";

const room = (name: string, i0: number, j0: number, w: number, d: number): Room => ({
  id: `${name}${i0}`, group: "", name, plan: "", caption: "", noName: false, color: "#000000", i0, j0, w, d, walls: true,
  nested: null, doors: [], label: null, sub: false, tiled: false, closed: false, classroom: true,
});
const floor = { n: 1 as const, rooms: [room("Long", 10, 0, 20, 8), room("Two", 0, 0, 4, 10), room("Two", 0, 10, 6, 10)] };

describe("which lesson has just begun", () => {
  it("not those going when the map is first looked at", () => {
    const w = createLessonWatch();
    expect(w.look(1, ["A", "B"], true, true)).toEqual([]);
    expect(w.look(1, ["A", "B", "C"], true, true)).toEqual(["C"]);
    expect(w.look(1, ["A", "B", "C"], true, true)).toEqual([]);
    expect(w.look(1, ["B"], true, true)).toEqual([]);
    expect(w.look(1, ["A", "B"], true, true)).toEqual(["A"]);
  });
  it("not all of them when the schedule comes late", () => {
    const w = createLessonWatch();
    expect(w.look(1, [], false, true)).toEqual([]);
    expect(w.look(1, [], false, true)).toEqual([]);
    expect(w.look(1, ["A", "B"], true, true)).toEqual([]);
    expect(w.look(1, ["A", "B", "C"], true, true)).toEqual(["C"]);
  });
  it("not those begun while the floor was not shown", () => {
    const w = createLessonWatch();
    w.look(1, [], true, true);
    w.look(2, ["X"], true, false);
    expect(w.look(2, ["X", "Y"], true, false)).toEqual([]);
    expect(w.look(2, ["X", "Y"], true, true)).toEqual([]);
    expect(w.look(2, ["X", "Y", "Z"], true, true)).toEqual(["Z"]);
    expect(w.look(1, ["A"], true, false)).toEqual([]);
  });
  it("not when another hour is picked, but for a few", () => {
    const w = createLessonWatch();
    w.look(1, [], true, true);
    expect(w.look(1, ["A", "B", "C"], true, true, true)).toEqual(["A", "B", "C"]);
    expect(w.look(1, ["D", "E", "F", "G"], true, true, true)).toEqual([]);
    expect(w.look(1, ["H", "I", "J", "K"], true, true)).toHaveLength(4);
  });
});

describe("a wave along the room", () => {
  it("runs along its longer side, over all its pieces", () => {
    const long = waveOf(floor, "Long", 0)!,
      two = waveOf(floor, "Two", 0)!;
    expect([long.floor, long.alongX, long.lo, long.len]).toEqual([1, true, 10, 20]);
    expect([two.alongX, two.lo, two.len, two.rects.length]).toEqual([false, 0, 20, 2]);
    expect(waveOf(floor, "None", 0)).toBeNull();
    expect(waveDelay(long, 20, 4)).toBeCloseTo(0.325, 9);
    expect(waveDelay(two, 5, 15)).toBeCloseTo((15 / 20) * 0.65, 9);
    expect(waveDelay(two, 5, 5)).toBeNull(); // beside the narrower piece
    expect(waveDelay(long, 10.2, 4)).toBeNull(); // on the very edge
  });
  it("lifts people one after another and is over", () => {
    const w = new LessonWaves();
    w.start(waveOf(floor, "Long", 1000)!);
    expect(w.tick(1000)).toBe(true);
    expect(w.lift(1, 20, 4, 1000 + 325 + 200)).toBeCloseTo(0.448, 6);
    expect(w.lift(1, 20, 4, 1000 + 300)).toBe(0);
    expect(w.lift(2, 20, 4, 1525)).toBe(0);
    expect(w.lift(1, 2, 4, 1525)).toBe(0);
    expect(w.plate(1, "Long", 1100)).toBeGreaterThan(1.1);
    expect(w.plate(1, "Two", 1100)).toBe(1);
    expect(WAVE_END).toBe(1290);
    expect(w.tick(1000 + WAVE_END)).toBe(false);
    expect(w.plate(1, "Long", 1100)).toBe(1);
  });
});

describe("a person tapped", () => {
  it("hops, and anew at a second tap", () => {
    const h = new TapHops();
    h.start(7, 0);
    expect(h.lift(7, 230)).toBeCloseTo(0.96, 9);
    expect(h.lift(8, 230)).toBe(0);
    h.start(7, 400);
    h.start(9, 500);
    expect(h.lift(7, 630)).toBeCloseTo(0.96, 9);
    expect(h.tick(400 + 690)).toBe(true);
    expect([h.lift(7, 630), h.lift(9, 730)]).toEqual([0, 0.96]);
    expect(h.tick(500 + 690)).toBe(false);
  });
});
