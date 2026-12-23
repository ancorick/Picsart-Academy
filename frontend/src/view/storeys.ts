// Where the two floors stand in the one building, for whatever is not in the building's own shaders: people, labels,
// rings, snow, picking. Tiles all of it, before the building's scale: x = i, y = height, z = j of floor 1's plan.
// Floor 1 never moves; seen from floor 2 its part under it is stretched east-west to meet the second floor's walls.
import { M, type FloorNo } from "../config/types";
import { fitX, FLOOR2_AT, LOWER_PART, STOREY } from "../office/storeys";

/** one: floor 1 by itself. two: floor 2 over the part of floor 1 seen under it. both: the building taken apart. */
export type FrameMode = "one" | "two" | "both";
/** x, height, z of the building's group: not the (i, j, height) of a plan's Vec3 */
export type BuildingPoint = [x: number, y: number, z: number];

/** bothShown: both floors asked for, or still coming together (view/both.ts) */
export const frameMode = (shown: FloorNo, bothShown: boolean): FrameMode =>
  bothShown ? "both" : shown === 2 ? "two" : "one";

/** The height floor n stands at. gap: over the storey's own height, 0 but with both floors shown. */
export const floorHeight = (n: FloorNo, gap: number): number => (n === 2 ? STOREY + gap : 0);

/** x of floor 1's plan to where it is seen under floor 2, and back */
export const fitTiles = (i: number): number => fitX(i / M, 0, 1) * M;
export const unfitTiles = (i: number): number => fitX(i / M, 1, 0) * M;

/** A point of floor n at height h over it, in the building's group. n 0: the flight between the floors, in floor 1's
 * plan. fit: how much floor 1 is stretched under floor 2 (scene/place.ts fitIs), 0 .. 1. */
export function placeOf(
  n: 0 | FloorNo,
  i: number,
  j: number,
  h: number,
  fit: number,
  gap: number,
  out: BuildingPoint,
): BuildingPoint {
  if (n === 2) {
    out[0] = i + FLOOR2_AT[0];
    out[1] = h + STOREY + gap;
    out[2] = j + FLOOR2_AT[1];
  } else {
    out[0] = fit > 0 ? i + (fitTiles(i) - i) * fit : i;
    out[1] = h;
    out[2] = j;
  }
  return out;
}

/** a thing belongs to the part by its middle, this far over the edge too (tiles); a person by the bare edge (0) */
export const PART_TOL = 0.15 * M;
/** Is a point of floor 1 in its part seen from floor 2? */
export function inPart(i: number, j: number, tol = PART_TOL): boolean {
  for (let k = 0; k < LOWER_PART.length; k++) {
    const r = LOWER_PART[k]!;
    if (i > r[0] * M - tol && i < r[2] * M + tol && j > r[1] * M - tol && j < r[3] * M + tol) return true;
  }
  return false;
}

/** Is somebody at (i, j) of floor n in the picture? n 0: on the flight, which is seen always. */
export function isSeen(n: 0 | FloorNo, i: number, j: number, mode: FrameMode): boolean {
  if (n === 0 || mode === "both") return true;
  return mode === "one" ? n === 1 : n === 2 || inPart(i, j, 0);
}

/** A floor's corners (pairs i, j of its own plan) moved to the building's frame, for gapFull of view/both.ts. */
export function hullInBuilding(n: FloorNo, hull: ArrayLike<number>): Float64Array {
  const out = Float64Array.from(hull);
  if (n === 2)
    for (let k = 0; k < out.length; k += 2) {
      out[k]! += FLOOR2_AT[0];
      out[k + 1]! += FLOOR2_AT[1];
    }
  return out;
}
