// The projection of the map: a point of the shown floor's plan (tiles, and a height) to camera space and back, for the
// camera's turn now. Camera space is the old map's: the screen's pixels at zoom 1, y down, before the camera's pan.
// The limits, the fits, the labels and the picking all reckon in it; the three.js camera is set to give the same pixels.
import type { Vec2 } from "../../config/types";
export { HEIGHT_SCALE } from "../../office/storeys";

/** pixels per tile along the floor and per tile of height, at zoom 1 */
export const PX = 30;
export const ZPX = 24;
/** a standing person's height in camera space */
export const ROBOT_H = (86 * PX) / 32;

/** the orthographic camera's zoom is cam.z times this */
export const WORLD_ZOOM = PX * Math.SQRT2;
/** how high the eye stands: a square of the floor is drawn half as deep as wide, sin 30 = 1/2 */
export const ELEVATION = Math.PI / 6;
/** the camera's angle round y (three's spherical theta) at turn 0; the turn is added to it */
export const AZIMUTH0 = Math.PI / 4;

/** The turn now: its cosine and sine, and the point the map turns round (the shown floor's centre). */
export interface Turn {
  c: number;
  s: number;
  cx: number;
  cy: number;
}
export const makeTurn = (): Turn => ({ c: 1, s: 0, cx: 0, cy: 0 });

export function setTurn(t: Turn, a: number, centre: readonly [number, number]): void {
  t.c = Math.cos(a);
  t.s = Math.sin(a);
  t.cx = centre[0];
  t.cy = centre[1];
}

/** A point of the plan at height h (tiles) -> camera space. */
export function project(t: Turn, i: number, j: number, h: number, out: Vec2): Vec2 {
  const dx = i - t.cx,
    dy = j - t.cy,
    u = dx * t.c - dy * t.s,
    v = dx * t.s + dy * t.c;
  out[0] = (u - v) * PX;
  out[1] = ((u + v) * PX) / 2 - h * ZPX;
  return out;
}

/** Camera space -> the point of the plan seen there at height h (tiles; 0: the floor). */
export function groundAt(t: Turn, X: number, Y: number, h: number, out: Vec2): Vec2 {
  const a = X / PX,
    b = (2 * (Y + h * ZPX)) / PX,
    u = (a + b) / 2,
    v = (b - a) / 2;
  out[0] = t.cx + u * t.c + v * t.s;
  out[1] = t.cy - u * t.s + v * t.c;
  return out;
}

/** How near to the eye a point of the plan is: of two, the greater is in front. */
export function nearness(t: Turn, i: number, j: number): number {
  const dx = i - t.cx,
    dy = j - t.cy;
  return dx * t.c - dy * t.s + (dx * t.s + dy * t.c);
}
