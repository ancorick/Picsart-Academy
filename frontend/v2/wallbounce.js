// @ts-check
// The walls after a turn of the camera (FEATURES.wallBounce): the outer walls rise at the back of the view and sink at
// its front as the camera turns (shapes.js); when the turn ends, a wall that rose goes a little past its height and
// settles, one that sank dips a little under its own and comes back, as a thing let go. Nothing is made anew for it:
// the wall (and what hangs on it) is drawn as it stands, under a canvas sheared up from the line of its foot
// (building.js, as in the map's first moments: intro.js). Not with "reduce motion".
import { FEATURES } from "./features.js";
import { app } from "./state.js";
import { px } from "./projection.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  TIME = 560, // ms
  FAR = 0.09; // how far past its height, of it
/** @type {number | null} */
let stood = null; // the turn the camera last stood at
let turning = false;
/** @type {{ at: number, from: number, to: number, kept: WeakMap<object, any> } | null} */
let bounce = null,
  off = 0;

// how far up an outer wall with the outward normal n stands at the camera's turn a: 0 low .. 1 tall (shapes.js wallTop)
function up(n, a) {
  const c = Math.cos(a),
    s = Math.sin(a),
    k = Math.max(0, Math.min(1, -(n[0] * c - n[1] * s + (n[0] * s + n[1] * c)) / 0.7));
  return k * k * (3 - 2 * k);
}

/** Once a frame: a turn just ended begins the bounce. Is one going? */
export function bounceTick() {
  const a = app.cam.a,
    now = performance.now();
  if (a !== app.cam.aTo) turning = true;
  else {
    if (turning && stood !== null && stood !== a && FEATURES.wallBounce && !calm.matches)
      bounce = { at: now, from: stood, to: a, kept: new WeakMap() };
    turning = false;
    stood = a;
  }
  if (!bounce) return false;
  const p = (now - bounce.at) / TIME;
  if (p >= 1 || turning) {
    bounce = null;
    return false;
  }
  off = FAR * Math.exp(-4 * p) * Math.sin(2.5 * Math.PI * p);
  return true;
}

/**
 * A shape's part in the bounce: null (none), or [a, b, d, tx, ty] of the canvas's change y' = b x + d y + ty
 * (intro.js drawUnder): sheared up from the line of the wall's foot.
 * @param {any} s
 */
export function wallBounce(s) {
  const src = s.src,
    n = src && !src.tall && (src.n || src.onWall);
  if (!n) return null;
  let o = bounce.kept.get(s);
  if (o === undefined) {
    const rose = u => Math.max(up(n, u), src.n2 ? up(src.n2, u) : 0),
      way = rose(bounce.to) - rose(bounce.from);
    o = null;
    if (Math.abs(way) > 0.5) {
      const f = s.fp,
        ci = (f[0] + f[1]) / 2,
        cj = (f[2] + f[3]) / 2,
        alongX = f[1] - f[0] >= f[3] - f[2],
        p = alongX ? px(f[0], cj, 0) : px(ci, f[2], 0),
        q = alongX ? px(f[1], cj, 0) : px(ci, f[3], 0);
      if (Math.abs(q[0] - p[0]) > 1e-3) {
        const m = (q[1] - p[1]) / (q[0] - p[0]);
        o = { way: Math.sign(way), m, c: p[1] - m * p[0] };
      }
    }
    bounce.kept.set(s, o);
  }
  if (!o) return null;
  const v = 1 + o.way * off;
  return [1, (1 - v) * o.m, v, 0, (1 - v) * o.c];
}
