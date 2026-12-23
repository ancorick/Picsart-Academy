// @ts-nocheck
// The projection of v2's map (app.js): a point of the floor (tiles, and a height) to camera space and back, for the
// camera's turn now. Camera space is the screen at zoom 1 before the camera's pan.
// PX, ZPX: pixels per tile along the floor and per tile of height, at zoom 1; ROBOT_H: a person's height on screen.
export const PX = 30,
  ZPX = 24;
export const ROBOT_H = (86 * PX) / 32;
// (shapes are kept in camera space: a frame only shifts and scales them)
export let VC = 1,
  VS = 0,
  CX = 0,
  CY = 0;
export function setTurn(a, centre) {
  VC = Math.cos(a);
  VS = Math.sin(a);
  [CX, CY] = centre;
}
// (the turn's middle for a while: the first floor's part seen from the second is placed round its own)
export function setCentre(c) {
  [CX, CY] = c;
}
// (seen from the second floor the first floor's part is fitted east-west under the second (STRETCH): stretch, a map of x
// in tiles, or null)
export let stretch = null;
export function setStretch(f) {
  stretch = f;
}
/**
 * A point of the floor (tiles), z up, as a point of the picture (the camera's own pixels at zoom 1).
 * @param {number} x  @param {number} y  @param {number} [z]
 * @returns {[number, number]}
 */
export function px(x, y, z = 0) {
  if (stretch) x = stretch(x);
  const dx = x - CX,
    dy = y - CY,
    u = dx * VC - dy * VS,
    v = dx * VS + dy * VC;
  return [(u - v) * PX, ((u + v) * PX) / 2 - z * ZPX];
}
export const depth = (x, y) => {
  if (stretch) x = stretch(x);
  const dx = x - CX,
    dy = y - CY;
  return dx * VC - dy * VS + (dx * VS + dy * VC);
};
// camera space back to the floor (at height 0)
export function unproject(X, Y) {
  const a = X / PX,
    b = (2 * Y) / PX,
    u = (a + b) / 2,
    v = (b - a) / 2;
  return [CX + u * VC + v * VS, CY - u * VS + v * VC];
}
