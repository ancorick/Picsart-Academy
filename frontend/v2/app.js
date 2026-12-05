// v2: the same office drawn another way, to compare with v1.
// The data is v1's: the floor plans (house-floor.js), the furniture (the admin editor's saved items or the defaults),
// the people and how they walk (house-walk.js), the furniture pictures and the robots (piecesV2/). New is the drawing
// round them: walls, floors, tables and glass are flat-shaded shapes drawn in code, the walls at the back of the floor
// stand tall and all others are low cut-aways, rooms are tinted by their colour, soft shadows sit under everything,
// and the camera turns round the floor in quarter turns (Q / E or the buttons).
//
// Speed: everything that does not walk is turned into screen shapes (Path2D) once per quarter turn, already sorted
// back to front; a frame only moves and scales them with one transform, skips what is off screen and slips the
// people in between. Pictures are drawn from halved copies close to their size on screen (mipmaps).
// The camera eases: wheel and buttons zoom smoothly round the pointer, a drag follows the hand and glides on.
import { floorLayout, floorLayout2, defaultItems, defaultItems2, S } from "../house-floor.js";
import { createLogs } from "./logs.js";
import { minutesOf } from "../schedule-data.js";
import { ZPX, ROBOT_H, CX, CY, setTurn as turnTo, setCentre, setStretch, px, depth, unproject } from "./projection.js";
import { order } from "./order.js";
import { createFlights } from "./flights.js";
import { setOfficeMap } from "./officeMap.js";
import { createTables } from "./tables.js";
import { createShapes } from "./shapes.js";
import { createFloorBuilder } from "./floor.js";
import { lightAt } from "./light.js";
import { groupKey } from "./words.js";
import { createCamera } from "./camera.js";
import { share } from "./state.js";
import { plates, cardBox, goRoom, nameOfPerson, goPerson, lessonsNow, drawNames, setupNames } from "./names.js";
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
  SEATED_BACKS,
  drawRobot,
  drawLive,
  people,
  setupPaint,
} from "./paint.js";
import { exactTurn, currentView, prewarm } from "./view.js";
import {
  img,
  imgAsked,
  imgDone,
  load,
  COLUMN2,
  UNDER,
  FLIGHT,
  LANDING,
  flightOf,
  flightUp,
  extrasOf,
  setupPictures,
} from "./pictures.js";
import { hover, setupInput } from "./input.js";
import { office, syncLessons } from "./lessons.js";
import { nameTeachers, watchSchedule } from "./teachers.js";
import { setupTimeBox } from "./timebox.js";
import { editors, adminOpen, applyCustom, drawEditing, setupAdmin } from "./admin.js";
// what the modules beside app.js read of it, and change (state.js)
share({
  bakeLeft: [() => bakeLeft, v => (bakeLeft = v)],
  base: () => base,
  budget: [() => budget, v => (budget = v)],
  buildFloor: () => buildFloor,
  cam: () => cam,
  camera: () => camera,
  cardBox: () => cardBox,
  clampCam: () => clampCam,
  clampZ: () => clampZ,
  ctx: () => ctx,
  cv: () => cv,
  dpr: () => dpr,
  editing: [() => editing, v => (editing = v)],
  ellipsePath: () => ellipsePath,
  EXITS: () => EXITS,
  fitView: () => fitView,
  fitX: () => fitX,
  FLIGHT_UPPER: () => FLIGHT_UPPER,
  FLOORS: () => FLOORS,
  flyers: () => flyers,
  frameNo: () => frameNo,
  grow: () => grow,
  H: () => H,
  hoverAt: [() => hoverAt, v => (hoverAt = v)],
  HUD: () => HUD,
  keys: () => keys,
  lightNow: () => lightNow,
  load: () => load,
  logEvent: () => logEvent,
  logs: () => logs,
  LOWER_PART: () => LOWER_PART,
  lowerMode: [() => lowerMode, v => (lowerMode = v)],
  M: () => M,
  nameOfPerson: () => nameOfPerson,
  nameTeachers: () => nameTeachers,
  NORMAL: () => NORMAL,
  pathOf: () => pathOf,
  pendingCustom: [() => pendingCustom, v => (pendingCustom = v)],
  pickedAt: [() => pickedAt, v => (pickedAt = v)],
  PIECE: () => PIECE,
  plateHover: [() => plateHover, v => (plateHover = v)],
  plates: () => plates,
  schedule: [() => schedule, v => (schedule = v)],
  setFloor: () => setFloor,
  setTurn: () => setTurn,
  shapesOf: () => shapesOf,
  SHOW_TEACHER_NAMES: () => SHOW_TEACHER_NAMES,
  solidShape: () => solidShape,
  spriteShape: () => spriteShape,
  stairsOf: () => stairsOf,
  STRETCH: () => STRETCH,
  syncLessons: () => syncLessons,
  tip: () => tip,
  turn: () => turn,
  view: [() => view, v => (view = v)],
  W: () => W,
  WALL_H: () => WALL_H,
  world: [() => world, v => (world = v)],
  worlds: () => worlds,
  zoomAt: () => zoomAt,
});

