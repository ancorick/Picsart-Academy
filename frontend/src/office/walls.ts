// The walls of a floor: cut from its rooms, each bit once, with the columns, the walls of the editor and the claddings
// against them. A wall is WALL_T thick with the rooms' line in its middle. All in tiles; only the tables of numbers below
// are metres. How high they stand as the camera turns: heights.ts.
import { M, rgbOf } from "../config/types";
import type { Box6, FloorNo, Normal, Rect, Rgb, Vec2 } from "../config/types";
import { cutRuns, footprint, overlap, sidePoint } from "./geometry";
import type { Run } from "./geometry";
import { CUPBOARD_WALL } from "./models/cupboardWall";
import { GREEN_WALL } from "./models/greenWall";
import { POD_COLUMN } from "./models/pod";
import { UNDER, WALL_H, WALL_T } from "./storeys";
import type { PlanObject, Room, RoomSide, Thing, WallBox } from "./types";

export const PLASTER: Rgb = rgbOf("#e9edf3");
/** the glass's own black posts */
const POST: Rgb = rgbOf("#1b1b1e");
const HALF = WALL_T / 2;

/** WallBox.cut */
export const CUT = { y0: 1, x1: 2, y1: 4, x0: 8 } as const;

/** A stretch of wall on the rooms' line; n: no room on that side, it is an outer wall. */
export interface WallLine {
  A: Vec2;
  B: Vec2;
  n: Normal | null;
}
/** A stretch along x. */
export interface Stretch {
  x0: number;
  x1: number;
  y: number;
}
/** Where a pane of glass stands. ax 1: along x at y = c; 0: along y at x = c. z1 its top when it has no n. */
export interface PaneLine {
  ax: 0 | 1;
  c: number;
  lo: number;
  hi: number;
  t: number;
  z0: number;
  z1: number;
  n: Normal | null;
}
/** What the walls ask of a thing of the plan or the editor. The rooms' setups give tint and n (fitWalls). */
export type WallItem = Pick<PlanObject, "id" | "piece" | "ci" | "cj" | "L" | "D" | "H" | "wallLike" | "glass" | "drawn"> & { tint?: Rgb | null; n?: Normal | null };

// ---------------------------------------------------------------- what is not built, and what is besides (metres)
interface Openings {
  /** a room's whole side is glass: its wall is not there, nor what it would meet at its ends */
  sides: readonly Stretch[];
  /** a stretch cut out of a longer wall */
  gaps: readonly Stretch[];
}
const inTiles = (list: readonly (readonly [number, number, number])[]): Stretch[] => list.map(([x0, x1, y]) => ({ x0: x0 * M, x1: x1 * M, y: y * M }));
export const OPENINGS: Readonly<Record<FloorNo, Openings>> = {
  1: {
    sides: inTiles([[5.36, 9.28, 6.65]]), // Grace Hopper's glass
    // the niche of the hall's shelf by the Staff Only door; the main door
    gaps: inTiles([[5.28, 5.73, 10.1], [17.9, 18.75, 19.6]]),
  },
  2: {
    sides: [],
    // the south glass of Darth Vader, Proxima and Sirius; the bay's railing along the void
    gaps: inTiles([[7.47, 12.63, 11.1], [4.52, 7.33, 11.1], [12.77, 16.781, 11.1], [17.86, 24.9, 10.3]]),
  },
};
const ENTRANCE = { column: [18.83, 18.99, 19.49, 19.49], door: [17.9, 18.75], top: 2.12, y: 19.6 } as const;
/** floor 2's bay by the bookshelves: its green side wall, and the plaster behind it to the west wall */
const PIER = { x0: 5.63, x: 5.95, x1: 6.03, y0: 0.11, y1: 0.71 } as const;
/** Darth Vader's east wall as Sirius sees it: nothing of the column stands out behind it */
const VADER = { x: 12.25, y: 9.3, face: 12.631, east: 12.8, y0: 7.7, y1: 11.1 } as const;

const wall = (b: Box6, o: Partial<WallBox> = {}): WallBox => ({ b, c: PLASTER, grain: false, n: null, n2: null, tall: false, raise: 0, cut: 0, itemId: null, ...o });
const same = (a: Normal | null, b: Normal | null): boolean => (a && b ? a[0] === b[0] && a[1] === b[1] : a === b);
const eq = (p: number, q: number): boolean => Math.abs(p - q) < 0.02;
/** about as wide as deep: a column, not a strip of wall */
const isColumn = (L: number, D: number): boolean => Math.max(L, D) < 2.5 * Math.min(L, D);

