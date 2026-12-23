// Glass: every pane of both floors (the rooms' glass sides, the plan's and the editor's glass, the railings) is one kind
// of thing, the same from both of its sides: a black frame, the clear glass with frosted films in it, a door's handle on
// both faces, and letters on both faces, each laid out to read left to right for whoever looks at that face.
// The numbers of the old v2/glass.js, metres; the shapes that come out are in tiles. See 08-models-a.md 2.6.
//
// Glass and film are never two surfaces in one place: the glass is cut into cells at the films' borders and each cell has
// one blended colour. And it is drawn by its FAR faces: the frame's posts and rails, as deep as the glass, stand in front
// of those and stay black, as in the old map, which laid the frame over the glass (a near face would tint their tops and
// sides). The old films and the pale top edge lay on the near side: NEAR brings them to where they were on the screen.
// What stands no higher than a cut-away wall never moves and has no rule.
import { M } from "../../config/types";
import { BACK_H, WALL_H } from "../storeys";
import type { Box6, Edge, FacePrim, Normal, Prim, Rgb, Rule, Vec3 } from "../types";
import { colourOf } from "./kit";
import type { Colour } from "./kit";

// pixel letters 5 wide, 7 high; there are no others: an unknown one is an empty place
const row7 = (s: string): readonly string[] => s.split(" ");
export const FONT: Readonly<Record<string, readonly string[]>> = {
  A: row7("01110 10001 10001 11111 10001 10001 10001"),
  C: row7("01111 10000 10000 10000 10000 10000 01111"),
  D: row7("11110 10001 10001 10001 10001 10001 11110"),
  E: row7("11111 10000 10000 11110 10000 10000 11111"),
  H: row7("10001 10001 10001 11111 10001 10001 10001"),
  I: row7("11111 00100 00100 00100 00100 00100 11111"),
  K: row7("10001 10010 10100 11000 10100 10010 10001"),
  L: row7("10000 10000 10000 10000 10000 10000 11111"),
  M: row7("10001 11011 10101 10101 10001 10001 10001"),
  N: row7("10001 11001 10101 10011 10001 10001 10001"),
  O: row7("01110 10001 10001 10001 10001 10001 01110"),
  P: row7("11110 10001 10001 11110 10000 10000 10000"),
  R: row7("11110 10001 10001 11110 10100 10010 10001"),
  S: row7("01111 10000 10000 01110 00001 00001 11110"),
  T: row7("11111 00100 00100 00100 00100 00100 00100"),
  U: row7("10001 10001 10001 10001 10001 10001 01110"),
  V: row7("10001 10001 10001 10001 10001 01010 00100"),
  X: row7("10001 10001 01010 00100 01010 10001 10001"),
  " ": row7("00000 00000 00000 00000 00000 00000 00000"),
};

export const FROST = [234, 240, 240] as const;
export interface Band { z0: number; z1: number; u0?: number; u1?: number; c: Colour; a?: number; grain?: boolean }
export interface GlassText { text: string; u0: number; u1: number; align?: "left"; top: number; q: number; qz?: number; c?: Colour; dots?: readonly (readonly [number, number, number])[] }
export interface GlassHandle { u: number; z0: number; z1: number }
/** ax 1: along x at y = c; 0: along y at x = c (08-models-a.md 2.6 has the defaults) */
export interface PaneSpec {
  ax: 0 | 1; c: number; lo: number; hi: number; t?: number; z0?: number; z1?: number;
  /** rises with the wall of that outward normal */
  n?: readonly [number, number]; zMax?: number;
  tint?: Colour; alpha?: number; bands?: readonly Band[]; bottom?: number; topRail?: number; topFrom?: number; topW?: number;
  rails?: readonly (readonly [number, number])[]; posts?: readonly (readonly [number, number, Colour?])[]; ends?: number;
  handles?: readonly GlassHandle[]; texts?: readonly GlassText[];
}
/** names and handles put on the plan's own glass on that line, at u along it */
export interface GlassMark { ax: 0 | 1; c: number; u: number; handles?: readonly GlassHandle[]; texts?: readonly GlassText[] }
/** The pane a mark is put on: where its faces are and how high it stands. A PaneSpec will do. */
export type PaneFaces = Pick<PaneSpec, "c" | "t" | "z1" | "n" | "zMax" | "topRail" | "topFrom">;