const FLOORS = {
  1: { layout: floorLayout, key: "office-v2-floor1-items-r1", defaults: defaultItems },
  2: { layout: floorLayout2, key: "office-v2-floor2-items-r1", defaults: defaultItems2 },
};
const CHAIR_GREY = "grayscale(1) brightness(0.4) contrast(1.15)"; // house-floor.js GREY_CHAIR
// teachers' names (over their heads, on the room labels, in the hint): off for now, switch to true to show them
const SHOW_TEACHER_NAMES = true;
// the people (students and teachers): hidden for now, switch to true to bring them back (the chairs and places stay)
const SHOW_PEOPLE = true;
const M = S; // tiles per metre: the layouts are in tiles
const WALL_H = 1.0 * M,
  BACK_H = 2.4 * M,
  WALL_T = 0.22;
const HUD = 76; // the buttons at the bottom of the screen
const Z_MAX = 5;

const cv = /** @type {HTMLCanvasElement} */ (document.getElementById("map")),
  ctx = cv.getContext("2d", { alpha: false }),
  tip = /** @type {HTMLElement} */ (document.querySelector(".tip"));
let W = 0,
  H = 0,
  dpr = 1;
const sky = "#16233b"; // v1's navy
// cam.x / cam.y: the screen centre in camera space (pixels at zoom 1); a: the turn, aTo: where it is turning to
const cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 };
// (the snow falls on the office, nowhere else, as a thing of the floor: snow.js asks for a point of the shown floor to
// fall on, anywhere in its rooms, and where on the screen a point `up` over the floor is now; zoom: the map's;
// officeMap.js: what each of these is)
setOfficeMap({
  // (a point of the shown floor's rooms, [i, j]; the second floor shown: also of the first floor's part seen a storey
  // down through the void, [i, j, true], where the second floor has no room over it)
  spot() {
    if (!world) return null;
    const rooms = world.L.rooms.filter(r => r.w > 0 && r.d > 0);
    let total = 0;
    for (const r of rooms) total += r.w * r.d;
    if (world.n === 2 && worlds.get(1)) {
      const [x0, y0, x1, y1] = LOWER_PART[0].map(v => v * M),
        low = (x1 - x0) * (y1 - y0) * 0.7;
      if (Math.random() * (total + low) < low)
        for (let k = 0; k < 6; k++) {
          const i = x0 + Math.random() * (x1 - x0),
            j = y0 + Math.random() * (y1 - y0),
            u = STRETCH(i) + UNDER[0] * M,
            v = j + UNDER[1] * M;
          if (!rooms.some(r => u > r.i0 && u < r.i0 + r.w && v > r.j0 && v < r.j0 + r.d)) return [i, j, true];
        }
    }
    let at = Math.random() * total;
    for (const r of rooms) {
      at -= r.w * r.d;
      if (at <= 0) return [r.i0 + Math.random() * r.w, r.j0 + Math.random() * r.d];
    }
    return null;
  },
  at(i, j, up = 0, low = false) {
    if (low && world.n === 2 && worlds.get(1)) {
      // (as drawStorey places the first floor's part: round its own centre, fitted east-west, a storey down)
      const one = worlds.get(1),
        [sx, sy] = shiftOf(one),
        keep = [CX, CY];
      setCentre(one.centre);
      setStretch(STRETCH);
      const [x, y] = px(i, j, 0);
      setStretch(null);
      setCentre(keep);
      return [W / 2 + (x + sx - cam.x) * cam.z, H / 2 + (y + sy + STOREY * ZPX - up - cam.y) * cam.z];
    }
    const [x, y] = px(i, j, 0);
    return [W / 2 + (x - cam.x) * cam.z, H / 2 + (y - up - cam.y) * cam.z];
  },
  get floor() {
    return world ? world.n : 0;
  },
  get zoom() {
    return cam.z;
  },
  // (the links to a place and the panel of the lessons, place.js) the map is up; the day's lessons in the rooms of the
  // map at the moment shown (null: no schedule yet); the camera to a room or to a person (their name as it was
  // written: false if there is none such)
  ready: () => !!(world && view),
  lessons: () => lessonsNow(),
  goRoom: name => goRoom(name),
  goPerson: name => goPerson(name),
});
let world = null,
  view = null; // view: the shapes for the camera's current turn
