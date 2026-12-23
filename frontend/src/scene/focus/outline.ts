// The outline of a room as the camera sees it now, in camera px (view/camera/projection.ts). A room is a few rectangles
// of floor (the Hall six), and other rooms may lie inside it: one outline for each of its pieces (one round them all
// would take in the rooms between them), one for each room inside it, which is not of it. An outline goes round the
// piece's floor and a person's height up from it (whoever stands in it is inside), and round what stands along its
// sides, as high as each is. Lit is what lies in the pieces and in none of the rooms inside.
//
// Made for a room once, then turned: update() runs in every frame of a turn and makes no objects.
import { M, type Box6, type Vec2 } from "../../config/types";
import { wallTop, type Rising } from "../../office/heights";
import type { FloorModel, Room, Thing } from "../../office/types";
import { project, ROBOT_H, ZPX, type Turn } from "../../view/camera/projection";
import { cutPolygon, inside, type Polygons } from "./cut";

/** camera px an outline goes up from the floor */
export const UP = ROBOT_H * 1.12;
/** tiles: what stands this near outside the room is still taken along (its walls) */
const TOL = 0.2 * M;
/** camera px: two outlines nearer than this lie on one another */
const NEAR = 0.25;

type Plan = Pick<FloorModel, "rooms" | "things" | "walls">;
/** tiles: how far a wall's side is taken in for its middle line, when it is its thickness and not its length */
const thin = (a: number, b: number): number => (b - a < 0.2 * M ? (b - a) / 2 : 0);
/** The corners an outline goes round: i, j and the most it is high; what rises and sinks there as the map turns. */
interface Corners {
  at: Float64Array;
  by: (Rising | null)[];
  n: number;
}
/** A wall's lining or a pane of glass ends where the wall ends now. (What hangs on a wall counts whole, as it ever did.) */
function risingOf(t: Thing): Rising | null {
  for (const { rule } of t.prims)
    if (rule && "n" in rule && rule.n) return { b: t.box, n: rule.n, n2: null, tall: false, raise: 0 };
  return null;
}

function cornersOf(plan: Plan, r: Room): Corners {
  const at: number[] = [],
    by: (Rising | null)[] = [];
  const add = (i: number, j: number, h: number, w: Rising | null): void => {
    at.push(i, j, h);
    by.push(w);
  };
  const i1 = r.i0 + r.w,
    j1 = r.j0 + r.d;
  for (const i of [r.i0, i1]) for (const j of [r.j0, j1]) for (const h of [0, UP / ZPX]) add(i, j, h, null);
  const around = (x0: number, y0: number, x1: number, y1: number, top: number, w: Rising | null): void => {
    const a = Math.max(x0, r.i0 - TOL),
      b = Math.min(x1, i1 + TOL),
      c = Math.max(y0, r.j0 - TOL),
      d = Math.min(y1, j1 + TOL);
    // (within the room and no higher than the outline goes: nothing is added by it)
    if (a > b || c > d || (top <= UP / ZPX && a >= r.i0 && b <= i1 && c >= r.j0 && d <= j1)) return;
    for (const i of [a, b]) for (const j of [c, d]) add(i, j, top, w);
  };
  // (a wall by the line along its middle: the outline does not swell by its thickness)
  const along = (b: Box6, top: number, w: Rising | null): void => {
    const x = thin(b[0], b[2]),
      y = thin(b[1], b[3]);
    around(b[0] + x, b[1] + y, b[2] - x, b[3] - y, top, w);
  };
  for (const t of plan.things) {
    if (t.layer === "lower") continue;
    if (t.grow === "wall") along(t.box, t.box[5], risingOf(t));
    else around(t.box[0], t.box[1], t.box[2], t.box[3], t.box[5], null);
  }
  for (const w of plan.walls) along(w.b, Infinity, w);
  return { at: Float64Array.from(at), by, n: by.length };
}

/** What a piece of the line is made of, a corner of its strip each: x, y, side (-1, 1) and the way out, per half width. */
export interface Strip {
  /** x3: x, y in camera px, which side of the line */
  at: Float32Array;
  /** x2: from the middle to the strip's corner for a half width of 1 */
  off: Float32Array;
  /** pieces of the line now: 4 corners each */
  n: number;
}
export const MAX_PIECES = 512;

export class RoomOutline {
  /** the room's pieces, then the rooms inside it */
  readonly shapes: Polygons;
  readonly pieces: number;
  readonly line: Strip = { at: new Float32Array(MAX_PIECES * 12), off: new Float32Array(MAX_PIECES * 8), n: 0 };
  /** round all the pieces: x0, y0, x1, y1, camera px */
  readonly box = new Float64Array(4);