// ---------------------------------------------------------------- the lines
/**
 * Every side of a walled room without its doors and open edges. Two rooms sharing a line give it twice, cut a little
 * differently: the stretches of one line are joined, so that each bit of wall is there once.
 */
export function wallPieces(rooms: readonly Room[]): WallLine[] {
  const lines = new Map<string, { along: boolean; at: number; runs: Run[] }>();
  for (const r of rooms) {
    if (!r.walls) continue;
    for (const side of ["j0", "j1", "i0", "i1"] as const satisfies readonly RoomSide[]) {
      const along = side === "j0" || side === "j1", [x, y] = sidePoint(r, side, 0);
      const at = along ? y : x, from = along ? x : y;
      let runs: Run[] = [[from, from + (along ? r.w : r.d)]];
      for (const d of r.doors) if (d.side === side) runs = cutRuns(runs, from + d.at - d.half, from + d.at + d.half);
      const key = `${along ? "h" : "v"}${Math.round(at * 50)}`;
      let line = lines.get(key);
      if (!line) lines.set(key, (line = { along, at, runs: [] }));
      line.runs.push(...runs.filter(([p, q]) => q - p >= 0.05));
    }
  }
  const inside = (x: number, y: number): boolean => rooms.some(r => x > r.i0 && x < r.i0 + r.w && y > r.j0 && y < r.j0 + r.d);
  const out: WallLine[] = [];
  for (const { along, at, runs } of lines.values()) {
    const ends = [...new Set(runs.flat())].sort((a, b) => a - b), bits: { p: number; q: number; n: Normal | null }[] = [];
    for (let k = 0; k + 1 < ends.length; k++) {
      const p = ends[k]!, q = ends[k + 1]!, mid = (p + q) / 2;
      if (q - p < 0.01 || !runs.some(([a, b]) => a <= mid && mid <= b)) continue;
      const plus = along ? inside(mid, at + 0.3) : inside(at + 0.3, mid), minus = along ? inside(mid, at - 0.3) : inside(at - 0.3, mid);
      const s = plus && !minus ? -1 : minus && !plus ? 1 : 0, n: Normal | null = s ? (along ? [0, s] : [s, 0]) : null;
      const last = bits[bits.length - 1];
      if (last && Math.abs(last.q - p) < 0.01 && same(last.n, n)) last.q = q;
      else bits.push({ p, q, n });
    }
    for (const { p, q, n } of bits) out.push(along ? { A: [p, at], B: [q, at], n } : { A: [at, p], B: [at, q], n });
  }
  return out;
}

// ---------------------------------------------------------------- the rooms' walls
interface Line {
  along: boolean;
  at: number;
  a: number;
  b: number;
  n: Normal | null;
}
const lineOf = ({ A, B, n }: WallLine): Line => (A[1] === B[1] ? { along: true, at: A[1], a: Math.min(A[0], B[0]), b: Math.max(A[0], B[0]), n } : { along: false, at: A[0], a: Math.min(A[1], B[1]), b: Math.max(A[1], B[1]), n });
const isOn = (w: Line, x: number, y: number): boolean => {
  const [u, v] = w.along ? [x, y] : [y, x];
  return eq(v, w.at) && u > w.a - 0.02 && u < w.b + 0.02;
};
export interface WallCuts extends Openings {
  /** columns standing across a wall: they fill its place */
  columns: readonly Rect[];
  /** the glass that stands in outer walls */
  fronts: readonly PaneLine[];
}
/**
 * Where walls meet (a corner, a T, a wall going on as another) stands a square of its own, and the walls stop at its
 * sides: no notch, no step. It rises with either of the two outer walls that meet in it. A free end (a door's side)
 * stops on the door's line. rects: the ground under all of them, for what the editor puts across.
 */
