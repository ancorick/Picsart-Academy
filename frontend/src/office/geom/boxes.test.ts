import { describe, expect, it } from "vitest";
import type { Box6 } from "../types";
import { DIR, FaceTable, coplanar, hiddenFaces } from "./boxes";
import type { Solid } from "./boxes";
import { STILL } from "./rules";
import type { Moves } from "./rules";
import { MODE } from "./types";

const FOLDS: Moves = { ...STILL, mode: MODE.fold, n: [1, 0, 0, 0], foot: 0, top: 3 }, HANGS: Moves = { ...STILL, mode: MODE.cut, n: [0, -1, 0, 0] };
const solid = (b: Box6, moves: Moves = STILL, clear = false): Solid => ({ b, moves, clear });
const hid = (...s: Solid[]): string[] => Array.from({ length: s.length }, (_, k) => [...hiddenFaces(s).subarray(5 * k, 5 * k + 5)].map((h, d) => (h ? "nesw^"[d] : "")).join(""));

describe("faces nobody sees", () => {
  it("two boxes side by side lose what they touch by, the smaller one's only when it is covered whole", () => {
    expect(hid(solid([0, 0, 1, 1, 0, 1]), solid([1, 0, 2, 1, 0, 1]))).toEqual(["e", "w"]);
    expect(hid(solid([0, 0, 1, 1, 0, 1]), solid([1, 0.2, 2, 0.8, 0, 1]))).toEqual(["", "w"]);
    expect(hid(solid([0, 0, 1, 1, 0, 1]), solid([0, 1.01, 1, 2, 0, 1]))).toEqual(["", ""]);
  });
  it("a box under another loses its top, one within another all it has", () => {
    expect(hid(solid([0, 0, 1, 1, 0, 1]), solid([-0.1, -0.1, 1.1, 1.1, 1, 1.2]))).toEqual(["^", ""]);
    expect(hid(solid([0.2, 0.2, 0.8, 0.8, 0, 0.5]), solid([0, 0, 1, 1, 0, 1]))).toEqual(["nesw^", ""]);
  });
  it("faces in one plane are not each other's cover", () => {
    expect(hid(solid([0, 0, 1, 1, 0, 1]), solid([0, 0, 1, 1, 0, 1]))).toEqual(["", ""]);
  });
  it("what folds keeps its top, and hides nothing of what stands", () => {
    expect(hid(solid([0, 0, 1, 1, 0, 1], FOLDS), solid([0, 0, 1, 1, 1, 3], FOLDS))).toEqual(["", ""]);
    expect(hid(solid([0, 0, 1, 1, 0, 1]), solid([1, 0, 2, 1, 0, 1], FOLDS))).toEqual(["", ""]);
  });
  it("glass hides glass, never what stands behind it", () => {
    expect(hid(solid([0, 0, 1, 1, 0, 1]), solid([1, 0, 2, 1, 0, 1], STILL, true))).toEqual(["", "w"]);
    expect(hid(solid([0, 0, 1, 1, 0, 1], STILL, true), solid([1, 0, 2, 1, 0, 1], STILL, true))).toEqual(["e", "w"]);
  });
});

/** Tops at height 1: [x0, x1, y0, y1, colour, thing, plane?, moves?] */
type Row = [number, number, number, number, number, number, number?, Moves?];
function settle(...rows: Row[]): { out: number[]; gone: number[]; moved: number } {
  const F = new FaceTable();
  for (const [x0, x1, y0, y1, paint, thing, plane = 1, moves = STILL] of rows) F.put(DIR.up, plane, x0, x1, y0, y1, true, paint, thing, moves);
  const { moved } = coplanar(F);
  return { out: [...F.out.subarray(0, F.n)].map(v => Math.round(v * 1e4) / 1e4), gone: [...F.gone.subarray(0, F.n)], moved };
}
describe("faces in one plane", () => {
  it("of two colours the later one comes out, a third one over both comes out twice", () => {
    expect(settle([0, 2, 0, 2, 1, 1], [1, 3, 1, 3, 2, 2])).toEqual({ out: [0, 0.002], gone: [0, 0], moved: 1 });
    expect(settle([0, 2, 0, 2, 1, 1], [1, 3, 1, 3, 2, 2], [1, 2, 1, 2, 3, 3]).out).toEqual([0, 0.002, 0.004]);
  });
  it("hung things step finer", () => {
    expect(settle([0, 2, 0, 2, 1, 1], [1, 3, 1, 3, 2, 2, 1, HANGS]).out).toEqual([0, 0.0006]);
  });
  it("one colour, a seam, another plane, another way of looking: nothing is moved", () => {
    expect(settle([0, 2, 0, 2, 1, 1], [1, 3, 1, 3, 1, 2]).moved).toBe(0);
    expect(settle([0, 2, 0, 2, 1, 1], [2, 3, 0, 2, 2, 2]).moved).toBe(0);
    expect(settle([0, 2, 0, 2, 1, 1], [0, 2, 0, 2, 2, 2, 1.01]).moved).toBe(0);
  });
  it("of one thing, what is wholly under a later face is left out, a double too", () => {
    expect(settle([0.5, 1, 0.5, 1, 1, 1], [0, 2, 0, 2, 2, 1]).gone).toEqual([1, 0]);
    expect(settle([0, 2, 0, 2, 1, 1], [0.5, 1, 0.5, 1, 1, 1]).gone).toEqual([0, 1]);
    expect(settle([0.5, 1, 0.5, 1, 1, 1], [0, 2, 0, 2, 2, 2]).gone).toEqual([0, 0]);
  });
  it("the table grows", () => {
    const F = new FaceTable();
    for (let k = 0; k < 5000; k++) F.put(DIR.up, 1, 2 * k, 2 * k + 1, 0, 1, true, k, k, STILL);
    F.put(DIR.up, 1, 0, 1, 0, 1, true, -1, -1, STILL);
    expect(coplanar(F)).toEqual({ moved: 1, gone: 0 });
    expect(F.out[5000]).toBeCloseTo(0.002, 6);
  });
});