// both floors, made once and kept: their people live on (walk, sit, go to lessons) whichever floor is shown, and a floor
// shown again is as it was left
const worlds = new Map();
function worldOf(n) {
  let w = worlds.get(n);
  if (!w) {
    w = buildFloor(n);
    worlds.set(n, w);
  }
  return w;
}

// ---------- the floor: rooms, walls, furniture, people ----------
// (the admin panel's changes are temporary, kept for this page only: every load starts from the standard items)
function savedItems(f) {
  return f.defaults();
}

const NORMAL = { j0: [0, -1], j1: [0, 1], i0: [-1, 0], i1: [1, 0] };
const inside = (L, x, y) => L.rooms.some(r => x > r.i0 && x < r.i0 + r.w && y > r.j0 && y < r.j0 + r.d);
function wallPieces(L) {
  // every side of a walled room, minus its doors and open edges. Two rooms sharing a wall line give it twice, cut a
  // little differently: the stretches on one line are joined, so each bit of wall is there once (twice-drawn walls on
  // one plane had no order between them, and that tangled the order round them). A stretch with no room on one side
  // is outside: it stands tall while it is at the back of the view.
  const lines = new Map();
  for (const r of L.rooms) {
    if (r.walls === false) continue;
    const i1 = r.i0 + r.w,
      j1 = r.j0 + r.d;
    // h: a line of constant j (along i), v: of constant i (along j); [where, from, to]
    const sides = {
      j0: ["h", r.j0, r.i0, i1],
      j1: ["h", j1, r.i0, i1],
      i0: ["v", r.i0, r.j0, j1],
      i1: ["v", i1, r.j0, j1],
    };
    for (const [side, [o, at, from, to]] of Object.entries(sides)) {
      let parts = [[from, to]];
      for (const d of r.doors) {
        if (d.side !== side) continue;
        const s = from + d.at - (d.w || 1),
          e = from + d.at + (d.w || 1);
        parts = parts.flatMap(([p, q]) =>
          e <= p || s >= q ? [[p, q]] : [...(s > p ? [[p, s]] : []), ...(e < q ? [[e, q]] : [])],
        );
      }
      const key = `${o}${Math.round(at * 50)}`;
      if (!lines.has(key)) lines.set(key, { o, at, segs: [] });
      for (const [p, q] of parts) if (q - p >= 0.05) lines.get(key).segs.push([p, q]);
    }
  }
  const out = [];
  for (const { o, at, segs } of lines.values()) {
    // the joined stretches, cut where any piece ended, each bit told inside or outside
    const cuts = [...new Set(segs.flatMap(([p, q]) => [p, q]))].sort((a, b) => a - b);
    const bits = [];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const p = cuts[k],
        q = cuts[k + 1],
        m = (p + q) / 2;
      if (q - p < 0.01 || !segs.some(([a, b]) => a <= m && m <= b)) continue;
      const P = o === "h" ? [m, at] : [at, m],
        N = o === "h" ? [0, 1] : [1, 0];
      const plus = inside(L, P[0] + N[0] * 0.3, P[1] + N[1] * 0.3),
        minus = inside(L, P[0] - N[0] * 0.3, P[1] - N[1] * 0.3);
      const n = plus && !minus ? [-N[0], -N[1]] : minus && !plus ? N : null;
      const last = bits[bits.length - 1];
      if (last && Math.abs(last.q - p) < 0.01 && String(last.n) === String(n)) last.q = q;
      else bits.push({ p, q, n });
    }
    for (const { p, q, n } of bits) {
      const A = o === "h" ? [p, at] : [at, p],
        B = o === "h" ? [q, at] : [at, q];
      out.push({ A, B, n: n || [0, 0], outside: !!n });
    }
  }
  return out;
}

