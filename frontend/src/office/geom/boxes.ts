// Faces nobody needs and faces that would flicker. The old map drew one thing after another, so faces in one place did
// no harm; with a depth buffer two colours in one plane fight.
import type { Box6 } from "../types";
import { alike } from "./rules";
import type { Moves } from "./rules";
import { MODE } from "./types";

/** A face in a plane across an axis, by the way it looks: the plan's four sides (types.ts SIDES' order), then up, down. */
export const DIR = { n: 0, e: 1, s: 2, w: 3, up: 4, down: 5 } as const;

export interface Solid {
  b: Box6;
  moves: Moves;
  /** see-through: hides only the same (the seams between two panes) */
  clear: boolean;
}
const E = 1e-4;
/**
 * The faces of a thing's boxes that another box of it covers whole: that box touches the face from outside or runs
 * through its plane. Five a box: n, e, s, w, up. Boxes that move differently do not count, and a top stays where heights
 * change: cut half way up, a box shows its own top whatever stood on it.
 */
export function hiddenFaces(boxes: readonly Solid[]): Uint8Array {
  const n = boxes.length, hid = new Uint8Array(n * 5);
  if (n < 2) return hid;
  // (only boxes near one another along the thing's longer way are compared)
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const { b } of boxes) {
    x0 = Math.min(x0, b[0]);
    y0 = Math.min(y0, b[1]);
    x1 = Math.max(x1, b[2]);
    y1 = Math.max(y1, b[3]);
  }
  const lo = x1 - x0 >= y1 - y0 ? 0 : 1, hi = lo + 2;
  const order = Array.from(boxes.keys()).sort((p, q) => boxes[p]!.b[lo]! - boxes[q]!.b[lo]!);
  for (let s = 0; s < n; s++) {
    const i = order[s]!, A = boxes[i]!, end = A.b[hi]! + E;
    for (let t = s + 1; t < n; t++) {
      const j = order[t]!, B = boxes[j]!;
      if (B.b[lo]! > end) break;
      if (A.b[0] > B.b[2] + E || A.b[1] > B.b[3] + E || B.b[1] > A.b[3] + E || B.b[0] > A.b[2] + E || !alike(A.moves, B.moves)) continue;
      if (A.clear || !B.clear) cover(A, B, hid, i * 5);
      if (B.clear || !A.clear) cover(B, A, hid, j * 5);
    }
  }
  return hid;
}
/** Which faces of a does b cover. */
function cover(A: Solid, B: Solid, hid: Uint8Array, at: number): void {
  const a = A.b, b = B.b;
  const x = b[0] <= a[0] + E && b[2] >= a[2] - E, y = b[1] <= a[1] + E && b[3] >= a[3] - E, z = b[4] <= a[4] + E && b[5] >= a[5] - E;
  if (x && z) {
    if (b[1] < a[1] - E && b[3] >= a[1] - E) hid[at] = 1;
    if (b[3] > a[3] + E && b[1] <= a[3] + E) hid[at + 2] = 1;
  }
  if (y && z) {
    if (b[2] > a[2] + E && b[0] <= a[2] + E) hid[at + 1] = 1;
    if (b[0] < a[0] - E && b[2] >= a[0] - E) hid[at + 3] = 1;
  }
  if (x && y && (A.clear || A.moves.mode === MODE.none) && b[5] > a[5] + E && b[4] <= a[5] + E) hid[at + 4] = 1;
}

/** Flat faces across an axis, of the whole floor, in the order they are put: struct of arrays, thousands of them. */
export class FaceTable {
  n = 0;
  private size = 32768;
  dir = new Uint8Array(this.size);
  /** x5: plane, then where it lies in it: along lo, hi, across lo, hi */
  at = new Float64Array(5 * this.size);
  /** what it looks like: two alike never flicker */
  paint = new Float64Array(this.size);
  thing = new Int32Array(this.size);
  /** 1: a rectangle, so it covers all that lies within its bounds */
  full = new Uint8Array(this.size);
  moves: Moves[] = [];
  /** how far out it goes, and whether it is left out: coplanar() finds both, out may be begun with */
  out = new Float32Array(this.size);
  gone = new Uint8Array(this.size);

