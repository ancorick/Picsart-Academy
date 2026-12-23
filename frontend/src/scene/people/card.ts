// How far towards the camera somebody's picture stands from where they are. It is an upright card turned to the camera;
// moved along the way of sight it stays where it is on the screen, and stands wholly before or behind what is near: two
// numbers a person, for its left and its right end, so it is one flat sheet still and the depth buffer does the rest.
import type { NearBoxes, SeatFace } from "../../office/seats";

/** half of the card between whose ends the two numbers go, world units across the screen */
export const HALF = 0.55;
/** before where they stand, by default (tiles along the floor): over the chair they stand up from, the rug's edge */
export const AHEAD = 0.2779;
/** what is further than this does not bend the card */
const REACH = 1.2;
/** a gap kept to what it stands before or behind */
const GAP = 0.02;
/** a wall lower than this hides nobody sitting; what hangs higher than this over the feet is a roof (tiles) */
const LOW_WALL = 1.3,
  ROOF = 2.2;

/** The camera's turn: cosine and sine. */
export interface CardTurn {
  c: number;
  s: number;
}
const clamp = (v: number, most: number): number => (v > most ? most : v < -most ? -most : v);

/** The most and the least each end may be moved, by what is near: the last answer of `limits`. */
let minL = 0,
  minR = 0,
  maxL = 0,
  maxR = 0;
/** all: everything that can hide a standing person; else only walls, for one sitting: a seat has its table by itself. */
function limits(i: number, j: number, y: number, near: NearBoxes, turn: CardTurn, all: boolean): void {
  minL = minR = Infinity;
  maxL = maxR = -Infinity;
  const cell = cellOf(i, j, near);
  if (cell < 0) return;
  const vx = (turn.c + turn.s) * Math.SQRT1_2,
    vz = (turn.c - turn.s) * Math.SQRT1_2,
    end = near.start[cell + 1]!,
    lowest = y + (all ? 0.09 : LOW_WALL);
  for (let k = near.start[cell]!; k < end; k++) {
    const n = near.list[k]!,
      b = n * 6;
    if (!all && n >= near.walls) return; // (listed in their order)
    const x0 = near.boxes[b]! - i,
      z0 = near.boxes[b + 1]! - j,
      x1 = near.boxes[b + 2]! - i,
      z1 = near.boxes[b + 3]! - j;
    if (near.boxes[b + 5]! < lowest || near.boxes[b + 4]! > y + 3.37) continue;
    const gx = x0 > 0 ? x0 : x1 < 0 ? -x1 : 0,
      gz = z0 > 0 ? z0 : z1 < 0 ? -z1 : 0;
    if ((gx === 0 && gz === 0) || gx * gx + gz * gz > REACH * REACH) continue;
    // its span across the screen
    const mx = ((x0 + x1) / 2) * vz - ((z0 + z1) / 2) * vx,
      hx = (Math.abs((x1 - x0) * vz) + Math.abs((z1 - z0) * vx)) / 2;
    if (mx - hx > HALF || mx + hx < -HALF) continue;
    // the side of it that parts it from them: of the axis along which it is further
    const alongX = gx > gz,
      c = alongX ? (x0 > 0 ? x0 : x1) : z0 > 0 ? z0 : z1,
      va = alongX ? vx : vz,
      ra = alongX ? vz : -vx;
    if (Math.abs(va) < 0.08) continue;
    const tl = (c + HALF * ra) / va,
      tr = (c - HALF * ra) / va;
    if (c * va > 0) {
      minL = Math.min(minL, tl - GAP);
      minR = Math.min(minR, tr - GAP);
    } else {
      maxL = Math.max(maxL, tl + GAP);
      maxR = Math.max(maxR, tr + GAP);
    }
  }
}
function cellOf(i: number, j: number, near: NearBoxes): number {
  const col = Math.floor(i - near.x0),
    row = Math.floor(j - near.z0);
  return col >= 0 && row >= 0 && col < near.cols && row < near.rows ? row * near.cols + col : -1;
}

/** The height of a roof's top right over them (a booth's), tiles as y; Infinity: none. They stay under it. */
export function roofOver(i: number, j: number, y: number, near: NearBoxes): number {
  let low = Infinity;
  const cell = cellOf(i, j, near);
  if (cell < 0) return low;
  for (let k = near.start[cell]!; k < near.start[cell + 1]!; k++) {
    const b = near.list[k]! * 6,
      q = near.boxes;
    if (q[b + 4]! > y + ROOF && q[b]! < i && q[b + 2]! > i && q[b + 1]! < j && q[b + 3]! > j) low = Math.min(low, q[b + 5]!);
  }
  return low;
}

/**
 * Sitting at (i, j), or sliding along a bench: the card is the plane across the way they look, just off the seat on the
 * camera's side: the whole seat behind it, the whole table (or the chair's back, seen from behind) before it, for a whole
 * row. Only a wall the row ends at bends it.
 */
export function placeSeated(f: SeatFace, i: number, j: number, y: number, near: NearBoxes, turn: CardTurn, out: Float32Array, at: number): void {
  const vx = (turn.c + turn.s) * Math.SQRT1_2, // towards the camera on the plan
    vz = (turn.c - turn.s) * Math.SQRT1_2; // (and to the right of the screen: vz, -vx)
  let nv = f.dirX * vx + f.dirZ * vz;
  const q = nv > 0 ? f.front + 0.016 : f.back - 0.004,
    nr = f.dirX * vz - f.dirZ * vx;
  // (turned edge on for a moment of a turn: not endlessly slanting)
  if (Math.abs(nv) < 0.35) nv = nv < 0 ? -0.35 : 0.35;
  limits(i, j, y, near, turn, false);
  out[at] = Math.max(maxL, Math.min(minL, clamp((q + HALF * nr) / nv, 1.5)));
  out[at + 1] = Math.max(maxR, Math.min(minR, clamp((q - HALF * nr) / nv, 1.5)));
}

/**
 * Standing or walking at (i, j) of a floor's plan, their feet at height y (tiles): behind what stands towards the camera
 * from them, before what stands away.
 */
export function placeStanding(i: number, j: number, y: number, near: NearBoxes, turn: CardTurn, out: Float32Array, at: number): void {
  limits(i, j, y, near, turn, true);
  // (from behind first, then what hides them: where both ask for one end, they are not cut by what is behind)
  out[at] = clamp(Math.max(Math.min(AHEAD, minL), maxL), REACH);
  out[at + 1] = clamp(Math.max(Math.min(AHEAD, minR), maxR), REACH);
}
