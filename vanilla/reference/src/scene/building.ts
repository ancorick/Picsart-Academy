// @ts-nocheck
// The two floors as one building: a frame drawn (the floor shown, the first under the second, the stairs between
// them), the light of the hour, the ground round the house. app.js's state: state.js.
import { BACK_H, M } from "../office/storeys";
import { grow } from "./shapes";
import { SKY, stage } from "./stage";
import { sim } from "../view/session";
import { introTick, introLower, popFloor, popGround, popShape, popPerson, drawUnder } from "./intro";
import { waveTick, waveLift } from "./lessonwave";
import { hopLift } from "./taphop";
import { minutesOf } from "../config/schedule";
import { ZPX, ROBOT_H, CX, CY, setCentre, setStretch, px, depth } from "../office/projection";
import { order } from "../office/order";
import { lightAt } from "./light";
import { drawNames } from "./names";
import { drawFocus, wayUnder } from "./focus";
import { bothTick, bothLift, bothOn, bothShown, drawBothPlates } from "./both";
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
} from "./paint";
import { currentView } from "./turnview";
import { UNDER, FLIGHT } from "./pictures";
import { paintAlike } from "./alike";
import { LQ } from "../config/features";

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
  const k = w.n === 1 && stage.world.n === 2 ? 1 : w.n === 2 && stage.world.n === 1 ? -1 : 0;
  const [a, b] = px(UNDER[0] * M * k, UNDER[1] * M * k),
    keep = [CX, CY];
  setCentre(w.centre);
  const [c, d] = px(0, 0);
  setCentre(keep);
  return [a - c, b - d];
}
// floor w drawn dy lower on the screen than its place (camera pixels at zoom 1); part: only the first floor's part
function drawStorey(w, t, dy, part = false) {
  const keep = { world: stage.world, view: stage.view, x: stage.cam.x, y: stage.cam.y },
    [sx, sy] = shiftOf(w);
  stage.cam.x -= sx;
  stage.cam.y -= sy + dy;
  stage.world = w;
  stage.lowerMode = part;
  setStretch(part ? STRETCH : null);
  stage.view = w === keep.world && !part ? keep.view : currentView();
  if (!part) boxes.set(w.n, { a: stage.cam.a, bb: stage.view.bb });
  off = [sx, sy + dy];
  drawBody(t, part);
  off = [0, 0];
  stage.lowerMode = false;
  setStretch(null);
  stage.world = keep.world;
  stage.view = keep.view;
  stage.cam.x = keep.x;
  stage.cam.y = keep.y;
  stage.setTurn(stage.cam.a);
}
// ---------- both floors at once (both.js): the second lifted off the first, the whole of each seen ----------
const GAP = 26, // camera pixels between the first floor's top and the second's bottom on the screen
  boxes = new Map(); // floor -> { a, bb }: the box of its shapes at the turn a, in its own camera space
let slot = 0; // which picture of the ground drawGround keeps: 0 the floor shown, 1 the first floor's part, 2 the other floor whole
// floor w's box in the shown floor's camera space, w drawn dy lower than its place
function boxOf(w, dy) {
  if (w === stage.world) return stage.view.bb;
  let kept = boxes.get(w.n);
  // (while the camera turns the box is the last frame's: drawStorey keeps it)
  if (!kept || (kept.a !== stage.cam.a && stage.cam.a === stage.cam.aTo)) {
    const keep = { world: stage.world, view: stage.view };
    stage.world = w;
    stage.setTurn(stage.cam.a);
    kept = { a: stage.cam.a, bb: currentView().bb };
    boxes.set(w.n, kept);
    stage.world = keep.world;
    stage.view = keep.view;
    stage.setTurn(stage.cam.a);
  }
  const [sx, sy] = shiftOf(w),
    b = kept.bb;
  return [b[0] + sx, b[1] + sy + dy, b[2] + sx, b[3] + sy + dy];
}
/**
 * The two floors' boxes in the shown floor's camera space, a storey and `lift` apart (null: as far apart as they
 * go, `full`: the second floor's bottom then clears the first's top on the screen).
 * @param {number | null} lift
 */