// Furniture without a picture is drawn as simple shapes.
const PIECE = {
  chair: { h: 0.45, c: "#3d4350", back: 0.95 },
  armchair: { h: 0.45, c: "#d9c6a5", back: 0.8 },
  sofa: { h: 0.42, c: "#e8833a", back: 0.8 },
  bookshelf: { h: 1.9, c: "#b9773d" },
  sideboard: { h: 0.8, c: "#c58a4a" },
  kitchen: { h: 0.9, c: "#f4f4f4" },
  fridge: { h: 1.8, c: "#f4f6f8" },
  "water-cooler": { h: 1.15, c: "#7cc4ef", round: true },
  whiteboard: { h: 1.6, c: "#ffffff", panel: true },
  "photo-backdrop": { h: 2.0, c: "#f4a6c6", panel: true },
  "ring-light": { h: 1.5, c: "#cfd3da", round: true, thin: true },
  "coffee-table": { h: 0.4, c: "#c99a5b", round: true },
  "meeting-table": { h: 0.74, c: "#d8b682", round: true },
  "work-desk": { h: 0.74, c: "#f1f2f5", desk: true },
  "work-desk-front": { h: 0.74, c: "#f1f2f5", desk: true },
  "ceo-desk": { h: 0.76, c: "#8a5a34", desk: true },
  "platform-pod": { h: 0.74, c: "#f1f2f5", desk: true },
  "plant-small": { h: 0.5, c: "#3fa65a", plant: true },
  "plant-medium": { h: 0.8, c: "#3fa65a", plant: true },
  "plant-tall": { h: 1.3, c: "#2f9450", plant: true },
};
const SKIP_ON_WALL = new Set(["window", "pictures", "noticeboard", "photo-wall", "wall-screen", "qa-cards"]);

// (of pictures.js, changed by app.js too)
// A few new copies per frame at most (recoloured pictures, mipmaps), so a zoom or a first frame does not stall.
let budget = 0;
// the pictures: v1's furniture models and robots: pictures.js
setupPictures();
// ---------- projection: projection.js ----------
const setTurn = a => turnTo(a, world.centre);

// ---------- what is in front of what: order.js ----------

