import { describe, expect, it } from "vitest";
import { SHADE } from "../../office/geom/types";
import { BAG_STEPS, shadeOf } from "./shade";

// 01-solids.md 2.3: a side that looks to the right of the screen, one that looks to the left, a top
const RIGHT = [1, 0, 0] as const,
  LEFT = [0, 1, 0] as const,
  TOP = [0, 0, 1] as const;

describe("shadeOf", () => {
  it("has the old map's factors at a quarter turn", () => {
    const k = (model: number, n: readonly [number, number, number]): number => shadeOf(model, ...n).k;
    expect(k(SHADE.plain, RIGHT)).toBeCloseTo(0.857, 3);
    expect(k(SHADE.plain, LEFT)).toBeCloseTo(0.668, 3);
    expect(k(SHADE.thing, RIGHT)).toBeCloseTo(0.752, 3);
    expect(k(SHADE.thing, LEFT)).toBeCloseTo(0.55, 3);
    expect(k(SHADE.thing, TOP)).toBeCloseTo(0.9983, 3);
    expect(k(SHADE.asis, LEFT)).toBe(1);
  });
  it("has them when one side faces the camera", () => {
    const s = Math.SQRT1_2;
    expect(shadeOf(SHADE.plain, s, s, 0).k).toBeCloseTo(0.755, 3);
    expect(shadeOf(SHADE.thing, s, s, 0).k).toBeCloseTo(0.55, 3);
  });
  it("lets the bean bag go in steps, darker in its folds", () => {
    const { k } = shadeOf(SHADE.bag, ...TOP, 255);
    expect(k * BAG_STEPS).toBeCloseTo(Math.round(k * BAG_STEPS), 9);
    expect(shadeOf(SHADE.bag, ...TOP, 128).k).toBeLessThan(k);
  });
  it("gives the sofa its sheen where it turns from the eye, its plinth none", () => {
    expect(shadeOf(SHADE.velvet, ...RIGHT, 0).add).toBe(0);
    expect(shadeOf(SHADE.velvet, ...RIGHT, 255).add).toBeGreaterThan(0);
    expect(shadeOf(SHADE.velvet, 0.55, 0.55, 0.63, 255).add).toBeCloseTo(0, 3);
  });
});