export function bothGeom(lift) {
  const one = sim.worlds.get(1),
    two = sim.worlds.get(2),
    S = STOREY * ZPX,
    move = (b, dy) => [b[0], b[1] + dy, b[2], b[3] + dy];
  if (stage.world.n === 2) {
    const b2 = stage.view.bb,
      r1 = boxOf(one, S),
      full = Math.max(0, b2[3] + GAP - r1[1]);
    return { b1: move(r1, lift ?? full), b2, full };
  }
  const b1 = stage.view.bb,
    r2 = boxOf(two, -S),
    full = Math.max(0, r2[3] + GAP - b1[1]);
  return { b1, b2: move(r2, -(lift ?? full)), full };
}
/** The other floor n made the one shown, the picture staying as it is (the floors a storey and `lift` apart). */
export function swapShown(n, lift) {
  const w = sim.worlds.get(n);
  if (!w || w === stage.world) return;
  const [sx, sy] = shiftOf(w),
    dy = (STOREY * ZPX + (lift || 0)) * (n === 1 ? 1 : -1);
  stage.cam.x -= sx;
  stage.cam.y -= sy + dy;
  stage.world = w;
  stage.setTurn(stage.cam.a);
  stage.view = currentView();
}
/** the first moments are going (intro.js) */
export const busy = () => going;
// the first moments going (intro.js): the floor, then what stands on it, each growing into its place
let going = false,
  waving = false; // a lesson beginning, its room's things hopping in a wave: lessonwave.js