export function wallBoxes(rooms: readonly Room[], cuts: WallCuts): { boxes: WallBox[]; rects: Rect[] } {
  const lines = wallPieces(rooms).map(lineOf).filter(w => !cuts.sides.some(s => w.along && eq(w.at, s.y) && w.a >= s.x0 - 0.2 && w.b <= s.x1 + 0.2));
  const squares: { x: number; y: number; n: Normal | null; n2: Normal | null }[] = [];
  for (const w of lines)
    for (const e of [w.a, w.b]) {
      const [x, y] = w.along ? [e, w.at] : [w.at, e];
      if (squares.some(q => eq(q.x, x) && eq(q.y, y))) continue;
      const meet = lines.filter(o => isOn(o, x, y));
      if (meet.length < 2) continue;
      const n = meet.find(o => o.n)?.n ?? null;
      squares.push({ x, y, n, n2: meet.find(o => o.n && !same(o.n, n))?.n ?? null });
    }
  const boxes: WallBox[] = [], rects: Rect[] = [];
  for (const w of lines)
    for (const [p, q, cut] of runsOf(w, rooms, squares.filter(s => isOn(w, s.x, s.y)), cuts)) {
      const r: Rect = w.along ? [p, w.at - HALF, q, w.at + HALF] : [w.at - HALF, p, w.at + HALF, q];
      boxes.push(wall([...r, 0, WALL_H], { n: w.n, cut }));
      rects.push(r);
    }
  for (const q of squares) {
    const r: Rect = [q.x - HALF, q.y - HALF, q.x + HALF, q.y + HALF];
    boxes.push(...(glassGoesOn(q.x, q.y, lines, cuts.fronts) ?? [wall([...r, 0, WALL_H], { n: q.n, n2: q.n2 })]));
    rects.push(r);
  }
  return { boxes, rects };
}
/** A wall without its squares, openings and columns: [from, to, CUT bits]. */
function runsOf(w: Line, rooms: readonly Room[], squares: readonly { x: number; y: number }[], cuts: WallCuts): (readonly [number, number, number])[] {
  const [first, last] = w.along ? [CUT.x0, CUT.x1] : [CUT.y0, CUT.y1];
  // (at a room's corner with no other wall, where the next side begins with a door, it goes on to the corner's outer face)
  const corner = (e: number): boolean => {
    const [x, y] = w.along ? [e, w.at] : [w.at, e];
    return rooms.some(r => r.walls && (eq(x, r.i0) || eq(x, r.i0 + r.w)) && (eq(y, r.j0) || eq(y, r.j0 + r.d)));
  };
  const goesOn = (e: number): boolean => squares.some(q => eq(w.along ? q.x : q.y, e)) || corner(e);
  const at = squares.map(q => (w.along ? q.x : q.y));
  let runs: Run[] = [[goesOn(w.a) ? w.a - HALF : w.a, goesOn(w.b) ? w.b + HALF : w.b]];
  const out = (s0: number, s1: number): void => void (runs = cutRuns(runs, s0, s1, 1e-6));
  for (const c of at) out(c - HALF, c + HALF);
  if (w.along) for (const g of cuts.gaps) if (eq(w.at, g.y)) out(g.x0, g.x1);
  const k = w.along ? 1 : 0, u = 1 - k; // (across the wall, along it)
  for (const r of cuts.columns) if (r[k]! <= w.at - HALF + 1e-6 && r[k + 2]! >= w.at + HALF - 1e-6) out(r[u]!, r[u + 2]!);
  return runs.flatMap(([p, q]) => {
    const c0 = at.some(c => Math.abs(c + HALF - p) < 1e-9), c1 = at.some(c => Math.abs(c - HALF - q) < 1e-9);
    // (a stub shorter than the wall is thick, between a meeting and a door just past it, would be a little pillar)
    return q - p < (c0 && c1 ? 0.01 : WALL_T * 0.8) ? [] : [[p, q, (c0 ? first : 0) | (c1 ? last : 0)] as const];
  });
}
/**
 * A wall between two rooms whose fronts are glass on one line ends on that line with glass going on to both sides: no
 * white square stands out of it there but the glass's own black post, as thick as the glass and rising with it, the
 * wall's end behind it. Null: no such place.
 */