type Part = Extract<Rule, { m: "pane" }>["part"];
type Span = readonly [number, number];
const FRAME: Rgb = [27, 27, 30], LETTER: Rgb = [246, 248, 248], EDGE: Rgb = [120, 190, 215];
/** how far the frame stands out of the glass's faces, and the letters out of the frame */
const OUT = 0.005 * M, LETTER_OUT = 0.002 * M;
/** how far before the pane's end its glass ends: a wall or a post stands in that very plane, the two would flicker */
const END_IN = 0.0015 * M;
/** a film is lit from both sides alike; the glass under it as its two sides are on the average (.857 and .668) */
const FILM_LIT = 0.97, GLASS_LIT = 0.7625;
/** A point of the far face seen where one of the near face is, is so much lower for each unit of the glass's thickness (at a quarter turn; 30 px a tile along the floor, 24 up). */
const NEAR = 1.25;
/** The top edge of a filmed pane too low for its rail: the film behind it covered to what bare glass is over the wooden floor. */
const LIP: Fill = { c: [201, 192, 168], a: 0.85, shade: "asis" };
const EPS = 1e-6;

/** A pane's line in tiles: u along it, w across it from its middle, z up. */
interface Line {
  ax: 0 | 1;
  c: number;
  /** half the glass's thickness */
  half: number;
  /** its top; of one that follows a wall, with the wall at the back of the view */
  top: number;
  n: Normal | null;
  /** no rail on its top: topRail is then how much of the far face its top edge took, seen from above */
  open: boolean;
  topRail: number;
  topFrom: number;
}
function lineOf(ax: 0 | 1, s: PaneFaces): Line {
  const n = s.n ? ([s.n[0], s.n[1]] as const) : null, t = (s.t || 0.05) * M, open = !s.topRail;
  return {
    ax,
    c: s.c * M,
    half: t / 2,
    top: n ? Math.min(BACK_H, s.zMax ? s.zMax * M : BACK_H) : (s.z1 || 1) * M,
    n,
    open,
    topRail: s.topRail ? s.topRail * M : NEAR * t,
    topFrom: open ? 0 : (s.topFrom || 1.8) * M,
  };
}
const at = (l: Line, u: number, w: number, z: number): Vec3 => (l.ax === 1 ? [u, l.c + w, z] : [l.c + w, u, z]);
/** The way along the line that goes to the right for who looks at that face (side 1: the one to +y or +x). */
const rightward = (l: Line, side: number): number => (l.ax === 1 ? side : -side);
const ruled = (l: Line, part: Part, top: number): { rule?: Rule } =>
  l.n && top > WALL_H - (l.open ? l.topRail : 0) + EPS ? { rule: { m: "pane", n: l.n, part, zMax: l.top, topRail: l.topRail, topFrom: l.topFrom } } : {};

/** A member of the frame, w0..w1 across the line. */
function slab(l: Line, u: Span, z0: number, z1: number, w0: number, w1: number, c: Rgb, part: Part = "glass"): Prim[] {
  const top = Math.min(z1, l.top);
  if (top <= z0 + EPS || u[1] <= u[0] + EPS) return [];
  const b: Box6 = l.ax === 1 ? [u[0], l.c + w0, u[1], l.c + w1, z0, top] : [l.c + w0, u[0], l.c + w1, u[1], z0, top];
  return [{ k: "box", b, c, shade: "plain", ...ruled(l, part, top) }];
}
type Fill = Pick<FacePrim, "c" | "shade" | "surface" | "a" | "edge">;
/** An upright rectangle along the line, on that side of it, w from its middle. */
function plate(l: Line, side: number, u: Span, z0: number, z1: number, w: number, fill: Fill, part: Part): Prim {
  const [a, b] = rightward(l, side) > 0 ? u : [u[1], u[0]];
  return { k: "face", pts: [at(l, a, side * w, z0), at(l, b, side * w, z0), at(l, b, side * w, z1), at(l, a, side * w, z1)], n: l.ax === 1 ? [0, side, 0] : [side, 0, 0], ...fill, ...ruled(l, part, z1) };
}
/** The narrow face at an end of the glass: side -1 at its lower u, 1 at its higher. */
function endPlate(l: Line, side: number, u: number, z0: number, z1: number, fill: Fill, part: Part): Prim {
  const w = l.half * (l.ax === 1 ? -side : side);
  return { k: "face", pts: [at(l, u, -w, z0), at(l, u, w, z0), at(l, u, w, z1), at(l, u, -w, z1)], n: l.ax === 1 ? [side, 0, 0] : [0, side, 0], ...fill, ...ruled(l, part, z1) };
}
function topPlate(l: Line, u: Span, z: number, fill: Fill, part: Part): Prim {
  const h = l.half, [x0, y0] = at(l, u[0], -h, z), [x1, y1] = at(l, u[1], h, z);
  return { k: "face", pts: [[x0, y1, z], [x1, y1, z], [x1, y0, z], [x0, y0, z]], n: [0, 0, 1], ...fill, ...ruled(l, part, z) };
}

