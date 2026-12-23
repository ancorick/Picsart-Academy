// The low partition along the hall's side of the Work Space: a graphite panel under a walnut top, small shelves on the
// hall's side. The numbers of the old v2/fence.js, metres.
import type { Rgb } from "../types";
import type { ModelBuilder } from "./kit";

const PANEL: Rgb = [62, 62, 67], WALNUT: Rgb = [138, 88, 52], WALNUT_TOP: Rgb = [156, 102, 62];
const HEIGHTS: readonly (readonly [number, number])[] = [[0.62, 0.44], [0.5, 0.7], [0.72, 0.52], [0.46, 0.64], [0.66, 0.48], [0.56, 0.74]];

/** x0, y0, x1, y1: the footprint of the plan's item, METRES; face: the side its shelves are on (1: towards y+). One whole thing. */
export function fence(m: ModelBuilder, x0: number, y0: number, x1: number, y1: number, face: 1 | -1 = 1): void {
  const c = (y0 + y1) / 2, H = 1.05, t = 0.07; // t: half the panel's thickness
  const out = (v: number): number => c + face * v; // a distance out to the hall's side
  m.box(x0 + 0.03, x1 - 0.03, c - t, c + t, 0, H - 0.035, PANEL);
  m.box(x0, x0 + 0.03, c - t - 0.01, c + t + 0.01, 0, H - 0.035, WALNUT);
  m.box(x1 - 0.03, x1, c - t - 0.01, c + t + 0.01, 0, H - 0.035, WALNUT);
  m.box(x0 - 0.01, x1 + 0.01, c - t - 0.03, c + t + 0.03, H - 0.035, H, WALNUT_TOP, { edge: "rgba(90,56,30,.8)" });
  // the uprights, a shelf off each to the left at one height and one to the right at another
  const n = Math.max(2, Math.round((x1 - x0) / 1.45)), step = (x1 - x0) / n;
  for (let k = 1; k < n; k++) {
    const x = x0 + k * step, [hl, hr] = HEIGHTS[k % HEIGHTS.length]!;
    m.box(x - 0.035, x + 0.035, out(t), out(t + 0.03), 0, H - 0.035, WALNUT);
    m.box(x - 0.035 - 0.3, x - 0.035, out(t), out(t + 0.1), hl, hl + 0.025, WALNUT);
    m.box(x + 0.035, x + 0.035 + 0.26, out(t), out(t + 0.1), hr, hr + 0.025, WALNUT);
  }
  m.end();
}
