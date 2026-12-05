// The two floors as one building: a frame drawn (the floor shown, the first under the second, the stairs between
// them), the light of the hour, the ground round the house. app.js's state: state.js.
import { app } from "./state.js";
import { drawDoorLights, drawCounts } from "./arrivals.js";
import { introTick, introLower, popFloor, popGround, popShape, popPerson, drawUnder } from "./intro.js";
import { bounceTick, wallBounce } from "./wallbounce.js";
import { waveTick, waveLift } from "./lessonwave.js";
import { hopLift } from "./taphop.js";
import { roofSnow } from "./roofsnow.js";
import { roomLights } from "./roomlights.js";
import { minutesOf } from "../schedule-data.js";
import { ZPX, ROBOT_H, CX, CY, setCentre, setStretch, px, depth } from "./projection.js";
import { order } from "./order.js";
import { lightAt } from "./light.js";
import { drawNames } from "./names.js";
import {
  texNow,
  layTextures,
  GRAIN,
  paint,
  bakedPx,
  BAKE_MAX,
  trimBaked,
  drawBaked,
  drawSpriteShape,
  scootOn,
  drawRobot,
  drawLive,
  people,
} from "./paint.js";
import { currentView } from "./view.js";
import { UNDER, FLIGHT } from "./pictures.js";

export let STOREY;
// the part fitted east-west under the second floor, piece by piece between points of the first floor's plan and where
// they come (metres, in the first floor's plan; UNDER moves them on to the second's): Ada Lovelace's north-west corner
// (x 5.1 m) stays; the face of its east wall (16.475 m, the flight stands against it) comes to the flight between the
// floors (FLIGHT.x0), spreading Ada Lovelace about 9%; Study Place's east wall (24.99 m) comes under the second floor's
// east wall of the bay (24.9 m), the Hall and Study Place a little closer together (about 5%). Things keep their size.
const FIT_X = [
  [5.1, 5.1],
  [16.475, FLIGHT.x0 - UNDER[0]],
  [24.99, 24.9 - UNDER[0]],
];
export const fitX = (x, from, to) => {
  // (piecewise straight through the points, on past the ends as the end pieces)
  const k = x <= FIT_X[1][from] ? 0 : 1,
    [a, b] = [FIT_X[k], FIT_X[k + 1]];
  return a[to] + ((x - a[from]) * (b[to] - a[to])) / (b[from] - a[from]);
};
export let STRETCH;
// The part of the first floor seen from the second (the user's outline): Ada Lovelace, the Hall east of it with the
// stairs and the tech support, and Study Place, to the south wall, from Ada Lovelace's west wall (x 5.1 m) to Study
// Place's east wall (24.99 m); on the north from the Hall's line along them (y 8.68 m: the strip with the planters in
// front of Ada Lovelace shows through the void too, else the sky showed there). The floors' outlines do not
// match (the first floor reaches further south), so this part is shown whole, a storey down, and nothing else of the
// first floor: the second floor's own floor covers what of it lies under the second floor's rooms.
export const LOWER_PART = [[5.1, 8.68, 24.99, 19.6]];
let inLowerPart;
const hull = pts => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [],
    hi = [];
  for (const q of p) {
    while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  for (const q of p.reverse()) {
    while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop();
    hi.push(q);
  }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
};
// a floor's camera space against the shown floor's (their centres differ, and the first floor lies UNDER-moved under
// the second): what to add to a point of floor w
export function shiftOf(w) {
  const k = w.n === 1 && app.world.n === 2 ? 1 : w.n === 2 && app.world.n === 1 ? -1 : 0;
  const [a, b] = px(UNDER[0] * app.M * k, UNDER[1] * app.M * k),
    keep = [CX, CY];
  setCentre(w.centre);
  const [c, d] = px(0, 0);
  setCentre(keep);
  return [a - c, b - d];
}
// floor w drawn dy lower on the screen than its place (camera pixels at zoom 1); part: only the first floor's part
function drawStorey(w, t, dy, part = false) {
  const keep = { world: app.world, view: app.view, x: app.cam.x, y: app.cam.y },
    [sx, sy] = shiftOf(w);
  app.cam.x -= sx;
  app.cam.y -= sy + dy;
  app.world = w;
  app.lowerMode = part;
  setStretch(part ? STRETCH : null);
  app.view = w === keep.world && !part ? keep.view : currentView();
  drawBody(t, part);
  app.lowerMode = false;
  setStretch(null);
  app.world = keep.world;
  app.view = keep.view;
  app.cam.x = keep.x;
  app.cam.y = keep.y;
  app.setTurn(app.cam.a);
}
// the first moments going (intro.js): the floor, then what stands on it, each growing into its place
let going = false,
  bouncing = false, // the walls settling after a turn: wallbounce.js
  waving = false; // a lesson beginning, its room's things hopping in a wave: lessonwave.js
