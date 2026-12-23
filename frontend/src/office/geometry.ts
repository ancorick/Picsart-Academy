// Small questions about the plan: what is where, and lines cut in stretches. Tiles.
import type { Rect, Vec2 } from "../config/types";
import type { Room, RoomSide } from "./types";

type RoomRect = Pick<Room, "i0" | "j0" | "w" | "d">;
/** A stretch of a line. */
export type Run = readonly [from: number, to: number];

/**
 * Is the point in the room, `pad` in from its sides. A negative pad (the walking grid's) takes a strip round the room
 * with its corners cut slantwise: the grid's ways depend on it, so the two sums stay.
 */
export function inRoom(r: RoomRect, i: number, j: number, pad = 0): boolean {
  const u = i - r.i0, v = j - r.j0;
  return u >= pad && v >= pad && u <= r.w - pad && v <= r.d - pad && u + v >= pad && u + v <= r.w + r.d - pad;
}
/** The rectangle under a thing given by its middle and size. */
export const footprint = (o: { ci: number; cj: number; L: number; D: number }): Rect => [o.ci - o.L / 2, o.cj - o.D / 2, o.ci + o.L / 2, o.cj + o.D / 2];
/** The point t along a side of the room, from its north or west end. */
export function sidePoint(r: RoomRect, side: RoomSide, t: number): Vec2 {
  if (side === "j0") return [r.i0 + t, r.j0];
  if (side === "j1") return [r.i0 + t, r.j0 + r.d];
  return [side === "i0" ? r.i0 : r.i0 + r.w, r.j0 + t];
}
/** The room a point is in: the smallest one, for the zones lying inside the hall. Of two alike the first. */
export function roomAt<R extends RoomRect>(rooms: readonly R[], i: number, j: number): R | null {
  let best: R | null = null;
  for (const r of rooms) if (inRoom(r, i, j) && (!best || r.w * r.d < best.w * best.d)) best = r;
  return best;
}
/** The room a point is in, else the one whose middle is nearest: things of the editor always belong somewhere. */
export function roomNear<R extends RoomRect>(rooms: readonly R[], i: number, j: number): R {
  const here = roomAt(rooms, i, j);
  if (here) return here;
  let best: R | null = null, far = Infinity;
  for (const r of rooms) {
    const x = r.i0 + r.w / 2 - i, y = r.j0 + r.d / 2 - j, d = x * x + y * y;
    if (d < far) [best, far] = [r, d];
  }
  if (!best) throw new Error("a floor without rooms");
  return best;
}
/** The stretches without s0..s1 (e: what counts as touching only). */
export function cutRuns(runs: readonly Run[], s0: number, s1: number, e = 0): Run[] {
  return runs.flatMap(([p, q]): Run[] => (s1 <= p + e || s0 >= q - e ? [[p, q]] : [...(s0 > p ? [[p, s0] as const] : []), ...(s1 < q ? [[s1, q] as const] : [])]));
}
/** Do two rectangles have ground in common (e: more than that). */
export const overlap = (a: Rect, b: Rect, e = 0): boolean => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
