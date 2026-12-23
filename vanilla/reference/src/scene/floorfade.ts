// @ts-nocheck
// The floors change gently, the first floor staying where it is: the frame of the floor left is kept as a picture,
// and points of the first floor are looked up on the screen before the change and after it (on the second floor
// the first is seen a storey down under it, each floor fitted to the screen its own way). For a moment both frames
// move as one, from where the old one put the first floor to where the new one puts it, the new one coming in over
// the old: going up the second floor comes down onto the first, going down it lifts away and the first comes into
// its place, nothing jumping aside.
import { FEATURES } from "../config/features";

const TIME = 520, // ms
  calm = matchMedia("(prefers-reduced-motion: reduce)");
/** @type {HTMLCanvasElement} */
let was = null,
  /** @type {HTMLCanvasElement} */
  now = null;
/** @type {{ at: number, from: number[][] | null, s: number, tx: number, ty: number } | null} */
let fade = null;

/**
 * The frame on the canvas is the floor being left: kept, with where the first floor's marks are in it (CSS pixels).
 * @param {HTMLCanvasElement} cv @param {number[][] | null} marks
 */
export function startFade(cv, marks) {
  if (!FEATURES.floorFade || calm.matches || !cv.width || !cv.height) return;
  was = was || document.createElement("canvas");
  if (was.width !== cv.width || was.height !== cv.height) {
    was.width = cv.width;
    was.height = cv.height;
  }
  was.getContext("2d").drawImage(cv, 0, 0);
  fade = { at: performance.now(), from: marks, s: 1, tx: 0, ty: 0 };
}

/**
 * The new floor put in place: where the first floor's marks are now. The move from the old frame to the new one: a
 * scale s and a shift (device pixels) taking the marks from where they were to where they are.
 * @param {number[][] | null} marks @param {number} dpr
 */
export function aimFade(marks, dpr) {
  if (!fade) return;
  const fit = fitOf(fade.from, marks);
  if (!fit) return;
  fade.s = fit.s;
  fade.tx = fit.tx * dpr;
  fade.ty = fit.ty * dpr;
}

/**
 * The scale s and the shift (tx, ty) that take the points a nearest to the points b (least squares; no turn: the
 * camera's is the same on both floors): b = s a + t. Null where there is nothing to fit.
 * @param {number[][] | null} a @param {number[][] | null} b
 */
export function fitOf(a, b) {
  if (!a || !b) return null;
  if (a.length !== b.length || a.length < 2) return null;
  const n = a.length,
    ma = [a.reduce((v, p) => v + p[0], 0) / n, a.reduce((v, p) => v + p[1], 0) / n],
    mb = [b.reduce((v, p) => v + p[0], 0) / n, b.reduce((v, p) => v + p[1], 0) / n];
  let num = 0,
    den = 0;
  for (let k = 0; k < n; k++) {
    const ax = a[k][0] - ma[0],
      ay = a[k][1] - ma[1];
    num += ax * (b[k][0] - mb[0]) + ay * (b[k][1] - mb[1]);
    den += ax * ax + ay * ay;
  }
  if (!(den > 1) || !(num > 0)) return null;
  const s = num / den;
  return { s, tx: mb[0] - s * ma[0], ty: mb[1] - s * ma[1] };
}

/**
 * After a frame is drawn: while the change lasts, the frame just drawn laid over the one left, both moved as one.
 * @param {HTMLCanvasElement} cv @param {CanvasRenderingContext2D} ctx @param {string} sky @param {number} t (ms)
 */
export function fadeOver(cv, ctx, sky, t) {
  if (!fade) return;
  const k = (t - fade.at) / TIME;
  if (k >= 1 || was.width !== cv.width || was.height !== cv.height) {
    fade = null;
    return;
  }
  const e = Math.max(0, k) < 0.5 ? 4 * Math.max(0, k) ** 3 : 1 - (-2 * k + 2) ** 3 / 2; // gently in and out
  now = now || document.createElement("canvas");
  if (now.width !== cv.width || now.height !== cv.height) {
    now.width = cv.width;
    now.height = cv.height;
  }
  now.getContext("2d").drawImage(cv, 0, 0);
  // the old frame: from as it was (e 0) to the new frame's place (e 1); the new one: from the old frame's place to as
  // it is, always over the old one point for point (the scale goes geometrically, so the two stay together between)
  const { s, tx, ty } = fade,
    so = s ** e,
    f = Math.abs(s - 1) < 1e-4 ? e : (so - 1) / (s - 1),
    ox = tx * f,
    oy = ty * f,
    sn = so / s;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(so, 0, 0, so, ox, oy);
  ctx.drawImage(was, 0, 0);
  ctx.globalAlpha = Math.min(1, e * 1.15);
  ctx.setTransform(sn, 0, 0, sn, ox - sn * tx, oy - sn * ty);
  ctx.drawImage(now, 0, 0);
  ctx.restore();
}