  private readonly corners: Corners[];
  // the corners of one shape on the screen, and their order from left to right
  private readonly pts: Float64Array;
  private readonly order: Int32Array;
  private readonly hull: Int32Array;

  /** name: the room's own. There may be none such: no pieces then. */
  constructor(plan: Plan, name: string) {
    const own = plan.rooms.filter((r) => r.name === name),
      ids = new Set(own.map((r) => r.id)),
      inner = plan.rooms.filter((r) => r.nested !== null && ids.has(r.nested) && r.name !== name);
    this.pieces = own.length;
    this.corners = [...own, ...inner].map((r) => cornersOf(plan, r));
    const most = Math.max(1, ...this.corners.map((c) => c.n)),
      all = this.corners.reduce((a, c) => a + c.n + 1, 0);
    this.pts = new Float64Array(most * 2);
    this.order = new Int32Array(most);
    this.hull = new Int32Array(most * 2 + 2);
    this.shapes = { xy: new Float64Array(all * 2), start: new Int32Array(this.corners.length + 1), n: this.corners.length };
  }

  /** margin: camera px the line keeps from the rooms inside, and theirs from the room's outer side (2.5 of the screen) */
  update(t: Turn, margin: number): void {
    const { shapes, corners, box } = this;
    let at = 0;
    for (let k = 0; k < corners.length; k++) {
      shapes.start[k] = at;
      at = this.outline(corners[k]!, t, at);
    }
    shapes.start[corners.length] = at;
    box[0] = box[1] = Infinity;
    box[2] = box[3] = -Infinity;
    const end = shapes.start[this.pieces]!;
    for (let k = 0; k < end; k++) {
      const x = shapes.xy[k * 2]!,
        y = shapes.xy[k * 2 + 1]!;
      if (x < box[0]!) box[0] = x;
      if (x > box[2]!) box[2] = x;
      if (y < box[1]!) box[1] = y;
      if (y > box[3]!) box[3] = y;
    }
    this.line.n = 0;
    // each piece where it is not in another piece nor along a room inside; those rooms where they run through the room
    for (let k = 0; k < shapes.n; k++) cutPolygon(shapes, k, this.pieces, margin, NEAR, this.line);
  }

  /** The convex outline of the corners, into shapes.xy from point `at` on; gives back where the next one begins. */
  private outline(c: Corners, t: Turn, at: number): number {
    const { pts, order, hull } = this,
      xy = this.shapes.xy;
    for (let k = 0; k < c.n; k++) {
      const w = c.by[k]!,
        most = c.at[k * 3 + 2]!;
      project(t, c.at[k * 3]!, c.at[k * 3 + 1]!, w ? Math.min(most, wallTop(w, t.c, t.s)) : most, p);
      // (put in its place among those before it: there are a few dozen)
      let m = k;
      for (; m > 0; m--) {
        const o = order[m - 1]!;
        if (pts[o * 2]! < p[0] || (pts[o * 2]! === p[0] && pts[o * 2 + 1]! <= p[1])) break;
        order[m] = o;
      }
      order[m] = k;
      pts[k * 2] = p[0];
      pts[k * 2 + 1] = p[1];
    }
    // (Andrew's monotone chain, there and back)
    let n = 0;
    for (let pass = 0; pass < 2; pass++) {
      const foot = n + 1;
      for (let k = 0; k < c.n; k++) {
        const q = order[pass ? c.n - 1 - k : k]!;
        while (n > foot && turnsRight(pts, hull[n - 2]!, hull[n - 1]!, q)) n--;
        hull[n++] = q;
      }
      n--;
    }
    for (let k = 0; k < n; k++) {
      xy[(at + k) * 2] = pts[hull[k]! * 2]!;
      xy[(at + k) * 2 + 1] = pts[hull[k]! * 2 + 1]!;
    }
    return at + n;
  }

  /** Is a point of camera space lit. For the tests. */
  lit(x: number, y: number): boolean {
    let is = false;
    for (let k = 0; k < this.shapes.n; k++)
      if (inside(this.shapes, k, x, y)) {
        if (k >= this.pieces) return false;
        is = true;
      }
    return is;
  }
}
const p: Vec2 = [0, 0];
const turnsRight = (pts: Float64Array, o: number, a: number, b: number): boolean =>
  (pts[a * 2]! - pts[o * 2]!) * (pts[b * 2 + 1]! - pts[o * 2 + 1]!) -
    (pts[a * 2 + 1]! - pts[o * 2 + 1]!) * (pts[b * 2]! - pts[o * 2]!) <=
  0;
