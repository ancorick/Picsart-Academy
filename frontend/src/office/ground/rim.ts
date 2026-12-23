// The light line round the house (02-ground.md 2.8), a white neon tube a little out from the walls' foot. Only edges
// with no floor past them have it. Over floor 1's part, seen from floor 2, both floors' lines join in one outline, so
// they depend on the camera's quarter: what lies behind the other floor on the screen is left out, ends are found exactly.
import { M } from "../../config/types";
import type { FloorNo, Rect, Vec2 } from "../../config/types";
import type { FloorModel } from "../types";
import { fitX, LOWER_PART, STOREY, UNDER } from "../storeys";
import type { RimLines, RimSeg, RimSet } from "./types";

/** tiles: how far out of the floor's edge; how finely an edge is looked along; slack; half the bright tube */
const OUT = 0.24, STEP = 0.25, EPS = 0.02, TUBE = 0.06;
/** tiles: a line cut by the other floor goes on so far behind it, else a dark wedge is left where the two floors' lines meet */
const BEHIND = 0.3;
/** a tile of height is so many tiles of the floor on the screen: 24 px against 30 */
const TALL = 24 / 30;
/** The strokes one over another, the widest first; widths in camera px (they grow with the zoom). */
export const RIM_LOOK: readonly { c: readonly [number, number, number]; a: number; w: number }[] = [
  { c: [200, 215, 255], a: 0.06, w: 30 },
  { c: [225, 233, 255], a: 0.11, w: 16 },
  { c: [255, 255, 255], a: 0.22, w: 8 },
  { c: [255, 255, 255], a: 0.7, w: 3.4 },
  { c: [255, 255, 255], a: 1, w: 1.4 },
];

const PART: readonly Rect[] = LOWER_PART.map(([x0, y0, x1, y1]) => [x0 * M, y0 * M, x1 * M, y1 * M]);
/** floor 1's plan -> the place under floor 2, in floor 2's plan */
const toUpper = (i: number, j: number): Vec2 => [(fitX(i / M, 0, 1) + UNDER[0]) * M, j + UNDER[1] * M];
const PART_UPPER: readonly Rect[] = PART.map(([x0, y0, x1, y1]) => [...toUpper(x0, y0), ...toUpper(x1, y1)] as const);

const inside = (list: readonly Rect[], i: number, j: number, e = 0): boolean => list.some(r => i > r[0] - e && i < r[2] + e && j > r[1] - e && j < r[3] + e);
/** does the line from (i, j) to (i - di, j - dj) touch the rectangle grown by e */
function reaches(r: Rect, e: number, i: number, j: number, di: number, dj: number): boolean {
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[i, -di, r[0] - e, r[2] + e], [j, -dj, r[1] - e, r[3] + e]] as const) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return false;
      continue;
    }
    const a = (lo - p) / d, b = (hi - p) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t0 <= t1;
}
/** where f turns true between `no` and `yes` */
function turning(f: (t: number) => boolean, no: number, yes: number): number {
  for (let m = 0; m < 16; m++) {
    const mid = (no + yes) / 2;
    if (f(mid)) yes = mid;
    else no = mid;
  }
  return yes;
}

/** whole: every outer edge, nothing left out. over: floor 2 over the part. part: the part itself, in floor 1's plan. */
export type RimMode = "whole" | "over" | "part";
interface End {
  /** where it ends, along the edge; cut: before it goes on BEHIND */
  t: number;
  /** cut by what is over it on the screen */
  cut: boolean;
  /** where the edge itself ends */
  tb: number;
}

