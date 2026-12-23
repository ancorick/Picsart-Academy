// The marks of the one followed: the way they are walking in dots, a ring where it ends, a ring under their feet. Places
// of the plan with their heights; what they look like is trailMaterial.ts's. Worked out anew in every frame, no objects
// made: a way is a few hundred dots at most.
import type { Vec2 } from "../../config/types";
import { POSE, type Body, type Person } from "../../sim/types";
import { project, type Turn } from "../../view/camera/projection";

/** camera px from dot to dot along the way as it is seen: the old line's dash and gap */
export const STEP = 11.01;
export const MAX_MARKS = 512;
export const KIND = { dot: 0, end: 1, feet: 2 } as const;

/** x4: i, height, j, KIND */
export type Marks = Float32Array;
type HeightAt = (i: number, j: number) => number;
type Walker = Pick<Person, "moving" | "path" | "pathAt" | "pathN">;

const a: Vec2 = [0, 0],
  b: Vec2 = [0, 0];

function put(out: Marks, n: number, i: number, h: number, j: number, kind: number): void {
  out[n * 4] = i;
  out[n * 4 + 1] = h;
  out[n * 4 + 2] = j;
  out[n * 4 + 3] = kind;
}

/**
 * Dots from the way's end back to the feet (i, j), then the ring at the end; gives back how many marks. Counted from the
 * end, they lie still on the floor while the person comes along them.
 */
export function wayMarks(p: Walker, i: number, j: number, turn: Turn, heightAt: HeightAt, out: Marks): number {
  const { path, pathAt, pathN } = p;
  if (!p.moving || pathAt >= pathN) return 0;
  // (one place for the ring at the end and one for the feet's)
  const most = out.length / 4 - 2;
  let n = 0,
    next = 0,
    gone = 0,
    i0 = path[pathN * 2 - 2]!,
    j0 = path[pathN * 2 - 1]!;
  const endI = i0,
    endJ = j0;
  project(turn, i0, j0, 0, a);
  for (let k = pathN - 2; k >= pathAt - 1; k--) {
    const i1 = k < pathAt ? i : path[k * 2]!,
      j1 = k < pathAt ? j : path[k * 2 + 1]!;
    project(turn, i1, j1, 0, b);
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.sqrt(dx * dx + dy * dy);
    for (; next < gone + l && n < most; next += STEP) {
      const t = (next - gone) / l,
        x = i0 + (i1 - i0) * t,
        y = j0 + (j1 - j0) * t;
      put(out, n++, x, heightAt(x, y), y, KIND.dot);
    }
    gone += l;
    i0 = i1;
    j0 = j1;
    a[0] = b[0];
    a[1] = b[1];
  }
  put(out, n++, endI, heightAt(endI, endJ), endJ, KIND.end);
  return n;
}

/** All of somebody's marks; body: where they are in this frame. */
export function marksOf(p: Walker, body: Body, turn: Turn, heightAt: HeightAt, out: Marks): number {
  let n = wayMarks(p, body.i, body.j, turn, heightAt, out);
  // (sitting: none; the floor under a seat is well below the person on it, the ring lay apart from them. It stays on the
  // floor when they hop)
  if (body.pose !== POSE.sit && body.pose !== POSE.sofa) put(out, n++, body.i, body.z, body.j, KIND.feet);
  return n;
}
