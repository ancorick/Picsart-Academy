// @ts-nocheck
// Small live scenes (FEATURES.scenes), calm and now and then, seen once the camera is close enough to see people:
// - the cleaner at a stop sweeps: a little dust goes off low at the broom's side and settles;
// - the technician at a stop repairs: now and then a few short sparks at the hands;
// - two people standing near each other talk: a small bubble with three dots over one of them, then over the other;
// - a teacher standing at their lesson writes: a small card beside them, its lines written one after another.
// Each in its own time, on only part of the time, fading in and out; drawn with the person (paint.js drawRobot), in
// camera space. Not in the light version, not with "reduce motion".
import { M } from "../office/storeys";
import { stage } from "./stage";
import { FEATURES } from "../config/features";
import { ROBOT_H } from "../office/projection";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const SCENES = FEATURES.scenes;
const NEAR = 1.4, // metres: two people standing this close may talk
  CLOSE = 0.75; // the zoom from which the scenes are seen

// a number of a person's own, 0..1, the same every frame
const seedOf = rb => {
  const s = String(rb.id || rb.person || "");
  let h = 7;
  for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 9973;
  return h / 9973;
};
// on for part of the time, each in its own time: 0 off .. 1 on (the edges soft)
const onNow = (t, seed, period, part) => {
  const p = (t / period + seed) % 1;
  if (p > part) return 0;
  const edge = 0.9 / period; // about 0.9 s in, 0.9 s out
  return Math.min(1, p / edge, (part - p) / edge);
};
const still = rb => !rb.moving && !rb.sitAt && !rb.out && !rb.gone && !rb.onFlight && !rb.ghost;

// who talks with whom on the floor drawn, looked up once a frame
let pairs = { key: "", of: new Map() };
function talkersNow() {
  const key = `${stage.frameNo}|${stage.world.n}`;
  if (pairs.key === key) return pairs.of;
  const of = new Map(),
    near = NEAR * M,
    them = stage.world.robots.filter(r => still(r) && !r.worker && !r.lesson && !r.lessonTeacher && r.at);
  for (let a = 0; a < them.length; a++) {
    if (of.has(them[a])) continue;
    for (let b = a + 1; b < them.length; b++) {
      const p = them[a],
        q = them[b];
      if (of.has(q) || Math.hypot(p.i - q.i, p.j - q.j) > near) continue;
      of.set(p, { other: q, first: true });
      of.set(q, { other: p, first: false });
      break;
    }
  }
  pairs = { key, of };
  return of;
}

/**
 * A person drawn (paint.js): their scene, if they are in one now. (x, y): their feet, camera space.
 * @param {any} rb @param {number} x @param {number} y @param {number} t seconds
 */
export function sceneOf(rb, x, y, t) {
  if (!SCENES || calm.matches || stage.cam.z < CLOSE || stage.lowerMode || !still(rb)) return;
  const g = stage.ctx,
    s = seedOf(rb),
    H = ROBOT_H;
  // (the white robots have neither a broom nor a tool in hand)
  if (rb.worker && FEATURES.whiteRobots) return;
  if (rb.worker && rb.sprite === "friday-cleanup") return dust(g, x, y, t, s, H);
  if (rb.worker && rb.sprite === "incident-check") return sparks(g, x, y, t, s, H);
  if (rb.lessonTeacher && rb.lesson) return writing(g, rb, x, y, t, s, H);
  if (rb.worker || rb.lesson) return;
  const pair = talkersNow().get(rb);
  if (pair) talk(g, rb, pair, x, y, t, H);
}

