// The shade at the foot of the walls that stand at the back of the view (02-ground.md 2.5). Which sides those are is
// the camera's; here: where along each side a wall stands and shades.
import { M } from "../../config/types";
import type { Rgb, Side } from "../../config/types";
import { cutRuns } from "../geometry";
import type { Run } from "../geometry";
import type { Room, RoomSide } from "../types";

/** how far into the room it reaches, tiles */
export const SHADE_DEEP = 0.9;
/** By t = distance / SHADE_DEEP: straight between them, colour and alpha apart. */
export const SHADE_STOPS: readonly { t: number; c: Rgb; a: number }[] = [
  { t: 0, c: [45, 30, 18], a: 0.36 },
  { t: 0.2, c: [60, 40, 20], a: 0.16 },
  { t: 1, c: [60, 40, 20], a: 0 },
];
/** a piece of wall shorter than this throws none */
const SHORT = 0.3;
/** a passage narrower than this with an open door has none: it filled the whole of it, a dark patch by the doors */
const NARROW = 2.2 * M;

export type WallRuns = Record<Side, Run[]>;
const ROOM_SIDE: Readonly<Record<Side, RoomSide>> = { n: "j0", e: "i1", s: "j1", w: "i0" };

/** Tiles along each side from its north or west end: the side without its open doorways. */
export function wallRuns(r: Room): WallRuns {
  const out: WallRuns = { n: [], e: [], s: [], w: [] };
  const doors = r.doors.filter(d => d.open);
  if (!r.walls || r.closed || (doors.length && Math.min(r.w, r.d) < NARROW)) return out;
  for (const side of ["n", "e", "s", "w"] as const) {
    let runs: Run[] = [[0, side === "n" || side === "s" ? r.w : r.d]];
    for (const d of doors) if (d.side === ROOM_SIDE[side]) runs = cutRuns(runs, d.at - d.half, d.at + d.half);
    out[side] = runs.filter(([p, q]) => q - p >= SHORT);
  }
  return out;
}
