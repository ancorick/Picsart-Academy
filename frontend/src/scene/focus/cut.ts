// Convex outlines cut by one another: which stretches of an outline's edges are to be drawn, as strips of a line. No
// objects made: it runs in every frame of a turn.
import type { Strip } from "./outline";

/** Convex outlines one after another. The inside of an edge a -> b: cross(b - a, p - a) > 0. */
export interface Polygons {
  /** pairs x, y */
  xy: Float64Array;
  /** where each begins, in points; one more at the end */
  start: Int32Array;
  n: number;
}
/** stretches one edge may be cut into */
export const MAX_RUNS = 32;
/** a corner sharper than this is not drawn out to its point, half widths */
const MITRE = 3;

export function inside(s: Polygons, k: number, x: number, y: number): boolean {
  const from = s.start[k]!,
    to = s.start[k + 1]!;
  for (let a = from; a < to; a++) {
    const b = a + 1 < to ? a + 1 : from,
      ax = s.xy[a * 2]!,
      ay = s.xy[a * 2 + 1]!;
    if ((s.xy[b * 2]! - ax) * (y - ay) - (s.xy[b * 2 + 1]! - ay) * (x - ax) < 0) return false;
  }
  return to > from;
}

/** Stretches of 0..1, in order: from, to pairs. */
interface Runs {
  at: Float64Array;
  n: number;
}
const makeRuns = (): Runs => ({ at: new Float64Array(MAX_RUNS * 2), n: 0 });
const whole = (r: Runs): void => {
  r.at[0] = 0;
  r.at[1] = 1;
  r.n = 1;
};
/** The stretch a..b taken out. */
function cut(r: Runs, a: number, b: number): void {
  if (a >= b) return;
  const { at } = r;
  for (let k = 0; k < r.n; k++) {
    const p = at[k * 2]!,
      q = at[k * 2 + 1]!;
    if (b <= p || a >= q) continue;
    if (a > p && b < q) {
      if (r.n === MAX_RUNS) return;
      for (let m = r.n; m > k; m--) {
        at[m * 2] = at[m * 2 - 2]!;
        at[m * 2 + 1] = at[m * 2 - 1]!;
      }
      r.n++;
      at[k * 2 + 1] = a;
      at[k * 2 + 2] = b;
      return;
    }
    if (a > p) at[k * 2 + 1] = a;
    else if (b < q) at[k * 2] = b;
    else {
      for (let m = k + 1; m < r.n; m++) {
        at[m * 2 - 2] = at[m * 2]!;
        at[m * 2 - 1] = at[m * 2 + 1]!;
      }
      r.n--;
      k--;
    }
  }
}

/** The stretch of the edge (x, y) + t * (dx, dy) that lies deeper than `deep` in outline k, taken out of `r`. */
function cutInside(r: Runs, s: Polygons, k: number, deep: number, x: number, y: number, dx: number, dy: number): void {
  let t0 = 0,
    t1 = 1;
  const from = s.start[k]!,
    to = s.start[k + 1]!;
  for (let a = from; a < to; a++) {
    const b = a + 1 < to ? a + 1 : from,
      ax = s.xy[a * 2]!,
      ay = s.xy[a * 2 + 1]!,
      ex = s.xy[b * 2]! - ax,
      ey = s.xy[b * 2 + 1]! - ay,
      l = Math.sqrt(ex * ex + ey * ey);
    if (l < 1e-9) continue;
    // how deep the edge's start is, and how fast it goes in
    const d = (ex * (y - ay) - ey * (x - ax)) / l - deep,
      v = (ex * dy - ey * dx) / l;
    if (Math.abs(v) < 1e-9) {
      if (d <= 0) return;
    } else if (v > 0) t0 = Math.max(t0, -d / v);
    else t1 = Math.min(t1, -d / v);
    if (t0 >= t1) return;
  }
  cut(r, t0, t1);
}

// the edge at hand and the one before it and after it: what is drawn of them
let before = makeRuns(),
  here = makeRuns(),
  after = makeRuns();
const first = makeRuns(),
  rest = makeRuns();

/**
 * What is drawn of outline k's edges, added to `line`. The first `pieces` outlines are the room's: each is drawn where
 * it is in no other of them (`near`: nor just along its side) and not within `margin` of a room inside. The others are
 * those rooms: drawn where they are deeper than `margin` in the room and not in one another.
 */
