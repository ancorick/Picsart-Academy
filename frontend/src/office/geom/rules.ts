// From a Rule (what a thing does when the camera turns) to the numbers its vertices carry, and the shape it has at rest:
// walls' tops at WALL_H, all else at its full height.
import type { Box6, Normal, Prim, Rule, WallBox } from "../types";
import { BACK_H, WALL_H } from "../storeys";
import { MODE, PANE_PART, PANE_ROWS, RAISE } from "./types";

export interface Moves {
  readonly mode: number;
  readonly part: number;
  readonly raise: number;
  /** row of the panes' table */
  readonly row: number;
  readonly n: readonly [number, number, number, number];
  readonly foot: number;
  readonly top: number;
}
export const STILL: Moves = { mode: MODE.none, part: 0, raise: 0, row: 0, n: [0, 0, 0, 0], foot: 0, top: 0 };

const four = (n: Normal | null, n2: Normal | null | undefined): Moves["n"] => [n?.[0] ?? 0, n?.[1] ?? 0, n2?.[0] ?? 0, n2?.[1] ?? 0];
/** Two shapes that move alike: only these can hide one another for good. */
export const alike = (a: Moves, b: Moves): boolean =>
  a === b || (a.mode === b.mode && a.part === b.part && a.raise === b.raise && a.row === b.row && a.n[0] === b.n[0] && a.n[1] === b.n[1] && a.n[2] === b.n[2] && a.n[3] === b.n[3]);

/** The panes' measures, one row for all panes that have the same. */
export class PaneRows {
  private readonly rows: [number, number, number][] = [];
  row(zMax: number, topRail: number, topFrom: number): number {
    const at = this.rows.findIndex(r => r[0] === zMax && r[1] === topRail && r[2] === topFrom);
    if (at >= 0) return at;
    if (this.rows.length === PANE_ROWS) throw new Error(`more than ${PANE_ROWS} kinds of panes in rising walls`);
    return this.rows.push([zMax, topRail, topFrom]) - 1;
  }
  table(): Float32Array {
    const out = new Float32Array(4 * PANE_ROWS);
    this.rows.forEach((r, k) => out.set(r, 4 * k));
    return out;
  }
}

/** A shape at rest. null: it is never there. */
export interface Rest {
  /** foot and top of a box, of any other shape: how much of it is moved up or down is said by moves alone */
  foot: number;
  top: number;
  moves: Moves;
}

/** A wall of the plan. */
export function wallRest(w: WallBox): Rest {
  const foot = w.b[4];
  if (w.tall) return { foot, top: BACK_H, moves: STILL };
  if (!w.n && !w.raise) return { foot, top: w.b[5], moves: STILL };
  return wallMoves(foot, w.b[5], w.n, w.n2, w.raise);
}
function wallMoves(foot: number, own: number, n: Normal | null, n2: Normal | null | undefined, raise: 0 | 1 | 2): Rest {
  // (over a door: there only while the wall is up. At rest it still needs a height, or its faces would turn inside out)
  const top = Math.max(n ? WALL_H : own, foot + 0.1);
  return { foot, top, moves: { mode: MODE.wall, part: 0, raise: raise === 2 ? RAISE.always : raise === 1 ? RAISE.rises : RAISE.none, row: 0, n: four(n, n2), foot, top } };
}

/** A shape of a thing, foot .. top as the model has it. */
export function restOf(rule: Rule | undefined, foot: number, top: number, panes: PaneRows): Rest | null {
  if (!rule) return { foot, top, moves: STILL };
  if (rule.m === "wall") return wallMoves(foot, top, rule.n, rule.n2, rule.raise ?? 0);
  if (rule.m === "pane") return paneRest(rule, foot, top, panes);
  const mode = rule.m === "cut" ? MODE.cut : rule.m === "fold" ? MODE.fold : MODE.roof;
  return { foot, top, moves: { mode, part: 0, raise: 0, row: 0, n: rule.m === "cut" ? four(rule.n, rule.n2) : four(rule.facing, null), foot, top } };
}

type PaneRule = Extract<Rule, { m: "pane" }>;
function paneRest(r: PaneRule, foot: number, top: number, panes: PaneRows): Rest | null {
  const limit = r.zMax > 0 ? r.zMax : 1e6;
  if (r.n) {
    const full = Math.min(limit, BACK_H), z0 = r.part === "topRail" ? full - r.topRail : foot, z1 = r.part === "topRail" ? full : Math.min(top, full);
    // (text keeps the height it is written at: it is there or not)
    return {
      foot: z0,
      top: Math.max(z1, z0 + 0.01),
      moves: { mode: MODE.pane, part: PANE_PART[r.part], raise: 0, row: panes.row(limit, r.topRail, r.topFrom), n: four(r.n, null), foot, top },
    };
  }
  // no wall to follow: what the shader would do, done once
  const railed = r.topRail > 0 && limit >= r.topFrom;
  if (r.part === "text") return limit >= top - 1e-4 ? { foot, top, moves: STILL } : null;
  if (r.part === "topRail") return railed ? { foot: limit - r.topRail, top: limit, moves: STILL } : null;
  const z1 = Math.min(top, r.part === "post" && railed ? limit - r.topRail : limit);
  return z1 > foot + 1e-4 ? { foot, top: z1, moves: STILL } : null;
}

/** Lowest and highest point of a shape. */
export function heights(p: Prim): readonly [number, number] {
  if (p.k === "box") return [p.b[4], p.b[5]];
  let lo = Infinity, hi = -Infinity;
  const add = (z: number): void => {
    if (z < lo) lo = z;
    if (z > hi) hi = z;
  };
  if (p.k === "face") for (const q of p.pts) add(q[2]);
  else if (p.k === "sheet") for (let k = 2; k < p.pos.length; k += 3) add(p.pos[k]!);
  else {
    const up = p.axis?.[2] ?? 1, across = Math.sqrt(Math.max(0, 1 - up * up));
    for (const [h, r] of p.profile) {
      add(p.at[2] + up * h - r * across);
      add(p.at[2] + up * h + r * across);
    }
  }
  return [lo, hi];
}
export const withHeights = (b: Box6, r: Rest): Box6 => (b[4] === r.foot && b[5] === r.top ? b : [b[0], b[1], b[2], b[3], r.foot, r.top]);