export function draw(t) {
  stage.frameNo++;
  bothTick();
  going = introTick();
  waving = waveTick();
  stage.setTurn(stage.cam.a);
  if (LQ && !going) return drawLight(t);
  const camNow = `${stage.cam.x}|${stage.cam.y}|${stage.cam.z}|${stage.cam.a}|${stage.world.n}|${stage.cv.width}`;
  stage.bakeMore = camNow === stage.camWas && stage.cam.a === stage.cam.aTo;
  stage.camWas = camNow;
  // the background, in screen pixels
  stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  stage.ctx.fillStyle = SKY;
  stage.ctx.fillRect(0, 0, stage.W, stage.H);
  // (a frame of a turn: the pictures of things alike, before anything is drawn: alike.js)
  if (stage.cam.a !== stage.cam.aTo) {
    const z = stage.cam.z;
    paintAlike([stage.dpr * z, stage.dpr * (stage.W / 2 - stage.cam.x * z), stage.dpr * (stage.H / 2 - stage.cam.y * z)], 1 / z);
  }
  // the second floor shown: the first floor's part a storey down under it first
  const one = sim.worlds.get(1),
    two = sim.worlds.get(2),
    ms = t * 1000,
    lift = one && two ? bothLift() : null; // both floors at once (both.js): the gap between them
  if (lift !== null) {
    // (the whole of each, the first drawn first: the second is over it where they still meet)
    const other = stage.world.n === 2 ? one : two,
      dy = (STOREY * ZPX + lift) * (stage.world.n === 2 ? 1 : -1),
      storey = () => {
        laptopsInUse(other, ms);
        slot = 2;
        drawStorey(other, t, dy);
        slot = 0;
      };
    if (stage.world.n === 2) storey();
    laptopsInUse(stage.world, ms);
    drawBody(t);
    if (stage.world.n === 1) storey();
  } else {
    if (stage.world.n === 2 && one) {
      laptopsInUse(one, ms);
      drawStorey(one, t, STOREY * ZPX, true);
    }
    laptopsInUse(stage.world, ms);
    drawBody(t);
  }
  const z = stage.cam.z;
  stage.base = [stage.dpr * z, stage.dpr * (stage.W / 2 - stage.cam.x * z), stage.dpr * (stage.H / 2 - stage.cam.y * z)];
  // the hour's light over all of it (not the plates): plain by day, hardly dimmer in the morning and the evening, a cool dusk at night
  const tint = lightNow().tint;
  if (tint) {
    stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
    stage.ctx.globalCompositeOperation = "multiply";
    stage.ctx.fillStyle = tint;
    stage.ctx.fillRect(0, 0, stage.W, stage.H);
    stage.ctx.globalCompositeOperation = "source-over";
  }
  drawFocus(); // a room or a person looked at closely: focus.js
  // (both floors at once: a plate by each floor in place of the rooms')
  if (!bothOn()) drawNames();
  drawBothPlates();
  if (bakedPx > BAKE_MAX) trimBaked();
}
// The light of the hour shown (light.js; the moment picked with the time button, else now; Yerevan time). Looked up
// every few seconds.
let lightKept = { at: -1, pick: undefined, v: null };
export function lightNow() {
  const at = Math.floor(performance.now() / 3000);
  if (lightKept.v && lightKept.at === at && lightKept.pick === sim.picked()) return lightKept.v;
  const v = lightAt(minutesOf(sim.picked() || new Date()));
  lightKept = { at, pick: sim.picked(), v };
  return v;
}
// The floor under everything (hundreds of fills, the same every frame while the camera stands): painted directly
// while the camera moves; from the second frame it stands, painted once into a picture of the screen and copied.
const groundPics = [null, null, null];
function drawGround(part, k, e, f) {
  const no = part ? 1 : slot,
    kept = groundPics[no] || (groundPics[no] = { c: null, view: null, key: "", ready: false });
  let tex = 0;
  for (const name in texNow) if (texNow[name]) tex++;
  const key = `${k}|${e}|${f}|${stage.cv.width}|${stage.cv.height}|${tex}|${lightNow().sun.toFixed(2)}`;
  if (kept.view !== stage.view || kept.key !== key || stage.cv.width * stage.cv.height > 9e6) {
    kept.view = stage.view;
    kept.key = key;
    kept.ready = false;
    paint(stage.view.ground);
    return;
  }
  if (!kept.ready) {
    const c = kept.c || (kept.c = document.createElement("canvas"));
    if (c.width !== stage.cv.width || c.height !== stage.cv.height) {
      c.width = stage.cv.width;
      c.height = stage.cv.height;
    }
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, e, f);
    g.lineWidth = stage.ctx.lineWidth;
    paint(stage.view.ground, g);
    kept.ready = true;
  }
  stage.ctx.setTransform(1, 0, 0, 1, 0, 0);
  stage.ctx.drawImage(kept.c, 0, 0);
  stage.ctx.setTransform(k, 0, 0, k, e, f);
}
// one floor (the global world and its view), everything but the background and the names
function drawBody(t, part = false) {
  stage.setTurn(stage.cam.a);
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
      ].map(([x, y]) => px(x * M, y * M, 0));
      const h = hull([...foot, ...foot.map(([x, y]) => [x, y - STOREY * ZPX])]);
      column.moveTo(h[0][0], h[0][1]);
      for (const q of h.slice(1)) column.lineTo(q[0], q[1]);
      column.closePath();
      grow(bbP, h);
    }
    only = bbP;
    const z = stage.cam.z;
    stage.ctx.save();
    stage.ctx.setTransform(
      stage.dpr * z,
      0,
      0,
      stage.dpr * z,
      stage.dpr * (stage.W / 2 - stage.cam.x * z),
      stage.dpr * (stage.H / 2 - stage.cam.y * z),
    );
    // (the glow along the building's edge there, before the clip: it lies outside the part, view.js)
    if (stage.view.rim && !probing && layer !== 2) paint(stage.view.rim);
    stage.ctx.clip(column);
  }
  const mine = s => !part || inLowerPart((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2);
  const { z } = stage.cam,
    q = stage.view.q;
  stage.budget = 12;
  // everything in camera space
  const k = stage.dpr * z,
    e = stage.dpr * (stage.W / 2 - stage.cam.x * z),
    f = stage.dpr * (stage.H / 2 - stage.cam.y * z);
  stage.base = [k, e, f];
  stage.ctx.setTransform(k, 0, 0, k, e, f);
  if (GRAIN) GRAIN.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
  stage.ctx.lineWidth = 1 / z;
  // what is on screen, in camera space, with a margin for the tall pictures
  const m = 40 / z;
  let vx0 = stage.cam.x - stage.W / 2 / z - m,
    vx1 = stage.cam.x + stage.W / 2 / z + m,
    vy0 = stage.cam.y - stage.H / 2 / z - m,
    vy1 = stage.cam.y + stage.H / 2 / z + m;
  if (only) {
    vx0 = Math.max(vx0, only[0]);
    vy0 = Math.max(vy0, only[1]);
    vx1 = Math.min(vx1, only[2]);
    vy1 = Math.min(vy1, only[3]);
  }
  // (the light version: only what is at the places drawn anew, with some room for what a thing casts round itself)
  const [ox, oy] = off,
    touched = (b, m = 16) =>
      !dirty ||
      dirty.some(r => b[0] + ox - m < r[2] && b[2] + ox + m > r[0] && b[1] + oy - m < r[3] && b[3] + oy + m > r[1]);
  const seen = b => b[2] >= vx0 && b[0] <= vx1 && b[3] >= vy0 && b[1] <= vy1 && touched(b);
  layTextures();
  const rugs = () => {
    for (const s of stage.view.rugs) if (seen(s.bb)) drawSpriteShape(s);
  };
  // (a floor built over the first on a change of floors: the first, seen under it, stands as it is)
  const coming = going && (!part || introLower());
  if (coming) {
    // (painted directly, under the canvas scaled: the picture kept of the floor is of it standing)
    // (what a wall or a thing casts on the floor comes with it, not with the floor)
    popFloor(() => popGround(stage.view.ground, paint));
    popFloor(rugs, true);
  } else if (!probing && layer !== 2) {
    drawGround(part, k, e, f);
    rugs();
  }
  stage.ctx.setTransform(k, 0, 0, k, e, f);
  if (!part && !probing && layer !== 2) wayUnder(); // (the way of the person followed, on the floor: focus.js)
  // everything standing, back to front: the still shapes are sorted already, the people slip in between
  people.length = 0;
  flying.clear();
  for (const rb of stage.world.robots) {
    if (rb.out || (part && !inLowerPart(rb.i, rb.j, 0))) {
      rb.hit = null;
      continue;
    }
    rb.z = stage.world.heightAt(rb.i, rb.j);
    rb.at = px(rb.i, rb.j, rb.z);
    rb.d = depth(rb.i, rb.j) + 0.25;
    rb.scoot = rb.moving ? scootOn(stage.world.L, rb.i, rb.j) : null;
    if (rb.at[0] < vx0 || rb.at[0] > vx1 || rb.at[1] < vy0 || rb.at[1] - ROBOT_H > vy1) {
      if (layer !== 2) rb.hit = null;
      rb.was = null;
      continue;
    }
    people.push(rb);
  }
  // (those on the flight between the floors: the first floor's sight, at their height on it)
  const apart = bothShown();
  for (const f of sim.flyers) {
    const rb = f.rb,
      upper = stage.world.n === 2;
    // (past the top they are on the second floor's landing: not the first floor's sight; the floors apart: all of
    // the flight is the first floor's own)
    if (upper ? apart || f.s <= sim.flights.FLIGHT_UPPER : f.s > (part ? sim.flights.FLIGHT_UPPER : 1)) continue;
    sim.flights.flightPoint(f, upper);
    rb.at = px(rb.i, rb.j, rb.z);
    rb.d = depth(rb.i, rb.j) + 0.25;
    rb.scoot = null;
    rb.hit = null;
    flying.add(rb);
    if (rb.at[0] < vx0 || rb.at[0] > vx1 || rb.at[1] < vy0 || rb.at[1] - ROBOT_H > vy1) {
      rb.was = null;
      continue;
    }
    people.push(rb);
  }
  people.sort((a, b) => a.d - b.d);
  // (the light version) those standing or sitting are in the picture of the floor: where each is in it, and what they
  // look like there
  if (probing || dirty)
    for (const rb of people) {
      if (walker(rb)) continue;
      const [x, y] = rb.at,
        r = [x - 46, y - ROBOT_H - 26, x + 46, y + 16];
      if (rb.lap) {
        const [u, v] = px(rb.lap.at[0], rb.lap.at[1], rb.z || 0);
        grow(r, [
          [u - 24, v - 44],
          [u + 24, v + 14],
        ]);
      }
      rb.lq = r;
      if (probing)
        probing.set(rb, {
          r: [r[0] + ox, r[1] + oy, r[2] + ox, r[3] + oy],
          sig: [x.toFixed(1), y.toFixed(1), !!rb.sitAt, !!rb.lap, rb.flip, rb.back].join(),
        });
    }
  if (probing) {
    if (part) stage.ctx.restore();
    return;
  }
  const shapes = stage.view.shapes;
  if (!dirty) stage.world.vaseHit = null;
  stage.bakeLeft = stage.bakeMore ? 12 : 4;
  let i = 0;
  const plain = s => {
    if (s.sprite) drawSpriteShape(s);
    else if (s.live) drawLive(s, LQ ? 0 : t);
    else if (s.bake && (!LQ || layer === 2)) drawBaked(s);
    else paint(s.parts);
  };
  // (in the first moments each comes growing into its place: intro.js)
  const shape = s => {
    if (!seen(s.bb) || !mine(s)) return;
    if (coming) return popShape(s, () => plain(s));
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
    if (layer === 1 && (walker(rb) || (dirty && !touched(rb.lq, 0)))) return;
    if (coming) return popPerson(rb, () => drawRobot(rb, t, q));
    const up = (waving && !part ? waveLift(rb.i, rb.j) : 0) + hopLift(rb);
    if (up) drawUnder(1, 0, 1, 0, -up, () => drawRobot(rb, t, q));
    else drawRobot(rb, t, q);
  };
  // (the light version's layer of those walking, over the picture of the floor: each walker painted, then what stands
  // in front of them painted where they are, so it covers them as it does in the picture below)
  if (layer === 2) {
    const g = stage.ctx,
      met = [],
      over = (a, r) => a[0] < r[2] && a[2] > r[0] && a[1] < r[3] && a[3] > r[1],
      bodyOf = rb => [rb.at[0] - 30, rb.at[1] - ROBOT_H - 12, rb.at[0] + 30, rb.at[1] + 4],
      meet = (kind, it) => {
        if (kind && walker(it)) {
          const [x, y] = it.at;
          return met.push({ rb: it, r: [x - 38, y - ROBOT_H - 26, x + 38, y + 10], front: [] });
        }
        if (!met.length) return;
        if (!kind && (!seen(it.bb) || !mine(it))) return;
        const bb = kind ? bodyOf(it) : it.bb;
        for (const m of met) if (over(bb, m.r)) m.front.push(it);
      },
      cover = it => (it.bb ? plain(it) : drawRobot(it, t, q)),
      cut = r => {
        g.save();
        g.beginPath();
        g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
        g.clip();
      };
    if (stage.view.grid) for (const [kind, it] of order(people, stage.view)) meet(kind, kind ? it : shapes[it]);
    else {
      let n = 0;
      for (const rb of people) {
        for (; n < shapes.length && shapes[n].d <= rb.d; n++) meet(0, shapes[n]);
        meet(1, rb);
      }
      for (; n < shapes.length; n++) meet(0, shapes[n]);
    }
    // (the walkers of the first floor's part, painted before a storey down: the second floor is over them, its floor
    // and all that stands on it)
    if (!part && under.length) {
      const floors = stage.view.floors || (stage.view.floors = floorsOf(stage.world.L.rooms));
      for (const r of under) {
        cut(r);
        g.globalCompositeOperation = "destination-out";
        g.fill(floors);
        g.globalCompositeOperation = "source-atop";
        for (const s of shapes) if (seen(s.bb) && over(s.bb, r)) plain(s);
        for (const rb of people) if (!walker(rb) && over(bodyOf(rb), r)) drawRobot(rb, t, q);
        g.restore();
      }
    }
    under = [];
    for (const m of met) {
      cut(m.r);
      drawRobot(m.rb, t, q);
      g.globalCompositeOperation = "source-atop";
      for (const it of m.front) cover(it);
      g.restore();
      if (part) under.push([m.r[0] + ox, m.r[1] + oy, m.r[2] + ox, m.r[3] + oy]);
    }
    if (part) g.restore();
    return;
  }
  const upTo = d => {
    for (; i < shapes.length && shapes[i].d <= d; i++) shape(shapes[i]);
  };
  if (stage.view.grid) {
    for (const [kind, it] of order(people, stage.view)) {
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
  if (part) stage.ctx.restore();
}

// ---------- the light version (features.js, LQ) ----------
// Three sheets under the map's own canvas, which holds only the names in this version:
// - the picture of the floor with all that stands on it and the people standing or sitting (the whole floor, made once
//   at a scale a little finer than the screen shows it at first): a frame only puts it where the camera stands (the
//   browser moves and scales it, nothing is painted or copied). A place in it is painted anew only when a person there
//   sat down, got up, came or went (cut out, everything there painted again in order), and one piece of it in turn
//   (one a frame in the first seconds, then one now and then), so that nothing late (a picture just loaded) stays
//   wrong for long;
// - those walking, on a clear canvas the size of the screen: each frame each walker is painted and, over them, what
//   stands in front of them (drawBody); the walkers of the first floor's part seen from the second also cut by the
//   second floor;
// - the light of the hour, a sheet of its colour multiplied over both.
const LQ_AREA = 3e6, // the picture, pixels at most
  LQ_FINE = 1.5, // the picture against the screen showing the whole floor
  LQ_GRID = [8, 6], // the pieces drawn anew in turn
  LQ_SOON = 6000, // ms after the picture is made: a piece every frame
  LQ_LATER = 12; // then: a piece every so many frames
const scene = {
  c: null,
  g: null,
  view: null,
  key: "",
  x0: 0,
  y0: 0,
  k: 1,
  drawn: new Map(),
  piece: 0,
  made: 0,
  tick: 0,
  place: "",
  walk: null, // the walkers' canvas and its context
  wg: null,
  light: null, // the sheet of the hour's light, and its colour
  tint: "",
};
let layer = 0, // what drawBody paints: 0 all (the full version), 1 the picture of the floor, 2 the walkers
  dirty = null, // the places to draw anew, in the shown floor's camera space (null: everything)
  probing = null, // the people looked for, not drawn: person -> where and how
  off = [0, 0], // the storey drawn against the shown floor, in camera space
  under = []; // the walkers of the first floor's part just painted: their places, in the shown floor's camera space
const flying = new Set(); // those on the flight between the floors, of the storey being drawn
const walker = rb => !!rb.moving || flying.has(rb);
// the floor's own boards, as one shape (what of the first floor's part the second floor covers)
function floorsOf(rooms) {
  const path = new Path2D();
  for (const r of rooms) {
    if (r.hole || !(r.w > 0 && r.d > 0)) continue;
    const c = [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0 + r.w, r.j0 + r.d],
      [r.i0, r.j0 + r.d],
    ].map(([i, j]) => px(i, j, 0));
    path.moveTo(c[0][0], c[0][1]);
    for (const q of c.slice(1)) path.lineTo(q[0], q[1]);
    path.closePath();
  }
  return path;
}
function drawLight(t) {
  const one = sim.worlds.get(1),
    low = stage.world.n === 2 && one,
    ms = t * 1000,
    cam = stage.cam,
    screen = { cv: stage.cv, W: stage.W, H: stage.H, dpr: stage.dpr },
    tint = lightNow().tint || "";
  if (low) laptopsInUse(one, ms);
  laptopsInUse(stage.world, ms);
  let tex = 0;
  for (const name in texNow) if (texNow[name]) tex++;
  const key = [stage.world.n, cam.a, stage.W, stage.H, stage.dpr, tex, lightNow().sun.toFixed(2)].join("|"),
    full = scene.view !== stage.view || scene.key !== key;
  if (!scene.c) {
    const sheet = (tag, name) => {
      const el = document.createElement(tag);
      el.className = name;
      el.setAttribute("aria-hidden", "true");
      screen.cv.before(el);
      return el;
    };
    scene.c = sheet("canvas", "floor-picture");
    scene.g = scene.c.getContext("2d", { alpha: false });
    scene.walk = sheet("canvas", "floor-walkers");
    scene.wg = scene.walk.getContext("2d");
    scene.light = sheet("div", "floor-light");
  }
  if (full) {
    // (the floor's place with room for the tall walls, the storey under it and the glow of its edge)
    const [x0, y0, x1, y1] = stage.view.bb,
      bw = x1 - x0 + 200,
      bh = y1 - y0 + 320,
      k = Math.min(stage.dpr * stage.camera.homeZ() * LQ_FINE, Math.sqrt(LQ_AREA / (bw * bh))),
      w = Math.ceil(bw * k),
      h = Math.ceil(bh * k);
    if (scene.c.width !== w || scene.c.height !== h) {
      scene.c.width = w;
      scene.c.height = h;
      scene.c.style.width = `${w}px`;
      scene.c.style.height = `${h}px`;
    }
    Object.assign(scene, { view: stage.view, key, x0: x0 - 100, y0: y0 - 160, k, made: ms });
  }
  const { c, g, k } = scene,
    keep = { x: cam.x, y: cam.y, z: cam.z },
    bodies = () => {
      if (low) drawStorey(one, t, STOREY * ZPX, true);
      drawBody(t);
    };
  // the picture of the floor: those standing and sitting looked for, the places that changed painted anew
  stage.target = { cv: c, ctx: g, W: c.width, H: c.height, dpr: 1 };
  cam.x = scene.x0 + c.width / 2 / k;
  cam.y = scene.y0 + c.height / 2 / k;
  cam.z = k;
  stage.bakeMore = true;
  layer = 1;
  g.save();
  try {
    const now = new Map();
    probing = now;
    bodies();
    probing = null;
    if (full) dirty = null;
    else {
      dirty = [];
      for (const [rb, v] of now) {
        const was = scene.drawn.get(rb);
        if (!was) dirty.push(v.r);
        else if (was.sig !== v.sig) dirty.push(was.r, v.r);
      }
      for (const [rb, was] of scene.drawn) if (!now.has(rb)) dirty.push(was.r);
      if (ms - scene.made < LQ_SOON || scene.tick++ % LQ_LATER === 0) {
        const [nx, ny] = LQ_GRID,
          pw = c.width / k / nx,
          ph = c.height / k / ny,
          p = scene.piece++ % (nx * ny),
          px0 = scene.x0 + (p % nx) * pw,
          py0 = scene.y0 + Math.floor(p / nx) * ph;
        dirty.push([px0, py0, px0 + pw, py0 + ph]);
      }
      // (cut along whole pixels: no seams)
      const cut = new Path2D();
      for (const r of dirty) {
        const a = Math.floor((r[0] - scene.x0) * k),
          b = Math.floor((r[1] - scene.y0) * k);
        cut.rect(a, b, Math.ceil((r[2] - scene.x0) * k) - a, Math.ceil((r[3] - scene.y0) * k) - b);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clip(cut);
    }
    scene.drawn = now;
    // (nobody changed and no piece is due: the picture stands as it is)
    if (!dirty || dirty.length) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = SKY;
      g.fillRect(0, 0, c.width, c.height);
      bodies();
    }
  } finally {
    probing = null;
    dirty = null;
    g.restore();
    Object.assign(cam, keep);
  }
  // those walking, as the camera stands
  const walk = scene.walk,
    wg = scene.wg;
  if (walk.width !== screen.cv.width || walk.height !== screen.cv.height) {
    walk.width = screen.cv.width;
    walk.height = screen.cv.height;
  }
  wg.setTransform(1, 0, 0, 1, 0, 0);
  wg.clearRect(0, 0, walk.width, walk.height);
  stage.target = { cv: walk, ctx: wg, W: screen.W, H: screen.H, dpr: screen.dpr };
  layer = 2;
  under = [];
  try {
    bodies();
  } finally {
    layer = 0;
    under = [];
    stage.target = null;
    Object.assign(cam, keep);
    stage.setTurn(cam.a);
  }
  // the picture put as the camera stands, the hour's light, the names on the map's own canvas
  const z = cam.z,
    d = stage.dpr,
    place = `translate(${(stage.W / 2 + (scene.x0 - cam.x) * z).toFixed(2)}px, ${(stage.H / 2 + (scene.y0 - cam.y) * z).toFixed(2)}px) scale(${(z / k).toFixed(5)})`;
  if (place !== scene.place) c.style.transform = scene.place = place;
  if (tint !== scene.tint) {
    scene.tint = tint;
    scene.light.style.background = tint || "none";
    scene.light.style.display = tint ? "" : "none";
  }
  stage.base = [d * z, d * (stage.W / 2 - cam.x * z), d * (stage.H / 2 - cam.y * z)];
  stage.ctx.setTransform(1, 0, 0, 1, 0, 0);
  stage.ctx.clearRect(0, 0, stage.cv.width, stage.cv.height);
  drawFocus();
  drawNames();
  if (bakedPx > BAKE_MAX) trimBaked();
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
  STOREY = BACK_H;
  STRETCH = x => fitX(x / M, 0, 1) * M;
  inLowerPart = (i, j, tol = 0.15 * M) =>
    LOWER_PART.some(
      ([x0, y0, x1, y1]) =>
        i > x0 * M - tol && i < x1 * M + tol && j > y0 * M - tol && j < y1 * M + tol,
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
/** (the site's checks) the light version's picture made anew at the next frame */
export const lightRedo = () => {
  scene.view = null;
};
