// The boxes of the floors in camera space: what the camera fits, keeps to and flies between. A floor's box is that of
// its rooms and its walls at the foot and at the walls' full height; the projection is linear, so the box of their
// corners is the box of the corners' convex hull: about a dozen points, turned at every frame of a turn.
import type { FloorNo, Vec2 } from "../../config/types";
import { BACK_H, FLOOR2_AT, STOREY } from "../../office/storeys";
import type { FloorModel } from "../../office/types";
import { fullGap } from "../both";
import { project, ZPX, type Turn } from "./projection";

// (the rest of the same sums: how far the floors go apart from their hulls alone, and two floors' pictures laid over)
export { gapFull } from "../both";
export { hullInBuilding } from "../storeys";
export { fitOf, type Fit } from "../floorChange";

/** The convex hull of a floor's rooms and walls: i, j pairs in its own plan. Made once for a floor made. */
export function floorHull(floor: Pick<FloorModel, "rooms" | "walls">): Float64Array {
  const pts: Vec2[] = [];
  const add = (x0: number, y0: number, x1: number, y1: number): void => {
    pts.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  };
  for (const r of floor.rooms) if (r.w > 0 && r.d > 0) add(r.i0, r.j0, r.i0 + r.w, r.j0 + r.d);
  for (const w of floor.walls) add(w.b[0], w.b[1], w.b[2], w.b[3]);
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  // (Andrew's monotone chain)
  const half = (list: readonly Vec2[]): Vec2[] => {
    const h: Vec2[] = [];
    for (const p of list) {
      while (h.length >= 2) {
        const o = h[h.length - 2]!,
          q = h[h.length - 1]!;
        if ((q[0] - o[0]) * (p[1] - o[1]) - (q[1] - o[1]) * (p[0] - o[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    h.pop();
    return h;
  };
  const hull = pts.length < 3 ? pts : [...half(pts), ...half([...pts].reverse())];
  return new Float64Array(hull.flat());
}

const p: Vec2 = [0, 0];
/** the box of a hull moved by (di, dj) on the plan, at the heights h0 and h1 */
function boxOf(t: Turn, hull: Float64Array, di: number, dj: number, h0: number, h1: number, out: Float64Array): Float64Array {
  out[0] = out[1] = Infinity;
  out[2] = out[3] = -Infinity;
  for (let k = 0; k < hull.length; k += 2) {
    project(t, hull[k]! + di, hull[k + 1]! + dj, 0, p);
    const x = p[0],
      top = p[1] - h1 * ZPX,
      foot = p[1] - h0 * ZPX;
    if (x < out[0]!) out[0] = x;
    if (x > out[2]!) out[2] = x;
    if (top < out[1]!) out[1] = top;
    if (foot > out[3]!) out[3] = foot;
  }
  return out;
}
/** A floor's box in its own camera space, h high: x0, y0, x1, y1. An empty hull: a box of nothing (x0 > x1). */
export function hullBox(t: Turn, hull: Float64Array, h: number, out: Float64Array): Float64Array {
  return boxOf(t, hull, 0, 0, 0, h, out);
}

/** Both floors' boxes, and the lift (camera px, over the storey's own height) at which they are wholly apart. */
export interface BothBoxes {
  b1: Float64Array;
  b2: Float64Array;
  full: number;
}
export const makeBothBoxes = (): BothBoxes => ({ b1: new Float64Array(4), b2: new Float64Array(4), full: 0 });

/** how the floor n lies from the shown one: +1 floor 2 over the shown first, -1 floor 1 under the shown second */
const sideOf = (n: FloorNo, shown: FloorNo): number => n - shown;

/**
 * The two floors' boxes in the shown floor's camera space, a storey and `lift` apart (camera px; null: as far apart as
 * they go). t: the turn, round the shown floor's centre. The hulls: each in its own floor's plan.
 */
export function bothBoxes(
  t: Turn,
  shown: FloorNo,
  hull1: Float64Array,
  hull2: Float64Array,
  lift: number | null,
  out: BothBoxes,
): BothBoxes {
  const { b1, b2 } = out,
    k1 = sideOf(1, shown),
    k2 = sideOf(2, shown);
  boxOf(t, hull1, k1 * FLOOR2_AT[0], k1 * FLOOR2_AT[1], k1 * STOREY, k1 * STOREY + BACK_H, b1);
  boxOf(t, hull2, k2 * FLOOR2_AT[0], k2 * FLOOR2_AT[1], k2 * STOREY, k2 * STOREY + BACK_H, b2);
  out.full = fullGap(b1, b2);
  const up = lift ?? out.full,
    other = shown === 1 ? b2 : b1,
    dy = shown === 1 ? -up : up;
  other[1] = other[1]! + dy;
  other[3] = other[3]! + dy;
  return out;
}
/** The box round both: what the camera fits and keeps to while both floors are asked for (at their full lift). */
export function roundBoth({ b1, b2 }: BothBoxes, out: Float64Array): Float64Array {
  out[0] = Math.min(b1[0]!, b2[0]!);
  out[1] = Math.min(b1[1]!, b2[1]!);
  out[2] = Math.max(b1[2]!, b2[2]!);
  out[3] = Math.max(b1[3]!, b2[3]!);
  return out;
}

const q: Vec2 = [0, 0];
/**
 * What to add to the camera when the floor `to` becomes the shown one and the picture is to stay as it is
 * (CameraModel.shift). t: the turn round the centre of the floor shown so far; lift: camera px between the floors, over
 * the storey's height, 0 with only one shown.
 */
export function swapShift(t: Turn, to: FloorNo, toCentre: readonly [number, number], lift: number, out: Vec2): Vec2 {
  const k = to === 2 ? 1 : -1;
  // where the new floor's own (0, 0) is, seen from the old one and seen from itself
  project(t, k * FLOOR2_AT[0], k * FLOOR2_AT[1], k * STOREY, p);
  const { cx, cy } = t;
  t.cx = toCentre[0];
  t.cy = toCentre[1];
  project(t, 0, 0, 0, q);
  t.cx = cx;
  t.cy = cy;
  out[0] = q[0] - p[0];
  out[1] = q[1] - p[1] + k * lift;
  return out;
}
