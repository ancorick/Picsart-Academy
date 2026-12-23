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
import { CROWD, FEATURES, LQ, lightByItself, goLight } from "./features.js";
import { ZPX, CX, CY, setTurn as turnTo, setCentre, setStretch, px, unproject } from "./projection.js";
import { createFlights } from "./flights.js";
import { setOfficeMap } from "./officeMap.js";
import { createTables } from "./tables.js";
import { createShapes } from "./shapes.js";
import { createFloorBuilder } from "./floor.js";
import { groupKey } from "./words.js";
import { createCamera } from "./camera.js";
import { share } from "./state.js";
import { startFade, aimFade, fadeOver } from "./floorfade.js";
import { setupMinimap, drawMinimap } from "./minimap.js";
import { boot, bootStep } from "./boot.js";
import { startIntro } from "./intro.js";
import { hudIn } from "./hudin.js";
import { sayHello } from "./hello.js";
import { bothBox, bothShown, bothLift, endBoth } from "./both.js";
import { setupSearch } from "./search.js";
import "./dusk.js";
import { building, keepFrame, beginBuild, drawLeft } from "./floorbuild.js";
import { savedItems, NORMAL, wallPieces, PIECE, SKIP_ON_WALL } from "./walls.js";
import { STOREY, fitX, STRETCH, LOWER_PART, shiftOf, draw, lightNow, setupBuilding, inPart } from "./building.js";
import { plates, cardBox, goRoom, nameOfPerson, goPerson, lessonsNow, setupNames } from "./names.js";
import { GRAIN, SEATED_BACKS, setupPaint } from "./paint.js";
import { exactTurn, currentView, prewarm, bakeSome } from "./view.js";
import {
  img,
  load,
  loadWorn,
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
import { setupMe } from "./me.js";
import { setupTimeBox } from "./timebox.js";
import { editors, adminOpen, applyCustom, drawEditing, setupAdmin } from "./admin.js";
// GL: the map drawn by WebGL (gl/gl.js), as it is shown to all; ?old in the address: the map's former version, drawn
// on the 2D canvas, and nothing of gl/ loaded (where WebGL does not work, gl/gl.js loads the page anew with ?old; ?gl,
// of the old links, is the map as it is). The lines marked GL and the folder gl/ make the whole of it. (Asked for with
// this module's own stamp, tools/stamp.mjs: gl/ then asks for the map's modules at their addresses. Until it has come,
// the frames are the 2D map's.)
const GL_ON = !new URLSearchParams(location.search).has("old");
let GL = null;
// GL: the former version, opened because WebGL did not work here (gl/gl.js): its word, said once
const NO_GL_LEFT = (() => {
  try {
    return !GL_ON && sessionStorage.getItem("office-v2-nogl") === "1" // (nogl.js's NO_GL: that module only when it is there)
      ? import(`./gl/nogl.js${new URL(import.meta.url).search}`).then(m => (m.noGlLeft(), m))
      : null;
  } catch {
    return null;
  }
})();
if (GL_ON)
  import(`./gl/gl.js${new URL(import.meta.url).search}`).then(
    m => (GL = m),
    e => console.error("[gl]", e),
  );
// what the modules beside app.js read of it, and change (state.js)
share({
  BACK_H: () => BACK_H,
  bakeLeft: [() => bakeLeft, v => (bakeLeft = v)],
  bakeMore: [() => bakeMore, v => (bakeMore = v)],
  base: [() => base, v => (base = v)],
  budget: [() => budget, v => (budget = v)],
  buildFloor: () => buildFloor,
  cam: () => cam,
  camera: () => camera,
  camWas: [() => camWas, v => (camWas = v)],
  cardBox: () => cardBox,
  clampCam: () => clampCam,
  clampZ: () => clampZ,
  ctx: () => (target ? target.ctx : ctx),
  cv: () => (target ? target.cv : cv),
  dpr: () => (target ? target.dpr : dpr),
  editing: [() => editing, v => (editing = v)],
  // (both.js: the frame on the screen kept, the next ones coming in over it)
  fadeFrame: () => () => startFade(GL ? GL.frame(true, true) : cv, null), // GL: WebGL's frame whole
  ellipsePath: () => ellipsePath,
  EXITS: () => EXITS,
  fitView: () => fitView,
  fitX: () => fitX,
  FLIGHT_UPPER: () => FLIGHT_UPPER,
  flightPoint: () => flightPoint,
  FLOORS: () => FLOORS,
  flyers: () => flyers,
  frameNo: [() => frameNo, v => (frameNo = v)],
  grow: () => grow,
  H: () => (target ? target.H : H),
  homeZ: () => homeZ,
  hoverAt: [() => hoverAt, v => (hoverAt = v)],
  // (a phone's sheet open, sheet.js: what it has of the screen's bottom, so that a room's card, the tip, the zoom's
  // middle keep clear of it as they do of the buttons)
  HUD: () => Math.max(HUD, camera.covered),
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
  sky: () => sky,
  solidShape: () => solidShape,
  spriteShape: () => spriteShape,
  stairsOf: () => stairsOf,
  STRETCH: () => STRETCH,
  syncLessons: () => syncLessons,
  target: [() => target, v => (target = v)],
  tip: () => tip,
  turn: () => (LQ ? () => {} : turn), // (the light version is one picture of the floor: not turned)
  view: [() => view, v => (view = v)],
  W: () => (target ? target.W : W),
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
  // (the light version: the floor is a picture of its own under this canvas, which then holds only the names)
  ctx = cv.getContext("2d", { alpha: LQ || GL_ON }), // GL: clear, over WebGL's canvas
  tip = /** @type {HTMLElement} */ (document.querySelector(".tip"));
let W = 0,
  H = 0,
  dpr = 1;
// (building.js, the light version) a canvas drawn into in place of the screen's: { cv, ctx, W, H, dpr }
let target = null;
const sky = "#16233b"; // v1's navy
// cam.x / cam.y: the screen centre in camera space (pixels at zoom 1); a: the turn, aTo: where it is turning to
const cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 };
// (the snow falls on the office, nowhere else, as a thing of the floor: snow.js asks for a point of the shown floor to
// fall on, anywhere in its rooms, and where on the screen a point `up` over the floor is now; zoom: the map's;
// officeMap.js: what each of these is)
/** @type {import("./officeMap.js").OfficeMap} */
const officeMap = {
  // (a point of the shown floor's rooms, [i, j, 0]; the second floor shown: also of the first floor's part seen a
  // storey down through the void, [i, j, 1], where the second floor has no room over it; both floors at once, both.js:
  // of either floor whole, the other one's [i, j, 2])
  spot() {
    if (!world) return null;
    const roomsOf = w => w.L.rooms.filter(r => r.w > 0 && r.d > 0),
      area = list => list.reduce((s, r) => s + r.w * r.d, 0),
      pick = (list, total) => {
        let at = Math.random() * total;
        for (const r of list) {
          at -= r.w * r.d;
          if (at <= 0) return [r.i0 + Math.random() * r.w, r.j0 + Math.random() * r.d];
        }
        return null;
      };
    const rooms = roomsOf(world),
      total = area(rooms);
    const other = worlds.get(3 - world.n);
    if (bothShown() && other) {
      const theirs = roomsOf(other),
        all = total + area(theirs);
      if (Math.random() * all >= total) {
        const p = pick(theirs, all - total);
        return p && [p[0], p[1], /** @type {2} */ (2)];
      }
      const p = pick(rooms, total);
      return p && [p[0], p[1], /** @type {0} */ (0)];
    }
    if (world.n === 2 && worlds.get(1)) {
      const [x0, y0, x1, y1] = LOWER_PART[0].map(v => v * M),
        low = (x1 - x0) * (y1 - y0) * 0.7;
      if (Math.random() * (total + low) < low)
        for (let k = 0; k < 6; k++) {
          const i = x0 + Math.random() * (x1 - x0),
            j = y0 + Math.random() * (y1 - y0),
            u = STRETCH(i) + UNDER[0] * M,
            v = j + UNDER[1] * M;
          if (!rooms.some(r => u > r.i0 && u < r.i0 + r.w && v > r.j0 && v < r.j0 + r.d))
            return [i, j, /** @type {1} */ (1)];
        }
    }
    const p = pick(rooms, total);
    return p && [p[0], p[1], /** @type {0} */ (0)];
  },
  at(i, j, up = 0, where = 0) {
    const other = worlds.get(3 - world.n),
      lift = where === 2 ? bothLift() : null;
    if (where === 2 && other && lift !== null) {
      // (both floors at once: as drawStorey places the other floor whole, round its own centre, a storey and the gap
      // between them lower (the first) or higher (the second))
      const [sx, sy] = shiftOf(other),
        dy = (STOREY * ZPX + lift) * (world.n === 2 ? 1 : -1),
        keep = [CX, CY];
      setCentre(other.centre);
      const [x, y] = px(i, j, 0);
      setCentre(keep);
      return [W / 2 + (x + sx - cam.x) * cam.z, H / 2 + (y + sy + dy - up - cam.y) * cam.z];
    }
    if (where === 1 && world.n === 2 && worlds.get(1)) {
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
  // (viewers.js) the point of the shown floor under a point of the screen
  under(sx, sy) {
    if (!world || !view) return null;
    const [i, j] = unproject(cam.x + (sx - W / 2) / cam.z, cam.y + (sy - H / 2) / cam.z);
    return [i, j];
  },
  get floor() {
    return world ? world.n : 0;
  },
  get zoom() {
    return cam.z;
  },
  get both() {
    return bothShown();
  },
  // (the links to a place and the panel of the lessons, place.js) the map is up; the day's lessons in the rooms of the
  // map at the moment shown (null: no schedule yet); the camera to a room or to a person (their name as it was
  // written: false if there is none such)
  ready: () => !!(world && view),
  lessons: () => lessonsNow(),
  goRoom: name => goRoom(name),
  goPerson: name => goPerson(name),
};
setOfficeMap(officeMap);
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

// ---------- the map's state the modules change (state.js), kept here ----------
// (pictures.js) A few new copies per frame at most (recoloured pictures, mipmaps), so a zoom or a first frame does not
// stall.
let budget = 0;
// (paint.js) bakeLeft: the milliseconds of painting pictures this frame may still take; the time counted is the
// pictures' own, not the frame's: counted from the frame's start, a slow phone spent it on the rest and baked almost
// nothing, and so painted hundreds of things anew every frame for good. bakeMore: the camera stood still since the last
// frame: more of the frame for the pictures (they cost about what painting the things directly does, and only once),
// not all of it (after a turn hundreds want theirs at once: one long frame)
let bakeLeft = 0;
let bakeMore = false;
let frameNo = 0;
let camWas = "";
let base = [1, 0, 0]; // the camera transform: scale, shift x, shift y (device pixels)
// (building.js) drawing the first floor as seen from the second: its flight between the floors in place of its own,
// the walls round the void standing up to the second floor (views made so are kept apart)
let lowerMode = false;
// (names.js)
let plateHover = null; // the room whose plate is under the pointer (its card opens)
// (admin.js) pendingCustom: the admin panel's change, the floor made anew with it at the next frame; editing: a drag in
// the editor is on
let pendingCustom = null;
let editing = false;
// (lessons.js) the rooms' schedule; the moment chosen with the time button (null: now)
let schedule = null;
let pickedAt = null;
// (projection.js) the map turned round the shown floor's centre
const setTurn = a => turnTo(a, world.centre);

// ---------- the modules' own start, in the order the page always made it ----------
setupPictures(); // v1's pictures loaded, the furniture drawn in code: pictures.js
setupPaint(); // drawing: paint.js
setupBuilding(); // the two floors as one building, a frame drawn: building.js
setupNames(); // the rooms' plates and cards, the people's names, the beacon: names.js
// (the walls and the plain furniture: walls.js; the shapes for a turn of the camera: view.js; the card of the first
// moments: boot.js)

// ---------- camera: camera.js ----------
const LESS_MOTION = matchMedia("(prefers-reduced-motion: reduce)");
const camera = createCamera(
  cam,
  {
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    // (both floors at once, both.js: the camera fits the two and keeps to them)
    get view() {
      const both = view && bothBox();
      return both ? { bb: both, whole: true } : view;
    },
  },
  {
    HUD,
    Z_MAX,
    px,
    unproject,
    setTurn,
    // (the edge gives under the hand and the glide is longer, camera.js; not for one who asked for less motion)
    rubber: FEATURES.rubberEdge,
    calm: () => LESS_MOTION.matches,
  },
);
const { clampZ, homeZ, clampCam, fitView, zoomAt, turn, keys } = camera;

// ---------- loop, input ----------
let last = performance.now(),
  hoverAt = null,
  hoverClock = 0;
function frame(now) {
  requestAnimationFrame(frame);
  watchPace(now, now - last);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  camera.move(dt);
  if (pendingCustom) applyCustom();
  for (const w of worlds.values()) w.crowd.step(dt);
  flightSteps(dt);
  view = GL ? GL.view() : currentView(); // GL
  camera.settle(dt);
  // GL: WebGL's frame in place of the 2D one
  if (GL) GL.draw(now / 1000);
  else draw(now / 1000);
  // (the next quarters' pictures, ahead: view.js; GL: not)
  if (!GL_ON && !boot && cam.a === cam.aTo && !pendingCustom) bakeSome(2);
  drawEditing();
  fadeOver(GL ? GL.frame() : cv, ctx, sky, now); // a floor changing: floorfade.js (GL: WebGL's frame whole)
  drawLeft(ctx, cam, W, H, dpr); // (or built: the frame of the floor left going, floorbuild.js)
  drawMinimap(); // the small map in the corner: minimap.js
  if (boot) {
    bootStep(now);
    if (!boot) {
      startIntro(); // the card gone: the map comes piece by piece, intro.js
      hudIn(); // … and the buttons after it, one group after another: hudin.js
      // … and, on a first visit on a computer, how the map is handled: hello.js (GL: or, opened as the former version
      // where WebGL did not work, that it is so: gl/nogl.js; the first visit's card then the next time)
      if (NO_GL_LEFT)
        NO_GL_LEFT.then(
          m => m.sayNoGl(),
          () => sayHello(),
        );
      else sayHello();
    }
  }
  // the tooltip follows the person under the pointer, also when they walk
  if (hoverAt && now - hoverClock > 120) {
    hoverClock = now;
    hover(hoverAt[0], hoverAt[1]);
  }
}
// A slow device (features.js): once the map stands, the frames' lengths are looked at in runs of 60; two runs one
// after another with the middle one over 30 ms (under about 33 frames a second), and the page is loaded anew as the
// light version. Not while the page is hidden, the camera turns or the admin panel is open.
let pace = [],
  slowRuns = 0,
  paceFrom = 0;
function watchPace(now, gap) {
  if (LQ || !lightByItself || boot) return; // (GL: as well, WebGL drawing the light version then)
  if (!paceFrom) paceFrom = now + 3500; // (after the first moments)
  if (document.hidden || gap > 250) pace = [];
  // (nor with both floors at once, both.js: two floors drawn are not the map's usual pace)
  if (now < paceFrom || document.hidden || gap > 250 || adminOpen() || cam.a !== cam.aTo || bothShown()) return;
  pace.push(gap);
  if (pace.length < 60) return;
  const mid = pace.sort((a, b) => a - b)[30];
  pace = [];
  slowRuns = mid > 30 ? slowRuns + 1 : 0;
  if (slowRuns >= 2) goLight();
}
function resize() {
  const fitted = view && Math.abs(cam.z / homeZ() - 1) < 0.02;
  dpr = Math.min(LQ ? 1.5 : 2, devicePixelRatio || 1);
  W = innerWidth;
  H = innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  if (fitted) fitView(true);
}
addEventListener("resize", resize);

// Points of the first floor (over its part under the second), where they are on the screen now: on the first floor
// shown, or seen a storey down under the second. The change of floors keeps them in place (floorfade.js).
function floorOneMarks() {
  if (!world || !worlds.get(1)) return null;
  setTurn(cam.a);
  const [x0, y0, x1, y1] = LOWER_PART[0],
    out = [];
  // (a grid over the part: under the second floor it is stretched a little east-west, so no two points say it all)
  for (const u of [0.1, 0.5, 0.9])
    for (const v of [0.1, 0.5, 0.9])
      out.push(officeMap.at((x0 + (x1 - x0) * u) * M, (y0 + (y1 - y0) * v) * M, 0, world.n === 2 ? 1 : 0));
  return out;
}

function setFloor(n) {
  endBoth(); // (both floors at once: one again, both.js)
  // (the frame of the floor left, for the change to the other, and where the first floor is in it: floorfade.js)
  const changing = world && world.n !== n,
    built = changing && building() && keepFrame(GL ? GL.frame(true) : cv), // a floor built, not faded into: floorbuild.js (GL: WebGL's frame whole)
    marksWere = changing ? floorOneMarks() : null;
  if (changing && !built) startFade(GL ? GL.frame(true, true) : cv, marksWere); // GL: WebGL's frame whole
  // an open admin panel goes over to the other floor's
  const wasOpen = world && adminOpen();
  if (wasOpen) editors[world.n].toggle(false);
  pendingCustom = null;
  world = worldOf(n);
  loadWorn(world.robots);
  view = null;
  cam.a = cam.aTo = Math.round(cam.aTo / (Math.PI / 2)) * (Math.PI / 2);
  view = GL ? GL.view() : currentView(); // GL
  fitView(true);
  if (built) beginBuild(cam, camera, { W, H, from: marksWere, to: floorOneMarks(), up: n === 2, stand: inPart });
  else if (changing) aimFade(floorOneMarks(), dpr);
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

// ---------- the hand and the panels ----------
setupInput(); // the buttons, the keys, the pointer (drag, pinch, wheel) and the hover tip: input.js
setupAdmin(); // the admin panel: admin.js
setupMinimap(); // the small map in the corner: minimap.js
setupSearch(); // Ctrl+K: a room or a person found, the camera taken there: search.js
// (the light version is not turned: no buttons for it)
function lightHud() {
  const group = /** @type {HTMLElement} */ (document.querySelector("[data-act=left]").closest(".group"));
  group.style.display = "none";
}
if (LQ) lightHud();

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

// ---------- the start ----------
resize();
for (const n of [1, 2]) worldOf(n);
setupMe(); // the visitor's own person, if they have made one: me.js
let start = 1;
try {
  start = localStorage.getItem("office-v2-floor") === "2" ? 2 : 1;
} catch (e) {
  /* ignore */
}
setFloor(start);
// (?stress: 40 seconds of life before anybody looks, so that the copies have gone their ways: features.js)
for (let k = CROWD > 1 ? 400 : 0; k > 0; k--) {
  for (const w of worlds.values()) w.crowd.step(0.1);
  flightSteps(0.1);
}
requestAnimationFrame(frame);
// (the other floor's things ahead of need too; not on a phone: some 3 MB for a floor it may never show)
if (!matchMedia("(pointer: coarse)").matches) setTimeout(() => loadWorn(worldOf(3 - start).robots), 6000);
watchSchedule(); // the teachers' names and the schedule kept fresh: teachers.js
if (!GL_ON) setTimeout(prewarm, 4000); // GL: not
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
    marks: floorOneMarks,
    intro: () => startIntro(true),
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