function glassGoesOn(x: number, y: number, lines: readonly Line[], fronts: readonly PaneLine[]): WallBox[] | null {
  const near = fronts.filter(g => g.ax === 1 && g.n && Math.abs(g.c - y) < HALF);
  const left = near.find(g => Math.abs(g.hi - (x - HALF)) < 0.06), right = near.find(g => Math.abs(g.lo - (x + HALF)) < 0.06);
  const across = lines.filter(w => !w.along && isOn(w, x, y));
  if (!left || !right || !across.length) return null;
  const g0 = Math.min(left.c - left.t / 2, right.c - right.t / 2), g1 = Math.max(left.c + left.t / 2, right.c + right.t / 2), n = across[0]!.n, out: WallBox[] = [];
  if (across.some(w => w.a < y - 0.02) && g0 > y - HALF + 0.005) out.push(wall([x - HALF, y - HALF, x + HALF, g0, 0, WALL_H], { n }));
  if (across.some(w => w.b > y + 0.02) && g1 < y + HALF - 0.005) out.push(wall([x - HALF, g1, x + HALF, y + HALF, 0, WALL_H], { n }));
  out.push(wall([left.hi, g0, right.lo, g1, 0, WALL_H], { c: POST, n: left.n }));
  return out;
}

// ---------------------------------------------------------------- the north wall's bays and columns
const NORTH: Normal = [0, -1];
const BAY_D = 0.3 * M; // deeper: a column
const inNorthWall = (o: WallItem): boolean => o.wallLike && o.drawn && o.cj - o.D / 2 < 0.02 && o.D <= 0.8 * M && o.L <= 3.5 * M;
/**
 * The white items along the north wall are its bays and columns: they start at its face and rise with it. A bay is cut
 * where a column stands in it, both where an inner wall runs into the north one; over that wall (1 m) a column goes on
 * up: a box from its top, seen only while risen.
 */
export function northBays(lines: readonly WallLine[], items: readonly WallItem[]): WallBox[] {
  const own = items.filter(inNorthWall), cols = own.filter(o => o.D > BAY_D), y0 = HALF, e = 0.02, out: WallBox[] = [];
  const inner = lines.map(lineOf).filter(w => !w.along && !w.n);
  for (const o of own) {
    const [x0, , x1, y1] = footprint(o), deep = o.D > BAY_D, look = { c: o.tint ?? PLASTER, n: NORTH, itemId: o.id };
    const put = (p: number, q: number, from: number, to: number, cut: number): number => out.push(wall([p, from, q, to, 0, WALL_H], { ...look, cut }));
    let runs: Run[] = [[x0, x1]];
    if (!deep) for (const c of cols) runs = cutRuns(runs, c.ci - c.L / 2, c.ci + c.L / 2);
    for (const w of inner)
      if (w.a < y1 && w.b > y0 && w.at > x0 && w.at < x1) {
        runs = cutRuns(runs, w.at - HALF, w.at + HALF);
        if (deep) out.push(wall([w.at - HALF, y0, w.at + HALF, y1, WALL_H, WALL_H], look));
      }
    // a column in a bay: its back is as deep as the bay, its front stands out of the bay's face
    const bays = deep ? own.filter(b => b.D <= BAY_D && b.ci - b.L / 2 < x1 - e && b.ci + b.L / 2 > x0 + e) : [];
    const front = Math.max(y0, ...bays.map(b => b.cj + b.D / 2));
    for (const [p, q] of runs) {
      if (q - p <= 0.01) continue;
      if (front > y0 + 0.01) {
        const west = p <= x0 + e && bays.some(b => b.ci - b.L / 2 < x0 - e), east = q >= x1 - e && bays.some(b => b.ci + b.L / 2 > x1 + e);
        put(p, q, y0, front, (west ? CUT.x0 : 0) | (east ? CUT.x1 : 0) | CUT.y1);
        put(p, q, front, y1, CUT.y0);
        continue;
      }
      const at = (x: number, s: -1 | 1): boolean => !deep && cols.some(c => Math.abs(x - (c.ci + (s * c.L) / 2)) < e);
      put(p, q, y0, y1, (at(q, -1) ? CUT.x1 : 0) | (at(p, 1) ? CUT.x0 : 0));
    }
  }
  return out;
}