// the shapes for one turn of the camera: view.js
// (of paint.js, changed by app.js too)
// (bakeLeft: the milliseconds of painting pictures this frame may still take; the time counted is the pictures' own,
// not the frame's: counted from the frame's start, a slow phone spent it on the rest and baked almost nothing, and so
// painted hundreds of things anew every frame for good. bakeMore: the camera stood still since the last frame: more of
// the frame for the pictures (they cost about what painting the things directly does, and only once), not all of it
// (after a turn hundreds want theirs at once: one long frame)
let bakeLeft = 0;
let bakeMore = false;
let frameNo = 0;
let camWas = "";
let base = [1, 0, 0]; // the camera transform: scale, shift x, shift y (device pixels)
// drawing: the shapes, the pictures, the robots: paint.js
setupPaint();
// ---------- the two floors as one building ----------
// The second floor stands on the first, the stairs between them. Seen from the first floor, the second is not there;
// seen from the second, the first shows below it, a storey down, where the second has no floor: through the void
// over the Hall and Study Place and down the stairwell (the second floor's own floor covers the rest). Changing floors
// is at once, as it always was.
// floor to floor, in tiles: the rooms' height (the walls at the back stand as high), so the walls round the void reach
// the second floor
const STOREY = BACK_H;
// drawing the first floor as seen from the second: its flight between the floors in place of its own, the walls round
// the void standing up to the second floor (views made so are kept apart)
let lowerMode = false;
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
const fitX = (x, from, to) => {
  // (piecewise straight through the points, on past the ends as the end pieces)
  const k = x <= FIT_X[1][from] ? 0 : 1,
    [a, b] = [FIT_X[k], FIT_X[k + 1]];
  return a[to] + ((x - a[from]) * (b[to] - a[to])) / (b[from] - a[from]);
};
const STRETCH = x => fitX(x / M, 0, 1) * M;
// The part of the first floor seen from the second (the user's outline): Ada Lovelace, the Hall east of it with the
// stairs and the tech support, and Study Place, to the south wall, from Ada Lovelace's west wall (x 5.1 m) to Study
// Place's east wall (24.99 m); on the north from the Hall's line along them (y 8.68 m: the strip with the planters in
// front of Ada Lovelace shows through the void too, else the sky showed there). The floors' outlines do not
// match (the first floor reaches further south), so this part is shown whole, a storey down, and nothing else of the
// first floor: the second floor's own floor covers what of it lies under the second floor's rooms.
const LOWER_PART = [[5.1, 8.68, 24.99, 19.6]];
const inLowerPart = (i, j, tol = 0.15 * M) =>
  LOWER_PART.some(([x0, y0, x1, y1]) => i > x0 * M - tol && i < x1 * M + tol && j > y0 * M - tol && j < y1 * M + tol);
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
function shiftOf(w) {
  const k = w.n === 1 && world.n === 2 ? 1 : w.n === 2 && world.n === 1 ? -1 : 0;
  const [a, b] = px(UNDER[0] * M * k, UNDER[1] * M * k),
    keep = [CX, CY];
  setCentre(w.centre);
  const [c, d] = px(0, 0);
  setCentre(keep);
  return [a - c, b - d];
}
// floor w drawn dy lower on the screen than its place (camera pixels at zoom 1); part: only the first floor's part
function drawStorey(w, t, dy, part = false) {
  const keep = { world, view, x: cam.x, y: cam.y },
    [sx, sy] = shiftOf(w);
  cam.x -= sx;
  cam.y -= sy + dy;
  world = w;
  lowerMode = part;
  setStretch(part ? STRETCH : null);
  view = w === keep.world && !part ? keep.view : currentView();
  drawBody(t, part);
  lowerMode = false;
  setStretch(null);
  world = keep.world;
  view = keep.view;
  cam.x = keep.x;
  cam.y = keep.y;
  setTurn(cam.a);
}
function draw(t) {
  frameNo++;
  setTurn(cam.a);
  const camNow = `${cam.x}|${cam.y}|${cam.z}|${cam.a}|${world.n}|${cv.width}`;
  bakeMore = camNow === camWas && cam.a === cam.aTo;
  camWas = camNow;
  // the background, in screen pixels
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // the second floor shown: the first floor's part a storey down under it first
  const one = worlds.get(1),
    ms = t * 1000;
  if (world.n === 2 && one) {
    laptopsInUse(one, ms);
    drawStorey(one, t, STOREY * ZPX, true);
  }
  laptopsInUse(world, ms);
  drawBody(t);
  const z = cam.z;
  base = [dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z)];
  // the hour's light over all of it (not the plates): plain by day, hardly dimmer in the morning and the evening, a cool dusk at night
  const tint = lightNow().tint;
  if (tint) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }
  drawNames();
  if (bakedPx > BAKE_MAX) trimBaked();
}
// The light of the hour shown (light.js; the moment picked with the time button, else now; Yerevan time). Looked up
// every few seconds.
let lightKept = { at: -1, pick: undefined, v: null };
function lightNow() {
  const at = Math.floor(performance.now() / 3000);
  if (lightKept.v && lightKept.at === at && lightKept.pick === pickedAt) return lightKept.v;
  const v = lightAt(minutesOf(pickedAt || new Date()));
  lightKept = { at, pick: pickedAt, v };
  return v;
}
// The floor under everything (hundreds of fills, the same every frame while the camera stands): painted directly
// while the camera moves; from the second frame it stands, painted once into a picture of the screen and copied.
const groundPics = [null, null];
function drawGround(part, k, e, f) {
  const slot = groundPics[+part] || (groundPics[+part] = { c: null, view: null, key: "", ready: false });
  let tex = 0;
  for (const name in texNow) if (texNow[name]) tex++;
  const key = `${k}|${e}|${f}|${cv.width}|${cv.height}|${tex}|${lightNow().sun.toFixed(2)}`;
  if (slot.view !== view || slot.key !== key || cv.width * cv.height > 9e6) {
    slot.view = view;
    slot.key = key;
    slot.ready = false;
    paint(view.ground);
    return;
  }
  if (!slot.ready) {
    const c = slot.c || (slot.c = document.createElement("canvas"));
    if (c.width !== cv.width || c.height !== cv.height) {
      c.width = cv.width;
      c.height = cv.height;
    }
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, e, f);
    g.lineWidth = ctx.lineWidth;
    paint(view.ground, g);
    slot.ready = true;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(slot.c, 0, 0);
  ctx.setTransform(k, 0, 0, k, e, f);
}
// one floor (the global world and its view), everything but the background and the names
function drawBody(t, part = false) {
  setTurn(cam.a);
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
    const z = cam.z;
    ctx.save();
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
    ctx.clip(column);
  }
  const mine = s => !part || inLowerPart((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2);
  const { z } = cam,
    q = view.q;
  budget = 12;
  // everything in camera space
  const k = dpr * z,
    e = dpr * (W / 2 - cam.x * z),
    f = dpr * (H / 2 - cam.y * z);
  base = [k, e, f];
  ctx.setTransform(k, 0, 0, k, e, f);
  if (GRAIN) GRAIN.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
  ctx.lineWidth = 1 / z;
  // what is on screen, in camera space, with a margin for the tall pictures
  const m = 40 / z;
  let vx0 = cam.x - W / 2 / z - m,
    vx1 = cam.x + W / 2 / z + m,
    vy0 = cam.y - H / 2 / z - m,
    vy1 = cam.y + H / 2 / z + m;
  if (only) {
    vx0 = Math.max(vx0, only[0]);
    vy0 = Math.max(vy0, only[1]);
    vx1 = Math.min(vx1, only[2]);
    vy1 = Math.min(vy1, only[3]);
  }
  const seen = b => b[2] >= vx0 && b[0] <= vx1 && b[3] >= vy0 && b[1] <= vy1;
  layTextures();
  drawGround(part, k, e, f);
  for (const s of view.rugs) if (seen(s.bb)) drawSpriteShape(s);
  ctx.setTransform(k, 0, 0, k, e, f);
  // everything standing, back to front: the still shapes are sorted already, the people slip in between
  people.length = 0;
  for (const rb of world.robots) {
    if (rb.out || (part && !inLowerPart(rb.i, rb.j, 0))) {
      rb.hit = null;
      continue;
    }
    rb.z = world.heightAt(rb.i, rb.j);
    rb.at = px(rb.i, rb.j, rb.z);
    rb.d = depth(rb.i, rb.j) + 0.25;
    rb.scoot = rb.moving ? scootOn(world.L, rb.i, rb.j) : null;
    if (rb.at[0] < vx0 || rb.at[0] > vx1 || rb.at[1] < vy0 || rb.at[1] - ROBOT_H > vy1) {
      rb.hit = null;
      rb.was = null;
      continue;
    }
    people.push(rb);
  }
  // (those on the flight between the floors: the first floor's sight, at their height on it)
  for (const f of flyers) {
    const rb = f.rb,
      upper = world.n === 2;
    // (past the top they are on the second floor's landing: not the first floor's sight)
    if (upper ? f.s <= FLIGHT_UPPER : f.s > (part ? FLIGHT_UPPER : 1)) continue;
    flightPoint(f, upper);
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
  const shapes = view.shapes;
  world.vaseHit = null;
  bakeLeft = bakeMore ? 12 : 4;
  let i = 0;
  const upTo = d => {
    for (; i < shapes.length && shapes[i].d <= d; i++) {
      const s = shapes[i];
      if (!seen(s.bb) || !mine(s)) continue;
      if (s.sprite) drawSpriteShape(s);
      else if (s.live) drawLive(s, t);
      else if (s.bake) drawBaked(s);
      else paint(s.parts);
    }
  };
  if (view.grid) {
    const shape = s => {
      if (!seen(s.bb) || !mine(s)) return;
      if (s.sprite) drawSpriteShape(s);
      else if (s.live) drawLive(s, t);
      else if (s.bake) drawBaked(s);
      else paint(s.parts);
    };
    for (const [kind, it] of order(people, view)) {
      if (kind) drawRobot(it, t, q);
      else shape(shapes[it]);
    }
  } else {
    for (const rb of people) {
      upTo(rb.d);
      drawRobot(rb, t, q);
    }
    upTo(Infinity);
  }
  if (part) ctx.restore();
}
// (of names.js, changed by app.js too)
let plateHover = null; // the room whose plate is under the pointer (its card opens)
// the rooms' plates and cards, the people's names, the beacon: names.js
setupNames();
// ---------- camera: camera.js ----------
const camera = createCamera(
  cam,
  {
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    get view() {
      return view;
    },
  },
  { HUD, Z_MAX, px, unproject, setTurn },
);
const { clampZ, homeZ, clampCam, fitView, zoomAt, turn, keys } = camera;

// A laptop is open in front of a person sitting at it (at their own seat, or a visitor sitting at a desk), and gone
// from the empty places: it comes when someone sits down and goes when they get up.
function laptopsInUse(world, now) {
  // (looked at a few times a second, and only for a floor that is drawn)
  if (now - world.lapsAt < 110) return;
  world.lapsAt = now;
  for (const list of world.laptops.values()) for (const l of list) l.on = false;
  for (const rb of world.robots) {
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
          if (dx * dx + dy * dy < 0.95 * 0.95 && dx * ux + dy * uy > 0.1) l.on = true;
        }
      }
  }
}

