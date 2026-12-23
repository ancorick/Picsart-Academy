// What the pictures on the walls are painted with: a picture is a function of a point (u to the right as seen, v up, metres).
import type { Rgb } from "../types";

export type Point = readonly [number, number];
export type Polygon = readonly Point[];
/** a picture's colour at a point; null: the wall shows */
export type Picture = (u: number, v: number) => Rgb | null;

export const inEll = (u: number, v: number, cu: number, cv: number, ru: number, rv: number): boolean => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;

export function inPoly(u: number, v: number, pts: Polygon): boolean {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ui, vi] = pts[i]!, [uj, vj] = pts[j]!;
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) c = !c;
  }
  return c;
}

/** How far a point is from the line from a to b. */
export function toSeg(u: number, v: number, [au, av]: Point, [bu, bv]: Point): number {
  const du = bu - au, dv = bv - av, t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)));
  return Math.hypot(u - au - t * du, v - av - t * dv);
}

/** A picture in cols x rows cells of p metres. A run of one colour along a row is one box, given to put. */
export function paint(cols: number, rows: number, p: number, picture: Picture, put: (u0: number, u1: number, v0: number, v1: number, c: Rgb) => void): void {
  for (let r = 0; r < rows; r++) {
    let start = 0, cur: Rgb | null = null;
    for (let c = 0; c <= cols; c++) {
      const col = c < cols ? picture((c + 0.5) * p, (r + 0.5) * p) : null;
      const same = col && cur && col[0] === cur[0] && col[1] === cur[1] && col[2] === cur[2];
      if (!same) {
        if (cur) put(start * p, c * p, r * p, (r + 1) * p, cur);
        start = c;
        cur = col;
      }
    }
  }
}