export function draw(t) {
  app.frameNo++;
  going = introTick();
  bouncing = bounceTick();
  waving = waveTick();
  app.setTurn(app.cam.a);
  const camNow = `${app.cam.x}|${app.cam.y}|${app.cam.z}|${app.cam.a}|${app.world.n}|${app.cv.width}`;
  app.bakeMore = camNow === app.camWas && app.cam.a === app.cam.aTo;
  app.camWas = camNow;
  // the background, in screen pixels
  app.ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
  app.ctx.fillStyle = app.sky;
  app.ctx.fillRect(0, 0, app.W, app.H);
  // the second floor shown: the first floor's part a storey down under it first
  const one = app.worlds.get(1),
    ms = t * 1000;
  if (app.world.n === 2 && one) {
    laptopsInUse(one, ms);
    drawStorey(one, t, STOREY * ZPX, true);
  }
  laptopsInUse(app.world, ms);
  drawBody(t);
  const z = app.cam.z;
  app.base = [app.dpr * z, app.dpr * (app.W / 2 - app.cam.x * z), app.dpr * (app.H / 2 - app.cam.y * z)];
  // the hour's light over all of it (not the plates): plain by day, hardly dimmer in the morning and the evening, a cool dusk at night
  const tint = lightNow().tint;
  if (tint) {
    app.ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
    app.ctx.globalCompositeOperation = "multiply";
    app.ctx.fillStyle = tint;
    app.ctx.fillRect(0, 0, app.W, app.H);
    app.ctx.globalCompositeOperation = "source-over";
  }
  // (the rooms' lamps in the evening, over the dusk: roomlights.js)
  roomLights(minutesOf(app.pickedAt || new Date()), lightNow().sun, going, app.WALL_H);
  drawNames();
  drawCounts(); // "5/10" by a lesson's plate while its students come in: arrivals.js
  if (bakedPx > BAKE_MAX) trimBaked();
}
// The light of the hour shown (light.js; the moment picked with the time button, else now; Yerevan time). Looked up
// every few seconds.
let lightKept = { at: -1, pick: undefined, v: null };
export function lightNow() {
  const at = Math.floor(performance.now() / 3000);
  if (lightKept.v && lightKept.at === at && lightKept.pick === app.pickedAt) return lightKept.v;
  const v = lightAt(minutesOf(app.pickedAt || new Date()));
  lightKept = { at, pick: app.pickedAt, v };
  return v;
}
// The floor under everything (hundreds of fills, the same every frame while the camera stands): painted directly
// while the camera moves; from the second frame it stands, painted once into a picture of the screen and copied.
const groundPics = [null, null];
function drawGround(part, k, e, f) {
  const slot = groundPics[+part] || (groundPics[+part] = { c: null, view: null, key: "", ready: false });
  let tex = 0;
  for (const name in texNow) if (texNow[name]) tex++;
  const key = `${k}|${e}|${f}|${app.cv.width}|${app.cv.height}|${tex}|${lightNow().sun.toFixed(2)}`;
  if (slot.view !== app.view || slot.key !== key || app.cv.width * app.cv.height > 9e6) {
    slot.view = app.view;
    slot.key = key;
    slot.ready = false;
    paint(app.view.ground);
    return;
  }
  if (!slot.ready) {
    const c = slot.c || (slot.c = document.createElement("canvas"));
    if (c.width !== app.cv.width || c.height !== app.cv.height) {
      c.width = app.cv.width;
      c.height = app.cv.height;
    }
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, e, f);
    g.lineWidth = app.ctx.lineWidth;
    paint(app.view.ground, g);
    slot.ready = true;
  }
  app.ctx.setTransform(1, 0, 0, 1, 0, 0);
  app.ctx.drawImage(slot.c, 0, 0);
  app.ctx.setTransform(k, 0, 0, k, e, f);
}
// one floor (the global world and its view), everything but the background and the names
function drawBody(t, part = false) {
  app.setTurn(app.cam.a);
  // only the first floor's part seen from the second: what stands on it, inside the column over it (the bare floor
  // shows in all of the column: looking down through the void at a slant, a little of the floor beyond the part shows)
  let only = null;
  if (part) {
    const column = new Path2D(),
      bbP = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x0, y0, x1, y1] of LOWER_PART) {
      const foot = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ].map(([x, y]) => px(x * app.M, y * app.M, 0));
      const h = hull([...foot, ...foot.map(([x, y]) => [x, y - STOREY * ZPX])]);
      column.moveTo(h[0][0], h[0][1]);
      for (const q of h.slice(1)) column.lineTo(q[0], q[1]);
      column.closePath();
      app.grow(bbP, h);
    }
    only = bbP;
    const z = app.cam.z;
    app.ctx.save();
    app.ctx.setTransform(
      app.dpr * z,
      0,
      0,
      app.dpr * z,
      app.dpr * (app.W / 2 - app.cam.x * z),
      app.dpr * (app.H / 2 - app.cam.y * z),
    );
    app.ctx.clip(column);
  }
  const mine = s => !part || inLowerPart((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2);
  const { z } = app.cam,
    q = app.view.q;
  app.budget = 12;
  // everything in camera space
  const k = app.dpr * z,
    e = app.dpr * (app.W / 2 - app.cam.x * z),
    f = app.dpr * (app.H / 2 - app.cam.y * z);
  app.base = [k, e, f];
  app.ctx.setTransform(k, 0, 0, k, e, f);
  if (GRAIN) GRAIN.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
  app.ctx.lineWidth = 1 / z;
  // what is on screen, in camera space, with a margin for the tall pictures
  const m = 40 / z;
  let vx0 = app.cam.x - app.W / 2 / z - m,
    vx1 = app.cam.x + app.W / 2 / z + m,
    vy0 = app.cam.y - app.H / 2 / z - m,
    vy1 = app.cam.y + app.H / 2 / z + m;
  if (only) {
    vx0 = Math.max(vx0, only[0]);
    vy0 = Math.max(vy0, only[1]);
    vx1 = Math.min(vx1, only[2]);
    vy1 = Math.min(vy1, only[3]);
  }
  const seen = b => b[2] >= vx0 && b[0] <= vx1 && b[3] >= vy0 && b[1] <= vy1;
  layTextures();
  const rugs = () => {
    for (const s of app.view.rugs) if (seen(s.bb)) drawSpriteShape(s);
  };
  // (a floor built over the first on a change of floors: the first, seen under it, stands as it is)
  const coming = going && (!part || introLower());
  if (coming) {
    // (painted directly, under the canvas scaled: the picture kept of the floor is of it standing)
    // (what a wall or a thing casts on the floor comes with it, not with the floor)
    popFloor(() => popGround(app.view.ground, paint));
    popFloor(rugs, true);
  } else {
    drawGround(part, k, e, f);
    rugs();
  }
  app.ctx.setTransform(k, 0, 0, k, e, f);
  if (!part) drawDoorLights(t); // a lesson's doorways lit while its students come in: arrivals.js
  // everything standing, back to front: the still shapes are sorted already, the people slip in between
  people.length = 0;
  for (const rb of app.world.robots) {
    if (rb.out || (part && !inLowerPart(rb.i, rb.j, 0))) {
      rb.hit = null;
      continue;
    }
    rb.z = app.world.heightAt(rb.i, rb.j);
    rb.at = px(rb.i, rb.j, rb.z);
    rb.d = depth(rb.i, rb.j) + 0.25;
    rb.scoot = rb.moving ? scootOn(app.world.L, rb.i, rb.j) : null;
    if (rb.at[0] < vx0 || rb.at[0] > vx1 || rb.at[1] < vy0 || rb.at[1] - ROBOT_H > vy1) {
      rb.hit = null;
      rb.was = null;
      continue;
    }
    people.push(rb);
  }
  // (those on the flight between the floors: the first floor's sight, at their height on it)
  for (const f of app.flyers) {
    const rb = f.rb,
      upper = app.world.n === 2;
    // (past the top they are on the second floor's landing: not the first floor's sight)
    if (upper ? f.s <= app.FLIGHT_UPPER : f.s > (part ? app.FLIGHT_UPPER : 1)) continue;
    app.flightPoint(f, upper);
    rb.at = px(rb.i, rb.j, rb.z);
    rb.d = depth(rb.i, rb.j) + 0.25;
    rb.scoot = null;
    rb.hit = null;
    if (rb.at[0] < vx0 || rb.at[0] > vx1 || rb.at[1] < vy0 || rb.at[1] - ROBOT_H > vy1) {
      rb.was = null;
      continue;
    }
    people.push(rb);
  }
  people.sort((a, b) => a.d - b.d);
  const shapes = app.view.shapes;
  app.world.vaseHit = null;
  app.bakeLeft = app.bakeMore ? 12 : 4;
  let i = 0;
  const plain = s => {
    if (s.sprite) drawSpriteShape(s);
    else if (s.live) drawLive(s, t);
    else if (s.bake) drawBaked(s);
    else paint(s.parts);
    if (s.src && s.src.roof) roofSnow(s); // (the snow lying on a closed room's roof: roofsnow.js)
  };
  // (in the first moments each comes growing into its place: intro.js)
  const shape = s => {
    if (!seen(s.bb) || !mine(s)) return;
    if (coming) return popShape(s, () => plain(s));
    // (moved for a moment: a wall settling after a turn)
    const m = bouncing && !part ? wallBounce(s) : null;
    if (m) return drawUnder(m[0], m[1], m[2], m[3], m[4], () => plain(s));
    // (lifted for a moment: in the wave of a lesson beginning; not the walls)
    const src = s.src,
      up =
        waving && !part && !(src && (src.wall || src.kind === "pane"))
          ? waveLift((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2)
          : 0;
    if (up) drawUnder(1, 0, 1, 0, -up, () => plain(s));
    else plain(s);
  };
  const robot = rb => {
    if (coming) return popPerson(rb, () => drawRobot(rb, t, q));
    const up = (waving && !part ? waveLift(rb.i, rb.j) : 0) + hopLift(rb);
    if (up) drawUnder(1, 0, 1, 0, -up, () => drawRobot(rb, t, q));
    else drawRobot(rb, t, q);
  };
  const upTo = d => {
    for (; i < shapes.length && shapes[i].d <= d; i++) shape(shapes[i]);
  };
  if (app.view.grid) {
    for (const [kind, it] of order(people, app.view)) {
      if (kind) robot(it);
      else shape(shapes[it]);
    }
  } else {
    for (const rb of people) {
      upTo(rb.d);
      robot(rb);
    }
    upTo(Infinity);
  }
  if (part) app.ctx.restore();
}

/** is a point of the first floor (tiles) of its part seen from the second? */
export const inPart = (i, j) => inLowerPart(i, j);
// (what the stretch did as the page started, called by app.js where it was)
export function setupBuilding() {
  // ---------- the two floors as one building ----------
  // The second floor stands on the first, the stairs between them. Seen from the first floor, the second is not there;
  // seen from the second, the first shows below it, a storey down, where the second has no floor: through the void
  // over the Hall and Study Place and down the stairwell (the second floor's own floor covers the rest). Changing floors
  // is at once, as it always was.
  // floor to floor, in tiles: the rooms' height (the walls at the back stand as high), so the walls round the void reach
  // the second floor
  STOREY = app.BACK_H;
  STRETCH = x => fitX(x / app.M, 0, 1) * app.M;
  inLowerPart = (i, j, tol = 0.15 * app.M) =>
    LOWER_PART.some(
      ([x0, y0, x1, y1]) =>
        i > x0 * app.M - tol && i < x1 * app.M + tol && j > y0 * app.M - tol && j < y1 * app.M + tol,
    );
}

// A laptop is open in front of a person sitting at it (at their own seat, or a visitor sitting at a desk), and gone
// from the empty places: it comes when someone sits down and goes when they get up.
function laptopsInUse(world, now) {
  // (looked at a few times a second, and only for a floor that is drawn)
  if (now - world.lapsAt < 110) return;
  world.lapsAt = now;
  for (const list of world.laptops.values()) for (const l of list) l.on = false;
  for (const rb of world.robots) {
    rb.lap = null; // (the laptop they sit at: its screen lit before them, life.js)
    if (rb.moving || rb.out || !rb.sitAt) continue;
    const ci = Math.floor(rb.i),
      cj = Math.floor(rb.j);
    for (let a = ci - 1; a <= ci + 1; a++)
      for (let b = cj - 1; b <= cj + 1; b++) {
        for (const l of world.laptops.get(`${a}|${b}`) || []) {
          const dx = rb.i - l.at[0],
            dy = rb.j - l.at[1],
            ux = l.user[0] - l.at[0],
            uy = l.user[1] - l.at[1];
          // close, and on the side the laptop faces
          if (dx * dx + dy * dy < 0.95 * 0.95 && dx * ux + dy * uy > 0.1) {
            l.on = true;
            rb.lap = l;
          }
        }
      }
  }
}