// ---------- the first moments ----------
// A card over the map (index.html, #boot) while the pictures the first frames ask for are on their way: its bar fills
// as they come, and it fades when all are here and drawn (or after twelve seconds, whatever came).
let boot = document.getElementById("boot"),
  bootQuiet = 0,
  bootFrames = 0,
  bootShown = -1;
const bootBar = document.getElementById("boot-bar"),
  bootStart = performance.now();
function bootStep(now) {
  bootFrames++;
  const all = imgAsked > 0 && imgDone >= imgAsked,
    share = imgAsked ? Math.round((100 * imgDone) / imgAsked) : 0;
  if (bootBar && share !== bootShown) {
    bootShown = share;
    bootBar.style.width = `${Math.max(4, share)}%`;
  }
  if (!all || !bootQuiet) bootQuiet = now;
  if ((all && bootFrames > 3 && now - bootQuiet > 250) || now - bootStart > 12000) {
    const el = boot;
    boot = null;
    el.classList.add("done");
    setTimeout(() => el.remove(), 700);
  }
}

// ---------- loop, input ----------
let last = performance.now(),
  hoverAt = null,
  hoverClock = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  camera.move(dt);
  if (pendingCustom) applyCustom();
  for (const w of worlds.values()) w.crowd.step(dt);
  flightSteps(dt);
  view = currentView();
  camera.settle(dt);
  draw(now / 1000);
  drawEditing();
  if (boot) bootStep(now);
  // the tooltip follows the person under the pointer, also when they walk
  if (hoverAt && now - hoverClock > 120) {
    hoverClock = now;
    hover(hoverAt[0], hoverAt[1]);
  }
}
function resize() {
  const fitted = view && Math.abs(cam.z / homeZ() - 1) < 0.02;
  dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth;
  H = innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  if (fitted) fitView(true);
}
addEventListener("resize", resize);