// ---------------------------------------------------------------- the walls and the glass of the items
/** A strip without what runs into the plan's walls; a column stays whole: it stands in the wall on purpose. */
export function offWalls(r: Rect, rects: readonly Rect[]): Rect[] {
  const L = r[2] - r[0], D = r[3] - r[1], along = L >= D;
  if (isColumn(L, D)) return [r];
  let runs: Run[] = [along ? [r[0], r[2]] : [r[1], r[3]]];
  for (const w of rects) if (overlap(w, r, 1e-6)) runs = cutRuns(runs, along ? w[0] : w[1], along ? w[2] : w[3]);
  return runs.filter(([p, q]) => q - p > 0.02).map(([p, q]): Rect => (along ? [p, r[1], q, r[3]] : [r[0], p, r[2], q]));
}
/**
 * A column standing against an outer wall (or a few centimetres off it) is a part of it: its back is put on the wall's
 * face and it rises and sinks with it. Null: it stands against none.
 */
export function columnWall(r: Rect, lines: readonly WallLine[]): { rect: Rect; n: Normal; cut: number } | null {
  if (!isColumn(r[2] - r[0], r[3] - r[1])) return null;
  const near = 0.06 * M;
  for (const l of lines) {
    if (!l.n) continue;
    const w = lineOf(l), k = w.along ? 1 : 0, u = 1 - k; // (across the wall, along it)
    if (r[u + 2]! <= w.a + 1e-6 || r[u]! >= w.b - 1e-6) continue;
    const s = l.n[k]!, face = w.at - s * HALF, back = s > 0 ? k + 2 : k;
    if (Math.abs(r[back]! - face) >= near) continue;
    const rect: [number, number, number, number] = [...r];
    rect[back] = face;
    return { rect, n: l.n, cut: w.along ? (s > 0 ? CUT.y1 : CUT.y0) : s > 0 ? CUT.x1 : CUT.x0 };
  }
  return null;
}
/** The wall between Green Space and Work Space (models/greenWall.ts), while it stands along y. */
export const isGreenWall = (o: Pick<WallItem, "id" | "L" | "D">): boolean => o.id === GREEN_WALL && o.D > o.L;
/** Study Place's north wall with the cupboard in it (models/cupboardWall.ts), while it stands along x. */
export const isCupboardWall = (o: Pick<WallItem, "id" | "L" | "D">): boolean => o.id === CUPBOARD_WALL && o.L > o.D;
const highOf = (o: WallItem): number => (o.H || 20) * 0.03 * M;
/** The items' walls but the north wall's. */
export function itemWalls(lines: readonly WallLine[], rects: readonly Rect[], items: readonly WallItem[]): WallBox[] {
  return items.filter(o => o.wallLike && o.drawn && !inNorthWall(o)).flatMap(o => {
    const at = footprint(o), against = o.n ? null : columnWall(at, lines), n = o.n ?? against?.n ?? null;
    return offWalls(against?.rect ?? at, rects).map(r => wall([...r, 0, n ? WALL_H : highOf(o)], { c: o.tint ?? PLASTER, n, cut: against?.cut ?? 0, itemId: o.id }));
  });
}
/** The panes of a glass item: a wall of the plan running through it takes its place. */
export function itemPanes(rects: readonly Rect[], o: WallItem): PaneLine[] {
  const ax = o.L >= o.D ? 1 : 0;
  return offWalls(footprint(o), rects).flatMap((r): PaneLine[] => {
    const [lo, hi] = ax ? [r[0], r[2]] : [r[1], r[3]];
    // (a sliver left by a wall is no pane)
    return hi - lo < 0.05 * M ? [] : [{ ax, c: ax ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2, lo, hi, t: 0.05 * M, z0: 0, z1: highOf(o), n: null }];
  });
}
/** Green Space's wall with the mural and Study Place's with the cupboard rise when that side of them is looked at. The two rooms that change a column of the plan: Darth Vader paints his green, and it stops at his wall's face. Before the walls are made. */
export function fitWalls(n: FloorNo, items: readonly WallItem[]): void {
  if (n === 1) {
    for (const o of items) {
      if (isGreenWall(o)) Object.assign(o, { n: [1, 0] });
      if (isCupboardWall(o)) Object.assign(o, { n: [0, 1] });
    }
    return;
  }
  for (const o of items) {
    if (!o.wallLike || !o.drawn) continue;
    const x0 = o.ci - o.L / 2, face = VADER.face * M;
    if (Math.abs(x0 - VADER.x * M) < 0.1 * M && Math.abs(o.cj - VADER.y * M) < 0.2 * M) Object.assign(o, { tint: rgbOf("#1e4e38"), n: [1, 0] });
    if (x0 < face && o.ci + o.L / 2 > VADER.east * M && o.cj > VADER.y0 * M && o.cj < VADER.y1 * M) Object.assign(o, { ci: (x0 + face) / 2, L: face - x0 });
  }
}

