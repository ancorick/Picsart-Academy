// The building's own measures: the plan's scale, how high its walls stand, where the two floors lie over one another and
// the flight between them. Metres of the plan, unless said otherwise.
import { M } from "../config/types";


/** how high a cut-away wall stands, how high one at the back of the view, how thick a wall is (tiles) */
export const WALL_H = 1.0 * M;
export const BACK_H = 2.4 * M;
export const WALL_T = 0.22;

/** where people leave the building or the floor: the main door on the first, the stairs on the second */
export const EXITS: Record<number, [number, number]> = { 1: [18.32, 19.1], 2: [17.35, 10.7] };

// floor 2: the felt screen with a white board and a coat rack against the column by the stairs: the screen along its
// north face (flush with its east side, so it reaches past the column towards the glass), the board looking into
// the hallway; on its west face the first floor's coat rack (booths.ts) in wood, its arms reaching towards the stairs.
// The column is as wide as the rack (1.05 m, the booths' depth; it was 1.2 m).
export const COLUMN2 = { x0: 18.3, x1: 19.0, y0: 8.1, y1: 9.15 };

// Where the first floor lies under the second: the floors' plans do not share their corners, so the first floor goes
// (x, y metres, in the second floor's plan) so that the south-west corner of Ada Lovelace (x 5.1, y 19.6 m on the first
// floor) stands under the south-east corner of Shockley (x 4.45, y 18.09 m on the second), as the user joined them (Ada
// Lovelace's west wall under Shockley's east wall, its north end under the meeting rooms).
export const UNDER: [number, number] = [4.45 - 5.1, 18.09 - 19.6];

// The flight between the floors (stairs.ts), as the user put it: in the second floor's opening (the plan's, x 16.85..17.86
// m), against Ada Lovelace's east wall, going down to the south, 14 steps as on the first floor's flight up (17 cm by
// 29 cm) for a storey of 2.4 m (STOREY). Its top is where the first floor's own flight has its top (y 12.25 m there),
// south of Ada Lovelace's doorway near the north end of that wall (y 10.63..11.5 m there), which stays free; from the bay's
// south edge (y 10.3 m) to the top the opening is a landing, a glass railing on its open sides (as along the bay). The
// second floor draws its top (down to 0.72 m under its floor); seen from the second floor, the first floor's part
// draws all of it (extras.ts flightUp, in that floor's plan: UNDER back) in among its people, in place of its own flight
// up and the counter under it, which stay on the first floor seen by itself.
export const FLIGHT = { x0: 16.85, x1: 17.86, top: 12.25 + UNDER[1], run: (14 * 5.3) / 18, rise: 2.4, steps: 14 };
export const LANDING = { x0: 16.85, x1: 17.86, y0: 10.3, y1: FLIGHT.top, sirius: 11.1 };

/** floor to floor, in tiles: the rooms' height, so the walls round the void reach the second floor */
export const STOREY = BACK_H;

// The part fitted east-west under the second floor, piece by piece between points of the first floor's plan and where
// they come (metres, in the first floor's plan; UNDER moves them on to the second's): Ada Lovelace's north-west corner
// (x 5.1 m) stays; the east face of its east wall (16.475 m) would come to the flight between the floors (FLIGHT.x0),
// spreading Ada Lovelace about 9%; Study Place's east wall (24.99 m) comes under the second floor's east wall of the bay
// (24.9 m), the Hall and Study Place a little closer together (about 5%). Things keep their size.
type Fit = readonly [from: number, to: number];
const between = (a: Fit, b: Fit, x: number): number => a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
const ADA_W: Fit = [5.1, 5.1],
  FLIGHT_AT: Fit = [16.475, FLIGHT.x0 - UNDER[0]],
  STUDY_E: Fit = [24.99, 24.9 - UNDER[0]];
// Ada Lovelace's east wall itself stands under Sirius's, middle under middle (16.4 m under 16.85 m), else the one hangs
// half off the other: only what is by it gives way, from 1.3 m west of it to the middle of the flight (17.025 m).
export const FIT_X: readonly Fit[] = [
  ADA_W,
  [15.1, between(ADA_W, FLIGHT_AT, 15.1)],
  [16.4, 16.85 - UNDER[0]],
  [17.025, between(FLIGHT_AT, STUDY_E, 17.025)],
  STUDY_E,
];
/** x (metres) of the first floor's plan to where it comes under the second (0 -> 1), or back (1 -> 0) */
export function fitX(x: number, from: 0 | 1, to: 0 | 1): number {
  // (piecewise straight through the points, on past the ends as the end pieces)
  let k = 0;
  while (k < FIT_X.length - 2 && x > FIT_X[k + 1]![from]) k++;
  const a = FIT_X[k]!,
    b = FIT_X[k + 1]!;
  return a[to] + ((x - a[from]) * (b[to] - a[to])) / (b[from] - a[from]);
}
/** the same in tiles: x of the first floor's plan to where it is seen under the second */
export const STRETCH = (x: number): number => fitX(x / M, 0, 1) * M;

// The part of the first floor seen from the second (the user's outline): Ada Lovelace, the Hall east of it with the
// stairs and the tech support, and Study Place, to the south wall, from Ada Lovelace's west wall (x 5.1 m) to Study
// Place's east wall (24.99 m); on the north from the Hall's line along them (y 8.68 m: the strip with the planters in
// front of Ada Lovelace shows through the void too, else the sky showed there). The floors' outlines do not
// match (the first floor reaches further south), so this part is shown whole, a storey down, and nothing else of the
// first floor: the second floor's own floor covers what of it lies under the second floor's rooms.
export const LOWER_PART: readonly (readonly [number, number, number, number])[] = [[5.1, 8.68, 24.99, 19.6]];

/** the first floor's plan to its place under the second, tiles: floor 2's origin in the world is minus this */
export const FLOOR2_AT: readonly [number, number] = [-UNDER[0] * M, -UNDER[1] * M];
/** what a tile of height is in the world (a tile of the floor is 1): the old map's 24 px against 30 */
export const HEIGHT_SCALE = 24 / (30 * Math.sqrt(1.5));