/** The lines at a quarter of the camera's turn. rooms: the floor's own rectangles, upper: floor 2's. Tiles. */
export function rimSegments(rooms: readonly Rect[], upper: readonly Rect[], mode: RimMode, q: number): RimSeg[] {
  const c = [1, 0, -1, 0][q & 3]!, s = [0, 1, 0, -1][q & 3]!;
  // one tile lower on the screen is (gx, gy) tiles over the floor towards the camera
  const gx = TALL * (c + s), gy = TALL * (c - s), part = mode === "part";
  const lit = (i: number, j: number, nx: number, ny: number): boolean => {
    const a = i + nx * 0.3, b = j + ny * 0.3;
    if (!part) return !inside(rooms, a, b);
    if (!inside(PART, i, j, 0.05)) return false;
    if (!inside(rooms, a, b)) return true;
    // the part's cut side (the floor goes on past it, not drawn): only while it looks at the camera
    return !inside(PART, a, b) && nx * gx + ny * gy > 0.01;
  };
  const hidden = (i: number, j: number): boolean => {
    if (mode === "whole") return false;
    if (part) {
      const [a, b] = toUpper(i, j);
      return inside(upper, a + gx * STOREY, b + gy * STOREY, OUT + EPS);
    }
    const e = OUT + EPS;
    return PART_UPPER.some(r => {
      // past the part on a side that looks at the camera: a storey above the part's own line there
      const front = (gx > 0.01 && i > r[2]) || (gx < -0.01 && i < r[0]) || (gy > 0.01 && j > r[3]) || (gy < -0.01 && j < r[1]);
      return (!front && inside([r], i, j, e)) || reaches(r, TUBE / 2, i, j, gx * STOREY, gy * STOREY) || inside([r], i - gx * STOREY, j - gy * STOREY, e);
    });
  };
  const out: RimSeg[] = [];
  for (const [x0, y0, x1, y1] of rooms)
    for (const [ax, ay, bx, by, nx, ny] of [[x0, y0, x1, y0, 0, -1], [x1, y0, x1, y1, 1, 0], [x1, y1, x0, y1, 0, 1], [x0, y1, x0, y0, -1, 0]] as const) {
      const len = Math.abs(bx - ax) + Math.abs(by - ay);
      if (len < 1e-6) continue;
      const n = Math.max(1, Math.ceil(len / STEP)), ux = (bx - ax) / len, uy = (by - ay) / len;
      const mid = (k: number): number => ((k + 0.5) / n) * len;
      const litAt = (t: number): boolean => lit(ax + ux * t, ay + uy * t, nx, ny);
      const hidAt = (t: number): boolean => hidden(ax + ux * t + nx * OUT, ay + uy * t + ny * OUT);
      const openAt = (t: number): boolean => litAt(t) && !hidAt(t);
      /** past step k on that side of a run */
      const end = (k: number, side: -1 | 1): End => {
        const tk = mid(k), last = k + side < 0 || k + side >= n, tn = last ? (side < 0 ? 0 : len) : mid(k + side);
        let tb = tn;
        if (!last) {
          if (litAt(tn)) return { t: turning(openAt, tn, tk), cut: true, tb: tn };
          tb = turning(litAt, tn, tk);
        }
        // the edge's own end: a wall's width longer, so the corners meet
        const te = tb + side * OUT;
        return hidAt(te) ? { t: turning(t => !hidAt(t), te, tk), cut: true, tb } : { t: te, cut: false, tb };
      };
      // A line up at an end: the part's own corner, on a side that looks at the camera while the one round the corner
      // does not, with floor 2 going on past it a storey higher: the step is seen from its side.
      const upright = (e: End, side: -1 | 1): boolean => {
        if (!part || e.cut || nx * gx + ny * gy <= 0.01 || side * (ux * gx + uy * gy) >= -0.01) return false;
        const t = e.tb + side * 0.5;
        return !litAt(t) && inside(upper, ...toUpper(ax + ux * t - nx * 0.3, ay + uy * t - ny * 0.3));
      };
      // ... and where it stands: on the screen along the walls' corner, the tube just clear of it, where floor 2's line
      // comes down to. Measured in floor 2's plan, the part is stretched to it.
      const corner = (e: End): number => {
        const d = (OUT - TUBE) * Math.max(-3, Math.min(3, (ux * gx + uy * gy) / (nx * gx + ny * gy)));
        if (Math.abs(ux) < 0.5) return e.tb + d;
        return (fitX(fitX((ax + ux * e.tb) / M, 0, 1) + (ux * d) / M, 1, 0) * M - ax) / ux;
      };
      for (let k = 0, from = -1; k <= n; k++) {
        const open = k < n && openAt(mid(k));
        if (open && from < 0) from = k;
        if (open || from < 0) continue;
        const e0 = end(from, -1), e1 = end(k - 1, 1), up0 = upright(e0, -1), up1 = upright(e1, 1);
        let t0 = up0 ? corner(e0) : e0.t, t1 = up1 ? corner(e1) : e1.t;
        from = -1;
        if (t1 - t0 < 1e-3) continue;
        if (e0.cut) t0 = Math.max(t0 - BEHIND, Math.min(t0, -OUT));
        if (e1.cut) t1 = Math.min(t1 + BEHIND, Math.max(t1, len + OUT));
        out.push({ a: [ax + ux * t0 + nx * OUT, ay + uy * t0 + ny * OUT], b: [ax + ux * t1 + nx * OUT, ay + uy * t1 + ny * OUT], up0, up1 });
      }
    }
  return out;
}

export const roomRects = (floor: Pick<FloorModel, "rooms">): Rect[] => floor.rooms.map(r => [r.i0, r.j0, r.i0 + r.w, r.j0 + r.d]);

/** Every set a floor's mesh of lines may show. upper: floor 2's rooms (roomRects). */
export function rimLines(n: FloorNo, rooms: readonly Rect[], upper: readonly Rect[]): RimLines {
  const segs: RimSeg[] = [];
  const add = (mode: RimMode, q: number): RimSet => {
    const set = rimSegments(rooms, upper, mode, q), from = segs.length;
    segs.push(...set);
    return { from, count: set.length };
  };
  const quarters = (mode: RimMode): RimSet[] => [0, 1, 2, 3].map(q => add(mode, q));
  const both = add("whole", 0);
  return n === 1 ? { segs, own: [both, both, both, both], part: quarters("part"), both } : { segs, own: quarters("over"), part: null, both };
}
