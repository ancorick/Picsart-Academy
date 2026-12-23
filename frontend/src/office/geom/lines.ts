// The thin lines: round the tops of walls, along the edges of glass, round what has an edge of its own.
import type { Rgb } from "../types";
import type { Moves } from "./rules";
import type { Block, LineSink, Neighbour, Pen } from "./sink";
import { Mark } from "./sink";
import { ROLE, SHADE } from "./types";
import type { Span } from "./types";

type P3 = readonly [number, number, number];
/** rgba(80,90,110,.35), round the walls' tops */
const WALL_LINE: Rgb = [80, 90, 110];
const WALL_ALPHA = 0.35;

/** A standing box whose top has a line round it: a wall, a lining, a column. */
export interface Wall {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  foot: number;
  moves: Moves;
  /** its top at rest */
  top: number;
  c: Rgb;
  /** sides without a line: 1 y0, 2 x1, 4 y1, 8 x0 */
  cut: number;
  block: Block;
  thing: number;
}
/** What stands along one side of a wall, from a to b. */
interface Beside {
  wall: Wall;
  a: number;
  b: number;
}

/** Thinner ones (linings) are nobody's neighbours. */
const THICK = 0.06;
/** This near is touching; this short a stretch in common is not. */
const TOUCH = 0.012, SHORT = 0.03;

/** For each wall what stands against its four sides (y0, x1, y1, x0). A thin one has none: null. */
export function linkWalls(walls: readonly Wall[]): ((readonly Beside[])[] | null)[] {
  const out = walls.map((w): Beside[][] | null => (Math.min(w.x1 - w.x0, w.y1 - w.y0) > THICK ? [[], [], [], []] : null));
  for (let i = 0; i < walls.length; i++) {
    const A = walls[i]!, mine = out[i];
    if (!mine) continue;
    for (let j = i + 1; j < walls.length; j++) {
      const B = walls[j]!, theirs = out[j];
      if (!theirs || A.x0 > B.x1 + TOUCH || B.x0 > A.x1 + TOUCH || A.y0 > B.y1 + TOUCH || B.y0 > A.y1 + TOUCH) continue;
      const pair = (side: number, a: number, b: number): void => {
        mine[side]!.push({ wall: B, a, b });
        theirs[(side + 2) % 4]!.push({ wall: A, a, b });
      };
      const x0 = Math.max(A.x0, B.x0), x1 = Math.min(A.x1, B.x1), y0 = Math.max(A.y0, B.y0), y1 = Math.min(A.y1, B.y1);
      if (x1 - x0 > SHORT) {
        if (Math.abs(A.y1 - B.y0) < TOUCH) pair(2, x0, x1);
        else if (Math.abs(A.y0 - B.y1) < TOUCH) pair(0, x0, x1);
      }
      if (y1 - y0 > SHORT) {
        if (Math.abs(A.x1 - B.x0) < TOUCH) pair(1, y0, y1);
        else if (Math.abs(A.x0 - B.x1) < TOUCH) pair(3, y0, y1);
      }
    }
  }
  return out;
}

const penOf = (moves: Moves, thing: number): Pen => ({ shade: SHADE.asis, extra: 0, surface: 0, thing, moves });

/** The lines round the walls' tops: along a neighbour in stretches, each told whom it stands by (types.ts aNb). done: what became of each wall. */
export function wallLines(L: LineSink, walls: readonly Wall[], done: (w: Wall, span: () => Span) => void): void {
  const beside = linkWalls(walls);
  walls.forEach((w, i) => {
    const pen = penOf(w.moves, w.thing), sides = beside[i], mark = new Mark(L.mesh, w.block);
    for (let k = 0; k < 4; k++) {
      const along = k % 2 === 0, lo = along ? w.x0 : w.y0, hi = along ? w.x1 : w.y1, at = k === 0 ? w.y0 : k === 1 ? w.x1 : k === 2 ? w.y1 : w.x0;
      const p = (u: number): P3 => (along ? [u, at, w.top] : [at, u, w.top]);
      const put = (a: number, b: number, nb: Neighbour | null): void => L.line(w.block, pen, p(a), p(b), ROLE.top, ROLE.top, null, WALL_LINE, WALL_ALPHA, nb);
      const list = sides?.[k];
      if (!list?.length) {
        if (!(w.cut & (1 << k))) put(lo, hi, null);
        continue;
      }
      const marks = [lo, hi];
      for (const n of list) {
        if (n.a > lo + 0.02 && n.a < hi - 0.02) marks.push(n.a);
        if (n.b > lo + 0.02 && n.b < hi - 0.02) marks.push(n.b);
      }
      marks.sort((a, b) => a - b);
      for (let q = 0; q + 1 < marks.length; q++) {
        const a = marks[q]!, b = marks[q + 1]!, m = (a + b) / 2;
        if (b - a < 1e-4) continue;
        const n = list.find(s => s.a <= m && m <= s.b && s.wall.foot <= w.foot + 0.01);
        put(a, b, n ? { moves: topOf(n.wall), other: n.wall.c[0] !== w.c[0] || n.wall.c[1] !== w.c[1] || n.wall.c[2] !== w.c[2] } : null);
      }
    }
    const span = mark.end();
    if (span) done(w, span);
  });
}
/** (what stands still has its top told by itself: STILL says nothing of it) */
const topOf = (w: Wall): Moves => (w.moves.top === w.top ? w.moves : { ...w.moves, top: w.top });

/** A line round a polygon (its corners in order), of a face looking along n; null: seen from both sides. */
export function outline(L: LineSink, block: Block, pen: Pen, pts: readonly P3[], n: P3 | null, c: Rgb, a: number, mid: number): void {
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k]!, q = pts[(k + 1) % pts.length]!;
    L.line(block, pen, p, q, p[2] > mid ? ROLE.top : ROLE.foot, q[2] > mid ? ROLE.top : ROLE.foot, n, c, a);
  }
}