function setFloor(n) {
  // an open admin panel goes over to the other floor's
  const wasOpen = world && adminOpen();
  if (wasOpen) editors[world.n].toggle(false);
  pendingCustom = null;
  world = worldOf(n);
  view = null;
  cam.a = cam.aTo = Math.round(cam.aTo / (Math.PI / 2)) * (Math.PI / 2);
  view = currentView();
  fitView(true);
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll("[data-floor]")))
    b.setAttribute("aria-selected", String(+b.dataset.floor === n));
  tip.hidden = true;
  try {
    localStorage.setItem("office-v2-floor", String(n));
  } catch (e) {
    /* ignore */
  }
  if (wasOpen) editors[n].toggle(true);
}

// the buttons, the keys, the pointer (drag, pinch, wheel) and the hover tip: input.js
setupInput();
// (of admin.js, changed by app.js too)
let pendingCustom = null;
let editing = false;
// the admin panel: admin.js
setupAdmin();
// (of lessons.js, changed by app.js too)
let schedule = null;
let pickedAt = null; // pickedAt: the moment chosen with the time button (null: now)
// the schedule: people go to the lessons: lessons.js
// ---------- the logs: rooms now, the day's lessons, what people do ----------
// where people leave a floor and come in again (metres): the main door, the stairs
const EXITS = { 1: [18.32, 19.1], 2: [17.35, 10.7] };