// ---------------------------------------------------------------- walls of single places
/** Floor 1: the main door's column and the wall over the door, the felt pod's column. Floor 2: the bay by the shelves. (Claddings are the rooms' models' own.) */
export function builtIn(n: FloorNo, lines: readonly WallLine[]): WallBox[] {
  const tiles = ([x0, y0, x1, y1]: Rect): Rect => [x0 * M, y0 * M, x1 * M, y1 * M];
  if (n === 2) {
    const { x0, x, x1, y0, y1 } = PIER;
    return [
      wall([...tiles([x, y0, x1, y1]), 0, WALL_H], { c: rgbOf("#1e4030"), n: NORTH, cut: CUT.y0 | CUT.x0 }),
      wall([...tiles([x0, y0, x, y1]), 0, WALL_H], { n: NORTH, cut: CUT.y0 | CUT.x1 }),
    ];
  }
  const at = tiles(ENTRANCE.column), [d0, d1] = ENTRANCE.door, y = ENTRANCE.y * M;
  const { rect, n: side, cut } = columnWall(at, lines) ?? { rect: at, n: [0, 1] as const, cut: CUT.y1 };
  return [
    wall([...rect, 0, WALL_H], { n: side, cut }),
    // (its foot is over its top: it is there only while the wall stands higher than the door)
    wall([d0 * M, y - HALF, d1 * M, y + HALF, ENTRANCE.top * M, WALL_H], { n: [0, 1], cut: CUT.x0 | CUT.x1 }),
    ...POD_COLUMN.parts.map(p => wall([...tiles(POD_COLUMN.rect), p.z0 * M, p.z1 * M], { c: rgbOf(p.c) })),
  ];
}

// ---------------------------------------------------------------- how the first floor's own walls rise
/** her east wall south of the doorway: the short piece north of it stays low, as the north wall it goes on from */
const ADA = { x: 16.4, y0: 11.5, y1: 19.6 } as const;
/** the flight stands against that wall from its top to its foot */
const FLIGHT_SIDE = [12.2, 16.4] as const;
/**
 * Round the void the first floor's walls go up to the second floor, seen from there: along x (y0 = y1) or y, metres, the
 * side they rise with. always: a storey high however the camera stands.
 */