/** What of a..b the solid pieces leave free. */
function between(a: number, b: number, solid: readonly Span[]): Span[] {
  const out: Span[] = [];
  let from = a;
  for (const [s0, s1] of [...solid].sort((p, q) => p[0] - q[0])) {
    if (s0 > from + EPS) out.push([from, Math.min(s0, b)]);
    from = Math.max(from, s1);
    if (from >= b) return out;
  }
  if (b > from + EPS) out.push([from, b]);
  return out;
}
/** a..b cut at those of the points that lie in it */
function cutAt([a, b]: Span, points: readonly number[]): Span[] {
  const p = [a, ...points.filter(v => v > a + EPS && v < b - EPS).sort((x, y) => x - y), b], out: Span[] = [];
  for (let k = 1; k < p.length; k++) if (p[k]! > p[k - 1]! + EPS) out.push([p[k - 1]!, p[k]!]);
  return out;
}
interface Film { u0: number; u1: number; z0: number; z1: number; c: Rgb; a: number; grain: boolean }
/** The glass and the films over it as one colour: what the eye got from one laid over the other. */
function blend(tint: Rgb, alpha: number, films: readonly Film[]): Fill {
  if (!films.length) return { c: tint, a: alpha, shade: "plain" };
  let c = tint.map(v => v * GLASS_LIT), a = alpha;
  for (const f of films) {
    const both = 1 - (1 - a) * (1 - f.a);
    c = c.map((v, k) => (f.c[k]! * FILM_LIT * f.a + v * a * (1 - f.a)) / both);
    a = both;
  }
  return { c: [Math.round(c[0]!), Math.round(c[1]!), Math.round(c[2]!)], a, shade: "asis", ...(films.some(f => f.grain) ? { surface: "grain" } : {}) };
}

/** Letters and handles on a pane, on both of its faces. */
export function markPrims(mark: Pick<GlassMark, "ax" | "handles" | "texts">, faces: PaneFaces): Prim[] {
  const l = lineOf(mark.ax, faces), out: Prim[] = [];
  for (const d of mark.handles ?? [])
    for (const side of [-1, 1]) {
      const a = side * (l.half + 0.012 * M), b = side * (l.half + 0.05 * M);
      out.push(...slab(l, [(d.u - 0.0125) * M, (d.u + 0.0125) * M], d.z0 * M, d.z1 * M, Math.min(a, b), Math.max(a, b), FRAME));
    }
  for (const t of mark.texts ?? []) out.push(...letters(l, t));
  return out;
}
function letters(l: Line, t: GlassText): Prim[] {
  const top = t.top * M, q = t.q * M, qz = (t.qz || t.q) * M, u0 = t.u0 * M, u1 = t.u1 * M, out: Prim[] = [];
  if (top > l.top + EPS) return out;
  const text = [...t.text], len = (text.length * 6 - 1) * q, fill: Fill = { c: t.c ? colourOf(t.c) : LETTER, shade: "asis" };
  for (const side of [-1, 1]) {
    const way = rightward(l, side), left = t.align === "left" ? (way > 0 ? u0 : u1) : (u0 + u1) / 2 - (way * len) / 2;
    const cell = (k0: number, k1: number, z0: number, z1: number): void => {
      const a = left + way * k0 * q, b = left + way * k1 * q;
      out.push(plate(l, side, [Math.min(a, b), Math.max(a, b)], z0, z1, l.half + OUT + LETTER_OUT, fill, "text"));
    };
    text.forEach((ch, i) =>
      (FONT[ch] ?? FONT[" "]!).forEach((cells, r) => {
        for (const run of cells.matchAll(/1+/g)) cell(i * 6 + run.index, i * 6 + run.index + run[0].length, top - (r + 1) * qz, top - r * qz);
      }),
    );
    for (const [k, z, size] of t.dots ?? []) cell(k - size / t.q / 2, k + size / t.q / 2, (z - size / 2) * M, (z + size / 2) * M);
  }
  return out;
}