// ---------- the stairs between the floors, walked: flights.js ----------
const { STAIR, flyers, stairsOf, flightPoint, FLIGHT_UPPER, flightSteps } = createFlights({
  worlds,
  M,
  FLIGHT,
  logEvent: (n, e) => logEvent(n, e),
});

// ---------- a solid's shape for the camera's turn: shapes.js ----------
const { pathOf, grow, linkWalls, glassEnds, boxShape, ellipsePath, spriteShape, padlock, solidShape } = createShapes({
  M,
  WALL_H,
  BACK_H,
  GRAIN,
  cam,
  ctx,
  img,
  tableShape: s => tableShape(s),
  lowerMode: () => lowerMode,
  exactTurn: () => exactTurn,
});

// ---------- the tables and the furniture of the plan as solids: tables.js ----------
const { tablePieces, tableShape, shapesOf } = createTables({ M, PIECE, boxShape });

// ---------- a floor made, with all that stands on it: floor.js ----------
const buildFloor = createFloorBuilder({
  M,
  WALL_H,
  WALL_T,
  FLOORS,
  CHAIR_GREY,
  SHOW_PEOPLE,
  SKIP_ON_WALL,
  COLUMN2,
  LANDING,
  EXITS,
  SEATED_BACKS,
  extrasOf,
  flightOf,
  flightUp,
  glassEnds,
  linkWalls,
  load,
  logEvent,
  padlock,
  savedItems,
  shapesOf,
  stairsOf,
  tablePieces,
  wallPieces,
});
const logs = createLogs({
  worlds: () => worlds.values(),
  schedule: () => schedule,
  moment: () => pickedAt || new Date(),
  floor: () => world && world.n,
  office: day => office.get(day),
  groupKey,
  exits: { 1: "главный вход", 2: "лестницу" },
});
document.body.append(logs.el);
logs.setButton(document.getElementById("logs-btn"));
function logEvent(n, e) {
  logs.push(n, e);
}

// the day and time chooser, the panels and the menu of the buttons: timebox.js
setupTimeBox();
// the teachers' names and the schedule kept fresh: teachers.js
resize();
for (const n of [1, 2]) worldOf(n);
let start = 1;
try {
  start = localStorage.getItem("office-v2-floor") === "2" ? 2 : 1;
} catch (e) {
  /* ignore */
}
setFloor(start);
requestAnimationFrame(frame);
watchSchedule();
setTimeout(prewarm, 4000);
// (the site's checks, tools/check.mjs: with ?test in the address the page lets them see its insides and set the camera)
if (new URLSearchParams(location.search).has("test"))
  globalThis.__office = {
    worlds,
    flyers,
    flightSteps,
    STAIR,
    M,
    cam,
    camera,
    setFloor,
    get view() {
      return view;
    },
    get world() {
      return world;
    },
    look(a, i, j, z, h = 0) {
      camera.stop();
      cam.a = cam.aTo = a;
      setTurn(a);
      const [x, y] = px(i, j, h);
      cam.x = x;
      cam.y = y;
      cam.z = z;
    },
  };