const VOID: readonly { at: Rect; n: Normal; always?: true }[] = [
  { at: [5.1, 10.1, 5.1, 19.6], n: [-1, 0] }, // Ada Lovelace's west wall, under Shockley's east one
  { at: [5.1, 10.1, 16.4, 10.1], n: [0, -1] }, // its north wall, under the meeting rooms
  { at: [21.75, 9.39, 24.99, 9.39], n: [0, -1] }, // Study Place's north side, under the bay's edge
  // Study Place's east wall under floor 2's own there (the bay's, to the end of its square at y 10.3 m): no slit between
  { at: [24.99, 8.68, 24.99, 10.3 - UNDER[1] + HALF / M], n: [1, 0], always: true },
];
const TOL = 0.05 * M;
const onLine = (b: Box6, [x0, y0, x1, y1]: Rect): boolean => {
  const k = x0 === x1 ? 0 : 1, u = 1 - k, at = (k ? y0 : x0) * M, from = (k ? x0 : y0) * M, to = (k ? x1 : y1) * M;
  return b[k]! <= at + TOL && b[k + 2]! >= at - TOL && b[k + 2]! - b[k]! < 0.5 * M && b[u]! >= from - TOL && b[u + 2]! <= to + TOL;
};
const isSquare = (b: Box6): boolean => Math.abs(b[2] - b[0] - WALL_T) < 1e-6 && Math.abs(b[3] - b[1] - WALL_T) < 1e-6;
/** A wall cut across at these places. */
function cutAt(w: WallBox, at: readonly number[]): WallBox[] {
  const k = w.b[2] - w.b[0] >= w.b[3] - w.b[1] ? 0 : 1, [first, last] = k ? [CUT.y0, CUT.y1] : [CUT.x0, CUT.x1], out: WallBox[] = [];
  let from = w.b[k]!;
  for (const to of [...at.filter(v => v > from + 0.001 && v < w.b[k + 2]! - 0.001), w.b[k + 2]!]) {
    const b: [number, number, number, number, number, number] = [...w.b];
    b[k] = from;
    b[k + 2] = to;
    out.push({ ...w, b, cut: (w.cut & ~first & ~last) | (from > w.b[k]! ? first : w.cut & first) | (to < w.b[k + 2]! ? last : w.cut & last) });
    from = to;
  }
  return out;
}
/** A long wall in equal steps of at most 1.2 tiles: only those lying wholly on the void's side rise. The rest of it stays (0.7 m of Ada Lovelace's north wall by her doorway). */
function onVoid(whole: WallBox): WallBox[] {
  // (what stands a storey high ends exactly where the wall over it does)
  const ends = VOID.filter(v => v.always && whole.b[0] < v.at[0] * M && whole.b[2] > v.at[0] * M && whole.b[3] - whole.b[1] > WALL_T + 1e-6).map(v => v.at[3] * M);
  return cutAt(whole, ends).flatMap(inSteps);
}
function inSteps(w: WallBox): WallBox[] {
  const L = w.b[2] - w.b[0], D = w.b[3] - w.b[1], from = L >= D ? w.b[0] : w.b[1], len = Math.max(L, D), steps = Math.max(1, Math.ceil(len / 1.2));
  const all = steps > 1 ? cutAt(w, Array.from({ length: steps - 1 }, (_, s) => from + (len * (s + 1)) / steps)) : [w];
  const which = all.map(o => VOID.findLastIndex(v => onLine(o.b, v.at)));
  const parts = cutAt(w, all.flatMap((o, s) => (s && which[s] !== which[s - 1] ? [L >= D ? o.b[0] : o.b[1]] : [])));
  const kinds = which.filter((v, s) => !s || v !== which[s - 1]);
  // (raise 1 keeps its side in n2: heights.ts)
  return parts.map((o, s) => {
    const v = VOID[kinds[s]!];
    return !v ? o : v.always ? { ...o, raise: 2 } : { ...o, raise: 1, n2: v.n };
  });
}
/**
 * Floor 1: the walls round the void (raise), and Ada Lovelace's east wall: it rises as outer walls do, the corner at its
 * south end with it, and is a storey high always where the flight leans on it (over a low wall the stairs would hang
 * over her floor).
 */
export function rises(boxes: readonly WallBox[]): WallBox[] {
  const x = ADA.x * M, [f0, f1] = FLIGHT_SIDE.map(v => v * M) as [number, number];
  return boxes.flatMap(w => (w.b[4] > 0.01 ? [w] : onVoid(w))).flatMap(w => {
    if (w.b[4] > 0.01 || w.b[0] > x + TOL || w.b[2] < x - TOL) return [w];
    const o = !w.n && onLine(w.b, [ADA.x, ADA.y0, ADA.x, ADA.y1]) ? { ...w, n: [1, 0] as const } : w;
    if (isSquare(o.b) && o.n && !o.n2 && Math.abs((o.b[1] + o.b[3]) / 2 - ADA.y1 * M) < 0.2) return [{ ...o, n2: [1, 0] as const }];
    if (o.n?.[0] !== 1) return [o];
    return cutAt(o, [f0, f1]).map(p => (p.b[1] >= f0 - 0.001 && p.b[3] <= f1 + 0.001 ? { ...p, tall: true } : p));
  });
}

// ---------------------------------------------------------------- where an inner wall ends at glass
/**
 * A wall between two rooms under their glass fronts stops at the glass's face on its own side, and where the glass leaves
 * a gap across its thickness the glass's own black post stands, as high as the glass: the wall's white end does not
 * stand through the glass as a pier.
 */
