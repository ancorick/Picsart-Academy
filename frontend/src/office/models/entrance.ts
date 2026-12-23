// The hall's south wall by Study Place: the glass door of the main entrance and the glass board on two stands. The
// numbers of the old v2/entrance.js, metres.
import { M } from "../../config/types";
import type { Rect, Rgb } from "../types";
import type { ModelBuilder } from "./kit";

const WALL = 19.6, FACE = 19.49, DOOR = [17.9, 18.75] as const, DOOR_H = 2.12;
const BOARD = { x0: 20.0, x1: 21.55, y: FACE - 0.45, z0: 0.8, z1: 1.9, foot: 0.28 } as const;
const STEEL: Rgb = [24, 24, 27];

/**
 * What the floor needs of it, TILES. column (x0, y0, x1, y1): the white one beside the door, a part of the wall, keeps
 * people out as the board does; doorLine (x from, x to, y): the opening, no wall is built there; lintel (x from, x to,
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
  const { x0, x1, y, z0, z1, foot } = BOARD;
  m.pane({ ax: 1, c: y, lo: x0, hi: x1, z0, z1, t: 0.012, tint: "#cfe4ea", alpha: 0.5, bottom: 0.025, topRail: 0.025, topFrom: 0, ends: 0.025 });
  // its two stands, wholly beyond the glass's ends
  for (const [u0, u1] of [[x0 - 0.045, x0 - 0.005], [x1 + 0.005, x1 + 0.045]] as const) {
    const um = (u0 + u1) / 2;
    m.box(u0, u1, y - 0.02, y + 0.02, 0.075, 2.0, STEEL); // the upright
    m.box(um - 0.02, um + 0.02, y - foot, y + foot, 0.045, 0.075, STEEL); // the foot across
    for (const s of [-1, 1])
      m.box(um - 0.018, um + 0.018, y + s * (foot - 0.04) - 0.02, y + s * (foot - 0.04) + 0.02, 0, 0.045, [40, 40, 44]); // its castors
    m.end();
  }
  m.block(x0 - 0.05, x1 + 0.05, y - foot, y + foot);
}