export function cutPolygon(s: Polygons, k: number, pieces: number, margin: number, near: number, line: Strip): void {
  const from = s.start[k]!,
    n = s.start[k + 1]! - from;
  if (n < 3) return;
  runsOf(s, k, pieces, margin, near, n - 1, before);
  runsOf(s, k, pieces, margin, near, 0, here);
  copy(here, first);
  for (let e = 0; e < n; e++) {
    if (e + 1 < n) runsOf(s, k, pieces, margin, near, e + 1, after);
    else copy(first, after);
    for (let m = 0; m < here.n; m++) {
      const a = here.at[m * 2]!,
        b = here.at[m * 2 + 1]!;
      // (whole at a corner, and the next edge too: they meet there without a gap or an overlap)
      const joinA = a <= 0 && before.n > 0 && before.at[before.n * 2 - 1]! >= 1,
        joinB = b >= 1 && after.n > 0 && after.at[0]! <= 0;
      add(line, s, from, n, e, a, b, joinA, joinB);
    }
    const was = before;
    before = here;
    here = after;
    after = was;
  }
}
const copy = (a: Runs, b: Runs): void => {
  b.at.set(a.at);
  b.n = a.n;
};
function runsOf(s: Polygons, k: number, pieces: number, margin: number, near: number, e: number, out: Runs): void {
  const from = s.start[k]!,
    n = s.start[k + 1]! - from,
    a = from + e,
    b = from + ((e + 1) % n),
    x = s.xy[a * 2]!,
    y = s.xy[a * 2 + 1]!,
    dx = s.xy[b * 2]! - x,
    dy = s.xy[b * 2 + 1]! - y;
  whole(out);
  if (k < pieces) {
    for (let m = 0; m < pieces; m++) if (m !== k) cutInside(out, s, m, near, x, y, dx, dy);
    for (let m = pieces; m < s.n; m++) cutInside(out, s, m, -margin, x, y, dx, dy);
    return;
  }
  // (only in the room: all but what is left when the room is taken out)
  whole(rest);
  for (let m = 0; m < pieces; m++) cutInside(rest, s, m, margin, x, y, dx, dy);
  for (let m = 0; m < rest.n; m++) cut(out, rest.at[m * 2]!, rest.at[m * 2 + 1]!);
  for (let m = pieces; m < s.n; m++) if (m !== k) cutInside(out, s, m, near, x, y, dx, dy);
}

/** The edge e of an outline from its a to its b (0..1 of it): a strip, its ends cut to the next edge's where they join. */
function add(line: Strip, s: Polygons, from: number, n: number, e: number, a: number, b: number, joinA: boolean, joinB: boolean): void {
  if ((line.n + 1) * 12 > line.at.length) return;
  const x0 = s.xy[(from + e) * 2]!,
    y0 = s.xy[(from + e) * 2 + 1]!,
    c = from + ((e + 1) % n),
    dx = s.xy[c * 2]! - x0,
    dy = s.xy[c * 2 + 1]! - y0,
    l = Math.sqrt(dx * dx + dy * dy);
  if (l * (b - a) < 1e-6) return;
  const nx = -dy / l,
    ny = dx / l;
  end(line, 0, x0 + dx * a, y0 + dy * a, nx, ny, joinA ? from + ((e + n - 1) % n) : -1, from + e, s);
  end(line, 2, x0 + dx * b, y0 + dy * b, nx, ny, joinB ? c : -1, from + ((e + 2) % n), s);
  line.n++;
}
/** One end of a strip: its two corners. p, q: the ends of the edge it joins (p -1: none). */
function end(line: Strip, at: number, x: number, y: number, nx: number, ny: number, p: number, q: number, s: Polygons): void {
  let ox = nx,
    oy = ny;
  if (p >= 0) {
    const dx = s.xy[q * 2]! - s.xy[p * 2]!,
      dy = s.xy[q * 2 + 1]! - s.xy[p * 2 + 1]!,
      l = Math.sqrt(dx * dx + dy * dy) || 1,
      mx = -dy / l,
      my = dx / l,
      k = 1 / Math.max(1 + nx * mx + ny * my, 2 / (MITRE * MITRE));
    ox = (nx + mx) * k;
    oy = (ny + my) * k;
  }
  for (let m = 0; m < 2; m++) {
    const c = line.n * 4 + at + m,
      side = m ? -1 : 1;
    line.at[c * 3] = x;
    line.at[c * 3 + 1] = y;
    line.at[c * 3 + 2] = side;
    line.off[c * 2] = ox * side;
    line.off[c * 2 + 1] = oy * side;
  }
}
