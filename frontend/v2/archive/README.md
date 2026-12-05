# Archive: the robot people drawn in code

Kept for later; not used now (the map draws v1's robot pictures again).

- `person.js`: the robot drawn entirely in code after v1's pictures (round head, visor and eyes on the head's surface,
  ear pods, antenna, scarf in the room's colour, badge, each character's things: caps, beret, safari hat, headphones,
  glasses, monocle, visor, hoodie, graduation cap, the teacher's suit and tie, bow tie, lanyard, camera); poses: stand,
  walk (8 frames), sit and type (2 frames); 32 ways it can look.

To bring it back: move `person.js` back to `frontend/v2/`, add to `app.js`

```js
import { drawFigure, lookOf } from "./person.js";
import { SPEED as SPEED_WALK } from "../house-walk.js";
```

and put the code below in place of `drawRobot` (the block that starts with "a robot: v1's pictures", up to the vase).

```js
// A person: the robot drawn in code (person.js), the way they look (where they walk, the table they sit at) turned with
// the camera. Each figure is drawn into a little picture once per look, pose, frame, one of 32 ways and zoom step, and
// kept (FIGURES): a frame only copies the pictures.
const ROBOT_H = 86 * PX / 32;
const FIG_KX = ROBOT_H * PX / ZPX, FIG_KZ = ROBOT_H, FIG_WAYS = 32;
const FIGURES = new Map();
let figurePixels = 0;               // (all of them together at most FIG_PIXELS: about 80 MB)
const FIG_PIXELS = 20e6;
function figure(look, kind, frame, way, lvl) {
  const key = `${look.key}|${kind}|${frame}|${way}|${lvl}`;
  let f = FIGURES.get(key);
  if (f) return f;
  // the picture: half its width each side of the feet, the head and hats above, the boots a little below
  const half = 0.52 * FIG_KX, up = 1.06 * FIG_KZ, down = 0.12 * FIG_KX;
  const w = Math.ceil(2 * half * lvl) + 2, h = Math.ceil((up + down) * lvl) + 2;
  if (figurePixels + w * h > FIG_PIXELS) { FIGURES.clear(); figurePixels = 0; }
  figurePixels += w * h;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.setTransform(lvl, 0, 0, lvl, w / 2, up * lvl + 1);
  const a = (way / FIG_WAYS) * Math.PI * 2;
  // (seated a little smaller, as v1's seated pictures were: the short legs fold away)
  const k = kind === "sit" ? 0.88 : 1;
  drawFigure(g, look, kind, frame, [Math.cos(a), Math.sin(a)], FIG_KX * k, FIG_KZ * k);
  f = { c, x: -w / 2 / lvl, y: -(up * lvl + 1) / lvl, w: w / lvl, h: h / lvl };
  FIGURES.set(key, f);
  return f;
}
function drawRobot(rb, t, q) {
  // a person sitting at a chair faces its table (the chair's own way); anyone else looks where they walk, or as before
  const desk = rb.sitAt && !rb.moving ? rb.sitAt : null;
  const [x, y] = rb.at;
  let face = rb.face;
  if (rb.moving) {
    const was = rb.wasIJ;
    if (was) { const di = rb.i - was[0], dj = rb.j - was[1]; if (di * di + dj * dj > 1e-6) face = [di, dj]; }
    rb.wasIJ = [rb.i, rb.j];
  } else {
    rb.wasIJ = null;
    if (desk) face = desk.flip ? [desk.back ? -1 : 1, 0] : [0, desk.back ? -1 : 1];
    else if (!face) face = rb.flip ? [rb.back ? -1 : 1, 0] : [0, rb.back ? -1 : 1];
  }
  // (turning round eases over a few frames)
  const l = Math.hypot(face[0], face[1]) || 1, want = [face[0] / l, face[1] / l];
  rb.face = rb.face ? (() => { const m = [rb.face[0] * 0.7 + want[0] * 0.3, rb.face[1] * 0.7 + want[1] * 0.3], n = Math.hypot(m[0], m[1]) || 1; return [m[0] / n, m[1] / n]; })() : want;
  const fu = rb.face[0] * VC - rb.face[1] * VS, fv = rb.face[0] * VS + rb.face[1] * VC;
  // (while the camera turns, one of 8 ways and the seated still: the pictures for them are mostly made already, else
  // every person needed new ones in every frame of the turn)
  const turning = cam.a !== cam.aTo, step = turning ? FIG_WAYS / 8 : 1;
  const way = ((Math.round(Math.atan2(fv, fu) / (Math.PI * 2) * FIG_WAYS / step) * step % FIG_WAYS) + FIG_WAYS) % FIG_WAYS;
  const kind = rb.moving ? "walk" : desk ? "sit" : "stand";
  const frame = rb.moving ? Math.floor(t * 9 * Math.min(1.8, Math.max(0.6, (rb.speed || SPEED_WALK) / SPEED_WALK))) % 8 : desk && !turning ? Math.floor(t * 5 + (rb.i * 7 % 3)) % 2 : 0;
  const lvl = Math.pow(2, Math.ceil(Math.log2(base[0]) * 4 - 1e-9) / 4);
  rb.look = rb.look && rb.look.key === `${rb.sprite}|${rb.color}` ? rb.look : lookOf(rb.sprite, rb.color);
  const f = figure(rb.look, kind, frame, way, lvl);
  shadowAt(x, y, 0.38 * PX, 0.2);
  ctx.drawImage(f.c, x + f.x, y + f.y, f.w, f.h);
  rb.hit = { x, y: y - ROBOT_H / 2, r: ROBOT_H / 2 };
}

```