// the broom: a little dust off low at its side, drifting and settling
function dust(g, x, y, t, s, H) {
  const on = onNow(t, s, 9, 0.55);
  if (!on) return;
  g.save();
  g.fillStyle = "#cbd5e1";
  const side = s > 0.5 ? 1 : -1;
  for (let k = 0; k < 5; k++) {
    const p = (t * 0.55 + k / 5 + s) % 1;
    g.globalAlpha = 0.5 * on * Math.sin(Math.PI * p);
    g.beginPath();
    g.arc(
      x + side * (H * 0.2 + p * H * 0.22) + Math.sin(k * 2.1) * 2,
      y - 2 - Math.sin(Math.PI * p) * H * 0.07 + k * 0.6,
      1.3 + p * 2.2,
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  g.restore();
}

// the repair: a few short sparks at the hands now and then, gone in a moment
function sparks(g, x, y, t, s, H) {
  const on = onNow(t, s, 7, 0.6);
  if (!on) return;
  const beat = (t * 0.7 + s * 3) % 1; // a little burst once in a while (under half a second of each)
  if (beat > 0.32) return;
  const k = beat / 0.32,
    hx = x + (s > 0.5 ? 1 : -1) * H * 0.2,
    hy = y - H * 0.42;
  g.save();
  g.lineCap = "round";
  g.lineWidth = 1.1;
  for (let n = 0; n < 4; n++) {
    const a = -Math.PI / 2 + (n - 1.5) * 0.55 + Math.sin(s * 40 + n + Math.floor(t * 0.7 + s * 3)) * 0.35,
      r0 = 2 + k * 6,
      r1 = r0 + 3.5 * (1 - k);
    g.globalAlpha = on * (1 - k) * 0.9;
    g.strokeStyle = n % 2 ? "#fde68a" : "#fb923c";
    g.beginPath();
    g.moveTo(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0 + k * k * 6);
    g.lineTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1 + k * k * 6);
    g.stroke();
  }
  g.globalAlpha = on * (1 - k) * 0.5;
  g.fillStyle = "#fff7d6";
  g.beginPath();
  g.arc(hx, hy, 2.4 * (1 - k) + 0.6, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// a small bubble by the head (camera space), its tail down towards the face; side: which side of the head (clear of
// the name over it, names.js)
function bubble(g, cx, by, w, h, a, side) {
  g.globalAlpha = a;
  g.fillStyle = "rgba(255, 255, 255, 0.95)";
  g.strokeStyle = "rgba(100, 116, 139, 0.45)";
  g.lineWidth = 0.8;
  g.beginPath();
  g.roundRect(cx - w / 2, by - h, w, h, h / 2);
  const tx = cx - (side * w) / 2 + side * 5;
  g.moveTo(tx - 2.5, by - 0.5);
  g.lineTo(tx - side * 3, by + 4);
  g.lineTo(tx + 2.5, by - 0.5);
  g.fill();
  g.stroke();
}

// two people talking: the bubble over one, then over the other (who speaks turns every few seconds)
function talk(g, rb, pair, x, y, t, H) {
  const s = seedOf(pair.first ? rb : pair.other),
    on = onNow(t, s, 14, 0.5);
  if (!on) return;
  const turn = Math.floor((t + s * 20) / 3.2) % 2 === 0,
    mine = pair.first ? turn : !turn;
  if (!mine) return;
  const ph = ((t + s * 20) / 3.2) % 1,
    a = on * Math.min(1, ph / 0.15, (1 - ph) / 0.15);
  if (a <= 0) return;
  // (towards the other one)
  const side = pair.other.at && pair.other.at[0] < x ? -1 : 1,
    w = 19,
    h = 10,
    cx = x + side * (H * 0.3 + w / 2 - 6),
    by = y - H * 0.82;
  g.save();
  bubble(g, cx, by, w, h, a, side);
  g.fillStyle = "#64748b";
  for (let k = 0; k < 3; k++) {
    // (the dots come one after another, calmly)
    g.globalAlpha = a * (0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4 - k * 0.7)));
    g.beginPath();
    g.arc(cx - 5 + k * 5, by - h / 2, 1.3, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

// the teacher writing: a small card beside them, its lines written one after another, then wiped
function writing(g, rb, x, y, t, s, H) {
  const on = onNow(t, s, 16, 0.55);
  if (!on) return;
  const side = rb.right === false ? -1 : 1,
    w = 26,
    h = 18,
    cx = x + side * (H * 0.34 + w / 2),
    top = y - H * 0.95;
  g.save();
  g.globalAlpha = on;
  g.fillStyle = "rgba(248, 250, 252, 0.96)";
  g.strokeStyle = "rgba(71, 85, 105, 0.55)";
  g.lineWidth = 0.9;
  g.beginPath();
  g.roundRect(cx - w / 2, top, w, h, 2.5);
  g.fill();
  g.stroke();
  // (three lines, each written in its turn; then a while with all of them, then the card clean again)
  const cycle = ((t + s * 30) / 6) % 1,
    lines = [0.8, 0.6, 0.7];
  g.strokeStyle = rb.color || "#2563eb";
  g.lineWidth = 1.1;
  g.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const part = Math.max(0, Math.min(1, (cycle - k * 0.22) / 0.2));
    if (!part) continue;
    const x0 = cx - w / 2 + 4,
      len = (w - 8) * lines[k] * part,
      ly = top + 5 + k * 4.5;
    g.beginPath();
    g.moveTo(x0, ly);
    // (a hand's line, not a ruler's)
    for (let u = 2; u <= len; u += 2) g.lineTo(x0 + u, ly + Math.sin(u * 0.9 + k) * 0.6);
    g.stroke();
  }
  g.restore();
}
