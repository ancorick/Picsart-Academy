// @ts-check
// Snow on the roofs of the closed rooms (FEATURES.roofSnow; on its own switch: false there takes just this away). While
// it snows (snow.js) a roof whitens little by little: drifts begin here and there, grow and run together till the roof
// is under snow; then now and then the whole sheet slides down along the roof's seams and off its edge towards the
// eye, lumps of it falling down the wall, and the roof begins again. Each roof in its own time. Drawn over the roof
// just painted, every frame (building.js); the padlock comes after it, on the snow.
import { FEATURES } from "./features.js";
import { app } from "./state.js";
import { px, depth, PX, ZPX } from "./projection.js";

const GROW = 38, // seconds a roof takes to whiten
  LIE = 9, // seconds the snow lies whole
  SLIDE = 1.9, // seconds it takes to slide off
  CELL = 0.62, // metres between the drifts' middles
  WHITE = "#f6f9fd",
  SHADE = "#c3cfe2";
let snowing = false,
  asked = 0;
/** Does it snow now (snow.js marks the page when it does)? */
function snows() {
  const now = performance.now();
  if (!snowing && now - asked > 1500) {
    asked = now;
    snowing = document.documentElement.classList.contains("snowing");
  }
  return snowing;
}

const rnd = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// a roof's drifts: [along x, along y (tiles from the roof's corner), radius (tiles), when it begins (0..1)]
const drifts = new WeakMap();
function driftsOf(src, w, d) {
  let list = drifts.get(src);
  if (list) return list;
  list = [];
  const c = CELL * app.M,
    nx = Math.max(1, Math.round(w / c)),
    ny = Math.max(1, Math.round(d / c));
  for (let a = 0; a < nx; a++)
    for (let b = 0; b < ny; b++) {
      const r1 = rnd(a + 1.3, b + 7.1),
        r2 = rnd(a + 4.7, b + 2.9),
        r3 = rnd(a + 9.2, b + 5.5),
        r4 = rnd(a + 3.1, b + 8.8);
      list.push([((a + 0.15 + 0.7 * r1) * w) / nx, ((b + 0.15 + 0.7 * r2) * d) / ny, c * (0.62 + 0.3 * r3), r4 * 0.55]);
    }
  drifts.set(src, list);
  return list;
}
const smooth = p => (p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p));

/**
 * The snow on a closed room's roof, over the roof just painted (the camera's canvas). @param {any} s the roof's shape
 */
export function roofSnow(s) {
  if (!FEATURES.roofSnow || !snows()) return;
  const [x0, x1, y0, y1, , z] = s.fp,
    w = x1 - x0,
    d = y1 - y0,
    g = app.ctx,
    seed = rnd(x0 * 0.37 + 1, y0 * 0.53 + 2),
    period = GROW + LIE + SLIDE + 6 + seed * 22,
    t = (performance.now() / 1000 + seed * period) % period;
  // how much of the snow has come (0..1), how far it has slid (0..1)
  const cover = Math.min(1, t / GROW),
    slid = t < GROW + LIE ? 0 : Math.min(1, (t - GROW - LIE) / SLIDE);
  if (slid >= 1) return; // (the roof bare a moment before it begins again)
  // it slides along the seams (across the roof's shorter side), towards the eye
  const alongY = w >= d,
    way = alongY ? (depth(x0, y1) > depth(x0, y0) ? 1 : -1) : depth(x1, y0) > depth(x0, y0) ? 1 : -1,
    span = alongY ? d : w,
    off = way * span * 1.25 * slid * slid;
  const [k, e, f] = app.base;
  g.save();
  g.setTransform(k, 0, 0, k, e, f);
  // (only on the roof: what slides past its edge is gone from it)
  g.beginPath();
  [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ].forEach(([i, j], n) => {
    const p = px(i, j, z);
    if (n) g.lineTo(p[0], p[1]);
    else g.moveTo(p[0], p[1]);
  });
  g.closePath();
  g.clip();
  const sheet = new Path2D();
  for (const [a, b, r, at] of driftsOf(s.src, w, d)) {
    const size = r * smooth((cover * 1.55 - at) / 0.6);
    if (size <= 0.02) continue;
    const ci = x0 + a + (alongY ? 0 : off),
      cj = y0 + b + (alongY ? off : 0);
    for (let n = 0; n < 14; n++) {
      const u = (n / 14) * 6.2832,
        // (a drift is not a disc: a little longer one way, by its own turn)
        p = px(ci + Math.cos(u) * size * (0.85 + 0.3 * at), cj + Math.sin(u) * size * (1.15 - 0.3 * at), z);
      if (n) sheet.lineTo(p[0], p[1]);
      else sheet.moveTo(p[0], p[1]);
    }
    sheet.closePath();
  }
  // (its thickness: the same shape a little lower, in the snow's shade)
  const thick = 0.05 * app.M * ZPX;
  g.translate(0, thick);
  g.fillStyle = SHADE;
  g.fill(sheet, "nonzero");
  g.translate(0, -thick);
  g.fillStyle = WHITE;
  g.fill(sheet, "nonzero");
  g.restore();
  if (!slid) return;
  // the lumps falling from the edge it slides over, one after another, down the wall and gone at the floor
  g.save();
  g.setTransform(k, 0, 0, k, e, f);
  g.fillStyle = WHITE;
  const along = alongY ? w : d,
    n = Math.max(3, Math.round(along / (0.55 * app.M)));
  for (let m = 0; m < n; m++) {
    const r1 = rnd(m + 2.2, seed * 9 + 1),
      r2 = rnd(m + 6.6, seed * 5 + 3),
      p = (slid - 0.18 - r1 * 0.5) / 0.32; // (each in its own moment of the slide)
    if (p <= 0 || p >= 1) continue;
    const u = ((m + 0.2 + 0.6 * r2) * along) / n,
      edge = way > 0 ? span : 0,
      out = way * 0.12 * app.M * (0.4 + p),
      i = alongY ? x0 + u : x0 + edge + out,
      j = alongY ? y0 + edge + out : y0 + u,
      q = px(i, j, z * (1 - p * p)),
      size = (0.07 + 0.06 * r1) * app.M * PX;
    g.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 1;
    g.beginPath();
    g.ellipse(q[0], q[1], size, size * 0.72, 0, 0, 6.2832);
    g.fill();
  }
  g.restore();
}
