import { describe, expect, it } from "vitest";
import type { LaptopPlace } from "../../office/geom/types";
import type { Person } from "../../sim/types";
import { Laptops } from "./laptops";
import { ROLE } from "../../office/geom/types";

const place = (k: number, more: Partial<LaptopPlace> = {}): LaptopPlace => ({ x: k, y: 1, z: 2, turn: 0, phase: k / 10, always: false, thing: k + 1, inPart: k < 2, ...more });
const sitter = (laptops: number[], more: object = {}): Person => ({ sitAt: { laptops }, moving: false, gone: false, now: { floor: 1 }, ...more }) as unknown as Person;
/** which of them are drawn: their x */
const drawn = (l: Laptops): number[] => {
  const spot = l.geometry.getAttribute("aSpot");
  return Array.from({ length: l.geometry.instanceCount }, (_, i) => spot.getX(i));
};

describe("Laptops", () => {
  const list = [place(0), place(1), place(2), place(3, { always: true })];
  it("stand only before who sits, some always", () => {
    const l = new Laptops(1, list);
    l.update([], 0);
    expect(drawn(l)).toEqual([3]);
    l.update([sitter([1])], 1);
    expect(drawn(l)).toEqual([1, 3]);
    l.update([sitter([1], { moving: true }), sitter([2], { gone: true }), sitter([0], { now: { floor: 2 } })], 2);
    expect(drawn(l)).toEqual([3]);
  });
  it("are looked over at most every 110 ms, at once when the picture changes", () => {
    const l = new Laptops(1, list);
    l.update([], 0);
    l.update([sitter([1])], 0.05);
    expect(drawn(l)).toEqual([3]);
    l.setPart(true);
    l.update([sitter([1, 2])], 0.06);
    expect(drawn(l)).toEqual([1]);
    l.hideOn(2, true);
    l.update([sitter([1])], 0.07);
    expect(drawn(l)).toEqual([]);
  });
  it("have one lit screen, towards who sits", () => {
    const g = new Laptops(1, list).geometry,
      look = g.getAttribute("aLook"),
      normal = g.getAttribute("normal"),
      lit = Array.from({ length: look.count }, (_, v) => v).filter((v) => look.getW(v) === ROLE.screen);
    expect(lit.length).toBe(4);
    expect(lit.every((v) => normal.getX(v) < -0.7)).toBe(true);
  });
});
