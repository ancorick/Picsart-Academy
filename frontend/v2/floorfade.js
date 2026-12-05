// @ts-check
// The floors change gently: the frame of the floor left is kept as a picture, and for a moment the new floor's frames
// are laid over it, coming in from where that floor is: going up, the second floor comes down from above while the
// first sinks a little under it; going down, the second rises away and the first comes up into its place.
import { FEATURES } from "./features.js";

const TIME = 480, // ms
  calm = matchMedia("(prefers-reduced-motion: reduce)");
/** @type {HTMLCanvasElement} */
let was = null,
  /** @type {HTMLCanvasElement} */
  now = null;
/** @type {{ at: number, up: boolean } | null} */
let fade = null;

/** The frame on the canvas is the floor being left: kept. @param {HTMLCanvasElement} cv @param {boolean} up */
export function startFade(cv, up) {
  if (!FEATURES.floorFade || calm.matches || !cv.width || !cv.height) return;
  was = was || document.createElement("canvas");
  if (was.width !== cv.width || was.height !== cv.height) {
    was.width = cv.width;
    was.height = cv.height;
  }
  was.getContext("2d").drawImage(cv, 0, 0);
  fade = { at: performance.now(), up };
}

/**
 * After a frame is drawn: while the change lasts, the frame just drawn and the one left, moved and blended.
 * @param {HTMLCanvasElement} cv @param {CanvasRenderingContext2D} ctx @param {string} sky @param {number} t (ms)
 */
export function fadeOver(cv, ctx, sky, t) {
  if (!fade) return;
  const k = (t - fade.at) / TIME;
  if (k >= 1 || was.width !== cv.width || was.height !== cv.height) {
    fade = null;
    return;
  }
  const e = 1 - (1 - Math.max(0, k)) ** 3; // fast, then easing in
  now = now || document.createElement("canvas");
  if (now.width !== cv.width || now.height !== cv.height) {
    now.width = cv.width;
    now.height = cv.height;
  }
  now.getContext("2d").drawImage(cv, 0, 0);
  const d = cv.height * 0.07;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, cv.width, cv.height);
  // going up the old floor sinks, the new one comes down; going down the old one rises, the new one comes up
  ctx.drawImage(was, 0, (fade.up ? d : -d) * e);
  ctx.globalAlpha = e;
  ctx.drawImage(now, 0, (fade.up ? -d : d) * (1 - e));
  ctx.restore();
}
