// The light of the north wall's windows on the floor (02-ground.md 2.6): white patches a pane each, slanting to the
// east as they go into the room. Tiles.
import { M } from "../../config/types";
import type { FloorNo, Rgb } from "../../config/types";
import { WINDOWS1, WINDOWS2 } from "../models/windows";

/** from the wall into the room: the patch begins at y, is `long`, its far end is `slant` further east */
export const SUN = { y: 0.13 * M, long: 3.4 * M, slant: 0.8 * M, frame: 0.06 * M } as const;
/** By t = 0..1 along the patch: how much of the floor's own colour goes (grey), then how much light is laid on (screen). */
export const SUN_STOPS: readonly { t: number; grey: number; light: number }[] = [
  { t: 0, grey: 1, light: 0.5 },
  { t: 0.5, grey: 0.6, light: 0.24 },
  { t: 1, grey: 0, light: 0 },
];
export const SUN_LIGHT: Rgb = [238, 244, 255];

/** The windows, tiles: from, to, how many panes. A pane is (to - from) / panes wide, less SUN.frame on both sides. */
export function windowSpans(n: FloorNo): readonly (readonly [from: number, to: number, panes: number])[] {
  return (n === 1 ? WINDOWS1 : WINDOWS2).map(([a, b]) => [a * M, b * M, Math.max(1, Math.round((b - a) / 1.1))] as const);
}
