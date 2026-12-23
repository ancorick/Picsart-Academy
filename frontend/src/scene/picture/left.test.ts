import { describe, expect, it } from "vitest";
import { leftAlpha, leftPlace } from "./left";

describe("the frame left", () => {
  it("covers all at first, nothing at the end, never grows", () => {
    for (const ease of ["smooth", "cubic"] as const) {
      expect(leftAlpha(0, ease)).toBe(1);
      expect(leftAlpha(1, ease)).toBe(0);
      expect(leftAlpha(7, ease)).toBe(0);
      for (let p = 0; p < 1; p += 0.01) expect(leftAlpha(p + 0.01, ease)).toBeLessThanOrEqual(leftAlpha(p, ease));
    }
  });
  it("fades as the old site's: half gone in the middle when smooth, a little more when cubic", () => {
    expect(leftAlpha(0.5, "smooth")).toBeCloseTo(0.5);
    expect(leftAlpha(0.5, "cubic")).toBeCloseTo(1 - 1.15 * 0.5);
  });
  it("lies where the old canvas drew it: x' = k x + (W/2)(1-k) + (x0 - x) z", () => {
    const W = 1600,
      H = 900,
      was = { x: 100, y: -40, z: 0.6 },
      now = { x: 130, y: -10, z: 0.75, W, H },
      out = { x: 0, y: 0, z: 0 };
    leftPlace(was, now, out);
    const k = now.z / was.z;
    for (const [sx, sy] of [[0, 0], [1600, 900], [317, 512]] as const) {
      const oldX = k * sx + (W / 2) * (1 - k) + (was.x - now.x) * now.z,
        oldY = k * sy + (H / 2) * (1 - k) + (was.y - now.y) * now.z,
        x = ((sx / W) * 2 - 1) * out.z + out.x,
        y = (1 - (sy / H) * 2) * out.z + out.y;
      expect(((x + 1) / 2) * W).toBeCloseTo(oldX);
      expect(((1 - y) / 2) * H).toBeCloseTo(oldY);
    }
  });
});
