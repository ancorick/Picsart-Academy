// How high things stand as the camera turns. The shader does the same from the same normals (90-contradictions 4.4);
// these are for picking, plates, people and tests. vc, vs: cos and sin of the camera's turn. Tiles.
import type { Normal } from "../config/types";
import { M } from "../config/types";
import { BACK_H, WALL_H } from "./storeys";
import type { WallBox } from "./types";

/** how low a part that folds away sinks (the booths) */
export const FOLD_TO = 1.2 * M;
/** foot and top nearer than this: nothing is seen of it (the wall over a door while it is low) */
export const NOTHING = 0.01;

const ease = (k: number): number => {
  const t = k < 0 ? 0 : k > 1 ? 1 : k;
  return t * t * (3 - 2 * t);
};
/** > 0: a side with that normal looks at the camera; +-1 at the four quarters */
export const facing = (n: Normal, vc: number, vs: number): number => n[0] * (vc + vs) + n[1] * (vc - vs);
/** An outer wall's top: low while it stands before the rooms, the whole storey while it is behind them. */
export const rise = (n: Normal, vc: number, vs: number): number => WALL_H + (BACK_H - WALL_H) * ease(-facing(n, vc, vs) / 0.7);
/** How much a front looking that way is seen: 0 turned away, 1 towards the camera. */
export const frontness = (f: Normal, vc: number, vs: number): number => ease((facing(f, vc, vs) + 0.3) / 0.6);
/** The top of a part that folds, z1 high when whole. */
export const foldTop = (z1: number, f: Normal, vc: number, vs: number): number => (z1 <= FOLD_TO ? z1 : FOLD_TO + (z1 - FOLD_TO) * frontness(f, vc, vs));

/** What wallTop asks of a wall: a WallBox, or a lining's box and rule. */
export type Rising = Pick<WallBox, "b" | "n" | "n2" | "tall" | "raise">;
/**
 * The top of a wall now. lower: seen from the second floor, as the part of the first floor under it. There
 * raise 2 stands a storey high always, raise 1 rises with the side n2 (its own n, null for an inner wall, is what it
 * rises with on its own floor, and n2 is NOT a corner's second side then).
 */
export function wallTop(w: Rising, vc: number, vs: number, lower = false): number {
  if (lower && w.raise === 2) return BACK_H;
  if (lower && w.raise === 1 && w.n2) return rise(w.n2, vc, vs);
  if (w.tall) return BACK_H;
  if (!w.n) return w.b[5];
  const top = rise(w.n, vc, vs);
  return w.n2 && w.raise !== 1 ? Math.max(top, rise(w.n2, vc, vs)) : top;
}
/** Is there anything of it to see now. */
export const wallStands = (w: Rising, vc: number, vs: number, lower = false): boolean => wallTop(w, vc, vs, lower) > w.b[4] + NOTHING;
