// @ts-nocheck
// The low partition along the hall's side of the Work Space (the plan's wooden wall), as in its photo: a long
// graphite panel under a walnut top that overhangs it a little, walnut ends, and on the hall's side walnut uprights
// standing out of the panel, short walnut shelves sticking out of them at different heights. One whole object
// (boxMesh, stairs.js), its boxes never cutting into one another. Sizes in metres; x0..x1, y0..y1 its footprint in
// tiles (the plan's item); face: +1 when its hall's side looks +y (south), -1 when -y.
import { boxMesh } from "./stairs";

const PANEL = [62, 62, 67],
  WALNUT = [138, 88, 52],
  WALNUT_TOP = [156, 102, 62];

export function makeFence(x0, y0, x1, y1, M, face = 1) {
  const T = v => v * M,
    m = v => v / M;
  const a = m(x0),
    b = m(x1),
    c = (m(y0) + m(y1)) / 2,
    H = 1.05,
    t = 0.07; // t: half the panel's thickness
  const boxes = [];
  const B = (xa, xb, ya, yb, za, zb, rgb, extra = {}) =>
    boxes.push({
      b: [T(Math.min(xa, xb)), T(Math.min(ya, yb)), T(Math.max(xa, xb)), T(Math.max(ya, yb)), T(za), T(zb)],
      rgb,
      ...extra,
    });
  const out = v => c + face * v; // a distance out to the hall's side
  // the panel, the walnut ends, the top over all of it
  B(a + 0.03, b - 0.03, c - t, c + t, 0, H - 0.035, PANEL);
  B(a, a + 0.03, c - t - 0.01, c + t + 0.01, 0, H - 0.035, WALNUT);
  B(b - 0.03, b, c - t - 0.01, c + t + 0.01, 0, H - 0.035, WALNUT);
  B(a - 0.01, b + 0.01, c - t - 0.03, c + t + 0.03, H - 0.035, H, WALNUT_TOP, { edge: "rgba(90,56,30,.8)" });
  // the uprights on the hall's side, and the shelves off them (one to the left at one height, one to the right at another)
  const n = Math.max(2, Math.round((b - a) / 1.45)),
    step = (b - a) / n;
  const heights = [
    [0.62, 0.44],
    [0.5, 0.7],
    [0.72, 0.52],
    [0.46, 0.64],
    [0.66, 0.48],
    [0.56, 0.74],
  ];
  for (let k = 1; k < n; k++) {
    const x = a + k * step,
      [hl, hr] = heights[k % heights.length];
    B(x - 0.035, x + 0.035, out(t), out(t + 0.03), 0, H - 0.035, WALNUT);
    B(x - 0.035 - 0.3, x - 0.035, out(t), out(t + 0.1), hl, hl + 0.025, WALNUT);
    B(x + 0.035, x + 0.035 + 0.26, out(t), out(t + 0.1), hr, hr + 0.025, WALNUT);
  }
  return { ...boxMesh(boxes) };
}
