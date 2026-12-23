// Rectangles cut by rectangles: the part of floor 1 under floor 2 out of the whole, a patch out of what it lies on.
import type { Rect } from "../../config/types";
import type { GroundQuad } from "./types";

const EMPTY = 1e-9;
/** what both have in common, null: nothing */
export function common(a: Rect, b: Rect): Rect | null {
  const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]), x1 = Math.min(a[2], b[2]), y1 = Math.min(a[3], b[3]);
  return x1 - x0 > EMPTY && y1 - y0 > EMPTY ? [x0, y0, x1, y1] : null;
}
/** a without b: up to four rectangles, the ones over and under b as wide as a */
export function minus(a: Rect, b: Rect): Rect[] {
  const c = common(a, b);
  if (!c) return [a];
  const out: Rect[] = [[a[0], a[1], a[2], c[1]], [a[0], c[1], c[0], c[3]], [c[2], c[1], a[2], c[3]], [a[0], c[3], a[2], a[3]]];
  return out.filter(r => r[2] - r[0] > EMPTY && r[3] - r[1] > EMPTY);
}
/** The part's edge drawn to the quad's own where they are a hair apart (the plan's lines are read off a drawing). */
function snapped(part: Rect, r: Rect, hair: number): Rect {
  const near = (v: number, k: 0 | 1): number => (Math.abs(v - r[k]) < hair ? r[k] : Math.abs(v - r[k + 2]!) < hair ? r[k + 2]! : v);
  return [near(part[0], 0), near(part[1], 1), near(part[2], 0), near(part[3], 1)];
}
/** tiles: a strip thinner than this is not cut off */
export const HAIR = 0.02;
/** What of the quads lies in the part. Their colours, seams and shade stay where they were: all are counted on the plan. */
export function cutTo(quads: readonly GroundQuad[], part: Rect): GroundQuad[] {
  return quads.flatMap(q => {
    const rect = common(q.rect, snapped(part, q.rect, HAIR));
    return rect ? [{ ...q, rect }] : [];
  });
}
/** ... and what of them lies outside it. */
export function cutFrom(quads: readonly GroundQuad[], part: Rect): GroundQuad[] {
  return quads.flatMap(q => minus(q.rect, snapped(part, q.rect, HAIR)).map(rect => ({ ...q, rect })));
}
