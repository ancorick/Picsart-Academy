// The flight between the floors as a line one walks along: s is 0 at its foot, 1 at its top. It is one thing on both
// floors: in the first floor's plan it stands against Ada Lovelace's east wall, the second floor's landing is its top.
import { type FloorNo, M } from "../config/types";
import { FLIGHT, UNDER } from "../office/storeys";

/** The way goes on level a little past both ends, to where the floors' people stand when they come to the stairs. */
export const FOOT = -0.16,
  TOP = 1.066;
/** seen from the second floor, who is past this is over its floor and is one of its people */
export const FLIGHT_UPPER = 0.5;

const RISE = FLIGHT.rise * M,
  RUN = FLIGHT.run * M,
  // (its middle and its top in each floor's plan; the first floor's, seen under the second, is stretched: STRETCH)
  I1 = (16.475 + 0.55) * M,
  TOP1 = (FLIGHT.top - UNDER[1]) * M,
  I2 = ((FLIGHT.x0 + FLIGHT.x1) / 2) * M,
  TOP2 = FLIGHT.top * M;
/** the slope from foot to top, tiles */
export const SLOPE = Math.sqrt(RUN * RUN + RISE * RISE);
/** the same on the plan */
export const RUN_TILES = RUN;

/** Where s is: in the first floor's plan, or (upper) in the second's, the foot a storey under its floor. */
export function flightPoint<T extends { i: number; j: number; z: number }>(s: number, upper: boolean, out: T): T {
  const up = s < 0 ? 0 : s > 1 ? 1 : s;
  out.i = upper ? I2 : I1;
  out.j = (upper ? TOP2 : TOP1) + RUN * (1 - s);
  out.z = upper ? -RISE * (1 - up) : RISE * up;
  return out;
}

/** the s the way begins at for who comes from a floor */
export const endOf = (n: FloorNo): number => (n === 1 ? FOOT : TOP);
/** The flight's end on a floor, in its plan. */
export function stairsEnd(n: FloorNo): { i: number; j: number; z: number } {
  const p = flightPoint(endOf(n), n === 2, { i: 0, j: 0, z: 0 });
  p.z = 0;
  return p;
}