export function glassEnds(boxes: readonly WallBox[], panes: readonly PaneLine[]): WallBox[] {
  const out = [...boxes], posts: WallBox[] = [], standing = panes.filter(g => !g.z0);
  for (let i = 0; i < out.length; i++) {
    const L = out[i]!.b[2] - out[i]!.b[0], D = out[i]!.b[3] - out[i]!.b[1], thin = Math.min(L, D), k = D > L ? 1 : 0, u = 1 - k; // (k along it, u across)
    if (out[i]!.b[4] >= 0.01 || out[i]!.c.join() !== PLASTER.join() || thin < 0.15 || thin > 0.3 || Math.max(L, D) < 1.5 * thin) continue;
    for (const end of [0, 1]) {
      const b = out[i]!.b, lo = b[u]!, hi = b[u + 2]!, e = b[k + end * 2]!;
      const near = standing.filter(g => g.ax === k && Math.abs(g.c - e) < 0.2 && g.lo < hi + 0.06 && g.hi > lo - 0.06), g = near[0];
      // (a free end only: one that goes on as another piece of wall stays)
      if (!g || out.some((o, j) => j !== i && o.b[4] < 0.01 && o.b[u]! < hi - 0.02 && o.b[u + 2]! > lo + 0.02 && Math.abs(o.b[k + 2 - end * 2]! - e) < 0.03)) continue;
      const g0 = Math.min(...near.map(p => p.c - p.t / 2)), g1 = Math.max(...near.map(p => p.c + p.t / 2)), to = end ? g0 : g1;
      if (Math.abs(to - b[k + 2 - end * 2]!) < 0.3) continue;
      const cut: [number, number, number, number, number, number] = [...b];
      cut[k + end * 2] = to;
      out[i] = { ...out[i]!, b: cut };
      let gaps: Run[] = [[lo, hi]];
      for (const p of near) gaps = cutRuns(gaps, p.lo, p.hi, 1e-6);
      for (const [p, q] of gaps) if (q - p > 0.03) posts.push(wall([...(k ? ([p, g0, q, g1] as const) : ([g0, p, g1, q] as const)), 0, g.n ? WALL_H : g.z1], { c: POST, n: g.n }));
    }
  }
  return [...out, ...posts];
}

/** The panes of the rooms' models that stand in walls (kit's pane() makes a thing of each), for wallBoxes and glassEnds. */
export function panesIn(things: readonly Thing[]): PaneLine[] {
  return things.flatMap(({ prims, box: b }): PaneLine[] => {
    const rule = prims.find(p => p.rule?.m === "pane")?.rule;
    if (rule?.m !== "pane") return [];
    const ax = b[2] - b[0] >= b[3] - b[1] ? 1 : 0, c = (b[ax] + b[ax + 2]!) / 2; // (handles and frame stand out alike on both faces)
    let half = Infinity; // the glass's own faces are the innermost
    for (const p of prims) if (p.k === "face" && p.n[ax]) half = Math.min(half, Math.abs(p.pts[0]![ax] - c));
    return [{ ax, c, lo: b[1 - ax]!, hi: b[3 - ax]!, t: 2 * half, z0: b[4], z1: b[5], n: rule.n }];
  });
}

// ---------------------------------------------------------------- all of it
export interface FloorWalls<T> {
  walls: WallBox[];
  /** where the glass items stand once the walls have cut them (the drawn ones) */
  glass: Map<T, PaneLine[]>;
}
/**
 * All the walls of a floor, in one order. rooms: with the landing (rooms.ts). items: every thing of the plan and the
 * editor left on the floor, after the rooms' setups and fitWalls. panes: the glass of the rooms' own models (panesIn).
 */
export function floorWalls<T extends WallItem>(n: FloorNo, rooms: readonly Room[], items: readonly T[], panes: readonly PaneLine[]): FloorWalls<T> {
  const lines = wallPieces(rooms);
  const columns = items.filter(o => o.wallLike && o.drawn && o.cj - o.D / 2 > 0.05 * M && isColumn(o.L, o.D)).map(footprint);
  const { boxes, rects } = wallBoxes(rooms, { ...OPENINGS[n], columns, fronts: panes.filter(g => g.ax === 1 && g.n) });
  const glass = new Map(items.filter(o => o.glass && o.drawn).map(o => [o, itemPanes(rects, o)]));
  const all = [...boxes, ...northBays(lines, items), ...itemWalls(lines, rects, items), ...builtIn(n, lines)];
  return { walls: glassEnds(n === 1 ? rises(all) : all, [...[...glass.values()].flat(), ...panes]), glass };
}
