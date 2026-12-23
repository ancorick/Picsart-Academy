import { describe, expect, it } from "vitest";
import { fitOf, leftAlpha, leftPlace, MARKS, marksOf, startPose } from "./floorChange";

const grid = marksOf((i, j, out) => {
  out[0] = i * 10;
  out[1] = j * 20;
}, new Float64Array(MARKS * 2));

describe("a change of floors", () => {
  it("looks up nine points over the part seen from both", () => {
    expect(grid).toHaveLength(18);
    expect(grid[0]).toBeCloseTo((5.1 + 19.89 * 0.1) * 16, 6);
    expect(grid[1]).toBeCloseTo((8.68 + 10.92 * 0.1) * 32, 6);
    expect(grid[3]).toBeCloseTo((8.68 + 10.92 * 0.5) * 32, 6);
    expect(grid[16]).toBeCloseTo((5.1 + 19.89 * 0.9) * 16, 6);
  });

  it("finds the scale and the shift between two pictures", () => {
    const fit = fitOf(grid, grid.map((v, k) => v * 1.055 + (k % 2 ? -7 : 30)));
    expect(fit!.s).toBeCloseTo(1.055, 9);
    expect(fit!.tx).toBeCloseTo(30, 6);
    expect(fit!.ty).toBeCloseTo(-7, 6);
    expect(fitOf(grid, null)).toBeNull();
    expect(fitOf(new Float64Array(18), grid)).toBeNull(); // all in one point
    expect(fitOf(grid, grid.map((v) => -v))).toBeNull(); // turned over
    expect(fitOf([1, 2], [1, 2])).toBeNull();
  });

  it("starts the camera where the first floor stays", () => {
    const home = { x: 40, y: 80, z: 0.6 },
      W = 1600,
      H = 900,
      // a camera-px point on the screen, by a pose
      seen = (p: { x: number; y: number; z: number }, X: number, Y: number): number[] => [W / 2 + (X - p.x) * p.z, H / 2 + (Y - p.y) * p.z],
      fit = { s: 1.2, tx: 13, ty: -21 },
      from = startPose(fit, home, W, H);
    // where the new picture has a point, less the fit, is where the start has it
    const [x, y] = seen(home, 300, -200) as [number, number],
      [a, b] = seen(from, 300, -200) as [number, number];
    expect(a * fit.s + fit.tx).toBeCloseTo(x, 6);
    expect(b * fit.s + fit.ty).toBeCloseTo(y, 6);
  });

  it("lets the frame left go with the camera and fade", () => {
    const out = { k: 0, x: 0, y: 0 },
      left = { x: 10, y: 20, z: 0.5 };
    leftPlace(left, left, 1600, 900, out);
    expect(out).toEqual({ k: 1, x: 0, y: 0 });
    leftPlace(left, { x: 30, y: 20, z: 1 }, 1600, 900, out);
    expect(out).toEqual({ k: 2, x: -820, y: -450 });
    expect([leftAlpha(0, true), leftAlpha(230, true), leftAlpha(460, true)]).toEqual([1, 0.5, 0]);
    expect([leftAlpha(0, false), leftAlpha(260, false), leftAlpha(520, false)]).toEqual([1, 1 - 0.5 * 1.15, 0]);
  });
});
