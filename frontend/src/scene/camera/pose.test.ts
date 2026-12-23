import { OrthographicCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { FloorNo, Vec2 } from "../../config/types";
import { HEIGHT_SCALE } from "../../office/storeys";
import { pointOn } from "../../view/camera/places";
import { makeTurn, setTurn } from "../../view/camera/projection";
import { placeOf, type BuildingPoint } from "../../view/storeys";
import { applyPose } from "./pose";

const W = 1600,
  H = 900;

describe("the three.js camera", () => {
  it.each([
    [1, 1, "one", 0],
    [2, 2, "two", 0],
    [2, 1, "two", 0],
    [1, 2, "both", 31.4],
    [2, 1, "both", 12.5],
  ] as const)("floor %i shown, a point of floor %i, %s: the old map's pixels at every turn", (shown, n, mode, gap) => {
    const three = new OrthographicCamera(),
      target = new Vector3(),
      t = makeTurn(),
      p: Vec2 = [0, 0],
      at: BuildingPoint = [0, 0, 0],
      v = new Vector3();
    for (const a of [0, 0.4, Math.PI / 2, 2.2, Math.PI, 4, -Math.PI / 2, 7]) {
      const cam = { x: 120.5, y: -340.25, z: 0.63 + a / 10, a, aTo: a };
      setTurn(t, a, [24.5, 15.5]);
      applyPose(cam, t, W, H, shown, gap, three, target);
      for (const [i, j, h] of [
        [0, 0, 0],
        [30, 11, 2.5],
        [12.3, 28.7, 0.4],
      ] as const) {
        pointOn(t, shown, n as FloorNo, i, j, h, mode === "two" ? 1 : 0, gap, p);
        placeOf(n as FloorNo, i, j, h, mode === "two" ? 1 : 0, gap, at);
        v.set(at[0], at[1] * HEIGHT_SCALE, at[2]).project(three);
        expect(((v.x + 1) * W) / 2).toBeCloseTo(W / 2 + (p[0] - cam.x) * cam.z, 6);
        expect(((1 - v.y) * H) / 2).toBeCloseTo(H / 2 + (p[1] - cam.y) * cam.z, 6);
        expect(Math.abs(v.z)).toBeLessThan(1);
      }
    }
  });
});
