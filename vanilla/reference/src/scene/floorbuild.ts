// @ts-nocheck
// A floor built when the floors change (FEATURES.floorBuild), in place of the frames fading into one another
// (floorfade.js). Going up, the first floor stays where it is (it is seen from the second, under it) and the second is
// built over it piece by piece as in the map's first moments (intro.js): its floor, its walls, its furniture, its
// people, its plates. Going down, the second floor goes and what of the first was not seen from above is built round
// what was. The camera starts where it keeps the first floor in its place on the screen (each floor is fitted to the
// screen its own way: the points of the first floor before and after say how far apart) and glides to the new floor's
// fit. The frame of the floor left is kept as a picture and fades out over the new one meanwhile, moving with the
// camera (going up: the rooms of the first floor not seen from the second go as the second's floor grows; going down:
// the second floor goes from over the first). Not with "reduce motion", not for the checks.
import { FEATURES } from "../config/features";
import { fitOf } from "./floorfade";
import { startIntro, SHOWN } from "./intro";

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  FADE = 460, // ms the frame left takes to go
  RATE = 1.5; // how much faster than the first moments
/** @type {HTMLCanvasElement} */
let was = null;
/** @type {{ at: number, x: number, y: number, z: number } | null} */
let left = null;

/** Is a floor built on a change (else the frames fade: floorfade.js)? */
export const building = () => FEATURES.floorBuild && SHOWN && !calm.matches;

/** The frame on the canvas is the floor being left: kept. @param {HTMLCanvasElement} cv */
export function keepFrame(cv) {
  left = null;
  if (!cv.width || !cv.height) return false;
  was = was || document.createElement("canvas");
  if (was.width !== cv.width || was.height !== cv.height) {
    was.width = cv.width;
    was.height = cv.height;
  }
  was.getContext("2d").drawImage(cv, 0, 0);
  return true;
}

/**
 * The new floor is in place, fitted to the screen: the camera put back to where the first floor stays where it was,
 * and sent to the fit; the new floor begun.
 * @param {{ x: number, y: number, z: number }} cam the camera (at the new floor's fit)
 * @param {{ flyTo: (to: { x: number, y: number, z: number }) => void }} camera
 * @param {{ W: number, H: number, from: number[][] | null, to: number[][] | null, up: boolean,
 *   stand: (i: number, j: number) => boolean }} o the screen's size (CSS pixels), the first floor's marks on it before
 *   and after, the way, and which points of the first floor were seen from the second
 */
export function beginBuild(cam, camera, { W, H, from, to, up, stand }) {
  const fit = fitOf(from, to),
    home = { x: cam.x, y: cam.y, z: cam.z };
  if (fit) {
    cam.x += ((W / 2) * (fit.s - 1) + fit.tx) / cam.z;
    cam.y += ((H / 2) * (fit.s - 1) + fit.ty) / cam.z;
    cam.z /= fit.s;
    camera.flyTo(home);
  }
  left = { at: performance.now(), x: cam.x, y: cam.y, z: cam.z };
  startIntro(
    true,
    up
      ? { rate: RATE, from: 300, lower: false, snow: false }
      : { rate: RATE, from: 640, floor: false, snow: false, stand },
  );
}

/**
 * After a frame is drawn: the frame of the floor left over it, fading, where the camera has it now.
 * @param {CanvasRenderingContext2D} ctx @param {{ x: number, y: number, z: number }} cam
 * @param {number} W @param {number} H (CSS pixels) @param {number} dpr
 */
export function drawLeft(ctx, cam, W, H, dpr) {
  if (!left) return;
  const p = (performance.now() - left.at) / FADE;
  if (p >= 1 || was.width !== Math.round(W * dpr)) {
    if (p >= 1) left = null;
    return;
  }
  const k = cam.z / left.z,
    ox = dpr * ((W / 2) * (1 - k) + (left.x - cam.x) * cam.z),
    oy = dpr * ((H / 2) * (1 - k) + (left.y - cam.y) * cam.z);
  ctx.save();
  ctx.setTransform(k, 0, 0, k, ox, oy);
  ctx.globalAlpha = 1 - p * p * (3 - 2 * p);
  ctx.drawImage(was, 0, 0);
  ctx.restore();
}