  put(dir: number, plane: number, u0: number, u1: number, v0: number, v1: number, full: boolean, paint: number, thing: number, moves: Moves): number {
    if (this.n === this.size) this.grow();
    const k = this.n++;
    this.dir[k] = dir;
    this.full[k] = full ? 1 : 0;
    const at = 5 * k;
    this.at[at] = plane;
    this.at[at + 1] = u0;
    this.at[at + 2] = u1;
    this.at[at + 3] = v0;
    this.at[at + 4] = v1;
    this.paint[k] = paint;
    this.thing[k] = thing;
    this.moves.push(moves);
    return k;
  }
  private grow(): void {
    const old = { dir: this.dir, at: this.at, paint: this.paint, thing: this.thing, full: this.full };
    this.size *= 2;
    this.dir = new Uint8Array(this.size);
    this.at = new Float64Array(5 * this.size);
    this.paint = new Float64Array(this.size);
    this.thing = new Int32Array(this.size);
    this.full = new Uint8Array(this.size);
    this.out = new Float32Array(this.size);
    this.gone = new Uint8Array(this.size);
    this.dir.set(old.dir);
    this.at.set(old.at);
    this.paint.set(old.paint);
    this.thing.set(old.thing);
    this.full.set(old.full);
  }
}

/** Planes nearer than this are one. */
const PLANE = 3e-4;
/** Less than this in common is a seam, not an overlap. */
const SEAM = 1e-3;
/** How far a later face comes out of a shared plane, tiles; what hangs on a wall lies in finer layers of its own. */
export const STEP = 0.002;
const STEP_HUNG = 0.0006;

/**
 * Faces in one plane, looking one way, over one another: of two colours the later one comes out a hair (as the old map
 * drew it over the earlier); an earlier one wholly under a later one of the same thing is left out. Returns how many
 * were moved and left out.
 */
export function coplanar(F: FaceTable): { moved: number; gone: number } {
  // sorted by the way they look, then by plane, then as they were put: one number each, for the fast sort
  const { n, at } = F, keys = new Float64Array(n);
  for (let k = 0; k < n; k++) keys[k] = (F.dir[k]! * 4e7 + Math.round(at[5 * k]! * 1e5) + 1e7) * 262144 + k;
  if (n > 262144) throw new Error("coplanar: too many faces");
  keys.sort();
  let moved = 0, gone = 0;
  const group: number[] = [];
  const plane = (k: number): number => at[5 * k]!;
  for (let s = 0; s < n; ) {
    group.length = 0;
    let last = keys[s]! % 262144;
    const dir = F.dir[last]!;
    group.push(last);
    for (s++; s < n; s++) {
      const k = keys[s]! % 262144;
      if (F.dir[k] !== dir || plane(k) - plane(last) > PLANE) break;
      group.push((last = k));
    }
    if (group.length > 1) {
      const r = settle(F, group);
      moved += r.moved;
      gone += r.gone;
    }
  }
  return { moved, gone };
}

function settle(F: FaceTable, group: number[]): { moved: number; gone: number } {
  const { at } = F, lo = (k: number): number => at[5 * k + 1]!, hi = (k: number): number => at[5 * k + 2]!;
  // pairs that overlap, found by going along the plane
  const pairs: [number, number][] = [];
  group.sort((p, q) => lo(p) - lo(q));
  const open: number[] = [];
  for (const k of group) {
    let w = 0;
    for (const o of open) {
      if (hi(o) <= lo(k) + SEAM) continue;
      open[w++] = o;
      if (Math.min(hi(o), hi(k)) - lo(k) > SEAM && Math.min(at[5 * o + 4]!, at[5 * k + 4]!) - Math.max(at[5 * o + 3]!, at[5 * k + 3]!) > SEAM) pairs.push(o < k ? [o, k] : [k, o]);
    }
    open.length = w;
    open.push(k);
  }
  let moved = 0, gone = 0;
  pairs.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  for (const [p, q] of pairs) {
    if (F.gone[p] || F.gone[q]) continue;
    const same = F.paint[p] === F.paint[q], one = F.thing[p] === F.thing[q] && alike(F.moves[p]!, F.moves[q]!);
    if (one && within(F, p, q)) {
      F.gone[p] = 1;
      gone++;
      continue;
    }
    if (same && one && within(F, q, p)) {
      F.gone[q] = 1;
      gone++;
      continue;
    }
    // (the same colour in one place twice is not seen, unless the earlier one has come out already)
    const step = F.moves[q]!.mode === MODE.cut ? STEP_HUNG : STEP, need = F.out[p]! + (same ? 0 : step + at[5 * p]! - at[5 * q]!);
    if (F.out[q]! < need) {
      if (!F.out[q]) moved++;
      F.out[q] = need;
    }
  }
  return { moved, gone };
}
/** Is p wholly under q's rectangle. */
function within(F: FaceTable, p: number, q: number): boolean {
  if (!F.full[q]) return false;
  const { at } = F, a = 5 * p, b = 5 * q;
  return at[b + 1]! <= at[a + 1]! + E && at[b + 2]! >= at[a + 2]! - E && at[b + 3]! <= at[a + 3]! + E && at[b + 4]! >= at[a + 4]! - E;
}
