// The hall's south wall by Study Place: the glass door of the main entrance. The numbers of the old
// v2/entrance.js, metres. (Its glass board on two stands stands in Ada Lovelace now: glassBoard.ts.)
import { M } from "../../config/types";
import type { Rect } from "../types";
import type { ModelBuilder } from "./kit";

const WALL = 19.6, FACE = 19.49, DOOR = [17.9, 18.75] as const, DOOR_H = 2.12;

/**
 * What the floor needs of it, TILES. column (x0, y0, x1, y1): the white one beside the door, a part of the wall, keeps
 * people out; doorLine (x from, x to, y): the opening, no wall is built there; lintel (x from, x to,
 * height): the wall goes on over the door from there up.
 */
export const ENTRANCE: { readonly column: Rect; readonly doorLine: readonly [number, number, number]; readonly lintel: readonly [number, number, number] } = {
  column: [18.83 * M, (FACE - 0.5) * M, 19.49 * M, FACE * M],
  doorLine: [DOOR[0] * M, DOOR[1] * M, WALL * M],
  lintel: [DOOR[0] * M, DOOR[1] * M, DOOR_H * M],
};

export function entrance(m: ModelBuilder): void {
  const [a, b] = DOOR;
  m.pane({
    ax: 1, c: WALL, lo: a, hi: b, t: 0.05, z1: DOOR_H, n: [0, 1], zMax: DOOR_H, tint: "#b9cdd4", alpha: 0.55,
    bottom: 0.1, topRail: 0.06, topFrom: 0, ends: 0.06, rails: [[1.02, 1.06]], handles: [{ u: b - 0.16, z0: 0.75, z1: 1.55 }],
  });
}