/** A pane: its frame (opaque boxes), its glass (see-through faces, `a`), its handles and letters. */
export function panePrims(s: PaneSpec): Prim[] {
  const l = lineOf(s.ax, s), lo = s.lo * M, hi = s.hi * M, z0 = (s.z0 ?? 0) * M, bottom = (s.bottom ?? 0.05) * M, ends = (s.ends ?? 0) * M;
  const wide = l.half + OUT, foot = z0 + bottom, near = NEAR * 2 * l.half;
  // (the foot of the top rail: the glass and the posts end there. While the pane is too low for its rail they go up to
  // its own top: that is the part "post". With no rail at all the posts always do, and the glass ends in its pale edge)
  const clear = l.top >= l.topFrom - EPS ? l.top - l.topRail : l.top, upTo = l.open ? l.top : clear, part: Part = l.open ? "glass" : "post";
  const rails: Span[] = (s.rails ?? []).map(([a, b]) => [a * M, b * M]);
  const posts = (s.posts ?? []).map(([a, b, c]) => ({ u: [a * M, b * M] as Span, c: c ? colourOf(c) : FRAME }));
  if (ends > 0) posts.push({ u: [lo, lo + ends], c: FRAME }, { u: [hi - ends, hi], c: FRAME });

  const out: Prim[] = [];
  if (bottom > 0) out.push(...slab(l, [lo, hi], z0, foot, -wide, wide, FRAME));
  for (const [a, b] of rails) out.push(...slab(l, [lo, hi], a, b, -wide, wide, FRAME));
  if (!l.open && clear < l.top) out.push(...slab(l, [lo, hi], clear, l.top, -wide - (s.topW ?? 0) * M, wide + (s.topW ?? 0) * M, FRAME, "topRail"));
  for (const p of posts) out.push(...slab(l, p.u, foot, upTo, -wide, wide, p.c, part));

  // the glass: what the frame leaves free, cut where the films begin and end
  const tint = colourOf(s.tint || "#bfe6f3"), alpha = s.alpha || 0.38;
  const films: Film[] = (s.bands ?? []).map(b => ({ u0: b.u0 === undefined ? lo : b.u0 * M, u1: b.u1 === undefined ? hi : b.u1 * M, z0: b.z0 * M - near, z1: b.z1 * M - near, c: colourOf(b.c), a: b.a || 0.76, grain: !!b.grain }));
  const highs = between(foot, clear, rails), edge: Fill = { c: [Math.min(255, tint[0] * 1.04), Math.min(255, tint[1] * 1.04), Math.min(255, tint[2] * 1.04)], a: alpha, shade: "asis" };
  /** one width of the glass from its foot to its top, put by `cell` */
  const column = (u: Span, cell: (za: number, zb: number, fill: Fill, part: Part) => void): void => {
    const here = films.filter(f => f.u0 < u[1] - EPS && f.u1 > u[0] + EPS);
    for (const high of highs)
      for (const [za, zb] of cutAt(high, here.flatMap(f => [f.z0, f.z1]))) cell(za, zb, blend(tint, alpha, here.filter(f => f.z0 < zb - EPS && f.z1 > za + EPS)), "post");
    if (l.open) cell(clear, l.top, edge, "topRail");
  };
  // (an end of the pane without a post: the glass is seen there too, the far end from inside, like the far face)
  const free: (readonly [side: number, u: number])[] = [], from = lo + END_IN, to = hi - END_IN;
  for (const gap of between(from, to, posts.map(p => p.u)))
    for (const u of cutAt(gap, films.flatMap(f => [f.u0, f.u1]))) {
      for (const side of [-1, 1]) column(u, (za, zb, fill, p) => out.push(plate(l, side, u, za, zb, -l.half, fill, p)));
      // (once it stands up to its rail, the rail hides this)
      if (!l.open && l.n && l.topFrom > WALL_H && films.some(f => f.u0 < u[1] - EPS && f.u1 > u[0] + EPS && f.z0 < WALL_H && f.z1 > WALL_H - near)) out.push(topPlate(l, u, clear, LIP, "post"));
      for (const [side, end] of [[-1, from], [1, to]] as const) {
        if (Math.abs(u[side < 0 ? 0 : 1] - end) > EPS) continue;
        free.push([side, end]);
        column(u, (za, zb, fill, p) => out.push(endPlate(l, -side, end, za, zb, fill, p)));
      }
    }

  // the pale line round the whole glass: faces of no colour (a 0), only their edge is drawn
  const line: Edge = { c: EDGE, a: 0.9 * alpha }, rim: Fill = { c: tint, a: 0, edge: line }, whole: Span = [lo + ends, hi - ends];
  for (const side of [-1, 1]) out.push(plate(l, side, whole, z0, upTo, l.half, rim, part));
  out.push(topPlate(l, whole, upTo, rim, part));
  for (const [side, u] of free) out.push(endPlate(l, side, u, z0, upTo, rim, part));

  out.push(...markPrims(s, s));
  return out;
}
