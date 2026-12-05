// @ts-nocheck  (not typed yet: 71 places the type checker cannot follow. To take it on: remove this line, npm run types)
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
import { floorLayout, floorLayout2, defaultItems, defaultItems2, customObject, S } from "../house-floor.js";
import { PIECES } from "../house-pieces.js";
import { celestialPieces } from "./celestial.js";
import { drawVase, vaseBox } from "./vase.js";
import { makeSofa, sofaShape } from "./sofa.js";
import { makeBooths, coatRack } from "./booths.js";
import { makeStairs, meshShape } from "./stairs.js";
import * as Reception from "./reception.js";
import { makePod, makeBin, makeScreen } from "./pod.js";
import { createEditor } from "../house-editor.js";
import { makeTechSupport } from "./techsupport.js";
import { createCrowd } from "./crowd.js";
import { createLogs } from "./logs.js";
import { makeLecture } from "./lecture.js";
import { makeStudio } from "./studio.js";
import { makeLibrary } from "./library.js";
import { makeHopper } from "./hopper.js";
import { makeKnuth } from "./knuth.js";
import { makeShockley } from "./shockley.js";
import { makeTuring } from "./turing.js";
import { makeProxima } from "./proxima.js";
import { makeDarthVader } from "./darthvader.js";
import { makeKitchen } from "./kitchen.js";
import { makeShannon } from "./shannon.js";
import { makeBay } from "./bay.js";
import { makeSirius } from "./sirius.js";
import { FONT, pane } from "./glass.js";
import { makeEntrance } from "./entrance.js";
import { makeCeoDesk } from "./ceo.js";
import { makeWindows, WINDOWS1, WINDOWS2 } from "./windows.js";
import { macbook } from "./laptop.js";
import { makeWorkspace2 } from "./workspace2.js";
import { makeWorkspace2East } from "./workspace2e.js";
import { makeWorkspace2West } from "./workspace2w.js";
import { makeHack } from "./hack.js";
import { makeFence } from "./fence.js";
import { makeChair, makeNestChair, makeCantileverChair, makeShellChair, makeAFrameChair } from "./chair.js";
import { makeCooler, makeBin as makeCupBin, makeCupHolder } from "./cooler.js";
import { loadSchedule, liveLessons, hhmm, dayOf, minutesOf, weekdayOf, onDay } from "../schedule-data.js";
import { BACKEND } from "../config.js";
import {
  PX,
  ZPX,
  ROBOT_H,
  VC,
  VS,
  CX,
  CY,
  stretch,
  setTurn as turnTo,
  setCentre,
  setStretch,
  px,
  depth,
  unproject,
} from "./projection.js";
import { fpOf, orderShapes, order } from "./order.js";
import { createFlights } from "./flights.js";
import { setOfficeMap } from "./officeMap.js";
import { createCamera } from "./camera.js";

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

const cv = document.getElementById("map"),
  ctx = cv.getContext("2d", { alpha: false }),
  tip = document.querySelector(".tip");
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
const shades = new Map();
const shade = (hex, k) => {
  const key = hex + k;
  let v = shades.get(key);
  if (v) return v;
  const n = parseInt(hex.slice(1, 7), 16),
    f = x => Math.max(0, Math.min(255, Math.round(x * k)));
  v = `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
  shades.set(key, v);
  return v;
};
const SKIP_ON_WALL = new Set(["window", "pictures", "noticeboard", "photo-wall", "wall-screen", "qa-cards"]);

// ---------- pictures: v1's furniture models and robots ----------
const DIR = new URL("../piecesV2/", import.meta.url).href;
const img = {},
  asked = new Set(),
  cache = new Map();
let fresh = 0; // pictures that arrived since the shapes were last made
let imgAsked = 0,
  imgDone = 0; // pictures asked for, and those that came (or failed): the first moments' card
function load(name) {
  const meta = PIECES[name];
  if (!meta || asked.has(name)) return;
  asked.add(name);
  for (const [key, file] of [
    [name, meta.file],
    [`${name}.scarf`, meta.scarf],
  ]) {
    if (!file) continue;
    const im = new Image();
    im.decoding = "async";
    imgAsked++;
    im.onload = () => {
      img[key] = im;
      fresh++;
      imgDone++;
    };
    im.onerror = () => {
      imgDone++;
    };
    im.src = DIR + file;
  }
}
// A person's own avatar, by the name shown for them (a teacher's from the schedule, one of the staff's): drawn in code
// (celestial.js) in v1's pictures' style and poses, its pictures made here, not loaded. Celestial Bot: white and gold,
// a halo floating over the head (drawn apart from the body, drawRobot), small angel wings.
const AVATARS = new Map([["rafayel zakharyan", "celestial"]]);
const avatarOf = rb => {
  const who = nameOfPerson(rb);
  return (who && AVATARS.get(nameKey(who))) || null;
};
// how high over a person's feet the names and bubbles over the head stand (over an avatar's halo)
const overHead = rb => ROBOT_H * (avatarOf(rb) ? 1.02 : 0.92);
{
  const { pieces, pictures } = celestialPieces();
  Object.assign(PIECES, pieces);
  for (const [k, c] of Object.entries(pictures)) {
    img[k] = c;
    asked.add(k);
  }
}
// A few new copies per frame at most (recoloured pictures, mipmaps), so a zoom or a first frame does not stall.
let budget = 0;
// a picture recoloured once (a CSS filter, as v1's house style does) or with the scarf in the room's colour
function picture(name, filter, scarf) {
  const im = img[name];
  if (!im) {
    load(name);
    return null;
  }
  if (!filter && !scarf) return im;
  const key = `${name}|${filter || ""}|${scarf || ""}`;
  const done = cache.get(key);
  if (done) return done;
  const meta = PIECES[name],
    sc = scarf && meta.scarf && img[`${name}.scarf`];
  if ((scarf && meta.scarf && !sc) || budget <= 0) return im; // the scarf layer is still loading / later
  budget--;
  const c = document.createElement("canvas");
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext("2d");
  if (filter) g.filter = filter;
  g.drawImage(im, 0, 0);
  g.filter = "none";
  if (sc) {
    const t = document.createElement("canvas");
    t.width = im.width;
    t.height = im.height;
    const tg = t.getContext("2d");
    tg.drawImage(sc, 0, 0);
    tg.globalCompositeOperation = "multiply";
    tg.fillStyle = scarf;
    tg.fillRect(0, 0, t.width, t.height);
    tg.globalCompositeOperation = "destination-in";
    tg.drawImage(sc, 0, 0);
    g.drawImage(t, 0, 0);
  }
  cache.set(key, c);
  return c;
}
// the halved copy just bigger than the size on screen: sharper and cheaper than squeezing the full picture each frame
const mips = new WeakMap();
function sized(src, px) {
  let lv = mips.get(src);
  if (!lv) mips.set(src, (lv = [src]));
  let k = 0;
  while (lv[k].width / 2 >= px * 1.2 && lv[k].width > 8) {
    if (!lv[k + 1]) {
      if (budget <= 0) break;
      budget--;
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(lv[k].width / 2));
      c.height = Math.max(1, Math.round(lv[k].height / 2));
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(lv[k], 0, 0, c.width, c.height);
      lv[k + 1] = c;
    }
    k++;
  }
  return lv[k];
}
// the camera's quarter turn (0..3); a picture is mirrored on odd quarters, so it turns with the room
const quarterOf = a => ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;
const quarter = () => quarterOf(cam.aTo);

// The furniture drawn in code (the hall sofa, the booths, the pod, the staircase, Аудитория 7, the vase) is made once
// per floor: the admin panel rebuilds the floor at every step of a drag, and these do not change with it.
const extrasMade = new Map();
// floor 2: the felt screen with a white board and a coat rack against the column by the stairs: the screen along its
// north face (flush with its east side, so it reaches past the column towards the glass), the board looking into
// the hallway; on its west face the first floor's coat rack (booths.js) in wood, its
// arms reaching towards the stairs. The column is as wide as the rack (1.05 m, the booths' depth; it was 1.2 m).
const COLUMN2 = { x0: 18.3, x1: 19.0, y0: 8.1, y1: 9.15 };
// Where the first floor lies under the second: the floors' plans do not share their corners, so the first floor goes
// (x, y metres, in the second floor's plan) so that the south-west corner of Ada Lovelace (x 5.1, y 19.6 m on the first
// floor) stands under the south-east corner of Shockley (x 4.45, y 18.09 m on the second), as the user joined them (Ada
// Lovelace's west wall under Shockley's east wall, its north end under the meeting rooms).
const UNDER = [4.45 - 5.1, 18.09 - 19.6];
// The flight between the floors (stairs.js), as the user put it: in the second floor's opening (the plan's, x 16.85..17.86
// m), against Ada Lovelace's east wall, going down to the south, 14 steps as on the first floor's flight up (17 cm by
// 29 cm) for a storey of 2.4 m (STOREY). Its top is where the first floor's own flight has its top (y 12.25 m there),
// south of Ada Lovelace's doorway at the north end of that wall (y 10.1..11.3 m there), which stays free; from the bay's
// south edge (y 10.3 m) to the top the opening is a landing, a glass railing on its open sides (as along the bay). The
// second floor draws its top (down to 0.72 m under its floor); seen from the second floor, the first floor's part
// draws all of it (flightUp, in that floor's plan: UNDER back) in among its people, in place of its own flight up and
// the counter under it, which stay on the first floor seen by itself.
const FLIGHT = { x0: 16.85, x1: 17.86, top: 12.25 + UNDER[1], run: (14 * 5.3) / 18, rise: 2.4, steps: 14 };
const LANDING = { x0: 16.85, x1: 17.86, y0: 10.3, y1: FLIGHT.top, sirius: 11.1 };
// the flight as the first floor's own (stairs.js makeStairs): the stringer against the wall, the glass and the handrail on
// its open side, the sloped underside, the column at its top, the marble counter with the old computers under its high
// end; on the second floor (z a storey down) only its top part, the rest drawn with the first floor's part
const flightOf = (x0, x1, top) => {
  const s = makeStairs(
    {
      wall: x0 * M,
      top: top * M,
      run: FLIGHT.run,
      width: x1 - x0,
      rise: FLIGHT.rise,
      steps: FLIGHT.steps,
      fit: FLIGHT.run / 5.3,
      section: FLIGHT.rise + 1.2,
    },
    M,
  );
  // (the counter is under the flight: rel)
  const key = {};
  s.pieces.forEach((p, k) => {
    if (k < s.flight) p.flight = key;
    else if (!p.column) p.under = key;
  });
  return s;
};
function stairsDown() {
  const l = LANDING,
    T = v => v * M,
    down = T(FLIGHT.rise),
    rail = {
      t: 0.02,
      z1: 1.03,
      tint: "#b9bcc2",
      alpha: 0.3,
      bands: [{ z0: 0.05, z1: 0.98, c: [185, 188, 194], a: 0.55, grain: true }],
      bottom: 0.05,
      topRail: 0.05,
      topFrom: 0.5,
      topW: 0.015,
    };
  // (the second floor draws only what of the flight stands over its floor, the glass and the handrail at the top: the
  // rest is drawn with the first floor's part, in among what is down there; drawn again up here it lay over that)
  const f = flightOf(FLIGHT.x0, FLIGHT.x1, FLIGHT.top),
    s = { pieces: [], blockers: f.blockers };
  const above = pts => {
    // the polygon cut to z >= 0 (a storey down: the second floor's floor)
    const out = [];
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k],
        q = pts[(k + 1) % pts.length];
      if (p[2] >= 0) out.push(p);
      if (p[2] >= 0 !== q[2] >= 0) {
        const t = p[2] / (p[2] - q[2]);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0]);
      }
    }
    return out;
  };
  for (const p of f.pieces.slice(0, f.flight)) {
    const faces = [];
    for (const fc of p.faces) {
      const pts = above(fc.pts.map(([x, y, z]) => [x, y, z - down]));
      if (pts.length >= 3) faces.push({ ...fc, pts });
    }
    if (!faces.length) continue;
    s.pieces.push({ ...p, faces, fp: [p.fp[0], p.fp[1], p.fp[2], p.fp[3], 0, Math.max(0.01, p.fp[5] - down)] });
  }
  // (the landing's west side south of Sirius only where the landing reaches past it)
  if (l.y1 > l.y0 + 0.05) {
    s.pieces.push(pane(M, { ax: 0, c: l.x1 - 0.01, lo: l.y0, hi: l.y1, ...rail })); // the landing's east side
    s.blockers.push({ ci: T(l.x1 - 0.03), cj: T((l.y0 + l.y1) / 2), L: T(0.06), D: T(l.y1 - l.y0) });
  }
  if (l.y1 > l.sirius + 0.05) {
    s.pieces.push(pane(M, { ax: 0, c: l.x0 + 0.01, lo: l.sirius, hi: l.y1, ...rail })); // its west side, south of Sirius
    s.blockers.push({ ci: T(l.x0 + 0.03), cj: T((l.sirius + l.y1) / 2), L: T(0.06), D: T(l.y1 - l.sirius) });
  }
  return s;
}
function flightUp() {
  const f = FLIGHT;
  // (in the first floor's plan: UNDER back, and the spread there (STRETCH) undone, so that drawn it comes to its place)
  const back = x => fitX(x - UNDER[0], 1, 0);
  const s = flightOf(back(f.x0), back(f.x1), f.top - UNDER[1]);
  for (const p of s.pieces) p.lowerOnly = true;
  return s.pieces;
}
function extrasOf(n, L) {
  if (n === 2) {
    let x = extrasMade.get(n);
    if (!x) {
      const c = COLUMN2;
      x = {
        KNUTH: makeKnuth(M),
        SHOCK: makeShockley(M),
        TURING: makeTuring(M),
        PROX: makeProxima(M),
        DV: makeDarthVader(M),
        SHANNON: makeShannon(M),
        BAY: makeBay(M),
        SIRIUS: makeSirius(M),
        WS2: makeWorkspace2(M),
        WS2E: makeWorkspace2East(M),
        WS2W: makeWorkspace2West(M),
        WINDOWS: makeWindows(M, WINDOWS2),
        STAIRS2: stairsDown(),
        SCREEN: makeScreen({ x0: c.x1 - 1.1, x1: c.x1, y0: c.y0 - 0.38, y1: c.y0, board: "n" }, M),
        RACK: coatRack({ base: c.x0 - 0.02, dir: -1, y0: c.y0, y1: c.y1, color: "#b8662f", bags: null, t: 0.03 }, M),
      };
      extrasMade.set(n, x);
    }
    return x;
  }
  if (n !== 1) return {};
  let x = extrasMade.get(n);
  if (!x) {
    const POD = makePod({}, M);
    x = {
      BOOTHS: makeBooths({}, M),
      REC: L.byId.reception ? Reception.reception(L.byId.reception, M) : null,
      ENTRANCE: makeEntrance(M),
      CEO: makeCeoDesk(M),
      WINDOWS: makeWindows(M),
      POD,
      BIN: makeBin(POD.bin, M),
      STAIRS: makeStairs({}, M),
      TECH: makeTechSupport(M),
      LEC: makeLecture(M),
      STUDIO: makeStudio(M),
      LIB: makeLibrary(M),
      HOP: makeHopper(M),
      KIT: makeKitchen(M),
      HACK: makeHack(M),
      SOFA: makeSofa(31.6, 25.0, M, 0.35),
    };
    extrasMade.set(n, x);
  }
  return x;
}
// custom: the admin panel's items, already made into objects (else the saved ones)
function buildFloor(n, custom = null) {
  const f = FLOORS[n],
    L = f.layout();
  if (!custom) custom = savedItems(f).map(i => customObject(i, L));
  const X = extrasOf(n, L);
  if (n === 2)
    for (const o of custom) {
      const c = COLUMN2;
      if (
        o.piece === "box" &&
        o.wallLike &&
        Math.abs(o.ci - ((c.x0 + c.x1) / 2) * M) < 0.2 &&
        Math.abs(o.cj - 8.7 * M) < 0.3 &&
        Math.abs(o.D - 1.2 * M) < 0.05
      ) {
        o.cj = ((c.y0 + c.y1) / 2) * M;
        o.D = (c.y1 - c.y0) * M;
      }
    }
  L.objects = L.objects.concat(custom);
  // every chair black-grey (v1's grey chairs: the plan's own chairs, the Reception's and any painted in the admin
  // panel came in the picture's cream)
  for (const o of L.objects) if (o.piece === "chair") o.filter = CHAIR_GREY;
  // floor 1: the hall's serpentine sofa (sofa.js) stands where the two yellow sofas and the beige armchair were
  // (at 31.6, 25.0: 1 m west of where it stood against the Reception's benches, so the hall west of it stays free to walk)
  if (n === 1)
    L.objects = L.objects.filter(
      o => !((o.piece === "sofa" || o.piece === "armchair") && o.ci > 31 && o.ci < 34.6 && o.cj > 19.5 && o.cj < 29.5),
    );
  // floor 1: the upholstered booths and the coat rack (booths.js) stand where the green alcoves (low walls, armchairs)
  // and the coffee table were, along the Lecture hall's north wall
  const BOOTHS = X.BOOTHS || null;
  // floor 1: a glass partition running into the low wooden partition along the Work Space (fence.js) stops at its
  // face (under the walnut top's overhang): its end stood inside the partition, the two had no order, and the glass came
  // out over the partition's hall side
  if (n === 1) {
    const fences = L.objects.filter(o => o.piece === "box" && o.top === "#e08a3c" && !o.legs && o.L > o.D * 4);
    for (const g of L.objects.filter(o => o.alpha && o.D > o.L))
      for (const f of fences) {
        const fy0 = f.cj - f.D / 2 - 0.03 * M,
          fy1 = f.cj + f.D / 2 + 0.03 * M,
          gy0 = g.cj - g.D / 2,
          gy1 = g.cj + g.D / 2;
        if (g.ci < f.ci - f.L / 2 || g.ci > f.ci + f.L / 2) continue;
        if (gy1 > fy0 && gy1 <= fy1 + 0.01 && gy0 < fy0) {
          g.D = fy0 - gy0;
          g.cj = gy0 + g.D / 2;
        } else if (gy0 < fy1 && gy0 >= fy0 - 0.01 && gy1 > fy1) {
          g.D = gy1 - fy1;
          g.cj = fy1 + g.D / 2;
        }
      }
  }
  // floor 2: the Work Space's water cooler behind the wall column, the long table along the north wall a little
  // shorter for it (its laptops keep their places) (workspace2.js)
  if (X.WS2) {
    const S2 = X.WS2,
      tb = S2.table;
    for (const o of L.objects) {
      // (the plan's cooler picture goes: the cooler is drawn in code behind the column, workspace2.js)
      if (/cooler/.test(o.piece || "") && o.ci < 6.4 * M && o.cj < 0.8 * M) o.gone = true;
      if (
        o.piece === "box" &&
        o.legs &&
        Math.abs(o.ci - tb.at[0] * M) < 0.05 * M &&
        Math.abs(o.cj - tb.at[1] * M) < 0.05 * M
      ) {
        const x1 = o.ci + o.L / 2,
          x0 = tb.from * M;
        o.ci = (x0 + x1) / 2;
        o.L = x1 - x0;
      }
    }
    L.objects = L.objects.filter(o => !o.gone);
  }
  // floor 1: Аудитория 7 dressed as in its photos (reception.js)
  const REC = X.REC || null;
  if (REC) {
    Reception.restyle(L.objects);
    // (the benches and tables placed against the east wall reach into it: they stand at the cladding's face instead,
    // so no part of them is behind the cladding while the rest is in front)
    const face = REC.cladding[0] - 0.01;
    for (const o of L.objects)
      if (o.room === "reception" && !o.wallLike && !o.alpha && !o.noDraw && o.ci + o.L / 2 > face && o.ci < face)
        o.ci = face - o.L / 2;
    // (and against the south wall's cladding at the room's end)
    const end = REC.endCladding[1] - 0.01;
    for (const o of L.objects)
      if (o.room === "reception" && !o.wallLike && !o.alpha && !o.noDraw && o.cj + o.D / 2 > end && o.cj < end)
        o.cj = end - o.D / 2;
  }
  // floor 1: the felt pod with white boards and the recycling bin (pod.js), where a grey cabinet and two boards stood
  // by the water cooler
  // (the pod wraps the column there; the bin stands against the column's open east side)
  const POD = X.POD || null,
    BIN = X.BIN || null;
  if (POD)
    L.objects = L.objects.filter(
      o =>
        !(
          (o.piece === "whiteboard" || (o.piece === "box" && o.wallLike)) &&
          o.ci > 29 &&
          o.ci < 33.4 &&
          o.cj > 13 &&
          o.cj < 16.6
        ),
    );
  // floor 1: the staircase with the reception counter under it (stairs.js) along the Lecture hall's east wall, where
  // the stairwell was marked by a table in low walls
  const STAIRS = X.STAIRS || null;
  if (X.TECH) {
    const [a, b, c, d] = X.TECH.area;
    L.objects = L.objects.filter(
      o => !(!o.wallLike && !o.alpha && !o.noDraw && o.ci > a && o.ci < c && o.cj > b && o.cj < d),
    );
  }
  if (STAIRS)
    L.objects = L.objects.filter(
      o => !(o.piece === "box" && (o.wallLike || o.legs) && o.ci > 26.5 && o.ci < 29.8 && o.cj > 19 && o.cj < 23.2),
    );
  if (BOOTHS) {
    const [a, b, c, d] = BOOTHS.area;
    L.objects = L.objects.filter(
      o =>
        !(
          (o.piece === "armchair" || o.piece === "coffee-table" || (o.piece === "box" && o.wallLike)) &&
          o.ci > a &&
          o.ci < c + 1 &&
          o.cj > b &&
          o.cj < d
        ),
    );
  }
  // floor 1: Аудитория Ada Lovelace as in its photos (lecture.js): its own rows on a raked floor, the board, the walls'
  // linings; the room's people sit on its chairs (spread over the rows) and its teacher stands at the board
  const LEC = X.LEC || null;
  if (LEC) {
    const [a, b, c, d] = LEC.area;
    L.objects = L.objects.filter(
      o => !(!o.wallLike && !o.alpha && !o.noDraw && o.ci > a && o.ci < c && o.cj > b && o.cj < d),
    );
    for (const ch of LEC.chairs)
      L.objects.push({ piece: "chair", room: "lecture", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of LEC.blockers) L.objects.push({ piece: "lecture", room: "lecture", ...bl, noDraw: true });
    const order = LEC.desks.map((p, k) => k).sort((p, q) => ((p * 7919) % 101) - ((q * 7919) % 101)),
      used = new Set();
    let k = 0;
    for (const s of L.seats) {
      if (s.room !== "lecture") continue;
      if (s.teacher) {
        Object.assign(s, { i: LEC.front.i, j: LEC.front.j, standing: true, flip: false, back: false });
        continue;
      }
      const p = LEC.desks[order[k++ % order.length]];
      used.add(p);
      Object.assign(s, { i: p.i, j: p.j, standing: false, flip: true, back: false });
    }
    L.spots = L.spots
      .filter(sp => sp.room !== "lecture")
      .concat(
        LEC.desks.filter(p => !used.has(p)).map(p => ({ kind: "desk", room: "lecture", ...p })),
        [{ kind: "desk", room: "lecture", ...LEC.teacherSeat }],
        LEC.stands.map(p => ({ room: "lecture", ...p })),
      );
  }
  // floor 1: Аудитория Vardan Grigoryan as in its photos (studio.js): the graffiti wall, the foam and the padded
  // walls, the two desks, the gaming chair; its people sit at the desk (the gaming chair, the mesh chair) or stand
  const STU = X.STUDIO || null;
  if (STU) {
    const [a, b, c, d] = STU.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of STU.chairs)
      L.objects.push({ piece: "chair", room: "studio", seat: true, filter: CHAIR_GREY, ...ch });
    L.objects.push({ piece: "chair", room: "studio", seat: true, code: true, ...STU.gamingChair });
    for (const bl of STU.blockers) L.objects.push({ piece: "studio", room: "studio", ...bl, noDraw: true });
    L.seats = L.seats.filter(p => !inside(p.i, p.j));
    L.spots = L.spots
      .filter(sp => !inside(sp.i, sp.j))
      .concat(
        STU.desks.map(p => ({ kind: "desk", room: "studio", ...p })),
        STU.stands.map(p => ({ room: "studio", ...p })),
      );
  }
  // floor 1: Аудитория David Blackwell as in its photos (library.js): the brick walls, the whiteboard, the window's
  // blinds, the training tables and their chairs where the plan's stood (its seats stay), the teacher's table
  const LIB = X.LIB || null;
  if (LIB) {
    const [a, b, c, d] = LIB.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of LIB.chairs)
      L.objects.push({ piece: "chair", room: "library", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of LIB.blockers) L.objects.push({ piece: "library", room: "library", ...bl, noDraw: true });
    L.spots.push({ kind: "desk", room: "library", ...LIB.teacherSeat });
  }
  // floor 1: Аудитория Grace Hopper as in its photos (hopper.js): the glass front and the TV on its stand, the cream
  // wall with the whiteboard, the concrete wall with the yellow column, the whiteboard wall, the cherry tables on black
  // frames and their chairs where the plan's stood (its seats stay)
  const HOP = X.HOP || null;
  if (HOP) {
    const [a, b, c, d] = HOP.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    // (the glass partition that stood in the hall along the outside of its south wall is gone, from saved furniture too)
    L.objects = L.objects.filter(
      o =>
        !(
          o.piece === "box" &&
          o.alpha &&
          !o.passable &&
          o.ci > a &&
          o.ci < c &&
          o.cj > d &&
          o.cj < d + 0.6 * M &&
          o.L > 2 * M
        ),
    );
    for (const ch of HOP.chairs)
      L.objects.push({ piece: "chair", room: "meeting", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of HOP.blockers) L.objects.push({ piece: "hopper", room: "meeting", ...bl, noDraw: true });
  }
  // floor 2: Аудитория Donald Knuth as in its photos (knuth.js): the portrait painted on the west wall, the blinds,
  // the column and the recess by it, the whiteboard wall, the glass with its frosted bands, the training tables and
  // the nesting chairs where the plan's stood (its seats stay)
  const KN = X.KNUTH || null;
  if (KN) {
    const [a, b, c, d] = KN.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of KN.chairs) L.objects.push({ piece: "chair", room: "c3", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of KN.blockers) L.objects.push({ piece: "knuth", room: "c3", ...bl, noDraw: true });
    // the plan's glass on the south line is drawn by knuth.js (the items still keep people out, the door lets them in)
    const [g0, g1, gy] = KN.glassLine;
    for (const o of L.objects)
      if (o.piece === "box" && o.alpha && Math.abs(o.cj - gy) < 0.15 * M && o.ci > g0 && o.ci < g1) o.noDraw = true;
  }
  // floor 2: Аудитория Claude Shannon as in its photos (shannon.js), the open end of the hallway south of it with it:
  // his portrait painted on the east wall, the blinds, the column and the recess by it, the whiteboard of four panels,
  // the glass with "SHANNON" on it in line with the wall to Donald Knuth, the desks and the nesting chairs where the
  // plan's stood (its seats stay), the teacher's table moved to the south-east corner (the teacher's seat goes with it)
  const CS = X.SHANNON || null;
  if (CS) {
    const inside = (i, j) => CS.rects.some(([a, b, c, d]) => i > a && i < c && j > b && j < d),
      ym = CS.rects[1][1];
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of CS.chairs)
      L.objects.push({ piece: "chair", room: ch.cj < ym ? "c2" : "hall2-ee", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of CS.blockers)
      L.objects.push({ piece: "shannon", room: bl.cj < ym ? "c2" : "hall2-ee", ...bl, noDraw: true });
    // the plan's glass and door on the west line are drawn by shannon.js (they still keep people out, the door lets them in)
    const [gx, g0, g1] = CS.glassLine;
    for (const o of L.objects)
      if (o.piece === "box" && o.alpha && Math.abs(o.ci - gx) < 0.15 * M && o.cj > g0 && o.cj < g1) o.noDraw = true;
    for (const s of L.seats) if (s.teacher && inside(s.i, s.j)) Object.assign(s, CS.teacherSeat);
    for (const s of L.spots) if (s.teacher && inside(s.i, s.j)) Object.assign(s, CS.teacherSeat);
  }
  // floor 2: the east hallway's bay along the void as in its photos (bay.js): the pine tables and their A-frame chairs
  // (two a side, not the plan's three), the bookshelf by Shannon's door, the glass railing; the people sitting there
  // move to its places (those left over stand), the places left free to sit at
  // floor 2: the flight down (stairsDown): the plan's steps give way to it, the opening's floor is not drawn (the void)
  if (X.STAIRS2) {
    L.objects = L.objects.filter(o => !(o.room === "hall2-st" && o.piece === "box"));
    // the plan's opening: the landing down to the flight's top, open south of it
    const st = L.byId["hall2-st"];
    if (st) {
      st.j0 = LANDING.y0 * M;
      st.d = (LANDING.y1 - LANDING.y0) * M;
    }
    for (const bl of X.STAIRS2.blockers) L.objects.push({ piece: "stairs2", room: "hall2-st", ...bl, noDraw: true });
  }
  const BAY = X.BAY || null;
  if (BAY) {
    const [a, b, c, d] = BAY.area,
      inside = (i, j) => i > a && i < c && j > b && j < d,
      ys = 8.93 * M;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of BAY.chairs)
      L.objects.push({
        piece: "chair",
        room: ch.cj < ys ? "hall2-e" : "hall2-s",
        seat: true,
        filter: CHAIR_GREY,
        ...ch,
      });
    for (const bl of BAY.blockers)
      L.objects.push({ piece: "bay", room: bl.cj < ys ? "hall2-e" : "hall2-s", ...bl, noDraw: true });
    const free = BAY.places.slice();
    for (const s of L.seats) {
      if (!inside(s.i, s.j) || s.standing) continue;
      const p = free.shift();
      if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back });
      else Object.assign(s, { standing: true });
    }
    L.spots = L.spots
      .filter(sp => !inside(sp.i, sp.j))
      .concat(free.map(p => ({ room: p.j < ys ? "hall2-e" : "hall2-s", ...p })));
  }
  // floor 1: the Kitchen as in its photos (kitchen.js), laid out from its door: the booths along the west wall, the
  // walnut bar under the windows, the fridge and the counter along the east wall, the high white table; the room's
  // people move to its places, the coffee places line the counter
  const KI = X.KIT || null;
  if (KI) {
    const [a, b, c, d] = KI.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of KI.chairs)
      L.objects.push({ piece: "chair", room: "kitchen", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of KI.blockers) L.objects.push({ piece: "kitchen-v2", room: "kitchen", ...bl, noDraw: true });
    const free = KI.places.filter(p => p.kind === "desk");
    for (const s of L.seats) {
      if (!inside(s.i, s.j)) continue;
      const p = free.shift();
      if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
    }
    L.spots = L.spots
      .filter(sp => !inside(sp.i, sp.j))
      .concat(
        free.map(p => ({ room: "kitchen", ...p })),
        KI.places.filter(p => p.kind !== "desk").map(p => ({ room: "kitchen", ...p })),
      );
    const kr = L.byId.kitchen;
    if (kr) kr.wall = (kr.wall || []).filter(w => w.piece !== "window");
  }
  // floor 2: Аудитория Darth Vader as in its photos (darthvader.js): the white board on the west wall, the green east
  // wall, the TV, the long white table and its ten cantilever chairs where the plan's stood (its seats stay), the bean
  // bag, the frosted glass on the south; the column on its east wall green, rising and sinking with that wall
  const DVR = X.DV || null;
  if (DVR) {
    const [a, b, c, d] = DVR.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of DVR.chairs) L.objects.push({ piece: "chair", room: "m2", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of DVR.blockers) L.objects.push({ piece: "darthvader", room: "m2", ...bl, noDraw: true });
    const [cx0, cy0, cy1] = DVR.column;
    for (const o of L.objects)
      if (
        o.wallLike &&
        !o.noDraw &&
        Math.abs(o.ci - o.L / 2 - cx0) < 0.1 * M &&
        Math.abs(o.cj - (cy0 + cy1) / 2) < 0.2 * M
      )
        Object.assign(o, { tint: "#1e4e38", n: [1, 0] });
  }
  // floor 2: Meeting room Sirius as in its photos (sirius.js): the board wall on the west, glass round the rest (the
  // frosted south glass instead of the wall), the long white table and its six black chairs; Darth Vader's column stops
  // at the wall (it stood half a metre out into Sirius); the room's people move to its places (those left over stand)
  const SIR = X.SIRIUS || null;
  if (SIR) {
    const [a, b, c, d] = SIR.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    for (const o of L.objects)
      if (
        o.wallLike &&
        !o.noDraw &&
        o.ci - o.L / 2 < SIR.wallFace &&
        o.ci + o.L / 2 > a + 0.1 * M &&
        o.cj > b &&
        o.cj < d
      ) {
        const x0 = o.ci - o.L / 2;
        Object.assign(o, { ci: (x0 + SIR.wallFace) / 2, L: SIR.wallFace - x0 });
      }
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of SIR.chairs) L.objects.push({ piece: "chair", room: "m3", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of SIR.blockers) L.objects.push({ piece: "sirius", room: "m3", ...bl, noDraw: true });
    const free = SIR.places.slice();
    for (const s of L.seats) {
      if (!inside(s.i, s.j) || s.standing) continue;
      const p = free.shift();
      if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back });
      else Object.assign(s, { standing: true });
    }
    L.spots = L.spots.filter(sp => !inside(sp.i, sp.j)).concat(free.map(p => ({ room: "m3", ...p })));
  }
  // floor 2: Аудитория Proxima as in its photos (proxima.js): the green walls, the column in the middle, the window down
  // into Ada Lovelace, the table by the east wall and its two chairs, the bean bag in the corner; the room's people
  // move to its places (the bean bag is one of them)
  const PX = X.PROX || null;
  if (PX) {
    const [a, b, c, d] = PX.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of PX.chairs) L.objects.push({ piece: "chair", room: "m1", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of PX.blockers) L.objects.push({ piece: "proxima", room: "m1", ...bl, noDraw: true });
    const free = PX.desks.slice();
    for (const s of L.seats) {
      if (!inside(s.i, s.j)) continue;
      const p = free.shift();
      if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
      else Object.assign(s, { standing: true });
    }
    L.spots = L.spots.filter(sp => !inside(sp.i, sp.j)).concat(free.map(p => ({ kind: "desk", room: "m1", ...p })));
  }
  // floor 2: Аудитория Alan Turing as in its photos (turing.js): his portrait and his machine painted on the west wall,
  // the blinds, the smudged whiteboard wall, the training tables and the mesh chairs in their colours where the plan's
  // stood (its seats stay)
  const TU = X.TURING || null;
  if (TU) {
    const [a, b, c, d] = TU.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of TU.chairs) L.objects.push({ piece: "chair", room: "c4", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of TU.blockers) L.objects.push({ piece: "turing", room: "c4", ...bl, noDraw: true });
  }
  // floor 2: Аудитория William Shockley as in its photos (shockley.js): the painting of the three men on the north
  // wall, the tables across the room in two columns (the plan had them along it), the teacher's table at the front;
  // the room's people move to its places (nobody is left out or added), the places left over are free to sit at
  const SH = X.SHOCK || null;
  if (SH) {
    const [a, b, c, d] = SH.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of SH.chairs) L.objects.push({ piece: "chair", room: "c5", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of SH.blockers) L.objects.push({ piece: "shockley", room: "c5", ...bl, noDraw: true });
    const free = SH.desks.slice();
    let teacherTaken = false;
    for (const s of L.seats) {
      if (!inside(s.i, s.j)) continue;
      if (s.teacher && !teacherTaken) {
        Object.assign(s, { ...SH.teacherSeat, standing: false });
        teacherTaken = true;
        continue;
      }
      const p = free.splice(((free.length * 0.618 * (s.i + s.j)) % free.length) | 0, 1)[0];
      if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
    }
    L.spots = L.spots
      .filter(sp => !inside(sp.i, sp.j))
      .concat(
        free.map(p => ({ kind: "desk", room: "c5", ...p })),
        teacherTaken ? [] : [{ kind: "desk", room: "c5", ...SH.teacherSeat }],
      );
  }
  // floor 1: the "Hack the limits" corner of the passage north of Ada Lovelace (hack.js): the shelf by the Staff Only
  // door, the long desk along the wall with its chairs, the mural over it
  const HACK = X.HACK || null;
  if (HACK) {
    const [a, b, c, d] = HACK.area,
      inside = (i, j) => i > a && i < c && j > b && j < d;
    L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
    for (const ch of HACK.chairs)
      L.objects.push({ piece: "chair", room: "general-ln", seat: true, filter: CHAIR_GREY, ...ch });
    for (const bl of HACK.blockers) L.objects.push({ piece: "hack", room: "general-ln", ...bl, noDraw: true });
    L.spots = L.spots
      .filter(sp => !inside(sp.i, sp.j))
      .concat(HACK.desks.map(p => ({ kind: "desk", room: "general-ln", ...p })));
  }
  // floor 2: the Work Space's east part as in its photos (workspace2e.js): the two rows of work tables with their
  // monitors, the lounge by the windows, the bookshelves and cabinets along the east wall, in place of the plan's
  // tables, the head's desk and the bookshelves there. The plan's chairs stay, and the people on them; the east row
  // stands a little west of the plan's (its chairs and its people with it); whoever sat on a chair that is gone (the
  // head's, the one by the printer, one of the east row's west side: its first place has three monitors) takes a free
  // place at the rows
  // (workspace2w.js: the two west rows the same way - the plan's tables go, their chairs and the people on them stay)
  for (const WE of [X.WS2E, X.WS2W])
    if (WE) {
      const [a, b, c, d] = WE.area.map(v => v * M),
        inside = (i, j) => i > a && i < c && j > b && j < d;
      const goneChair = (i, j) => (WE.noChair || []).some(([x, y]) => Math.hypot(i - x * M, j - y * M) < 0.45 * M);
      L.objects = L.objects.filter(
        o =>
          !(
            inside(o.ci, o.cj) &&
            !o.wallLike &&
            !o.alpha &&
            !o.noDraw &&
            (o.piece !== "chair" || goneChair(o.ci, o.cj))
          ),
      );
      const [f0, f1, f2, f3] = (WE.shift ? WE.shift.from : [0, 0, 0, 0]).map(v => v * M),
        dx = WE.shift ? WE.shift.dx * M : 0,
        inRow = (i, j) => i > f0 && i < f2 && j > f1 && j < f3;
      const freeOnes = () => L.spots.filter(sp => sp.kind === "desk" && inside(sp.i, sp.j) && !goneChair(sp.i, sp.j));
      for (const s of L.seats) {
        if (!inside(s.i, s.j) || !goneChair(s.i, s.j)) continue;
        const free = freeOnes().sort((p, q) => Math.hypot(p.i - s.i, p.j - s.j) - Math.hypot(q.i - s.i, q.j - s.j)),
          p = free[0];
        if (!p) continue;
        Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
        L.spots.splice(L.spots.indexOf(p), 1);
      }
      L.spots = L.spots.filter(sp => !(inside(sp.i, sp.j) && goneChair(sp.i, sp.j)));
      // (a chair that moves along its row, whoever sits there with it)
      for (const mv of WE.moved || []) {
        const at = (i, j) => Math.hypot(i - mv.at[0] * M, j - mv.at[1] * M) < 0.45 * M;
        for (const o of L.objects) if (o.piece === "chair" && at(o.ci, o.cj)) o.cj += mv.dy * M;
        for (const p of [...L.seats, ...L.spots]) if (at(p.i, p.j)) p.j += mv.dy * M;
      }
      for (const o of L.objects) if (o.piece === "chair" && inRow(o.ci, o.cj)) o.ci += dx;
      for (const p of [...L.seats, ...L.spots]) if (inRow(p.i, p.j)) p.i += dx;
      for (const bl of WE.blockers) L.objects.push({ piece: "workspace2e", room: "staff", ...bl, noDraw: true });
      L.spots.push(...(WE.spots || []).map(p => ({ kind: "desk", room: "staff", ...p })));
    }
  // the Staff Only rooms: closed. Nothing inside (no furniture, no places to sit or stand), nobody walks in (the whole
  // room blocks the way), and they are drawn as a grey block as high as the walls with a padlock on it; their names stay
  const locked = L.rooms.filter(r => /staff only/i.test(r.caption || r.plan || "") || /staff only/i.test(r.name || ""));
  if (locked.length) {
    const inLocked = (i, j) => locked.some(r => i > r.i0 && i < r.i0 + r.w && j > r.j0 && j < r.j0 + r.d);
    L.objects = L.objects.filter(o => o.wallLike || o.alpha || !inLocked(o.ci, o.cj));
    L.seats = L.seats.filter(p => !inLocked(p.i, p.j));
    L.spots = L.spots.filter(p => !inLocked(p.i, p.j));
    for (const r of locked)
      L.objects.push({
        piece: "locked",
        room: r.id,
        ci: r.i0 + r.w / 2,
        cj: r.j0 + r.d / 2,
        L: r.w,
        D: r.d,
        noDraw: true,
      });
  }
  // a laptop on the table in front of every chair that has none (the classrooms', the hall's, …), shown while someone
  // sits there (as at the work places); Ada Lovelace's rows carry their own (lecture.js)
  {
    const roomAt = (i, j) => {
      let b = null;
      for (const r of L.rooms)
        if (i >= r.i0 && i <= r.i0 + r.w && j >= r.j0 && j <= r.j0 + r.d && (!b || r.w * r.d < b.w * b.d)) b = r;
      return b ? b.id : "";
    };
    const tables = L.objects.filter(o => o.piece === "box" && o.legs && !o.noDraw && roomAt(o.ci, o.cj) !== "lecture");
    const places = [
      ...L.seats.filter(p => !p.standing && !p.teacher),
      ...L.spots.filter(p => p.kind === "desk" && !p.teacher),
    ].filter(p => p.room !== "lecture");
    for (const p of places) {
      const d = p.flip ? [p.back ? -1 : 1, 0] : [0, p.back ? -1 : 1];
      // the table just in front (a desk for two is only 0.4 m deep)
      let t = null;
      for (const ahead of [0.3, 0.45, 0.6]) {
        const tx = p.i + d[0] * ahead * M,
          ty = p.j + d[1] * ahead * M;
        t = tables.find(o => Math.abs(tx - o.ci) <= o.L / 2 && Math.abs(ty - o.cj) <= o.D / 2);
        if (t) break;
      }
      if (!t) continue;
      // on the table near its edge on the sitter's side, not over the edge of the top
      const e = 0.2 * M,
        x = Math.max(
          t.ci - t.L / 2 + e,
          Math.min(t.ci + t.L / 2 - e, d[0] ? (d[0] > 0 ? t.ci - t.L / 2 + 0.28 * M : t.ci + t.L / 2 - 0.28 * M) : p.i),
        );
      const y = Math.max(
        t.cj - t.D / 2 + e,
        Math.min(t.cj + t.D / 2 - e, d[1] ? (d[1] > 0 ? t.cj - t.D / 2 + 0.28 * M : t.cj + t.D / 2 - 0.28 * M) : p.j),
      );
      const face = d[0] > 0 ? "w" : d[0] < 0 ? "e" : d[1] > 0 ? "n" : "s";
      const list = t.laptops || (t.laptops = []);
      if (!list.some(l => Math.hypot(l.x - x, l.y - y) < 0.35 * M)) list.push({ x, y, face });
    }
  }
  const solids = [],
    flats = [];
  const box = (x0, y0, x1, y1, z0, z1, c, o = {}) => {
    // cut along the long side into pieces of at most 1.2 tiles, so the painter's sort (by the depth of the centre)
    // stays right next to people; the faces where two pieces meet are not drawn
    const alongX = x1 - x0 >= y1 - y0,
      len = alongX ? x1 - x0 : y1 - y0,
      k = Math.max(1, Math.ceil(len / 1.2));
    for (let s = 0; s < k; s++) {
      const a = alongX
        ? [x0 + ((x1 - x0) * s) / k, y0, x0 + ((x1 - x0) * (s + 1)) / k, y1]
        : [x0, y0 + ((y1 - y0) * s) / k, x1, y0 + ((y1 - y0) * (s + 1)) / k];
      // faces: 0 the y0 side, 1 the x1 side, 2 the y1 side, 3 the x0 side
      let cut = 0;
      if (s > 0) cut |= alongX ? 8 : 1;
      if (s < k - 1) cut |= alongX ? 2 : 4;
      // (o.cut: faces of the whole box that another box of the same height goes on from: 1 y0, 2 x1, 4 y1, 8 x0)
      if (o.cut)
        cut |= o.cut & ((a[1] === y0 ? 1 : 0) | (a[2] === x1 ? 2 : 0) | (a[3] === y1 ? 4 : 0) | (a[0] === x0 ? 8 : 0));
      solids.push({ kind: "box", b: [...a, z0, z1], c, ...o, cut });
    }
  };
  const wallRects = [];
  // walls: strips of the wall thickness centred on the room lines, joined where they meet. Every meeting (a corner, a
  // T, a line going on as a wall of another height) is a square of its own, and the walls stop at its sides: the
  // strips along x stopped on the line and those along y ran half a thickness past it, so an outer corner had a notch
  // and at a T one strip cut into the other (they had no order between them). The square rises with the outer walls
  // that meet in it (with either of two, at a corner of the building); where it is as high as a wall going on from
  // it, the faces between them are not drawn (a wall's end never shows: the square is at least as high as any wall
  // meeting in it). A free end (a door's side) stops on the door's line. (wallRects: all of them, for the
  // admin panel's walls and glass below)
  {
    const t = WALL_T / 2,
      eq = (p, q) => Math.abs(p - q) < 0.02;
    const gl = X.HOP && X.HOP.glassLine;
    // (Grace Hopper's south wall is its glass partition, hopper.js; the wall itself is not built, people still keep out;
    // Darth Vader's south side is glass too, darthvader.js: that stretch is cut out of the long wall it is part of)
    // (the bay's south side along the void is a glass railing, bay.js: its wall is not built either)
    const cuts = [
      X.DV && X.DV.glassLine,
      X.PROX && X.PROX.glassLine,
      X.BAY && X.BAY.railLine,
      X.SIRIUS && X.SIRIUS.glassLine,
      X.ENTRANCE && X.ENTRANCE.doorLine,
    ].filter(Boolean);
    // the admin panel's columns standing across a wall (not the north wall's, built below): the wall is not built under
    // them, the column fills its place (the two cut into each other, and the wall's top showed on the column's)
    const cols = L.objects
      .filter(
        o =>
          o.piece === "box" &&
          o.wallLike &&
          !o.noDraw &&
          o.cj - o.D / 2 > 0.05 * M &&
          Math.max(o.L, o.D) < 2.5 * Math.min(o.L, o.D),
      )
      .map(o => [o.ci - o.L / 2, o.cj - o.D / 2, o.ci + o.L / 2, o.cj + o.D / 2]);
    const ws = wallPieces(L)
      .map(w => {
        const h = w.A[1] === w.B[1],
          a = Math.min(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]),
          b = Math.max(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]);
        return { h, at: h ? w.A[1] : w.A[0], a, b, n: w.outside ? w.n : null };
      })
      .filter(w => !(gl && w.h && eq(w.at, gl[2]) && w.a >= gl[0] - 0.2 && w.b <= gl[1] + 0.2));
    const on = (w, x, y) =>
      w.h ? eq(y, w.at) && x > w.a - 0.02 && x < w.b + 0.02 : eq(x, w.at) && y > w.a - 0.02 && y < w.b + 0.02;
    const squares = [];
    for (const w of ws)
      for (const e of [w.a, w.b]) {
        const [x, y] = w.h ? [e, w.at] : [w.at, e];
        if (squares.some(q => eq(q.x, x) && eq(q.y, y))) continue;
        const meet = ws.filter(o => on(o, x, y));
        if (meet.length < 2) continue;
        const ns = [];
        for (const o of meet) if (o.n && !ns.some(m => String(m) === String(o.n))) ns.push(o.n);
        squares.push({ x, y, n: ns[0] || null, n2: ns[1] || null });
      }
    // a wall: from half a thickness before its start to half a thickness past its end, minus the squares on it
    for (const w of ws) {
      // (a free end, a door's side, stops on the door's line)
      // (but an end at a room's corner with no other wall there — the next side begins with a door — goes on to the
      // corner's outer face as at a meeting: it stopped on the room's line, half a thickness short of the corner)
      const meets = e => squares.some(q => on(w, q.x, q.y) && eq(w.h ? q.x : q.y, e));
      const corner = e => {
        const [x, y] = w.h ? [e, w.at] : [w.at, e];
        return L.rooms.some(
          r => r.walls !== false && (eq(x, r.i0) || eq(x, r.i0 + r.w)) && (eq(y, r.j0) || eq(y, r.j0 + r.d)),
        );
      };
      let runs = [[meets(w.a) || corner(w.a) ? w.a - t : w.a, meets(w.b) || corner(w.b) ? w.b + t : w.b, 0, 0]]; // [from, to, cut at from, cut at to]
      const cutOut = (s0, s1, cs, ce) => {
        runs = runs.flatMap(([p, q, c0, c1]) =>
          s1 <= p + 1e-6 || s0 >= q - 1e-6
            ? [[p, q, c0, c1]]
            : [...(s0 > p ? [[p, s0, c0, cs]] : []), ...(s1 < q ? [[s1, q, ce, c1]] : [])],
        );
      };
      for (const q of squares)
        if (on(w, q.x, q.y)) {
          const c = w.h ? q.x : q.y;
          cutOut(c - t, c + t, 1, 1);
        }
      // (a niche through it: the hall's shelf by the Staff Only door stands in the wall and the column behind it)
      const nic = X.HACK && w.h && eq(w.at, X.HACK.niche[2]) ? X.HACK.niche : null;
      if (nic) cutOut(nic[0], nic[1], 0, 0);
      for (const c of cuts) if (w.h && eq(w.at, c[2])) cutOut(c[0], c[1], 0, 0);
      for (const r of cols) {
        if (w.h && r[1] <= w.at - t + 1e-6 && r[3] >= w.at + t - 1e-6) cutOut(r[0], r[2], 0, 0);
        if (!w.h && r[0] <= w.at - t + 1e-6 && r[2] >= w.at + t - 1e-6) cutOut(r[1], r[3], 0, 0);
      }
      for (const [p, q, c0, c1] of runs) {
        // (a stub shorter than the wall is thick, left between a meeting and a door that starts just past it, is not
        // built: it stood as a little pillar)
        if (q - p < (c0 && c1 ? 0.01 : WALL_T * 0.8)) continue;
        const b = w.h ? [p, w.at - t, q, w.at + t] : [w.at - t, p, w.at + t, q];
        const cut = w.h ? (c0 ? 8 : 0) | (c1 ? 2 : 0) : (c0 ? 1 : 0) | (c1 ? 4 : 0);
        box(b[0], b[1], b[2], b[3], 0, WALL_H, "#e9edf3", { wall: true, n: w.n, cut });
        wallRects.push(b);
      }
    }
    // a square's side towards a wall is not drawn while the wall stands as high as the square (joins: [side, its n])
    // A wall between two rooms whose fronts are glass on one line (Darth Vader and Sirius, Proxima and Darth Vader) ends
    // on that line with glass going on to both sides of it: in place of the wall's white square (wider than the glass,
    // it stood out of the glass's line as a pier of its own, the glass's black rail broken at it) the glass's own
    // black post stands there, as thick as the glass and rising with it, the wall's end behind it.
    const fronts = Object.values(X)
      .flatMap(x => (x && x.solids) || [])
      .filter(s => s.kind === "pane" && s.ax === 1 && s.n);
    for (const q of squares) {
      const gl = fronts.filter(g => Math.abs(g.c - q.y) < t),
        left = gl.find(g => Math.abs(g.hi - (q.x - t)) < 0.06),
        right = gl.find(g => Math.abs(g.lo - (q.x + t)) < 0.06);
      const across = ws.filter(w => !w.h && on(w, q.x, q.y));
      if (left && right && across.length) {
        const g0 = Math.min(left.c - left.t / 2, right.c - right.t / 2),
          g1 = Math.max(left.c + left.t / 2, right.c + right.t / 2),
          wn = across[0].n;
        if (across.some(w => w.a < q.y - 0.02) && g0 > q.y - t + 0.005)
          solids.push({
            kind: "box",
            b: [q.x - t, q.y - t, q.x + t, g0, 0, WALL_H],
            c: "#e9edf3",
            cut: 0,
            wall: true,
            n: wn,
          });
        if (across.some(w => w.b > q.y + 0.02) && g1 < q.y + t - 0.005)
          solids.push({
            kind: "box",
            b: [q.x - t, g1, q.x + t, q.y + t, 0, WALL_H],
            c: "#e9edf3",
            cut: 0,
            wall: true,
            n: wn,
          });
        solids.push({
          kind: "box",
          b: [left.hi, g0, right.lo, g1, 0, WALL_H],
          c: "#1b1b1e",
          cut: 0,
          wall: true,
          n: left.n,
        });
        wallRects.push([q.x - t, q.y - t, q.x + t, q.y + t]);
        continue;
      }
      const joins = [];
      for (const w of ws) {
        if (!on(w, q.x, q.y)) continue;
        const c = w.h ? q.x : q.y;
        if (w.h) {
          if (w.a < c - 0.02) joins.push([8, w.n]);
          if (w.b > c + 0.02) joins.push([2, w.n]);
        } else {
          if (w.a < c - 0.02) joins.push([1, w.n]);
          if (w.b > c + 0.02) joins.push([4, w.n]);
        }
      }
      const b = [q.x - t, q.y - t, q.x + t, q.y + t];
      solids.push({ kind: "box", b: [...b, 0, WALL_H], c: "#e9edf3", cut: 0, joins, wall: true, n: q.n, n2: q.n2 });
      wallRects.push(b);
    }
  }
  // the bays and columns standing out of the north outer wall (white wall items of the plan, 0.18 m and 0.74 m deep):
  // from the wall's face, not into it; cut where an inner wall runs through them (a column on the line between two
  // rooms stands out on both sides of it) and where a column stands in a bay, so that no two boxes cut into each other
  // (they did, and the order round them went wrong); as tall as the north wall, rising and sinking with it
  {
    const face = WALL_T / 2,
      t = WALL_T / 2;
    const items = L.objects.filter(
      o => o.piece === "box" && o.wallLike && !o.noDraw && o.cj - o.D / 2 < 0.02 && o.D <= 0.8 * M && o.L <= 3.5 * M,
    );
    const cols = items.filter(o => o.D > 0.3 * M);
    const inner = wallPieces(L)
      .filter(w => w.A[0] === w.B[0] && !w.outside)
      .map(w => ({ x: w.A[0], y0: Math.min(w.A[1], w.B[1]), y1: Math.max(w.A[1], w.B[1]) }));
    for (const o of items) {
      const y0 = face,
        y1 = o.cj + o.D / 2;
      let parts = [[o.ci - o.L / 2, o.ci + o.L / 2]];
      const cut = (s, e) => {
        parts = parts.flatMap(([p, q]) =>
          e <= p || s >= q ? [[p, q]] : [...(s > p ? [[p, s]] : []), ...(e < q ? [[e, q]] : [])],
        );
      };
      if (o.D <= 0.3 * M) for (const c of cols) cut(c.ci - c.L / 2, c.ci + c.L / 2);
      for (const w of inner)
        if (w.y0 < y1 && w.y1 > y0 && w.x > o.ci - o.L / 2 && w.x < o.ci + o.L / 2) {
          cut(w.x - t, w.x + t);
          // over the inner wall (1 m high) the column goes on up: a box from the wall's top, as high as the column stands
          if (o.D > 0.3 * M)
            solids.push({
              kind: "box",
              b: [w.x - t, y0, w.x + t, y1, WALL_H, WALL_H],
              c: o.tint || "#e9edf3",
              cut: 0,
              wall: true,
              n: [0, -1],
            });
        }
      // a column standing in a bay: its back as deep as the bay goes on from the bay's pieces (the faces between them not
      // drawn), its front stands out of the bay's face (its side began at the wall, behind the bay, and the column's
      // foot showed above the floor's line: it seemed to float); a bay's pieces meet the columns in it the same way
      const x0 = o.ci - o.L / 2,
        x1 = o.ci + o.L / 2,
        e = 0.02;
      const bays =
        o.D > 0.3 * M ? items.filter(b => b.D <= 0.3 * M && b.ci - b.L / 2 < x1 - e && b.ci + b.L / 2 > x0 + e) : [];
      const bayAt = side => bays.some(b => (side < 0 ? b.ci - b.L / 2 < x0 - e : b.ci + b.L / 2 > x1 + e));
      const front = bays.length ? Math.max(...bays.map(b => b.cj + b.D / 2)) : y0;
      for (const [p, q] of parts) {
        if (q - p <= 0.01) continue;
        const c = o.tint || "#e9edf3";
        if (front > y0 + 0.01) {
          const sides = (p <= x0 + e && bayAt(-1) ? 8 : 0) | (q >= x1 - e && bayAt(1) ? 2 : 0);
          solids.push({ kind: "box", b: [p, y0, q, front, 0, WALL_H], c, cut: sides | 4, wall: true, n: [0, -1] });
          solids.push({ kind: "box", b: [p, front, q, y1, 0, WALL_H], c, cut: 1, wall: true, n: [0, -1] });
          continue;
        }
        let k = 0;
        if (o.D <= 0.3 * M)
          for (const col of cols) {
            if (Math.abs(q - (col.ci - col.L / 2)) < e) k |= 2;
            if (Math.abs(p - (col.ci + col.L / 2)) < e) k |= 8;
          }
        solids.push({ kind: "box", b: [p, y0, q, y1, 0, WALL_H], c, cut: k, wall: true, n: [0, -1] });
      }
      o.noDraw = true; // (it still keeps people out)
    }
  }
  // the chairs, drawn in code (chair.js): each turned the way the person sitting on it looks (the place to sit next
  // to it), else towards the nearest table, else south
  // every chair is somewhere to sit: one with no place of its own yet (one the user put in the admin panel, or a
  // chair the plan had none for) gets a free place, turned to the nearest table (else south), set as the plan sets them
  {
    // (a bench: a low box on legs; the tables are the taller ones)
    const bench = o => o.piece === "box" && o.legs && (o.H || 20) < 18;
    const places = [...L.seats, ...L.spots],
      tables = L.objects.filter(
        o => ((o.piece === "box" && o.legs && !bench(o)) || /desk|table/.test(o.piece || "")) && !o.noDraw,
      );
    const gap = (t, x, y) => Math.max(0, Math.abs(x - t.ci) - t.L / 2) + Math.max(0, Math.abs(y - t.cj) - t.D / 2);
    // a bench by a table: a place every 0.6 m along it, looking at the table (where it has none yet)
    const lapped = new Set(); // (the tables given laptops here: a table between two benches gets both sides')
    // (the benches themselves, and which way one sits on each: a person moving along a bench to a place on it, or
    // away from one, moves along it sitting, see scootOn)
    L.benches = [];
    for (const o of L.objects) {
      if (!bench(o) || o.noDraw) continue;
      const long = o.L >= o.D,
        len = long ? o.L : o.D,
        n = Math.max(1, Math.floor(len / (0.6 * M)));
      let t = null;
      for (const q of tables)
        if (gap(q, o.ci, o.cj) < 0.6 * M && (!t || gap(q, o.ci, o.cj) < gap(t, o.ci, o.cj))) t = q;
      L.benches.push({
        b: [o.ci - o.L / 2, o.cj - o.D / 2, o.ci + o.L / 2, o.cj + o.D / 2],
        flip: !long,
        back: !!t && (!long ? t.ci < o.ci : t.cj < o.cj),
      });
      if (!t) continue;
      const flip = !long,
        back = flip ? t.ci < o.ci : t.cj < o.cj,
        k = (back ? -0.04 : 0.15) * M;
      // a laptop on the table in front of every place (it shows while someone sits there), where it has none
      const side = flip ? Math.sign(o.ci - t.ci) : Math.sign(o.cj - t.cj),
        face = flip ? (side > 0 ? "e" : "w") : side > 0 ? "s" : "n";
      const laps =
        t.laptops && t.laptops.length && !lapped.has(t) ? null : (lapped.add(t), t.laptops || (t.laptops = []));
      for (let a = 0; a < n; a++) {
        const u = ((a + 0.5) * len) / n - len / 2,
          x = long ? o.ci + u : o.ci,
          y = long ? o.cj : o.cj + u;
        if (laps)
          laps.push(
            flip ? { x: t.ci + side * (t.L / 2 - 0.3), y, face } : { x, y: t.cj + side * (t.D / 2 - 0.3), face },
          );
        if (places.some(p => Math.hypot(p.i - x, p.j - y) < 0.35 * M)) continue;
        const spot = { kind: "desk", room: o.room, flip, back, i: flip ? x + k : x, j: flip ? y : y + k };
        L.spots.push(spot);
        places.push(spot);
      }
    }
    for (const o of L.objects) {
      if (o.piece !== "chair" || places.some(p => Math.hypot(p.i - o.ci, p.j - o.cj) < 0.45 * M)) continue;
      let t = null;
      for (const q of tables)
        if (gap(q, o.ci, o.cj) < 1.0 * M && (!t || gap(q, o.ci, o.cj) < gap(t, o.ci, o.cj))) t = q;
      const dx = t ? Math.abs(o.ci - t.ci) - t.L / 2 : 0,
        dy = t ? Math.abs(o.cj - t.cj) - t.D / 2 : 1;
      const flip = !!t && dx > dy,
        back = t ? (flip ? t.ci < o.ci : t.cj < o.cj) : false,
        k = (back ? -0.04 : 0.15) * M;
      const spot = { kind: "desk", room: o.room, flip, back, i: flip ? o.ci + k : o.ci, j: flip ? o.cj : o.cj + k };
      L.spots.push(spot);
      places.push(spot);
    }
  }
  const sitPlaces = [...L.seats.filter(p => !p.standing), ...L.spots.filter(p => p.kind === "desk")];
  const tablesNear = L.objects.filter(o => (o.piece === "box" && o.legs) || /desk|table/.test(o.piece || ""));
  const chairDir = o => {
    let best = null,
      bd = 0.4 * M;
    for (const p of sitPlaces) {
      const d = Math.hypot(p.i - o.ci, p.j - o.cj);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best) return best.flip ? [best.back ? -1 : 1, 0] : [0, best.back ? -1 : 1];
    let t = null,
      td = 1.2 * M;
    for (const q of tablesNear) {
      const d = Math.hypot(q.ci - o.ci, q.cj - o.cj);
      if (d < td) {
        td = d;
        t = q;
      }
    }
    if (t) {
      const dx = t.ci - o.ci,
        dy = t.cj - o.cj;
      return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy) || 1];
    }
    return [0, 1];
  };
  // a box along its long side, minus where it runs into the plan's walls
  const offWalls = (x0, y0, x1, y1) => {
    const alongX = x1 - x0 >= y1 - y0;
    // (a column, not a strip of wall, stays whole: it stands in the wall on purpose)
    if (Math.max(x1 - x0, y1 - y0) < 2.5 * Math.min(x1 - x0, y1 - y0)) return [[x0, y0, x1, y1]];
    let runs = [alongX ? [x0, x1] : [y0, y1]];
    for (const r of wallRects) {
      if (!(r[0] < x1 - 1e-6 && r[2] > x0 + 1e-6 && r[1] < y1 - 1e-6 && r[3] > y0 + 1e-6)) continue;
      const [s0, s1] = alongX ? [r[0], r[2]] : [r[1], r[3]];
      runs = runs.flatMap(([p, q]) =>
        s1 <= p || s0 >= q ? [[p, q]] : [...(s0 > p ? [[p, s0]] : []), ...(s1 < q ? [[s1, q]] : [])],
      );
    }
    return runs.filter(([p, q]) => q - p > 0.02).map(([p, q]) => (alongX ? [p, y0, q, y1] : [x0, p, x1, q]));
  };
  // A column (a box about as wide as deep) standing against an outer wall is part of it: it rises and sinks with that
  // wall (its outward normal n), and its side against the wall is not drawn (cut: 1 y0, 2 x1, 4 y1, 8 x0). Null if it
  // stands against none.
  const outer = wallPieces(L).filter(w => w.outside && w.n);
  // (to: the wall's face, where the column's back is put: one drawn a few centimetres off the wall stood apart from it,
  // a dark slit between them)
  const onWall = (r, cw) =>
    !cw || cw.to === undefined
      ? r
      : cw.cut === 4
        ? [r[0], r[1], r[2], cw.to]
        : cw.cut === 1
          ? [r[0], cw.to, r[2], r[3]]
          : cw.cut === 2
            ? [r[0], r[1], cw.to, r[3]]
            : [cw.to, r[1], r[2], r[3]];
  const columnWall = (x0, y0, x1, y1) => {
    if (Math.max(x1 - x0, y1 - y0) >= 2.5 * Math.min(x1 - x0, y1 - y0)) return null;
    const t = WALL_T / 2,
      e = 0.06 * M;
    for (const w of outer) {
      const h = w.A[1] === w.B[1],
        at = h ? w.A[1] : w.A[0],
        a = Math.min(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]),
        b = Math.max(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]);
      const [p, q] = h ? [x0, x1] : [y0, y1];
      if (q <= a + 1e-6 || p >= b - 1e-6) continue;
      // its back on the wall's inner face, the room being on the side away from the wall's outward normal
      if (h) {
        if (w.n[1] > 0 && Math.abs(y1 - (at - t)) < e) return { n: w.n, cut: 4, to: at - t };
        if (w.n[1] < 0 && Math.abs(y0 - (at + t)) < e) return { n: w.n, cut: 1, to: at + t };
      } else {
        if (w.n[0] > 0 && Math.abs(x1 - (at - t)) < e) return { n: w.n, cut: 2, to: at - t };
        if (w.n[0] < 0 && Math.abs(x0 - (at + t)) < e) return { n: w.n, cut: 8, to: at + t };
      }
    }
    return null;
  };
  const glassMarks = Object.values(X).flatMap(x => (x && x.marks) || []);
  const chairOf = o =>
    o.style === "aframe"
      ? makeAFrameChair(o.ci, o.cj, o.z || 0, chairDir(o), M)
      : o.style === "shell"
        ? makeShellChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.shell, o.high)
        : o.style === "cantilever"
          ? makeCantileverChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.black)
          : o.style === "nest"
            ? makeNestChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.black)
            : makeChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.tint || null);
  for (const o of L.objects) {
    if (o.code || o.noDraw || o.piece === "week-board") continue;
    if (o.piece === "chair") {
      solids.push(...chairOf(o));
      continue;
    }
    // the hall's water cooler: Ada Lovelace's, drawn in code, in white; its back against the west end of the low wall
    // by the Study Place (x 21.80, y 9.0..9.4), its front looking west at the felt pod's boards
    if (
      o.piece === "water-cooler" &&
      n === 1 &&
      L.rooms.some(
        r => r.id.startsWith("general") && o.ci >= r.i0 && o.ci <= r.i0 + r.w && o.cj >= r.j0 && o.cj <= r.j0 + r.d,
      )
    ) {
      // (smaller than Ada's; a small white bin by it on its left, seen from the front; the two side by side fit the
      // wall's end, y 9.0..9.4, standing out of it no more than their depth)
      const x1 = 21.795,
        k = 0.7,
        d = 0.33 * k,
        w = 0.31 * k,
        kb = 0.6,
        rb = 0.145 * kb;
      const y0 = 9.4 - 0.005 - w; // the cooler's left side
      solids.push(makeCooler(x1 - d, y0, M, { white: true, face: [-1, 0], scale: k }));
      Object.assign(o, { ci: (x1 - d / 2) * M, cj: (y0 + w / 2) * M, L: d * M, D: w * M }); // (where people walk round it)
      const bx = x1 - rb - 0.01,
        by = y0 - rb - 0.01;
      solids.push(makeCupBin(bx, by, M, { white: true, scale: kb }));
      // the cup dispenser on the cooler's left side (the bin's side), over the bin
      solids.push(makeCupHolder(y0, x1 - d / 2, M, null, { dir: -1, lift: -0.55, axis: "y" }));
      L.objects.push({
        piece: "bin",
        room: "general-s",
        ci: bx * M,
        cj: by * M,
        L: 2 * rb * M,
        D: 2 * rb * M,
        noDraw: true,
      });
      continue;
    }
    const x0 = o.ci - o.L / 2,
      y0 = o.cj - o.D / 2,
      x1 = o.ci + o.L / 2,
      y1 = o.cj + o.D / 2;
    // the wooden wall of the plan along the Work Space's hall side: the graphite partition with the walnut top,
    // uprights and shelves of its photo (fence.js), its shelves on the hall's side (south)
    if (n === 1 && o.piece === "box" && o.top === "#e08a3c" && !o.legs && o.L > o.D * 4) {
      solids.push(makeFence(x0, y0, x1, y1, M, 1));
      continue;
    }
    if (o.flat) {
      if (o.wall || SKIP_ON_WALL.has(o.piece)) continue;
      if (PIECES[o.piece]) {
        load(o.piece);
        flats.push({ sprite: o });
        continue;
      }
      flats.push({
        b: [x0, y0, x1, y1],
        c: o.piece === "rug-round" ? "#c9b8e8" : "#d7dde8",
        round: o.piece === "rug-round",
      });
      continue;
    }
    if (o.piece !== "box" && PIECES[o.piece]) {
      // v1's model of this piece of furniture (shapes stand in while it loads)
      load(o.piece);
      solids.push({ kind: "sprite", o, at: [o.ci, o.cj] });
      continue;
    }
    if (o.piece === "box") {
      const h = (o.H || 20) * 0.03 * M;
      // (the admin panel's walls and glass stop where a wall of the plan stands: one box cutting into another had no
      // order between them, and their meeting showed as a step)
      // (glass: a pane, glass.js, the same from both sides; a door's handle where its room puts none; what the rooms put on
      // the plan's glass, their marks: their names, their doors' handles)
      if (o.alpha) {
        for (const r of offWalls(x0, y0, x1, y1)) {
          const ax = r[2] - r[0] >= r[3] - r[1] ? 1 : 0,
            c = ax === 1 ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2,
            lo = ax === 1 ? r[0] : r[1],
            hi = ax === 1 ? r[2] : r[3];
          const p = pane(M, { ax, c: c / M, lo: lo / M, hi: hi / M, z1: h / M, ends: 0.03 });
          const mine = glassMarks.filter(
            m => m.ax === ax && Math.abs(m.c - c) < 0.15 * M && m.u >= lo - 1e-6 && m.u <= hi + 1e-6,
          );
          for (const m of mine) {
            p.handles.push(...m.handles);
            p.texts.push(...m.texts);
          }
          if (o.passable && !mine.some(m => m.handles.length))
            p.handles.push({ u: lo + 0.12 * M, z0: 0.75 * M, z1: Math.min(1.45 * M, h - 0.06 * M) });
          solids.push(p);
        }
        continue;
      }
      // (o.n: one that rises and sinks with a wall, as the walls do)
      if (o.wallLike) {
        // (a column against an outer wall goes with it, columnWall)
        const cw = !o.n && columnWall(x0, y0, x1, y1),
          R = onWall([x0, y0, x1, y1], cw);
        for (const r of offWalls(R[0], R[1], R[2], R[3]))
          box(r[0], r[1], r[2], r[3], 0, o.n || cw ? WALL_H : h, o.tint || "#e9edf3", {
            wall: true,
            n: o.n || (cw && cw.n) || null,
            ...(cw ? { cut: cw.cut } : {}),
          });
        continue;
      }
      const top = o.top || "#d8b682";
      if (o.legs) {
        // a table: one whole object, its legs, its top, the laptops and the divider on it
        const th = 0.08 * M,
          legW = 0.06 * M;
        const legs = [
          [x0, y0],
          [x1 - legW, y0],
          [x0, y1 - legW],
          [x1 - legW, y1 - legW],
        ].map(([lx, ly]) => ({ b: [lx, ly, lx + legW, ly + legW, 0, h - th], c: o.legColor || "#8d95a3", cut: 0 }));
        // (a bench, a low one, is a seat: the people sitting on it are drawn after it, as on a chair)
        const pieces = tablePieces(o, x0, y0, x1, y1, h - th, h, top, legs);
        if ((o.H || 20) < 18) for (const p of pieces) p.seatPiece = true;
        solids.push(...pieces);
      } else box(x0, y0, x1, y1, 0, h, top, o.grain ? { grain: true } : {});
      continue;
    }
    solids.push(...shapesOf(o, x0, y0, x1, y1));
  }
  // people: v1's seats and walking
  const robots = !SHOW_PEOPLE
    ? []
    : L.seats.map(s => ({
        ...s,
        seat: s,
        desk: s.desk,
        look: "idle",
        room: s.room,
        i: s.i,
        j: s.j,
        rest: 2 + Math.random() * 20,
      }));
  for (const rb of robots) for (const k of ["idle", "typing", "walk1", "walk2"]) load(`${rb.sprite}-${k}`);
  for (const k of SEATED_BACKS) load(`${k}-back`);
  load("master-back-right");
  // floor 1: a vase of flowers drawn in code (vase.js) at the end of the lounge by the green armchairs; people walk
  // round it like round any furniture
  if (REC) {
    // the anthracite cladding rises and sinks with the wall it lines; the sign and lights hang on it
    const [a, b, c, d] = REC.cladding;
    box(a, b, c, d, 0, WALL_H, "#3a3b3f", { wall: true, n: [1, 0], grain: true });
    solids.push({ kind: "recwall", R: REC });
    // the south wall at the room's end clad the same, its lights and LED strips on it
    const [e0, e1, e2, e3] = REC.endCladding;
    box(e0, e1, e2, e3, 0, WALL_H, "#3a3b3f", { wall: true, n: [0, 1], grain: true });
    solids.push({ kind: "recend", R: REC });
  }
  // floor 1: the hall's south wall by Study Place (entrance.js): the main entrance's door, the white column beside it,
  // the glass board on its black stands in place of the white board on wheels
  // floor 2: the Work Space's west side as in its photos (workspace2.js): the whiteboard wall, the white cabinet and coat
  // stand, the green corner with the counter, the snake plant, in place of the bookshelves along the wall and the
  // sideboard in the corner
  if (X.WS2) {
    const S2 = X.WS2,
      inR = (o, [a, b, c, d]) => o.ci > a * M && o.ci < c * M && o.cj > b * M && o.cj < d * M;
    const gone = o =>
      o && ((o.piece === "bookshelf" && inR(o, S2.area)) || (o.piece === "sideboard" && inR(o, S2.corner)));
    L.objects = L.objects.filter(o => !gone(o));
    for (let k = solids.length - 1; k >= 0; k--) if (gone(solids[k].o)) solids.splice(k, 1);
    solids.push(...S2.solids);
    // (the bay's side wall: green as the bay, as high as the north wall it stands against, rising and sinking with it)
    const [p0, p1, p2, p3] = S2.pier;
    box(p0 * M, p1 * M, p2 * M, p3 * M, 0, WALL_H, S2.pierColour, { wall: true, n: [0, -1], cut: 1 | 8 });
    // (behind it, to the west wall, the wall goes on solid in the walls' colour: no gap between the two)
    box(5.63 * M, p1 * M, p0 * M, p3 * M, 0, WALL_H, "#e9edf3", { wall: true, n: [0, -1], cut: 1 | 2 });
    S2.blockers.push({ ci: ((p0 + p2) / 2) * M, cj: ((p1 + p3) / 2) * M, L: (p2 - p0) * M, D: (p3 - p1) * M });
    for (const o of S2.blockers) L.objects.push({ piece: "workspace2", ...o, noDraw: true });
    L.spots = L.spots.filter(
      sp =>
        sp.kind === "desk" ||
        !S2.blockers.some(o => Math.abs(sp.i - o.ci) < o.L / 2 + 0.3 && Math.abs(sp.j - o.cj) < o.D / 2 + 0.3),
    );
  }
  if (X.WS2E) solids.push(...X.WS2E.solids);
  if (X.WS2W) solids.push(...X.WS2W.solids);
  // the windows of the north wall where the user marked them, grey blinds down over them (windows.js)
  if (X.WINDOWS) solids.push(...X.WINDOWS);
  // floor 1: the CEO's desk as in its photos (ceo.js), in place of the plan's desk picture and the plants round it
  if (X.CEO) {
    const C = X.CEO,
      [ax0, ay0, ax1, ay1] = C.area;
    const gone = o =>
      o &&
      (o.piece === "ceo-desk" || /^plant-/.test(o.piece || "")) &&
      o.ci > ax0 * M &&
      o.ci < ax1 * M &&
      o.cj > ay0 * M &&
      o.cj < ay1 * M;
    L.objects = L.objects.filter(o => !gone(o));
    for (let k = solids.length - 1; k >= 0; k--) if (gone(solids[k].o)) solids.splice(k, 1);
    solids.push(...C.solids);
    for (const o of C.blockers)
      L.objects.push({ piece: "ceo", room: L.byId["general"] ? "general" : undefined, ...o, noDraw: true });
    // (a place to stand under them is gone; the chair's place behind the desk stays, the CEO sits there)
    L.spots = L.spots.filter(
      sp =>
        sp.kind === "desk" ||
        !C.blockers.some(o => Math.abs(sp.i - o.ci) < o.L / 2 + 0.3 && Math.abs(sp.j - o.cj) < o.D / 2 + 0.3),
    );
  }
  if (X.ENTRANCE) {
    const E = X.ENTRANCE,
      [c0, c1, c2, c3] = E.column,
      b = E.board;
    const oldBoard = o =>
      o && o.piece === "whiteboard" && Math.abs(o.ci - 20.7 * M) < 0.8 * M && Math.abs(o.cj - 18.85 * M) < 0.8 * M;
    L.objects = L.objects.filter(o => !oldBoard(o));
    for (let k = solids.length - 1; k >= 0; k--) if (oldBoard(solids[k].o)) solids.splice(k, 1);
    // (part of the wall: its colour, rising and sinking with it, its back against it not drawn)
    const cw = columnWall(c0 * M, c2 * M, c1 * M, c3 * M) || { n: [0, 1], cut: 4 };
    const cr = onWall([c0 * M, c2 * M, c1 * M, c3 * M], cw);
    box(cr[0], cr[1], cr[2], cr[3], 0, WALL_H, "#e9edf3", { wall: true, n: cw.n, cut: cw.cut });
    solids.push(...E.solids);
    // the wall over the door, from its top up, while the wall stands higher than that
    const [l0, l1, lz] = E.lintel,
      t = WALL_T / 2;
    box(l0 * M, 19.6 * M - t, l1 * M, 19.6 * M + t, lz * M, WALL_H, "#e9edf3", { wall: true, n: [0, 1], cut: 10 });
    const bl = [
      ...E.blockers,
      { ci: ((c0 + c1) / 2) * M, cj: ((c2 + c3) / 2) * M, L: (c1 - c0) * M, D: (c3 - c2) * M },
    ];
    for (const o of bl) L.objects.push({ piece: "entrance", room: "general-s", ...o, noDraw: true });
    L.spots = L.spots.filter(
      sp => !bl.some(o => Math.abs(sp.i - o.ci) < o.L / 2 + 0.3 && Math.abs(sp.j - o.cj) < o.D / 2 + 0.3),
    );
  }
  if (POD) {
    // the column: white, painted blue at the top
    const [a, b, c, d] = POD.column;
    box(a, b, c, d, 0, 1.95 * M, "#f3f0e9", { wall: true });
    box(a, b, c, d, 1.95 * M, 2.4 * M, "#5aa8ea", { wall: true });
    solids.push(...POD.pieces, BIN.piece);
    for (const b of [...POD.blockers, ...BIN.blockers])
      L.objects.push({ piece: "pod", room: "general-s", ...b, noDraw: true });
    const under = (i, j) =>
      [...POD.blockers, ...BIN.blockers].some(
        b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3,
      );
    L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
  }
  if (STAIRS) {
    // the flight on the first floor seen by itself: as the one between the floors (flightOf), at the first floor's
    // own place (against Ada Lovelace's east wall, x 16.475..17.575 m, its top at y 12.25 m), its counter under it
    const ownFlight = flightOf(16.475, 17.575, 12.25),
      own = ownFlight.pieces;
    for (const p of own) p.mainOnly = true;
    solids.push(...own, ...flightUp());
    // (the way is shut where the flight drawn stands: people walk up to its foot and on to it, flightSteps)
    for (const b of ownFlight.blockers) L.objects.push({ piece: "stairs", room: "general-s", ...b, noDraw: true });
    const under = (i, j) =>
      STAIRS.blockers.some(b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3);
    L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
    // The walls round the void go on up to the second floor, seen from there (lowerMode): Ada Lovelace's west wall
    // (under Shockley's east wall) and its north wall (under the meeting rooms' south side), Study Place's north wall
    // (under the bay's edge). The plan's own wall pieces on these lines stand up then as the outer walls do (to the
    // storey's height while at the back: raise, their outward side).
    // (and the stretch of the outer wall north of Study Place's north-east corner, under the end of the bay, up to the
    // second floor however the camera stands: it closes the corner there)
    for (const [x0, y0, x1, y1, nn, always] of [
      [5.1, 10.1, 5.1, 19.6, [-1, 0]],
      [5.1, 10.1, 16.4, 10.1, [0, -1]],
      [21.75, 9.39, 24.99, 9.39, [0, -1]],
      [24.99, 8.68, 24.99, 9.39, [1, 0], true],
    ]) {
      const tol = 0.05 * M;
      for (const w of solids) {
        if (w.kind !== "box" || !w.wall || w.b[4] > 0.01) continue;
        const [a, b, c, d] = w.b,
          on =
            x0 === x1
              ? a <= x0 * M + tol && c >= x0 * M - tol && c - a < 0.5 * M && b >= y0 * M - tol && d <= y1 * M + tol
              : b <= y0 * M + tol && d >= y0 * M - tol && d - b < 0.5 * M && a >= x0 * M - tol && c <= x1 * M + tol;
        if (on) {
          w.raise = nn;
          w.raiseAlways = !!always;
        }
      }
    }
    // Ada Lovelace's east wall, with the flight against it on the Hall's side: as tall as the outer walls while at the
    // back (seen from inside Ada Lovelace it hides the flight; the plan's inner walls are low)
    for (const w of solids) {
      if (w.kind !== "box" || !w.wall || w.n || w.b[4] > 0.01) continue;
      const [a, b, c, d] = w.b,
        tol = 0.05 * M;
      if (a <= 16.4 * M + tol && c >= 16.4 * M - tol && c - a < 0.5 * M && b >= 10.1 * M - tol && d <= 19.6 * M + tol)
        w.n = [1, 0];
    }
    // (the corner it ends in, on the south outer wall, rises with it as with that wall: the wall's end stood a
    // thickness short of the building's corner, the corner low under it)
    for (const w of solids) {
      if (w.kind !== "box" || !w.wall || !w.joins || !w.n || w.n2 || w.b[4] > 0.01) continue;
      const [a, b, c, d] = w.b,
        tol = 0.05 * M;
      if (a <= 16.4 * M + tol && c >= 16.4 * M - tol && b >= 19.6 * M - 0.3 && d <= 19.6 * M + 0.3) w.n2 = [1, 0];
    }
    // and where the flight stands against it (its top, y 12.2 m, to its foot) as high as the storey however the camera
    // stands: the flight goes up to 2.4 m, over a low wall it stood out over Ada Lovelace's floor
    const [fy0, fy1] = [12.2 * M, 16.4 * M];
    for (const w of [...solids]) {
      if (w.kind !== "box" || !w.wall || !w.n || w.n[0] !== 1 || w.b[4] > 0.01) continue;
      const [a, b, c, d, z0, z1] = w.b;
      if (!(a <= 16.4 * M + 0.05 * M && c >= 16.4 * M - 0.05 * M) || d <= fy0 || b >= fy1) continue;
      const parts = [
        [b, Math.max(b, fy0), false],
        [Math.max(b, fy0), Math.min(d, fy1), true],
        [Math.min(d, fy1), d, false],
      ].filter(([p, q]) => q - p > 0.001);
      solids.splice(
        solids.indexOf(w),
        1,
        ...parts.map(([p, q, tall]) => ({
          ...w,
          b: [a, p, c, q, z0, z1],
          ...(tall ? { tall: true, joins: null } : {}),
        })),
      );
    }
  }
  if (BOOTHS) {
    solids.push(...BOOTHS.solids);
    for (const b of BOOTHS.blockers) L.objects.push({ piece: "booths", room: "general-ln", ...b, noDraw: true });
    // two people can sit on each booth's seat
    for (const p of BOOTHS.seats) L.spots.push({ kind: "desk", room: "general-ln", ...p });
  }
  if (n === 1) {
    const sofa = X.SOFA;
    solids.push(...sofa.pieces);
    // (a place kept for one of the residents: standing by the middle of the S, in front of its seat on the side looking
    // at the camera as it opens)
    L.bySofa = sofa.seat(0.55, -1, 1.3);
    for (const b of sofa.blockers) L.objects.push({ piece: "hall-sofa", room: "general-s", ...b, noDraw: true });
    // a place to stand that is now under the sofa is gone
    const under = (i, j) =>
      sofa.blockers.some(b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3);
    L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
  }
  if (X.SCREEN) {
    solids.push(X.SCREEN.piece, X.RACK.piece);
    const bl = [...X.SCREEN.blockers, ...X.RACK.blockers];
    for (const b of bl)
      L.objects.push({ piece: "screen", room: b.cj < COLUMN2.y0 * M ? "hall2-e" : "hall2-s", ...b, noDraw: true });
    const under = (i, j) => bl.some(b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3);
    L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
  }
  if (X.TECH) {
    // floor 1: the technical support corner (techsupport.js) where a desk with a lamp, a desk with a monitor, two
    // bookshelves and a chair stood, by the Kitchen's west wall
    const T = X.TECH,
      chair = { piece: "chair", ...T.chair, room: "general", flip: false, filter: CHAIR_GREY };
    for (const bl of T.blockers) L.objects.push({ piece: "tech", room: "general", ...bl, noDraw: true });
    const under = (i, j) =>
      T.blockers.some(q => Math.abs(i - q.ci) < q.L / 2 + 0.3 && Math.abs(j - q.cj) < q.D / 2 + 0.3);
    L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
    // its chair is somewhere to sit too: looking north, at the window desk
    const spot = { kind: "desk", room: "general", flip: false, back: true, i: chair.ci, j: chair.cj - 0.04 * M };
    L.spots.push(spot);
    sitPlaces.push(spot);
    solids.push(...T.pieces, ...T.boxes, ...chairOf(chair));
    L.objects.push(chair);
  }
  if (LEC) {
    solids.push(...LEC.solids);
    flats.push(...LEC.flats);
  }
  if (STU) {
    solids.push(...STU.solids);
    flats.push(...STU.flats);
  }
  if (LIB) {
    solids.push(...LIB.solids);
    flats.push(...LIB.flats);
  }
  if (HOP) {
    solids.push(...HOP.solids);
    flats.push(...HOP.flats);
  }
  if (KN) {
    solids.push(...KN.solids);
    flats.push(...KN.flats);
  }
  if (CS) {
    solids.push(...CS.solids);
    flats.push(...CS.flats);
  }
  if (BAY) {
    solids.push(...BAY.solids);
    flats.push(...BAY.flats);
  }
  if (X.STAIRS2) solids.push(...X.STAIRS2.pieces);
  if (SIR) {
    solids.push(...SIR.solids);
    flats.push(...SIR.flats);
  }
  if (SH) {
    solids.push(...SH.solids);
    flats.push(...SH.flats);
  }
  if (TU) {
    solids.push(...TU.solids);
    flats.push(...TU.flats);
  }
  if (PX) {
    solids.push(...PX.solids);
    flats.push(...PX.flats);
  }
  if (DVR) {
    solids.push(...DVR.solids);
    flats.push(...DVR.flats);
  }
  if (KI) {
    solids.push(...KI.solids);
    flats.push(...KI.flats);
  }
  if (HACK) solids.push(...HACK.solids);
  for (const r of locked) {
    const t = WALL_T / 2,
      b = [r.i0 + t, r.j0 + t, r.i0 + r.w - t, r.j0 + r.d - t];
    solids.push({ kind: "box", b: [...b, 0, WALL_H], c: "#8b8e93", cut: 0 });
    solids.push(padlock((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, WALL_H, Math.min(r.w, r.d)));
  }
  const xs = L.rooms.flatMap(r => [r.i0, r.i0 + r.w]),
    ys = L.rooms.flatMap(r => [r.j0, r.j0 + r.d]);
  const centre = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  // the laptops, found by the tile the person using one sits on (0.4 to 0.75 tiles from it, on its face side)
  const laptops = new Map();
  const addLap = l => {
    const key = `${Math.floor(l.user[0])}|${Math.floor(l.user[1])}`;
    if (!laptops.has(key)) laptops.set(key, []);
    laptops.get(key).push(l);
  };
  for (const t of solids) if (t.kind === "table") for (const { l } of t.laps) addLap(l);
  for (const t of solids) if (t.kind === "mesh" && t.laps) t.laps.forEach(addLap);
  // name plates for places that are not rooms of their own (metres; z: how high over the floor the plate hangs)
  const marks =
    n === 1
      ? [
          { x: 20.4, y: 1.1, z: 1.5, name: "CEO" },
          { x: 24.0, y: 0.45, z: 1.5, name: "Technical Specialist" },
        ]
      : [];
  // (where people leave the floor and come in: the main door on the first, the stairs on the second)
  const crowd = createCrowd(L, robots, Math.random, EXITS[n], e => logEvent(n, e), stairsOf(n));
  glassEnds(solids);
  linkWalls(solids);
  return {
    n,
    L,
    marks,
    solids,
    flats,
    robots,
    crowd,
    laptops,
    centre,
    views: new Map(),
    heightAt: LEC ? LEC.heightAt : () => 0,
  };
}
// The laptop of the tables with a divider: the MacBook as everywhere else (laptop.js), its lid on the far side from the
// person (lp.face is the side they sit on). Its boxes in the order they are painted (the table draws them one after
// another): the base, the keys and the pad on it, the lid; then the bezel and the screen on the lid's face while it
// looks at the camera, the logo on its back while that does (tableShape).
function laptop(lp, z) {
  const parts = [],
    lid = { w: "e", e: "w", n: "s", s: "n" }[lp.face] || "s";
  const B = (x0, x1, y0, y1, z0, z1, rgb, o = {}) =>
    parts.push({
      b: [x0 * M, y0 * M, x1 * M, y1 * M, z0 * M, z1 * M],
      c: "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join(""),
      cut: 0,
      role: o.role || null,
    });
  macbook(B, lp.x / M, lp.y / M, z / M, lid);
  const n = { w: [-1, 0], e: [1, 0], n: [0, -1], s: [0, 1] }[lp.face] || [0, -1];
  for (const p of parts) if (p.role) p.facing = p.role === "front" ? n : [-n[0], -n[1]];
  parts.sort((p, q) => (p.role ? 1 : 0) - (q.role ? 1 : 0));
  let foot = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of parts)
    foot = [Math.min(foot[0], p.b[0]), Math.min(foot[1], p.b[1]), Math.max(foot[2], p.b[2]), Math.max(foot[3], p.b[3])];
  return {
    at: [lp.x, lp.y],
    foot,
    on: false,
    user: [
      lp.x + (lp.face === "w" ? -0.6 : lp.face === "e" ? 0.6 : 0),
      lp.y + (lp.face === "n" ? -0.6 : lp.face === "s" ? 0.6 : 0),
    ],
    parts,
  };
}
// A table top with what stands on it, cut along its length into pieces of at most 1.2 tiles (so people sort right
// beside a long table) only in the gaps between laptops: a piece is one object holding its part of the top, of the
// divider and its whole laptops. Inside a piece the order is fixed per view: the top, the laptops on the far side of
// the divider, the divider, the laptops on the near side (each laptop: base, keyboard, lid).
function tablePieces(o, x0, y0, x1, y1, z0, z1, top, legs = []) {
  const alongX = x1 - x0 >= y1 - y0,
    lo = alongX ? x0 : y0,
    hi = alongX ? x1 : y1;
  const laps = (o.laptops || []).map(lp => laptop(lp, z1));
  const busy = laps.map(l => (alongX ? [l.foot[0] - 0.03, l.foot[2] + 0.03] : [l.foot[1] - 0.03, l.foot[3] + 0.03]));
  // one piece: a table is a whole object (its order against people and chairs is worked out by rel, not by cutting it)
  const cuts = [lo, hi];
  const out = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const a = cuts[k],
      b = cuts[k + 1],
      span = r =>
        alongX
          ? [Math.max(r[0], a), r[1], Math.min(r[2], b), r[3]]
          : [r[0], Math.max(r[1], a), r[2], Math.min(r[3], b)];
    let cut = 0;
    if (k > 0) cut |= alongX ? 8 : 1;
    if (k + 2 < cuts.length) cut |= alongX ? 2 : 4;
    const piece = span([x0, y0, x1, y1]);
    const divs = (o.divider ? o.divider.rects : [])
      .map(span)
      .filter(r => r[2] - r[0] > 0.01 && r[3] - r[1] > 0.01)
      .map(r => ({
        b: [...r, z1, z1 + 0.35 * M],
        c: "#b4bac4",
        cut:
          (r[alongX ? 0 : 1] <= a + 1e-6 ? cut & (alongX ? 8 : 1) : 0) |
          (r[alongX ? 2 : 3] >= b - 1e-6 ? cut & (alongX ? 2 : 4) : 0),
      }));
    const mid =
      o.divider && o.divider.rects.length
        ? alongX
          ? (o.divider.rects[0][1] + o.divider.rects[0][3]) / 2
          : (o.divider.rects[0][0] + o.divider.rects[0][2]) / 2
        : null;
    const mine = laps
      .filter(l => {
        const c = alongX ? (l.foot[0] + l.foot[2]) / 2 : (l.foot[1] + l.foot[3]) / 2;
        return c >= a && c < b;
      })
      .map(l => ({
        l,
        side: mid === null ? null : alongX ? [0, Math.sign(l.at[1] - mid) || 1] : [Math.sign(l.at[0] - mid) || 1, 0],
      }));
    out.push({
      kind: "table",
      at: [(piece[0] + piece[2]) / 2, (piece[1] + piece[3]) / 2],
      top: { b: [...piece, z0, z1], c: top, cut, grain: o.grain },
      divs,
      laps: mine,
      legs,
    });
  }
  return out;
}
function tableShape(s) {
  const parts = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (b, lap) => {
    const sh = boxShape(b);
    if (lap) for (const p of sh.parts) p.lap = lap;
    parts.push(...sh.parts);
    bb[0] = Math.min(bb[0], sh.bb[0]);
    bb[1] = Math.min(bb[1], sh.bb[1]);
    bb[2] = Math.max(bb[2], sh.bb[2]);
    bb[3] = Math.max(bb[3], sh.bb[3]);
  };
  const far = [],
    near = [];
  for (const { l, side } of s.laps) {
    const behind = side && side[0] * VC - side[1] * VS + (side[0] * VS + side[1] * VC) < 0;
    (behind ? far : near).push(l);
  }
  const byDepth = (p, q) => depth(...p.at) - depth(...q.at);
  // the legs first, far to near (the top over them), then the top
  for (const b of [...(s.legs || [])].sort((p, q) => depth(p.b[0], p.b[1]) - depth(q.b[0], q.b[1]))) add(b);
  add(s.top);
  // (a laptop's screen only while it looks at the camera: else the lid hides it)
  const seen = b => !b.facing || b.facing[0] * VC - b.facing[1] * VS + (b.facing[0] * VS + b.facing[1] * VC) > 1e-6;
  for (const l of far.sort(byDepth)) for (const b of l.parts) if (seen(b)) add(b, l);
  for (const b of [...s.divs].sort(
    (p, q) => depth((p.b[0] + p.b[2]) / 2, (p.b[1] + p.b[3]) / 2) - depth((q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2),
  ))
    add(b);
  for (const l of near.sort(byDepth)) for (const b of l.parts) if (seen(b)) add(b, l);
  const t = s.top.b;
  return {
    d: depth(s.at[0], s.at[1]) + t[4] * 0.001,
    parts,
    bb,
    fp: fpOf(t[0], t[1], t[2], t[3], s.legs && s.legs.length ? 0 : t[4], t[5] + 0.6 * M),
  };
}
// furniture as plain shapes: a stand-in until (or instead of) its picture
function shapesOf(o, x0, y0, x1, y1) {
  const p = PIECE[o.piece] || { h: 0.8, c: "#b8bfcc" },
    out = [];
  const col = o.filter && o.piece === "armchair" ? "#39b26b" : o.filter && o.piece === "chair" ? "#3d4350" : p.c;
  const b = (a, c) => out.push({ kind: "box", b: a, c, cut: 0 });
  if (p.plant) {
    const r = Math.min(o.L, o.D) * 0.32;
    b([o.ci - r, o.cj - r, o.ci + r, o.cj + r, 0, 0.35 * M], "#e2d6c3");
    out.push({ kind: "ball", at: [o.ci, o.cj, p.h * M], r: Math.min(o.L, o.D) * 0.55, c: col });
  } else if (p.round)
    out.push({
      kind: "cyl",
      at: [o.ci, o.cj],
      r: (Math.min(o.L, o.D) / 2) * (p.thin ? 0.25 : 0.9),
      h: p.h * M,
      c: col,
    });
  else if (p.panel) {
    const thin = 0.08,
      along = o.L >= o.D;
    b(
      [
        along ? x0 : o.ci - thin,
        along ? o.cj - thin : y0,
        along ? x1 : o.ci + thin,
        along ? o.cj + thin : y1,
        0.25 * M,
        p.h * M,
      ],
      col,
    );
  } else if (p.back) {
    const r = Math.min(o.L, o.D) * 0.42;
    b([o.ci - r, o.cj - r, o.ci + r, o.cj + r, 0.18 * M, p.h * M], col);
    b([o.ci - 0.03, o.cj - 0.03, o.ci + 0.03, o.cj + 0.03, 0, 0.18 * M], "#2a2e37");
    if (o.piece !== "chair") b([x0, y0, x1, y0 + 0.18, p.h * M, p.back * M], shade(col, 0.9));
  } else if (p.desk) {
    b([x0, y0, x1, y1, 0, p.h * M], col);
    const mw = Math.min(0.5, (x1 - x0) * 0.4);
    b([o.ci - mw / 2, y0 + 0.05, o.ci + mw / 2, y0 + 0.12, p.h * M, p.h * M + 0.4 * M], "#2a2e37");
  } else b([x0, y0, x1, y1, 0, p.h * M], col);
  return out;
}

// ---------- projection: projection.js ----------
const setTurn = a => turnTo(a, world.centre);

// ---------- what is in front of what: order.js ----------

// ---------- the shapes for one turn of the camera ----------
// A shape is a list of parts {path, fill, stroke, alpha} with its box on screen (bb) and its depth (d).
function pathOf(pts, close = true) {
  const p = new Path2D();
  p.moveTo(pts[0][0], pts[0][1]);
  for (let k = 1; k < pts.length; k++) p.lineTo(pts[k][0], pts[k][1]);
  if (close) p.closePath();
  return p;
}
function grow(bb, pts) {
  for (const [x, y] of pts) {
    if (x < bb[0]) bb[0] = x;
    if (y < bb[1]) bb[1] = y;
    if (x > bb[2]) bb[2] = x;
    if (y > bb[3]) bb[3] = y;
  }
}
const LIGHT = [0.55, 0.8]; // the side lit from the upper left
// a wall outside the floor stands tall while it is at the back of the view, and rises and sinks as the camera turns
function wallTop(s) {
  if (!s.n) return s.b[5];
  const rise = n => {
    const back = -(n[0] * VC - n[1] * VS + (n[0] * VS + n[1] * VC));
    const k = Math.max(0, Math.min(1, back / 0.7));
    return WALL_H + (BACK_H - WALL_H) * k * k * (3 - 2 * k);
  };
  // (n2: a corner of two outer walls stands as high as the higher of them)
  return s.n2 ? Math.max(rise(s.n), rise(s.n2)) : rise(s.n);
}
// how much a thing with its front looking along `facing` (on the floor) shows its front to the camera now: 0 turned
// away, 1 towards it, eased in between
function frontness(facing) {
  const nu = facing[0] * VC - facing[1] * VS,
    nv = facing[0] * VS + facing[1] * VC;
  const k = Math.max(0, Math.min(1, (nu + nv + 0.3) / 0.6));
  return k * k * (3 - 2 * k);
}
const FOLD_TO = 1.2 * M; // how low a cut-away part sinks (just showing the first row of the pale lining)
// how high a box stands now (a wall rising and sinking with the camera, a cut-away part folded down): as boxShape
// draws it
function boxTop(s) {
  let z1 = s.tall ? BACK_H : s.wall ? wallTop(s) : s.b[5];
  if (lowerMode && s.raise) z1 = s.raiseAlways ? BACK_H : wallTop({ n: s.raise, b: s.b });
  if (s.fold && s.fold !== "roof" && z1 > FOLD_TO) z1 = FOLD_TO + (z1 - FOLD_TO) * frontness(s.facing);
  return z1;
}
// Walls are built of boxes standing side by side (the strips, the squares where they meet, the columns and bays against
// them). Each is told which boxes stand against each of its sides (adj: per side, [{ s, a, b, line }], a..b along the
// side), so that a side is drawn only where it shows, however the walls rise and sink: not at all against a wall as
// high, from the lower wall's top up against a lower one. (The faces between them used to be marked "not drawn" once
// and for all: a wall risen over its neighbour showed a hole in place of its end, and a column against a wall had a
// line round its top.)
function linkWalls(solids) {
  const ws = solids.filter(
    s => s.kind === "box" && s.wall && !s.glass && Math.min(s.b[2] - s.b[0], s.b[3] - s.b[1]) > 0.06,
  );
  const e = 0.012,
    min = 0.03;
  for (const s of ws) s.adj = [[], [], [], []];
  for (let i = 0; i < ws.length; i++) {
    const a = ws[i],
      A = a.b;
    for (let j = i + 1; j < ws.length; j++) {
      const b = ws[j],
        B = b.b;
      if (A[0] > B[2] + e || B[0] > A[2] + e || A[1] > B[3] + e || B[1] > A[3] + e) continue;
      const x0 = Math.max(A[0], B[0]),
        x1 = Math.min(A[2], B[2]),
        y0 = Math.max(A[1], B[1]),
        y1 = Math.min(A[3], B[3]),
        line = a.c !== b.c;
      // (sides: 0 the y0 side, 1 the x1 side, 2 the y1 side, 3 the x0 side)
      if (x1 - x0 > min) {
        if (Math.abs(A[3] - B[1]) < e) {
          a.adj[2].push({ s: b, a: x0, b: x1, line });
          b.adj[0].push({ s: a, a: x0, b: x1, line });
        } else if (Math.abs(A[1] - B[3]) < e) {
          a.adj[0].push({ s: b, a: x0, b: x1, line });
          b.adj[2].push({ s: a, a: x0, b: x1, line });
        }
      }
      if (y1 - y0 > min) {
        if (Math.abs(A[2] - B[0]) < e) {
          a.adj[1].push({ s: b, a: y0, b: y1, line });
          b.adj[3].push({ s: a, a: y0, b: y1, line });
        } else if (Math.abs(A[0] - B[2]) < e) {
          a.adj[3].push({ s: b, a: y0, b: y1, line });
          b.adj[1].push({ s: a, a: y0, b: y1, line });
        }
      }
    }
  }
  for (const s of ws) if (!s.adj.some(l => l.length)) delete s.adj;
}
// A wall's free end on a line of glass (the wall between two rooms under their glass fronts): the wall stops at the
// glass's face on its own side, and where the glass leaves a gap across the wall's thickness the glass's own black post
// stands, as high as the glass. (The wall's white end stood through the glass's line, a pier between two panes.)
function glassEnds(solids) {
  const panes = solids.filter(s => s.kind === "pane" && !s.z0),
    walls = solids.filter(s => s.kind === "box" && s.wall && s.b[4] < 0.01);
  for (const w of walls) {
    const dx = w.b[2] - w.b[0],
      dy = w.b[3] - w.b[1],
      thin = Math.min(dx, dy);
    if (w.c !== "#e9edf3" || w.joins || thin < 0.15 || thin > 0.3 || Math.max(dx, dy) < 1.5 * thin) continue;
    const alongY = dy > dx,
      lo = alongY ? w.b[0] : w.b[1],
      hi = alongY ? w.b[2] : w.b[3]; // (across it)
    for (const end of [0, 1]) {
      const k = (alongY ? 1 : 0) + end * 2,
        e = w.b[k];
      const near = panes.filter(
        g => g.ax === (alongY ? 1 : 0) && Math.abs(g.c - e) < 0.2 && g.lo < hi + 0.06 && g.hi > lo - 0.06,
      );
      if (!near.length) continue;
      // (a free end only: one that goes on as another piece of wall stays)
      if (
        walls.some(
          o =>
            o !== w &&
            (alongY
              ? o.b[0] < hi - 0.02 && o.b[2] > lo + 0.02 && Math.abs((end ? o.b[1] : o.b[3]) - e) < 0.03
              : o.b[1] < hi - 0.02 && o.b[3] > lo + 0.02 && Math.abs((end ? o.b[0] : o.b[2]) - e) < 0.03),
        )
      )
        continue;
      const g = near[0],
        g0 = Math.min(...near.map(p => p.c - p.t / 2)),
        g1 = Math.max(...near.map(p => p.c + p.t / 2)),
        to = end ? g0 : g1;
      if (Math.abs(to - w.b[k ^ 2]) < 0.3) continue;
      w.b[k] = to;
      let gaps = [[lo, hi]];
      for (const p of near)
        gaps = gaps.flatMap(([a, b]) =>
          p.hi <= a + 1e-6 || p.lo >= b - 1e-6
            ? [[a, b]]
            : [...(p.lo > a ? [[a, p.lo]] : []), ...(p.hi < b ? [[p.hi, b]] : [])],
        );
      const top = g.n ? WALL_H : g.z1;
      for (const [a, b] of gaps)
        if (b - a > 0.03)
          solids.push({
            kind: "box",
            b: alongY ? [a, g0, b, g1, 0, top] : [g0, a, g1, b, 0, top],
            c: "#1b1b1e",
            cut: 0,
            wall: true,
            n: g.n || null,
          });
    }
  }
}
// one side of a wall box (lo..hi along it) in stretches: [from, to, up to where the walls against it cover it there now
// (z0 where none does; a piece starting higher up, the wall over a door, covers nothing below itself), whether the
// wall there is of another colour]
function sideRuns(list, lo, hi, z0) {
  const marks = [lo, hi];
  for (const n of list) {
    if (n.a > lo + 0.02 && n.a < hi - 0.02) marks.push(n.a);
    if (n.b > lo + 0.02 && n.b < hi - 0.02) marks.push(n.b);
  }
  if (marks.length > 2) marks.sort((p, q) => p - q);
  const runs = [];
  for (let k = 0; k + 1 < marks.length; k++) {
    const p = marks[k],
      q = marks[k + 1],
      m = (p + q) / 2;
    if (q - p < 1e-4) continue;
    let z = z0,
      line = false;
    for (let again = true; again;) {
      again = false;
      for (const n of list)
        if (n.a <= m && m <= n.b && n.s.b[4] <= z + 0.01) {
          const t = boxTop(n.s);
          if (t > z + 1e-6) {
            z = t;
            line = n.line;
            again = true;
          }
        }
    }
    const last = runs[runs.length - 1];
    if (last && Math.abs(last[2] - z) < 0.005 && last[3] === line) last[1] = q;
    else runs.push([p, q, z, line]);
  }
  return runs;
}
function boxShape(s) {
  const [x0, y0, x1, y1, z0] = s.b;
  let z1 = s.tall ? BACK_H : s.wall ? wallTop(s) : s.b[5],
    fade = 1;
  // (a piece of wall starting high up, over a door, while the wall is lower than that: not there)
  if (z1 <= z0 + 0.01) {
    const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2, z0);
    return {
      d: depth((x0 + x1) / 2, (y0 + y1) / 2),
      parts: [],
      bb: [cx, cy, cx + 0.01, cy + 0.01],
      fp: fpOf(x0, y0, x1, y1, z0, z0 + 0.01),
    };
  }
  // (seen from the second floor, a wall round the void stands up to it while at the back)
  if (lowerMode && s.raise) {
    z1 = s.raiseAlways ? BACK_H : wallTop({ n: s.raise, b: s.b });
    s = { ...s, joins: null };
  }
  // a meeting of walls: its sides towards the walls as high as it now are not drawn (walls told what stands against
  // them, linkWalls, are drawn side by side below)
  if (s.joins && !s.adj) {
    let cut = 0;
    for (const [bit, n] of s.joins) if (Math.abs((n ? wallTop({ n, b: s.b }) : WALL_H) - z1) < 0.01) cut |= bit;
    s = { ...s, cut };
  }
  if (s.fold) {
    const f = frontness(s.facing);
    if (s.fold === "roof") fade = f;
    else if (z1 > FOLD_TO) z1 = FOLD_TO + (z1 - FOLD_TO) * f;
    if (fade < 0.02 || z1 - z0 < 0.02) {
      const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2, z0);
      return {
        d: depth((x0 + x1) / 2, (y0 + y1) / 2),
        parts: [],
        bb: [cx, cy, cx + 0.01, cy + 0.01],
        fp: fpOf(x0, y0, x1, y1, z0, z0 + 0.01),
      };
    }
  }
  const corners = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    parts = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  const edge = s.glass ? "rgba(120,190,215,.9)" : null,
    alpha = (s.glass ? 0.38 : 1) * fade;
  // the walls standing against this one (linkWalls): each side in stretches, each from the top of what stands against
  // it there (its own foot where nothing does) up; a stretch against a wall as high is not there at all
  const sides = s.adj
    ? s.adj.map((list, k) => (list.length ? sideRuns(list, k % 2 ? y0 : x0, k % 2 ? y1 : x1, z0) : null))
    : null;
  const at = (k, u) => (k === 0 ? [u, y0] : k === 1 ? [x1, u] : k === 2 ? [u, y1] : [x0, u]);
  for (let k = 0; k < 4; k++) {
    // the side faces that look at the viewer: the outward normal turned with the camera points down the screen
    const p = corners[k],
      q = corners[(k + 1) % 4],
      nx = q[1] - p[1],
      ny = -(q[0] - p[0]);
    const nu = nx * VC - ny * VS,
      nv = nx * VS + ny * VC;
    if (nu + nv <= 1e-9) continue;
    const pts = [px(p[0], p[1], z0), px(q[0], q[1], z0), px(q[0], q[1], z1), px(p[0], p[1], z1)];
    grow(bb, pts);
    const light = (nu * LIGHT[0] - nv * LIGHT[1]) / Math.hypot(nu, nv),
      fill = shade(s.c, 0.78 + 0.14 * light);
    if (sides && sides[k]) {
      for (const [u0, u1, zl] of sides[k]) {
        if (zl >= z1 - 0.01) continue;
        const a = at(k, u0),
          b = at(k, u1);
        parts.push({
          path: pathOf([px(a[0], a[1], zl), px(b[0], b[1], zl), px(b[0], b[1], z1), px(a[0], a[1], z1)]),
          fill,
          stroke: edge || (s.wall ? fill : null),
          alpha,
          grain: s.grain,
        });
      }
      continue;
    }
    if (s.cut & (1 << k)) continue; // where two pieces of one long box meet
    // (a wall's face is edged in its own colour: two pieces of a wall side by side showed a thin seam between them)
    parts.push({ path: pathOf(pts), fill, stroke: edge || (s.wall ? fill : null), alpha, grain: s.grain });
  }
  const top = corners.map(p => px(p[0], p[1], z1));
  grow(bb, top);
  let stroke = s.wall ? "rgba(80,90,110,.35)" : edge,
    outline = null;
  if (stroke && (s.cut || sides)) {
    // the outline of the top without the edges where two pieces meet (a wall against this one: no line while it stands
    // as high or higher, unless it is of another colour)
    outline = new Path2D();
    for (let k = 0; k < 4; k++) {
      if (sides && sides[k]) {
        for (const [u0, u1, zl, line] of sides[k])
          if (zl < z1 - 0.01 || (line && zl < z1 + 0.01)) {
            const a = at(k, u0),
              b = at(k, u1);
            outline.moveTo(...px(a[0], a[1], z1));
            outline.lineTo(...px(b[0], b[1], z1));
          }
      } else if (!(s.cut & (1 << k))) {
        outline.moveTo(...top[k]);
        outline.lineTo(...top[(k + 1) % 4]);
      }
    }
  }
  const topFill = shade(s.c, s.wall ? 0.92 : 1.04);
  parts.push({
    path: pathOf(top),
    fill: topFill,
    stroke: outline ? (s.wall ? topFill : null) : stroke,
    alpha,
    grain: s.grain,
  });
  if (outline) parts.push({ path: outline, fill: null, stroke, alpha });
  // a thin box (a wall, glass, a leg) stands on its middle line: furniture pushed a few cm into a wall stays in front of
  // or behind the wall, not "overlapping" it
  const thin = (lo, hi) => (hi - lo < 0.3 ? [(lo + hi) / 2 - 0.01, (lo + hi) / 2 + 0.01] : [lo, hi]);
  const [fx0, fx1] = thin(x0, x1),
    [fy0, fy1] = thin(y0, y1);
  // a thin wall or glass is a building plane (see rel): furniture pushed into it stays on its own side
  const w = x1 - x0,
    dd = y1 - y0,
    plane = !(s.wall || s.glass)
      ? null
      : w < 0.3 && dd > 2 * w
        ? { ax: 0, c: (x0 + x1) / 2, lo: y0, hi: y1 }
        : dd < 0.3 && w > 2 * dd
          ? { ax: 1, c: (y0 + y1) / 2, lo: x0, hi: x1 }
          : null;
  return {
    d: depth((x0 + x1) / 2, (y0 + y1) / 2) + z0 * 0.001 + (s.bias || 0),
    parts,
    bb,
    fp: fpOf(fx0, fy0, fx1, fy1, z0, z1),
    fpE: s.wall ? 0.12 : 0,
    plane,
  };
}
// A pane of glass (glass.js): one shape on its line, the same from both sides. The clear glass and the frosted bands in
// it (half see-through, the bands over the glass), its black rails and posts, a door's handle on both faces (the far one
// seen through the glass), the lettering on the face the camera sees, laid out left to right on the screen whichever
// side that is (the letters are the right way round from both sides). A building plane as a wall is (see rel).
function paneShape(s) {
  const { ax, c, lo, hi } = s,
    h = s.t / 2,
    e = 0.005 * M,
    FRAME_C = "#1b1b1e";
  // (zMax: a door standing in a wall that rises and sinks: no higher than itself)
  const zTop = s.n ? Math.min(wallTop(s), s.zMax || Infinity) : s.z1;
  const P = (u, w, z) => (ax === 1 ? px(u, c + w, z) : px(c + w, u, z));
  const nrm = ax === 1 ? [0, 1] : [1, 0],
    al = ax === 1 ? [1, 0] : [0, 1];
  const facing = ([nx, ny]) => nx * VC - ny * VS + (nx * VS + ny * VC);
  const lightOf = ([nx, ny]) => {
    const nu = nx * VC - ny * VS,
      nv = nx * VS + ny * VC;
    return (nu * LIGHT[0] - nv * LIGHT[1]) / (Math.hypot(nu, nv) || 1);
  };
  const near = facing(nrm) >= 0 ? 1 : -1;
  const faceK = 0.78 + 0.14 * lightOf([nrm[0] * near, nrm[1] * near]);
  const endHi = facing(al) > 1e-9,
    endLo = facing([-al[0], -al[1]]) > 1e-9;
  const hiK = 0.78 + 0.14 * lightOf(al),
    loK = 0.78 + 0.14 * lightOf([-al[0], -al[1]]);
  const parts = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  const quad = pts => {
    grow(bb, pts);
    return pathOf(pts);
  };
  const col = c => (typeof c === "string" ? c : "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join(""));
  // a block on the pane's line: u along it, z up, w across it (towards its +normal); front: only its face to the camera
  const slab = (u0, u1, z0, z1, w0, w1, c, alpha = 1, o = {}) => {
    z1 = Math.min(z1, zTop);
    if (z1 <= z0 + 1e-6 || u1 <= u0 + 1e-6) return;
    const wf = near > 0 ? w1 : w0,
      k = o.stroke || null,
      cc = col(c);
    if (!o.front) {
      if (endLo)
        parts.push({
          path: quad([P(u0, w0, z0), P(u0, w1, z0), P(u0, w1, z1), P(u0, w0, z1)]),
          fill: shade(cc, loK),
          stroke: k,
          alpha,
          grain: o.grain,
        });
      if (endHi)
        parts.push({
          path: quad([P(u1, w0, z0), P(u1, w1, z0), P(u1, w1, z1), P(u1, w0, z1)]),
          fill: shade(cc, hiK),
          stroke: k,
          alpha,
          grain: o.grain,
        });
    }
    parts.push({
      path: quad([P(u0, wf, z0), P(u1, wf, z0), P(u1, wf, z1), P(u0, wf, z1)]),
      fill: shade(cc, o.even ? 0.97 : faceK),
      stroke: k,
      alpha,
      grain: o.grain,
    });
    if (!o.front)
      parts.push({
        path: quad([P(u0, w0, z1), P(u1, w0, z1), P(u1, w1, z1), P(u0, w1, z1)]),
        fill: shade(cc, 1.04),
        stroke: k,
        alpha,
        grain: o.grain,
      });
  };
  const handles = side => {
    for (const d of s.handles) {
      const a = side * (h + 0.012 * M),
        b = side * (h + 0.05 * M);
      slab(d.u - 0.0125 * M, d.u + 0.0125 * M, d.z0, d.z1, Math.min(a, b), Math.max(a, b), FRAME_C);
    }
  };
  handles(-near);
  // the glass, the bands in it
  const z0 = s.z0 || 0;
  slab(lo, hi, z0, zTop, -h, h, s.tint, s.alpha, { stroke: "rgba(120,190,215,.9)" });
  for (const b of s.bands)
    slab(b.u0 === null ? lo : b.u0, b.u1 === null ? hi : b.u1, b.z0, b.z1, -h, h, b.c, b.a || 0.76, {
      front: true,
      even: true,
      grain: b.grain,
    }); // (frost scatters the light: as light from either side)
  // the frame: the bottom rail, the rails across, the top rail (while the pane stands up to it), the posts, the ends
  const fw0 = -(h + e),
    fw1 = h + e,
    top = s.topRail && zTop >= s.topFrom ? zTop - s.topRail : zTop;
  if (s.bottom) slab(lo, hi, z0, z0 + s.bottom, fw0, fw1, FRAME_C);
  for (const [a, b] of s.rails) slab(lo, hi, a, b, fw0, fw1, FRAME_C);
  if (top < zTop) slab(lo, hi, top, zTop, fw0 - s.topW, fw1 + s.topW, FRAME_C);
  for (const [a, b, c] of s.posts) slab(a, b, z0 + s.bottom, top, fw0, fw1, c || FRAME_C);
  if (s.ends) {
    slab(lo, lo + s.ends, z0 + s.bottom, top, fw0, fw1, FRAME_C);
    slab(hi - s.ends, hi, z0 + s.bottom, top, fw0, fw1, FRAME_C);
  }
  // the lettering on the face the camera sees: the way along the line that goes right on the screen
  if (s.texts.length) {
    const ltr = P(hi, 0, 0)[0] >= P(lo, 0, 0)[0] ? 1 : -1,
      wt = near * (h + e + 0.002 * M);
    for (const t of s.texts) {
      if (t.top > zTop + 1e-6) continue;
      const cols = [...t.text].length * 6 - 1,
        len = cols * t.q;
      const left = t.align === "left" ? (ltr > 0 ? t.u0 : t.u1) : (t.u0 + t.u1) / 2 - (ltr * len) / 2;
      const at = k => left + ltr * k * t.q; // the screen-left edge of column k
      const path = new Path2D(),
        cell = (k0, k1, za, zb) => {
          const ua = Math.min(at(k0), at(k1)),
            ub = Math.max(at(k0), at(k1)),
            pts = [P(ua, wt, za), P(ub, wt, za), P(ub, wt, zb), P(ua, wt, zb)];
          grow(bb, pts);
          path.moveTo(...pts[0]);
          for (let n = 1; n < 4; n++) path.lineTo(...pts[n]);
          path.closePath();
        };
      [...t.text].forEach((ch, i) =>
        (FONT[ch] || FONT[" "]).forEach((row, r) =>
          [...row].forEach((v, k) => {
            if (v === "1") cell(i * 6 + k, i * 6 + k + 1, t.top - (r + 1) * t.qz, t.top - r * t.qz);
          }),
        ),
      );
      for (const [k, z, sz] of t.dots) {
        const u = at(k),
          d = sz / t.q / 2;
        cell(k - d, k + d, z - sz / 2, z + sz / 2);
      }
      parts.push({ path, fill: col(t.c || [246, 248, 248]) });
    }
  }
  handles(near);
  const fp = ax === 1 ? fpOf(lo, c - 0.01, hi, c + 0.01, z0, zTop) : fpOf(c - 0.01, lo, c + 0.01, hi, z0, zTop);
  const mid = (lo + hi) / 2;
  return {
    d: ax === 1 ? depth(mid, c) : depth(c, mid),
    parts,
    bb,
    fp,
    fpE: s.wall ? 0.12 : 0,
    plane: { ax, c, lo, hi },
  };
}
function ellipsePath(x, y, rx) {
  const p = new Path2D();
  p.ellipse(x, y, rx, rx / 2, 0, 0, Math.PI * 2);
  return p;
}
function cylShape(s) {
  const [x, y] = s.at,
    [bx, by] = px(x, y, 0),
    [, ty] = px(x, y, s.h),
    rx = s.r * PX;
  const body = new Path2D();
  body.rect(bx - rx, ty, rx * 2, by - ty);
  const dark = shade(s.c, 0.82);
  return {
    d: depth(x, y),
    bb: [bx - rx, ty - rx / 2, bx + rx, by + rx / 2],
    fp: fpOf(x - s.r, y - s.r, x + s.r, y + s.r, 0, s.h),
    parts: [
      { path: body, fill: dark },
      { path: ellipsePath(bx, by, rx), fill: dark },
      { path: ellipsePath(bx, ty, rx), fill: shade(s.c, 1.05) },
    ],
  };
}
function ballShape(s) {
  const [x, y, z] = s.at,
    [sx, sy] = px(x, y, z),
    r = s.r * PX;
  const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
  g.addColorStop(0, shade(s.c, 1.3));
  g.addColorStop(1, shade(s.c, 0.8));
  const p = new Path2D();
  p.arc(sx, sy, r, 0, Math.PI * 2);
  return {
    d: depth(x, y),
    bb: [sx - r, sy - r, sx + r, sy + r],
    parts: [{ path: p, fill: g }],
    fp: fpOf(x - s.r, y - s.r, x + s.r, y + s.r, z - s.r * 0.8, z + s.r),
  };
}
// a picture standing on its footprint: as wide as the footprint's diagonal, its anchor on the footprint's lowest corner
// (`z`: standing that high, on a step)
function spriteShape(o, q) {
  const meta = PIECES[o.piece],
    z = o.z || 0;
  let y = -Infinity;
  for (const [cx, cy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    y = Math.max(y, px(o.ci + (cx * o.L) / 2, o.cj + (cy * o.D) / 2, z)[1]);
  const x = px(o.ci, o.cj, z)[0],
    w = (o.L + o.D) * PX,
    sc = w / meta.w,
    lift = ((o.lift || 0) * PX) / 32;
  const flip = !!o.flip !== (q % 2 === 1);
  const left = flip ? x - (meta.w - meta.anchor[0]) * sc : x - meta.anchor[0] * sc,
    top = y - lift - meta.anchor[1] * sc;
  const sh = o.flat ? null : { at: px(o.ci, o.cj, z), rx: (o.L + o.D) * 0.36 * PX, a: 0.16 };
  return {
    d: depth(o.ci, o.cj) + z * 0.001,
    sprite: o,
    x,
    y: y - lift,
    sc,
    flip,
    meta,
    bb: [left, top, left + meta.w * sc, top + meta.h * sc],
    sh,
    fp: fpOf(
      o.ci - o.L / 2,
      o.cj - o.D / 2,
      o.ci + o.L / 2,
      o.cj + o.D / 2,
      z,
      z + Math.max(0.3, (meta.anchor[1] * sc - ((o.L + o.D) * PX) / 4) / ZPX),
    ),
  };
}
// A padlock on a closed room (Staff Only): drawn flat to the screen on the room's grey block (at height z), as big as a
// quarter of the room's smaller side: a dark slate body with rounded corners (a little lighter at the top), a steel
// shackle, a pale keyhole, a soft shadow under it on the block
function padlock(i, j, z, size) {
  const fp = fpOf(i - 0.05, j - 0.05, i + 0.05, j + 0.05, z, z + 0.02);
  return {
    kind: "custom",
    fp,
    at: [i, j],
    build() {
      const [x, y] = px(i, j, z),
        w = Math.min(size * 0.26, 2.3) * PX,
        h = w * 0.8,
        r = w * 0.2;
      const bx = x - w / 2,
        by = y - h * 0.55,
        sw = w * 0.6,
        sh = w * 0.5,
        th = w * 0.115;
      const draw = g => {
        g.save();
        // its shadow on the block
        g.beginPath();
        g.ellipse(x, by + h + w * 0.05, w * 0.6, w * 0.15, 0, 0, Math.PI * 2);
        g.fillStyle = "rgba(30,36,52,.16)";
        g.fill();
        // the shackle: a steel arch over the body, its ends inside it
        g.beginPath();
        g.lineWidth = th;
        g.strokeStyle = "#6b7382";
        g.lineCap = "butt";
        g.moveTo(x - sw / 2 + th / 2, by + r);
        g.lineTo(x - sw / 2 + th / 2, by - sh + sw / 2);
        g.arc(x, by - sh + sw / 2, sw / 2 - th / 2, Math.PI, 0);
        g.lineTo(x + sw / 2 - th / 2, by + r);
        g.stroke();
        // the body: dark slate, rounded, a little lighter at the top
        const body = g.createLinearGradient(0, by, 0, by + h);
        body.addColorStop(0, "#434b5c");
        body.addColorStop(1, "#2a303d");
        g.beginPath();
        g.moveTo(bx + r, by);
        g.lineTo(bx + w - r, by);
        g.quadraticCurveTo(bx + w, by, bx + w, by + r);
        g.lineTo(bx + w, by + h - r);
        g.quadraticCurveTo(bx + w, by + h, bx + w - r, by + h);
        g.lineTo(bx + r, by + h);
        g.quadraticCurveTo(bx, by + h, bx, by + h - r);
        g.lineTo(bx, by + r);
        g.quadraticCurveTo(bx, by, bx + r, by);
        g.closePath();
        g.fillStyle = body;
        g.fill();
        // the keyhole: pale, a round head and a slot widening down
        const ky = by + h * 0.42,
          kr = w * 0.085;
        g.beginPath();
        g.arc(x, ky, kr, 0, Math.PI * 2);
        g.moveTo(x - kr * 0.45, ky);
        g.lineTo(x + kr * 0.45, ky);
        g.lineTo(x + kr * 0.8, ky + h * 0.3);
        g.lineTo(x - kr * 0.8, ky + h * 0.3);
        g.closePath();
        g.fillStyle = "#dfe3ea";
        g.fill();
        g.restore();
      };
      return {
        d: depth(i, j) + z * 0.001,
        bb: [bx - w * 0.12 - 2, by - sh - th - 2, bx + w * 1.12 + 2, by + h + w * 0.22 + 2],
        fp,
        parts: [{ draw }],
      };
    },
  };
}
// while the camera turns, a thing smaller on screen than this (screen pixels) is left out of its frames
const LOD = 0.9;
function solidShape(s, q) {
  if (s.kind === "sprite") return img[s.o.piece] ? spriteShape(s.o, q) : null;
  if (s.kind === "sofa") {
    const sh = sofaShape(s, { px, depth, VC, VS, PX, ZPX, ctx, CX, CY, exact: exactTurn });
    sh.bake = exactTurn;
    return sh;
  }
  if (s.kind === "recwall") {
    // shown while the wall's inner face looks at the camera (then the wall stands tall)
    const show = frontness([-1, 0]),
      sh = Reception.wall(s.R, M, px, show);
    const { i, j0, j1 } = s.R.sign;
    if (show < 0.02) {
      const [cx, cy] = px(i, (j0 + j1) / 2, 0);
      sh.bb = [cx, cy, cx + 0.01, cy + 0.01];
    }
    return {
      d: depth(i, (j0 + j1) / 2),
      bb: sh.bb,
      parts: sh.parts,
      fp: fpOf(i - 0.01, j0, i + 0.01, j1, 0, 2.45 * M),
      fpE: 0.12,
      plane: { ax: 0, c: i, lo: j0, hi: j1 },
    };
  }
  if (s.kind === "recend") {
    // (the room's end wall: shown while its inner face, to the north, looks at the camera)
    const show = frontness([0, -1]),
      sh = Reception.endWall(s.R, M, px, show);
    const { j, i0, i1 } = s.R.end;
    if (show < 0.02) {
      const [cx, cy] = px((i0 + i1) / 2, j, 0);
      sh.bb = [cx, cy, cx + 0.01, cy + 0.01];
    }
    return {
      d: depth((i0 + i1) / 2, j),
      bb: sh.bb,
      parts: sh.parts,
      fp: fpOf(i0, j - 0.01, i1, j + 0.01, 0, 2.45 * M),
      fpE: 0.12,
      plane: { ax: 1, c: j, lo: i0, hi: i1 },
    };
  }
  if (s.kind === "mesh") {
    // (a thing hung on a wall that stands tall only at the back of the view, `onWall` its outward normal: shown only
    // while the wall stands up to its top)
    if (s.onWall && wallTop({ n: s.onWall }) < s.fp[5] - 0.01) {
      const [cx, cy] = px((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2, 0);
      return {
        d: depth((s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2),
        parts: [],
        bb: [cx, cy, cx + 0.01, cy + 0.01],
        fp: s.fp,
      };
    }
    const sh = meshShape(s, {
      px,
      depth,
      VC,
      VS,
      PX,
      ZPX,
      ctx,
      lod: exactTurn ? 0 : LOD / cam.z,
      hair: 1 / cam.z,
      grain: GRAIN,
    });
    sh.bake = exactTurn;
    if (s.fpE) sh.fpE = s.fpE; // (laptops come and go: the picture is of the ones open, see drawBaked)
    if (s.onWall) {
      const f = s.fp;
      sh.plane = s.onWall[0]
        ? { ax: 0, c: (f[0] + f[1]) / 2, lo: f[2], hi: f[3] }
        : { ax: 1, c: (f[2] + f[3]) / 2, lo: f[0], hi: f[1] };
    }
    return sh;
  } // painted once per zoom step
  if (s.kind === "custom") {
    // drawn in code (cooler.js); one hung on a column or wall shows while it stands up to it (onWall: its normal)
    if (s.onWall && wallTop({ n: s.onWall }) < s.fp[5] - 0.01) {
      const [cx, cy] = px(s.at[0], s.at[1], 0);
      return { d: depth(s.at[0], s.at[1]), parts: [], bb: [cx, cy, cx + 0.01, cy + 0.01], fp: s.fp };
    }
    // (what is put on a wall is painted once into its own picture while the camera stands)
    const sh = s.build({ px, depth, VC, VS, PX, ZPX });
    if (s.bakeable) sh.bake = exactTurn;
    return sh;
  }
  if (s.kind === "vase")
    return {
      d: depth(s.at[0], s.at[1]),
      bb: vaseBox(s, px, PX, ZPX),
      live: s,
      fp: fpOf(s.at[0] - 0.42, s.at[1] - 0.42, s.at[0] + 0.42, s.at[1] + 0.42, 0, 3),
    }; // drawn afresh each frame
  if (s.kind === "pane") return paneShape(s);
  if (s.kind === "table") {
    const sh = tableShape(s);
    sh.bake = exactTurn;
    return sh;
  }
  return s.kind === "box" ? boxShape(s) : s.kind === "cyl" ? cylShape(s) : ballShape(s);
}
let exactTurn = true;
function buildView(a) {
  setTurn(a);
  exactTurn = Math.abs(a - Math.round(a / (Math.PI / 2)) * (Math.PI / 2)) < 1e-9;
  const { L } = world,
    q = quarterOf(a),
    shapes = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  // While the camera turns close in, what is well off the screen is not made at all (its place on the floor, kept from
  // when it was last made, says where it is); with the whole floor in view (following it) nothing is left out
  const cull = !exactTurn && !camera.following && W > 0;
  const m = Math.max(160 / cam.z, 130),
    vx0 = cam.x - W / 2 / cam.z - m,
    vx1 = cam.x + W / 2 / cam.z + m,
    vy0 = cam.y - H / 2 / cam.z - m,
    vy1 = cam.y + H / 2 / cam.z + m;
  const away = f => {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (const x of [f[0], f[1]])
      for (const y of [f[2], f[3]])
        for (const z of [f[4], f[5]]) {
          const [sx, sy] = px(x, y, z);
          if (sx < x0) x0 = sx;
          if (sx > x1) x1 = sx;
          if (sy < y0) y0 = sy;
          if (sy > y1) y1 = sy;
        }
    return x1 < vx0 || x0 > vx1 || y1 < vy0 || y0 > vy1;
  };
  // (the first floor seen from the second: only its part under the void is drawn, so only that is made)
  const outside = (x0, y0, x1, y1) =>
    lowerMode &&
    !LOWER_PART.some(
      ([a, b, c, d]) =>
        x1 > a * M - 0.15 * M && x0 < c * M + 0.15 * M && y1 > b * M - 0.15 * M && y0 < d * M + 0.15 * M,
    );
  for (const s of world.solids) {
    if (cull && s.wfp && away(s.wfp)) continue;
    if (
      s.wfp &&
      outside(
        (s.wfp[0] + s.wfp[1]) / 2,
        (s.wfp[2] + s.wfp[3]) / 2,
        (s.wfp[0] + s.wfp[1]) / 2,
        (s.wfp[2] + s.wfp[3]) / 2,
      )
    )
      continue;
    if (lowerMode ? s.mainOnly : s.lowerOnly) continue; // (the first floor seen by itself, or from the second)
    // what is painted into its own picture keeps its shape (and that picture) per standing turn, so a floor rebuilt
    // by the admin panel does not paint the sofa and the stairs afresh
    let sh;
    if (exactTurn && (s.kind === "mesh" || s.kind === "sofa")) {
      const kept = s.kept || (s.kept = new Map());
      // (per quarter: the camera's angle grows on past a full turn, the same view at a + 2π)
      const key = lowerMode ? `low${q}` : q;
      sh = kept.get(key);
      if (!sh) kept.set(key, (sh = solidShape(s, q)));
    } else sh = solidShape(s, q);
    if (!sh && s.kind === "sprite") {
      // the picture is not here yet: plain shapes stand in for it
      const o = s.o;
      for (const t of s.stand ||
        (s.stand = shapesOf(o, o.ci - o.L / 2, o.cj - o.D / 2, o.ci + o.L / 2, o.cj + o.D / 2)))
        shapes.push(solidShape(t, q));
      continue;
    }
    if (sh && sh.fp && !s.wfp) s.wfp = sh.fp;
    if (sh) sh.src = s;
    shapes.push(sh);
  }
  const shadows = shapes.flatMap(s => s.ground || []);
  // at a quarter turn (the camera standing) the true back-to-front order, else (while turning) by the middles
  // the true back-to-front order, at a standing camera and in every frame of a turn alike
  const exact = exactTurn;
  const o = orderShapes(shapes);
  shapes.length = 0;
  shapes.push(...o.list);
  const grid = o.grid,
    after = o.after;
  for (const s of shapes) {
    if (s.bb[0] < bb[0]) bb[0] = s.bb[0];
    if (s.bb[1] < bb[1]) bb[1] = s.bb[1];
    if (s.bb[2] > bb[2]) bb[2] = s.bb[2];
    if (s.bb[3] > bb[3]) bb[3] = s.bb[3];
  }
  // the floor: the building's shadow, the floors tinted by the room colour with a fine plank grid, the rugs, the names
  const ground = [];
  // (the second floor casts none: the first floor's part shows under it, and the shadow lay over that)
  for (const r of world.n === 2 ? [] : L.rooms) {
    if (r.hole) continue; // (an opening down to the floor below: no floor, no shadow)
    const c = [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0 + r.w, r.j0 + r.d],
      [r.i0, r.j0 + r.d],
    ];
    ground.push({ path: pathOf(c.map(p => px(p[0], p[1], -0.25 * M))), fill: "rgba(40,55,85,.10)" });
  }
  for (const r of [...L.rooms].sort((p, s) => (p.nested ? 1 : 0) - (s.nested ? 1 : 0))) {
    if (r.hole) continue;
    const pts = [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0 + r.w, r.j0 + r.d],
      [r.i0, r.j0 + r.d],
    ].map(p => px(p[0], p[1], 0));
    grow(bb, pts);
    // v1's floor: oak boards (tiles in a kitchen) with a wash of the room's colour
    const floor = pathOf(pts);
    ground.push({ path: floor, tex: r.kitchen ? "tex-kitchen-tile" : "tex-floor-oak" });
    if (r.tint) ground.push({ path: floor, fill: r.tint });
    // and v1's shade along the walls at the back, fading out 0.9 tiles into the room
    if (r.walls === false) continue;
    for (const [side, n] of Object.entries(NORMAL)) {
      const nu = n[0] * VC - n[1] * VS,
        nv = n[0] * VS + n[1] * VC;
      if (nu + nv > -1e-6) continue;
      const i1 = r.i0 + r.w,
        j1 = r.j0 + r.d;
      const [A, B] = {
        j0: [
          [r.i0, r.j0],
          [i1, r.j0],
        ],
        j1: [
          [r.i0, j1],
          [i1, j1],
        ],
        i0: [
          [r.i0, r.j0],
          [r.i0, j1],
        ],
        i1: [
          [i1, r.j0],
          [i1, j1],
        ],
      }[side];
      const A2 = [A[0] - n[0] * 0.9, A[1] - n[1] * 0.9],
        B2 = [B[0] - n[0] * 0.9, B[1] - n[1] * 0.9];
      const [ax, ay] = px((A[0] + B[0]) / 2, (A[1] + B[1]) / 2),
        [bx, by] = px((A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2);
      const g = ctx.createLinearGradient(ax, ay, bx, by);
      // (darker right at the wall's foot, where it meets the floor)
      g.addColorStop(0, "rgba(45,30,18,.36)");
      g.addColorStop(0.2, "rgba(60,40,20,.16)");
      g.addColorStop(1, "rgba(60,40,20,0)");
      ground.push({ path: pathOf([A, B, B2, A2].map(p => px(p[0], p[1]))), fill: g });
    }
  }
  // the light of the north wall's windows on the floor: a pale patch per pane, slanting a little, fading into the
  // room; as strong as the day is bright at the moment shown (lightNow: none at night). Daylight is white, never
  // yellow: lightening a wooden or an olive floor alone left a tan patch, so the floor's own colour is taken out
  // under the light first (grey: the gradient's share of it), and the light is a shade cool
  for (const [a, b] of world.n === 1 ? WINDOWS1 : WINDOWS2) {
    const n = Math.max(1, Math.round((b - a) / 1.1)),
      w = (b - a) / n,
      y0 = 0.13 * M,
      len = 3.4 * M,
      slant = 0.8 * M;
    for (let k = 0; k < n; k++) {
      const x0 = (a + k * w + 0.06) * M,
        x1 = (a + (k + 1) * w - 0.06) * M;
      const path = pathOf(
        [
          [x0, y0],
          [x1, y0],
          [x1 + slant, y0 + len],
          [x0 + slant, y0 + len],
        ].map(p => px(p[0], p[1], 0.004)),
      );
      const [ax, ay] = px((x0 + x1) / 2, y0),
        [bx, by] = px((x0 + x1) / 2 + slant, y0 + len);
      const g = ctx.createLinearGradient(ax, ay, bx, by);
      g.addColorStop(0, "rgba(238,244,255,.5)");
      g.addColorStop(0.5, "rgba(238,244,255,.24)");
      g.addColorStop(1, "rgba(238,244,255,0)");
      const grey = ctx.createLinearGradient(ax, ay, bx, by);
      grey.addColorStop(0, "rgba(128,128,128,1)");
      grey.addColorStop(0.5, "rgba(128,128,128,.6)");
      grey.addColorStop(1, "rgba(128,128,128,0)");
      ground.push({
        draw(c) {
          const sun = lightNow().sun;
          if (sun < 0.02) return;
          c.globalAlpha = sun;
          c.globalCompositeOperation = "saturation";
          c.fillStyle = grey;
          c.fill(path);
          c.globalCompositeOperation = "screen";
          c.fillStyle = g;
          c.fill(path);
          c.globalCompositeOperation = "source-over";
          c.globalAlpha = 1;
        },
      });
    }
  }
  ground.push(...shadows); // shadows of code-drawn furniture, on the floor
  const rec = world.solids.find(s => s.kind === "recwall");
  if (rec) ground.push(...Reception.ground(rec.R, px, PX));
  for (const t of ["tex-floor-oak", "tex-kitchen-tile"]) load(t);
  const rugs = [];
  for (const f of world.flats) {
    if (f.sprite) {
      if (img[f.sprite.piece]) rugs.push(spriteShape(f.sprite, q));
      continue;
    }
    const [x0, y0, x1, y1] = f.b;
    if (f.round) {
      const [x, y] = px((x0 + x1) / 2, (y0 + y1) / 2, 0.01);
      ground.push({ path: ellipsePath(x, y, ((x1 - x0) / 2) * PX), fill: f.c });
    } else
      ground.push({
        path: pathOf(
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ].map(p => px(p[0], p[1], 0.01)),
        ),
        fill: f.c,
      });
  }
  // (one plate per name: a room made of several pieces is named once, at the piece marked `sub` if there is one)
  const named = L.rooms.filter(r => (r.label || r.card) && !r.noName),
    keep = new Map();
  for (const r of named) if (!keep.has(r.name) || (r.sub && !keep.get(r.name).sub)) keep.set(r.name, r);
  const names = named
    .filter(r => keep.get(r.name) === r)
    .map(r => {
      const [x, y] = r.label || [r.i0 + r.w / 2, r.j0 + r.d / 2];
      // (plain: a plate that does not open under the pointer: the locked rooms, the marks)
      return {
        at: px(x, y, 0),
        key: r.name,
        name: r.name,
        plan: r.caption || r.plan || "",
        hue: r.tint ? r.tint.slice(0, 7) : "#ffffff",
        plain: /staff only/i.test(`${r.caption || r.plan || ""} ${r.name || ""}`),
      };
    });
  for (const m of world.marks)
    names.push({ at: px(m.x * M, m.y * M, m.z * M), name: m.name, plan: "", hue: "#fbbf24", plain: true });
  return { a, q, shapes, ground, rugs, names, bb, exact, grid, after };
}
// the shapes for the camera's turn: kept per quarter while the camera stands, made afresh each frame while it turns
function currentView() {
  const still = cam.a === cam.aTo;
  if (!still) return buildView(cam.a);
  const q = quarter() + (lowerMode ? "low" : "");
  let v = world.views.get(q);
  // pictures arriving while the page loads remake the shapes at most four times a second
  // (the same quarter a full turn on is the same view: the angle grows on as the camera goes round)
  if (!v || quarterOf(v.a) !== quarterOf(cam.a) || (v.fresh !== fresh && performance.now() - v.made > 250)) {
    v = buildView(cam.a);
    v.fresh = fresh;
    v.made = performance.now();
    world.views.set(q, v);
  }
  return v;
}

// The views of every quarter of both floors (and of the first floor's part seen from the second) made ahead, one at a
// time while the page is idle and the camera stands: the first turn to a quarter then finds it made, no long frame
// at its end
function prewarm() {
  const jobs = [];
  for (const n of [1, 2])
    for (let k = 0; k < 4; k++) {
      jobs.push([n, k, false]);
      if (n === 1) jobs.push([1, k, true]);
    }
  const one = () => {
    const [n, k, low] = jobs[0],
      w = worlds.get(n);
    if (!w) {
      jobs.shift();
      return;
    }
    const key = k + (low ? "low" : ""),
      had = w.views.get(key);
    if (had && had.fresh === fresh) {
      jobs.shift();
      return;
    }
    const keep = { world, view, lowerMode, stretch };
    world = w;
    lowerMode = low;
    setStretch(low ? STRETCH : null);
    try {
      const v = buildView((k * Math.PI) / 2);
      v.fresh = fresh;
      v.made = performance.now();
      w.views.set(key, v);
    } finally {
      world = keep.world;
      view = keep.view;
      lowerMode = keep.lowerMode;
      setStretch(keep.stretch);
      setTurn(cam.a);
    }
    jobs.shift();
  };
  const idle =
    window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 10, didTimeout: false }), 200));
  const step = dl => {
    // (not while the camera turns or the admin panel edits a floor)
    if (cam.a === cam.aTo && !pendingCustom && jobs.length && (dl.timeRemaining() > 8 || dl.didTimeout)) one();
    if (jobs.length) idle(step, { timeout: 400 });
  };
  idle(step, { timeout: 400 });
}

// ---------- drawing ----------
let base = [1, 0, 0]; // the camera transform: scale, shift x, shift y (device pixels)
const blot = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"),
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(30,40,70,1)");
  r.addColorStop(0.6, "rgba(30,40,70,.55)");
  r.addColorStop(1, "rgba(30,40,70,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return c;
})();
function shadowAt(x, y, rx, a) {
  ctx.globalAlpha = a;
  ctx.drawImage(blot, x - rx, y - rx / 2, rx * 2, rx);
  ctx.globalAlpha = 1;
}
// v1's floor textures as patterns laid on the floor's tiles (one picture per 4 x 4 tiles, as in v1), from a halved
// copy close to its size on screen, so the boards neither shimmer nor cost a full-size picture per frame
const textures = new Map();
function texture(name, px) {
  const im = img[name];
  if (!im) return null;
  let t = textures.get(name);
  if (!t) {
    const levels = [im];
    while (levels[levels.length - 1].width > 16) {
      const src = levels[levels.length - 1],
        c = document.createElement("canvas");
      c.width = src.width / 2;
      c.height = src.height / 2;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(src, 0, 0, c.width, c.height);
      levels.push(c);
    }
    textures.set(name, (t = levels.map(c => ({ w: c.width, pat: ctx.createPattern(c, "repeat") }))));
  }
  let k = 0;
  while (k + 1 < t.length && t[k + 1].w >= px) k++;
  return t[k];
}
const texNow = {};
function layTextures() {
  // the floor's tiles in camera space (this turn), then the picture's pixels in tiles
  const a = (VC - VS) * PX,
    b = ((VC + VS) * PX) / 2,
    c = -(VS + VC) * PX,
    d = ((VC - VS) * PX) / 2,
    [e, f] = px(0, 0);
  const onScreen = 4 * Math.hypot(a, b) * cam.z * dpr;
  for (const name of ["tex-floor-oak", "tex-kitchen-tile"]) {
    const t = texture(name, onScreen);
    texNow[name] = t ? t.pat : null;
    if (t) {
      const k = 4 / t.w;
      t.pat.setTransform(new DOMMatrix([a * k, b * k, c * k, d * k, e, f]));
    }
  }
}
// felt and fabric: a fine speckle over the colour, one device pixel per dot whatever the zoom
const GRAIN = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d");
  let s = 977;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 1400; k++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.05 + r() * 0.08})` : `rgba(255,255,255,${0.04 + r() * 0.07})`;
    g.fillRect(Math.floor(r() * 96), Math.floor(r() * 96), 1, 1);
  }
  return ctx.createPattern(c, "repeat");
})();
function paint(parts, g = ctx) {
  // (a colour set again as it is costs as much as a new one: the canvas reads the text each time)
  let fs = null,
    ss = null,
    moved = false;
  const lw0 = g.lineWidth,
    [k, e, f] = base;
  for (const p of parts) {
    if (p.T) {
      // a face as a rectangle in its plane (stairs.js boxesShape, while the camera turns): the plane's map on the camera's
      if (p.lap && !p.lap.on) continue;
      const T = p.T,
        R = p.R;
      g.setTransform(k * T[0], k * T[1], k * T[2], k * T[3], k * T[4] + e, k * T[5] + f);
      moved = true;
      if (p.fill) {
        if (p.fill !== fs) g.fillStyle = fs = p.fill;
        g.fillRect(R[0], R[1], R[2], R[3]);
      }
      if (p.stroke) {
        // (the hairline over the seams no wider than elsewhere: measured along the plane's longer axis on screen)
        if (p.stroke !== ss) g.strokeStyle = ss = p.stroke;
        g.lineWidth = lw0 / Math.max(1e-6, Math.hypot(T[0], T[1]), Math.hypot(T[2], T[3]));
        g.strokeRect(R[0], R[1], R[2], R[3]);
      }
      continue;
    }
    if (moved) {
      g.setTransform(k, 0, 0, k, e, f);
      g.lineWidth = lw0;
      moved = false;
    }
    if (p.draw) {
      p.draw(g);
      fs = ss = null;
      continue;
    }
    if (p.lw && p.stroke && !p.fill) {
      const w = g.lineWidth;
      g.lineWidth = p.lw;
      g.strokeStyle = ss = p.stroke;
      g.stroke(p.path);
      g.lineWidth = w;
      continue;
    }
    if (p.lap && !p.lap.on) continue; // a laptop shows only while someone sits at it
    if (p.alpha !== undefined && p.alpha !== 1) g.globalAlpha = p.alpha;
    if (p.tex) {
      g.fillStyle = fs = texNow[p.tex] || "#4a413d";
      g.fill(p.path);
    } else if (p.fill) {
      if (p.fill !== fs) g.fillStyle = fs = p.fill;
      g.fill(p.path);
    }
    if (p.over) {
      if (p.over !== fs) g.fillStyle = fs = p.over;
      g.fill(p.path);
    }
    if (p.grain && GRAIN) {
      g.fillStyle = fs = GRAIN;
      g.fill(p.path);
    }
    if (p.stroke) {
      if (p.stroke !== ss) g.strokeStyle = ss = p.stroke;
      g.stroke(p.path);
    }
    if (p.alpha !== undefined && p.alpha !== 1) g.globalAlpha = 1;
  }
  if (moved) {
    g.setTransform(k, 0, 0, k, e, f);
    g.lineWidth = lw0;
  }
}
// A shape with very many parts (the hall sofa: thousands of velvet quads and leaves) is painted once into its own
// picture at a zoom step (2^(1/4), rounded up so it is never blurred) and a frame only copies it; a few are
// repainted per frame when the zoom moves to another step, the others are scaled from their last picture meanwhile.
// A shape with laptops on it (they come when someone sits down and go when they get up): its picture is of the ones
// open now, painted again when one opens or shuts.
// The pictures are kept within a budget of memory: zoomed in and moved about the floor, every thing passed had a big
// picture of its own left behind (hundreds of megabytes after a while); past the budget the ones not drawn for the
// longest are given back.
// (bakeLeft: the milliseconds of painting pictures this frame may still take; the time counted is the pictures' own,
// not the frame's: counted from the frame's start, a slow phone spent it on the rest and baked almost nothing, and so
// painted hundreds of things anew every frame for good. bakeMore: the camera stood still since the last frame: more of
// the frame for the pictures (they cost about what painting the things directly does, and only once), not all of it
// (after a turn hundreds want theirs at once: one long frame)
let bakeLeft = 0,
  bakeMore = false,
  bakedPx = 0,
  frameNo = 0,
  camWas = "";
const bakedPics = new Set();
const BAKE_MAX =
  (navigator.deviceMemory && navigator.deviceMemory <= 4) || matchMedia("(pointer: coarse)").matches ? 16e6 : 40e6;
function trimBaked() {
  const old = [...bakedPics].filter(s => s.cache && s.cache.used < frameNo).sort((a, b) => a.cache.used - b.cache.used);
  for (const s of old) {
    if (bakedPx <= BAKE_MAX * 0.75) break;
    bakedPx -= s.cache.px;
    s.cache.c.width = s.cache.c.height = 0;
    s.cache = null;
    bakedPics.delete(s);
  }
}
function lapsOpen(s) {
  let L = s.lapsOf;
  if (L === undefined) {
    const set = new Set();
    for (const p of s.parts) if (p.lap) set.add(p.lap);
    L = s.lapsOf = set.size ? [...set] : null;
  }
  if (!L) return 0;
  let key = 1;
  for (let k = 0; k < L.length; k++) key = (key * 2 + (L[k].on ? 1 : 0)) % 4503599627370449;
  return key;
}
function drawBaked(s) {
  const [k] = base,
    [x0, y0, x1, y1] = s.bb;
  let lvl = Math.pow(2, Math.ceil(Math.log2(k) * 4 - 1e-9) / 4);
  lvl = Math.min(lvl, 2048 / Math.max(1, x1 - x0 + 4), 2048 / Math.max(1, y1 - y0 + 4));
  const c = s.cache,
    sig = lapsOpen(s),
    stale = !c || c.lvl !== lvl || c.sig !== sig;
  // (pictures are painted a few milliseconds' worth a frame: after a turn hundreds of things want theirs at once, and
  // one long frame came at its end; one still without a picture is painted directly till its turn comes)
  if (stale && bakeLeft <= 0) {
    if (!c) {
      paint(s.parts);
      return;
    }
  } else if (stale) {
    const t0 = performance.now();
    const pad = 2,
      w = Math.ceil((x1 - x0) * lvl) + pad * 2,
      h = Math.ceil((y1 - y0) * lvl) + pad * 2;
    const cv2 = (c && c.c) || document.createElement("canvas");
    cv2.width = w;
    cv2.height = h;
    const g = cv2.getContext("2d");
    g.setTransform(lvl, 0, 0, lvl, pad - x0 * lvl, pad - y0 * lvl);
    g.lineWidth = 1 / lvl;
    paint(s.parts, g);
    bakedPx += w * h - (c ? c.px : 0);
    s.cache = {
      c: cv2,
      lvl,
      sig,
      x: x0 - pad / lvl,
      y: y0 - pad / lvl,
      w: w / lvl,
      h: h / lvl,
      px: w * h,
      used: frameNo,
    };
    bakedPics.add(s);
    bakeLeft -= performance.now() - t0;
  }
  const b = s.cache;
  b.used = frameNo;
  ctx.drawImage(b.c, b.x, b.y, b.w, b.h);
}
// a picture at (x, y) in camera space, scaled by sc, maybe mirrored
function blit(pic, meta, x, y, sc, flip) {
  const [k, e, f] = base,
    src = sized(pic, meta.w * sc * k);
  ctx.setTransform(flip ? -k : k, 0, 0, k, e + k * x, f + k * y);
  ctx.drawImage(src, -meta.anchor[0] * sc, -meta.anchor[1] * sc, meta.w * sc, meta.h * sc);
  ctx.setTransform(k, 0, 0, k, e, f);
}
function drawSpriteShape(s) {
  const o = s.sprite,
    pic = picture(o.piece, o.filter);
  if (!pic) return;
  if (s.sh) shadowAt(s.sh.at[0], s.sh.at[1], s.sh.rx, s.sh.a);
  blit(pic, s.meta, s.x, s.y, s.sc, s.flip);
}
// a robot: v1's pictures, chosen by what the person does and which way they look after the camera's turn
// A bench stands against its table, and often against a wall on its other side: the way to a place in its middle is
// along the bench itself, from its end. A person on that way is over the bench: they move along it sitting (as one
// slides along a bench to a place), not walking upright on top of it. The bench under (i, j), or null.
function scootOn(L, i, j) {
  for (const s of L.benches || []) if (i > s.b[0] && i < s.b[2] && j > s.b[1] && j < s.b[3]) return s;
  return null;
}
// A person sitting with their back to the camera: six of v1's people have a picture of that (sitting, seen from
// behind); each of the others takes the one of the person most like them from behind (the red helmets, the white heads
// with headphones, the plain white heads, the rainbow heads; the black hoodie the plain one darkened). They used to
// take the walkers' back, a plain white robot standing: it stood out from behind its chair and stood on a bench.
const SEATED_BACKS = ["checker", "commenter", "joiner", "poster", "reels", "scout"];
const SEATED_BACK = {
  ceo: "checker",
  critic: "checker",
  developer: "checker",
  "friday-review": "checker",
  "layout-reviewer": "checker",
  qa: "checker",
  "rule-reviewer": "checker",
  "text-reviewer": "checker",
  likes: "commenter",
  mentions: "commenter",
  marketer: "commenter",
  finance: "joiner",
  "friday-cleanup": "joiner",
  "incident-check": "joiner",
  "lead-dev": "joiner",
  analyst: "scout",
  "analyst-plain": "scout",
  "images-reviewer": "scout",
  learner: "scout",
  researcher: "scout",
};
const SEATED_BACK_FILTER = { "lead-dev": "brightness(0.3)" };
function drawRobot(rb, t, q) {
  // a person sitting at a chair faces its table (the chair's own way); one moving along a bench sits on it, facing
  // its table (scootOn); anyone else stands
  const desk = rb.sitAt && !rb.moving ? rb.sitAt : rb.scoot || null;
  const seated = !!desk;
  const av = avatarOf(rb),
    sp = av || rb.sprite;
  let name,
    flip = false,
    lift = 0,
    h = ROBOT_H,
    filter = null;
  const [x, y] = rb.at;
  if (rb.moving && !rb.scoot) {
    // the step on screen, from the step on the floor turned with the camera (not from the screen, which moves when panned)
    const was = rb.was;
    if (was && was.a === cam.a) {
      const sx = x - was.x,
        sy = y - was.y;
      if (sx * sx + sy * sy > 1e-6) {
        rb.away = sy < 0;
        rb.right = sx > 0;
      }
    }
    rb.was = { x, y, a: cam.a };
    const k = Math.floor(t * 4) % 2;
    name = rb.away ? (av ? `${av}-away${k ? 1 : 2}` : "master-back-right") : `${sp}-${k ? "walk1" : "walk2"}`;
    flip = rb.away ? !rb.right : rb.right;
    lift = Math.abs(Math.sin(t * 8)) * 1.5;
  } else {
    rb.was = null;
    // which way the seated person looks: v1's flip (the i axis) and back (the minus side), turned with the camera
    const sFlip = desk ? desk.flip : rb.flip,
      sBack = desk ? desk.back : rb.back;
    const dir0 = sFlip ? [sBack ? -1 : 1, 0] : [0, sBack ? -1 : 1];
    const c = Math.round(Math.cos((q * Math.PI) / 2)),
      s2 = Math.round(Math.sin((q * Math.PI) / 2));
    const du = dir0[0] * c - dir0[1] * s2,
      dv = dir0[0] * s2 + dir0[1] * c;
    flip = Math.abs(du) > Math.abs(dv);
    if (seated) {
      // facing the camera: typing; turned away: sitting seen from behind, their own picture of it or the one of the
      // person most like them (a front picture there put the laptop they look at behind them, under them)
      if (du + dv > 0) name = `${sp}-typing`;
      else if (PIECES[`${sp}-back`]) name = `${sp}-back`;
      else {
        name = `${SEATED_BACK[rb.sprite] || "joiner"}-back`;
        filter = SEATED_BACK_FILTER[rb.sprite] || null;
      }
      h = ROBOT_H * 0.84;
      lift = 9;
    } else name = `${sp}-idle`;
  }
  // only v1's robots: a pose without its picture (or not loaded yet) shows the person standing, as v1 does, and a
  // person with no picture at all is not drawn
  let meta = PIECES[name],
    pic = meta && picture(name, filter, rb.color);
  if (!pic) {
    name = `${sp}-idle`;
    meta = PIECES[name];
    pic = meta && picture(name, null, rb.color);
    h = ROBOT_H;
    lift = 0;
  }
  if (!pic) {
    rb.hit = null;
    return;
  }
  // (a person sitting: the shadow under them on the seat, not on the floor below, where it lay apart from them on a bench)
  shadowAt(x, seated ? y - lift : y, (seated ? 0.3 : 0.38) * PX, 0.2);
  blit(pic, meta, x, y - lift, h / meta.h, flip);
  // the avatar's halo over the head, floating slowly up and down (each one in its own time)
  const halo = av && meta.halo && PIECES[`${av}-halo`];
  if (halo) {
    const sc = h / meta.h,
      bob = Math.sin(t * 2.2 + (rb.no || 0)) * 2.4;
    blit(
      img[`${av}-halo`],
      halo,
      x + (meta.halo[0] - meta.anchor[0]) * sc,
      y - lift - (meta.anchor[1] - meta.halo[1] + bob) * sc,
      sc,
      false,
    );
  }
  rb.hit = { x, y: y - h / 2, r: h / 2 };
}

// The vase is drawn into its own picture about 15 times a second (its flowers sway slowly; a frame only copies the
// picture), and at once when the camera zooms or turns.
const vaseCache = { c: document.createElement("canvas"), key: "", at: 0 };
function drawLive(s, t) {
  const [k, e, f] = base,
    [x0, y0, x1, y1] = s.bb,
    now = performance.now();
  const w = Math.ceil((x1 - x0) * k),
    h = Math.ceil((y1 - y0) * k),
    key = `${cam.a}|${k}|${s.bb.join(",")}`;
  if (w <= 0 || h <= 0 || w * h > 4e6) {
    ctx.save();
    world.vaseHit = drawVase(ctx, s.live, t, px, depth, PX, ZPX);
    ctx.restore();
    return;
  }
  const vc = vaseCache;
  if (vc.key !== key || now - vc.at > 66) {
    if (vc.c.width !== w || vc.c.height !== h) {
      vc.c.width = w;
      vc.c.height = h;
    }
    const g = vc.c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    vc.hit = drawVase(g, s.live, t, px, depth, PX, ZPX);
    vc.key = key;
    vc.at = now;
  }
  world.vaseHit = vc.hit;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(vc.c, Math.round(e + x0 * k), Math.round(f + y0 * k));
  ctx.setTransform(k, 0, 0, k, e, f);
}

let people = [];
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
// The light of the hour shown (the moment picked with the time button, else now; Yerevan time): how bright the windows'
// light lies on the floor (sun, 0..1) and the tint over the whole picture (null by day: none). Looked up every few
// seconds, between the hours below.
const HOURS = [
  // [minute of the day, tint (multiplied over the picture), sun]
  [0, [190, 200, 236], 0],
  [330, [190, 200, 236], 0],
  [420, [234, 236, 241], 0.55],
  [540, [255, 255, 255], 1],
  [960, [255, 255, 255], 1],
  [1080, [255, 255, 255], 0.85],
  [1170, [240, 242, 247], 0.35],
  [1230, [216, 221, 239], 0.08],
  [1290, [190, 200, 236], 0],
  [1440, [190, 200, 236], 0],
];
let lightKept = { at: -1, pick: undefined, v: null };
function lightNow() {
  const at = Math.floor(performance.now() / 3000);
  if (lightKept.v && lightKept.at === at && lightKept.pick === pickedAt) return lightKept.v;
  const m = minutesOf(pickedAt || new Date());
  let k = 1;
  while (k < HOURS.length - 1 && HOURS[k][0] <= m) k++;
  const [m0, c0, s0] = HOURS[k - 1],
    [m1, c1, s1] = HOURS[k],
    t = Math.max(0, Math.min(1, (m - m0) / (m1 - m0)));
  const c = c0.map((v, i) => Math.round(v + (c1[i] - v) * t));
  const v = { sun: s0 + (s1 - s0) * t, tint: c.every(x => x >= 252) ? null : `rgb(${c.join(",")})` };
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
      column.moveTo(...h[0]);
      for (const q of h.slice(1)) column.lineTo(...q);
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
// The room names over everything, in screen pixels (crisp at any zoom): the name on a dark rounded plate with the
// room's own colour as a small mark, the plan's name under it in a quieter line. They shrink and fade when far out.
// a card's shadow drawn as a few pale layers below it, each a little wider and lower (s: how far it falls)
// (a blurred canvas shadow costs a third of the frame rate)
function softShadow(x, y, w, h, r, s) {
  for (const [g, a] of [
    [s * 2.2, 0.05],
    [s * 1.3, 0.07],
    [s * 0.5, 0.1],
  ]) {
    ctx.fillStyle = `rgba(8, 16, 38, ${a})`;
    ctx.beginPath();
    ctx.roundRect(x - g * 0.5, y + g * 0.4, w + g, h + g, r + g * 0.5);
    ctx.fill();
  }
}
// colours from a room's own: a pale glass of it for the plate, a deep shade of it for the writing
const rgbOf = h =>
  /^#[0-9a-f]{6}$/i.test(h || "") ? [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)) : [148, 163, 184];
const mixRgb = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const rgba = (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
const WHITE = [255, 255, 255],
  INK = [27, 33, 48];
const ru = (n, one, few, many) => {
  const a = n % 10,
    b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`;
};
// who is in a room now (by name): students, teachers, staff
function insideOf(name) {
  const c = { student: 0, teacher: 0, staff: 0 };
  for (const rb of world.robots) {
    if (rb.out || rb.gone) continue;
    const r = world.L.byId[rb.room];
    if (!r || r.name !== name) continue;
    if (rb.staff) c.staff++;
    else if (rb.teacher || rb.lessonTeacher) c.teacher++;
    else c.student++;
  }
  return c;
}
// a room's next lesson that day after the moment shown (kept for the minute)
let nextKept = { key: "", lesson: null };
function nextLessonOf(room) {
  if (!schedule) return null;
  const at = pickedAt || new Date(),
    day = dayOf(at),
    m = minutesOf(at),
    key = `${room}|${day}|${m}`;
  if (nextKept.key !== key)
    nextKept = { key, lesson: onDay(schedule, day).find(l => l.room === room && l.from > m) || null };
  return nextKept.lesson;
}

// The room plates: small pills of pale glass in the room's own colour (the floor shows through), its name in a deep shade
// of it; a room with a lesson on adds a green "till" tag. Under the pointer (a tap on a phone) a plate opens into a card:
// the lesson, its teacher, who is in the room now, how many came of how many, or the next lesson if the room is free.
// The floor small on the screen (zoomed out, a phone): smaller pills, none drawn over another, no names over the
// teachers' heads (close in they all fit).
// A card opens and closes over a short time (cardAnim: plate -> how far open, 0..1), growing out of its pill and back.
const cardAnim = new Map(),
  CARD_TIME = 0.18,
  calm = matchMedia("(prefers-reduced-motion: reduce)");
let cardClock = 0;
let plates = [],
  plateHover = null,
  cardBox = null; // the plates drawn this frame (screen boxes), the one under the pointer, its card
// The camera taken to a place (place.js: a link, the lessons' panel): a room's plate opens there; a person is kept in
// view (on to the other floor if they take the stairs) and ringed for a while.
let beacon = null; // { rb, until }
const nameKey = s => groupKey(s).toLowerCase();
function goRoom(name) {
  const key = nameKey(name);
  for (const w of [world, ...worlds.values()]) {
    const rs = w.L.rooms.filter(r => r.name && nameKey(r.name) === key);
    if (!rs.length) continue;
    if (w !== world) setFloor(w.n);
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const r of rs)
      for (const [i, j] of [
        [r.i0, r.j0],
        [r.i0 + r.w, r.j0],
        [r.i0, r.j0 + r.d],
        [r.i0 + r.w, r.j0 + r.d],
      ]) {
        const [x, y] = px(i, j, 0);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y - WALL_H * ZPX);
        y1 = Math.max(y1, y);
      }
    const z = Math.min(2.4, (W - 120) / (x1 - x0), (H - HUD - 170) / (y1 - y0));
    camera.flyTo({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z });
    plateHover = rs[0].name;
    beacon = null;
    return rs[0].name;
  }
  return false;
}
// a person by the name shown for them: a teacher's, one of the staff's
const nameOfPerson = rb =>
  rb.staff ? rb.staff.name : (rb.lessonTeacher || (rb.teacher && rb.realName)) && rb.person ? rb.person : "";
const floorOfPerson = rb => {
  for (const w of worlds.values()) if (w.robots.includes(rb)) return rb.gone || rb.out ? 0 : w.n;
  const f = flyers.find(f => f.rb === rb);
  return f ? (f.s > FLIGHT_UPPER ? 2 : 1) : 0;
};
function goPerson(name) {
  const key = nameKey(name);
  const all = [
    ...world.robots,
    ...[...worlds.values()].filter(w => w !== world).flatMap(w => w.robots),
    ...flyers.map(f => f.rb),
  ];
  const rb = all.find(r => !r.ghost && !r.gone && nameOfPerson(r) && nameKey(nameOfPerson(r)) === key);
  if (!rb) return false;
  const n = floorOfPerson(rb);
  if (n && n !== world.n) setFloor(n);
  const point = () => {
    const at = floorOfPerson(rb);
    if (!at) return null;
    if (at !== world.n) {
      const z = cam.z;
      setFloor(at);
      cam.z = z;
    }
    const [x, y] = px(rb.i, rb.j, rb.z || 0);
    return [x, y - ROBOT_H * 0.45];
  };
  const p = point();
  if (!p) return false;
  camera.flyTo({ x: p[0], y: p[1], z: Math.max(cam.z, 2.2) }, point);
  beacon = { rb, until: performance.now() + 9000 };
  plateHover = null;
  return nameOfPerson(rb);
}
// the day's lessons in the map's rooms, at the moment shown, with their floors and the groups' numbers
function lessonsNow() {
  if (!schedule) return null;
  const at = pickedAt || new Date(),
    day = dayOf(at),
    floorOf = new Map(),
    o = office.get(day);
  for (const w of worlds.values())
    for (const r of w.L.rooms) if (r.name && !floorOf.has(r.name)) floorOf.set(r.name, w.n);
  const list = onDay(schedule, day)
    .filter(l => floorOf.has(l.room))
    .map(l => ({ ...l, floor: floorOf.get(l.room), numbers: (o && o.groups[groupKey(l.group)]) || null }));
  return { at, picked: !!pickedAt, minutes: minutesOf(at), list };
}
// the ring round the feet of the person the camera was taken to: it pulses, and fades at the end of its time
function drawBeacon() {
  if (!beacon) return;
  const now = performance.now(),
    { rb } = beacon;
  if (now > beacon.until || !rb.at || rb.out || floorOfPerson(rb) !== world.n) {
    if (now > beacon.until || !floorOfPerson(rb)) beacon = null;
    return;
  }
  const z = cam.z,
    sx = W / 2 + (rb.at[0] - cam.x) * z,
    sy = H / 2 + (rb.at[1] - cam.y) * z;
  const left = Math.min(1, (beacon.until - now) / 1200),
    hue = rgbOf(rb.color || "#f59e0b");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let k = 0; k < 2; k++) {
    const t = (now / 1300 + k / 2) % 1,
      r = (16 + t * 26) * z;
    ctx.globalAlpha = (1 - t) * 0.85 * left;
    ctx.strokeStyle = rgba(hue);
    ctx.lineWidth = Math.max(1.5, 2.4 * z);
    ctx.beginPath();
    ctx.ellipse(sx, sy, r, r / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.9 * left;
  ctx.fillStyle = rgba(hue, 0.25);
  ctx.beginPath();
  ctx.ellipse(sx, sy, 15 * z, 7.5 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
// (a text's width in a font, measured once: the plates ask for the same ones every frame)
const textW = new Map();
function widthOf(f, text) {
  const key = `${f}|${text}`;
  let w = textW.get(key);
  if (w === undefined) {
    if (textW.size > 3000) textW.clear();
    ctx.font = f;
    textW.set(key, (w = ctx.measureText(text).width));
  }
  return w;
}
if (document.fonts && document.fonts.addEventListener)
  document.fonts.addEventListener("loadingdone", () => textW.clear());
function drawNames() {
  drawBeacon();
  const { z } = cam;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const tight = z < 0.85,
    taken = [];
  const big = Math.min(15, Math.max(tight ? 9 : 10, 11 * z)),
    small = Math.max(8, big * 0.82),
    dot = big * 0.5,
    gap = big * 0.45;
  const font = (w, px) => `${w} ${px}px "Golos Text", Inter, "Segoe UI", sans-serif`;
  plates = [];
  const opens = [];
  cardBox = null;
  // (the cards' opening and closing, by the clock)
  const nowMs = performance.now(),
    step = calm.matches ? 1 : Math.min(0.1, (nowMs - cardClock) / 1000) / CARD_TIME;
  cardClock = nowMs;
  if (plateHover != null && !cardAnim.has(plateHover)) cardAnim.set(plateHover, 0);
  for (const [key, t] of cardAnim) {
    const v = key === plateHover ? Math.min(1, t + step) : t - step;
    if (v <= 0) cardAnim.delete(key);
    else cardAnim.set(key, v);
  }
  // the teachers, by name over their heads, always (the students have no names): small white pills, an amber dot;
  // under the rooms' plates
  if (!tight)
    for (const rb of world.robots) {
      if (!SHOW_TEACHER_NAMES || !(rb.lessonTeacher || (rb.teacher && rb.realName)) || !rb.person || !rb.at || rb.out)
        continue;
      const sx = W / 2 + (rb.at[0] - cam.x) * z,
        sy = H / 2 + (rb.at[1] - cam.y) * z - overHead(rb) * z - 8;
      if (sx < -100 || sx > W + 100 || sy < -40 || sy > H + 40) continue;
      const f = Math.min(13, Math.max(9, 10 * z)),
        d = f * 0.45;
      const w = widthOf(font(600, f), rb.person) + f * 1.3 + d + f * 0.4,
        x = sx - w / 2,
        hh = f * 1.8;
      ctx.font = font(600, f);
      softShadow(x, sy - hh / 2, w, hh, hh / 2, 1);
      ctx.fillStyle = "rgba(255, 255, 255, .92)";
      ctx.beginPath();
      ctx.roundRect(x, sy - hh / 2, w, hh, hh / 2);
      ctx.fill();
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(x + f * 0.65 + d / 2, sy, d / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1b2130";
      ctx.fillText(rb.person, x + f * 0.65 + d + f * 0.4, sy);
    }
  // what a teacher or a member of staff wrote to show over their character: a speech bubble over the head (over the
  // teacher's name), its tail pointing down at them; long lines wrap, up to three
  if (!tight && says.size)
    for (const rb of world.robots) {
      if (!rb.at || rb.out || rb.gone) continue;
      const named = SHOW_TEACHER_NAMES && (rb.lessonTeacher || (rb.teacher && rb.realName)) && rb.person;
      const who = rb.staff ? rb.staff.name : named ? rb.person : "",
        text = who && says.get(groupKey(who).toLowerCase());
      if (!text) continue;
      const f = Math.min(13, Math.max(9.5, 10.5 * z)),
        nameH = named ? Math.min(13, Math.max(9, 10 * z)) * 1.8 + 4 : 0;
      const sx = W / 2 + (rb.at[0] - cam.x) * z,
        base = H / 2 + (rb.at[1] - cam.y) * z - overHead(rb) * z - 8 - (named ? nameH / 2 : -4) - 7;
      if (sx < -160 || sx > W + 160 || base < -20 || base > H + 120) continue;
      const ft = font(600, f),
        maxW = f * 15,
        lines = [];
      let line = "";
      for (const word of text.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (line && widthOf(ft, next) > maxW) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
      if (lines.length > 3) {
        lines.length = 3;
        lines[2] = `${lines[2].slice(0, -2)}…`;
      }
      // A speech bubble as in a comic: white, paling into the person's own colour (the scarf's) at the foot, a rim and
      // opening quotes of that colour, a curved tail leaning to the head, one outline round the box and the tail; it
      // sways a little, each to its own beat.
      const hue = rgbOf(rb.color || "#f59e0b"),
        deep = mixRgb(hue, INK, 0.35),
        q = f * 1.15;
      const lh = f * 1.4,
        tw = Math.max(...lines.map(l => widthOf(ft, l))),
        bw = tw + f * 1.9 + q,
        bh = lines.length * lh + f * 1.05,
        r = Math.min(f * 1.1, bh / 2);
      const bob = Math.sin(performance.now() / 900 + (rb.no || 0) * 1.7) * 1.6,
        tail = f * 0.85;
      const bx = Math.round(sx - bw / 2),
        by = base - tail - bh + bob + 4,
        bot = by + bh,
        tx = sx - f * 0.2;
      const shape = () => {
        ctx.beginPath();
        ctx.moveTo(bx + r, by);
        ctx.arcTo(bx + bw, by, bx + bw, bot, r);
        ctx.arcTo(bx + bw, bot, bx, bot, r);
        ctx.lineTo(tx + f * 0.75, bot);
        ctx.quadraticCurveTo(tx + f * 0.35, bot + tail * 0.45, tx - f * 0.1, bot + tail);
        ctx.quadraticCurveTo(tx - f * 0.15, bot + tail * 0.35, tx - f * 0.55, bot);
        ctx.arcTo(bx, bot, bx, by, r);
        ctx.arcTo(bx, by, bx + bw, by, r);
        ctx.closePath();
      };
      softShadow(bx, by + 1, bw, bh, r, 2.4);
      const g = ctx.createLinearGradient(0, by, 0, bot);
      g.addColorStop(0, "rgba(255, 255, 255, .98)");
      g.addColorStop(1, rgba(mixRgb(hue, WHITE, 0.86), 0.98));
      shape();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = rgba(mixRgb(hue, INK, 0.12), 0.9);
      ctx.lineWidth = 1.5;
      ctx.lineJoin = "round";
      ctx.stroke();
      // the opening quotes, in the colour, a little above the first line's middle
      ctx.font = font(800, f * 1.9);
      ctx.fillStyle = rgba(hue, 0.95);
      ctx.textAlign = "left";
      ctx.fillText("\u201C", bx + f * 0.6, by + f * 0.52 + lh * 0.5 + f * 0.42);
      ctx.font = ft;
      ctx.fillStyle = rgba(mixRgb(deep, INK, 0.75));
      ctx.textAlign = lines.length > 1 ? "left" : "center";
      const lx = lines.length > 1 ? bx + f * 0.75 + q : bx + f * 0.75 + q + tw / 2;
      lines.forEach((l, k) => ctx.fillText(l, lx, by + f * 0.52 + lh * (k + 0.5)));
      ctx.textAlign = "left";
    }
  for (const n of view.names) {
    const sx = W / 2 + (n.at[0] - cam.x) * z,
      sy = H / 2 + (n.at[1] - cam.y) * z;
    if (sx < -300 || sx > W + 300 || sy < -120 || sy > H + 120) continue;
    const l = world.live && world.live.get(n.key),
      hue = rgbOf(n.hue);
    const tag = l && !tight ? `до ${hhmm(l.to)}` : "";
    const wName = widthOf(font(600, big), n.name);
    const wTag = tag ? widthOf(font(600, small), tag) + small * 1.7 : 0;
    const h = big * (tight ? 1.75 : 2.05),
      padX = h * 0.42;
    const w =
      padX +
      dot +
      gap +
      wName +
      (tag ? gap * 1.2 + wTag : 0) +
      (l && tight ? gap + dot * 0.8 : 0) +
      padX * (tag ? 0.6 : 1);
    const x = Math.round(sx - w / 2),
      y = Math.round(sy - h / 2);
    if (tight && !cardAnim.has(n.key)) {
      if (taken.some(([a, b, c, d]) => x < c && a < x + w && y < d && b < y + h)) continue;
      taken.push([x, y, x + w, y + h]);
    }
    if (!n.plain) plates.push({ key: n.key, x, y, w, h });
    // (opening into its card: the pill fades as the card grows out of it)
    const at = n.plain ? 0 : cardAnim.get(n.key) || 0,
      e = at * at * (3 - 2 * at);
    if (at > 0) opens.push({ n, x, y, w, h, hue, l, sx, e });
    if (e >= 1) continue;
    ctx.globalAlpha = 1 - e;
    // the pill: pale glass of the room's colour, a thin ring of it
    softShadow(x, y, w, h, h / 2, tight ? 0.6 : 1.2);
    ctx.fillStyle = rgba(mixRgb(hue, WHITE, 0.8), 0.8);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = rgba(hue, 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, h / 2);
    ctx.stroke();
    const cy = y + h / 2;
    ctx.fillStyle = rgba(hue);
    ctx.beginPath();
    ctx.arc(x + padX + dot / 2, cy, dot / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(mixRgb(hue, INK, 0.4), 0.5);
    ctx.stroke();
    ctx.fillStyle = rgba(mixRgb(hue, INK, 0.78));
    ctx.font = font(600, big);
    ctx.fillText(n.name, x + padX + dot + gap, cy + 0.5);
    if (tag) {
      // the lesson's "till": a green tag at the end of the pill
      const th = h - big * 0.5,
        tx = x + w - padX * 0.6 - wTag + gap * 0.2,
        ty = cy - th / 2;
      ctx.fillStyle = "rgba(34, 197, 94, .9)";
      ctx.beginPath();
      ctx.roundRect(tx, ty, wTag - gap * 0.2, th, th / 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(tx + small * 0.6, cy, small * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = font(600, small);
      ctx.fillText(tag, tx + small * 1.05, cy + 0.5);
    } else if (l) {
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(x + w - padX - dot * 0.4, cy, dot * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const o of opens) drawPlateCard(o, font);
}
// The plate under the pointer, opened into a card over everything: its writing at a fixed size, whatever the zoom.
function drawPlateCard({ n, x, y, w, h, hue, l, sx, e }, font) {
  const B = 14,
    S = 12.5,
    pad = 14,
    deep = rgba(mixRgb(hue, INK, 0.8)),
    soft = "#4b5468",
    muted = "#7b8498";
  const rows = []; // [text, weight, size, colour, height, kind]
  if (n.plan && n.plan !== n.name) rows.push([n.plan, 400, S, muted, S * 1.5]);
  const c = insideOf(n.key),
    who = [];
  if (c.student) who.push(ru(c.student, "студент", "студента", "студентов"));
  if (c.teacher) who.push(ru(c.teacher, "учитель", "учителя", "учителей"));
  if (c.staff) who.push(ru(c.staff, "сотрудник", "сотрудника", "сотрудников"));
  if (l) {
    rows.push(["", 0, 0, "", 10, "rule"]);
    rows.push([`Идёт урок · ${hhmm(l.from)}–${hhmm(l.to)}`, 600, S, "#ffffff", S * 2.1, "tag"]);
    if (l.group) rows.push([String(l.group).trim(), 600, B - 0.5, "#1b2130", B * 1.6]);
    if (l.teacher) rows.push([`Учитель: ${String(l.teacher).trim()}`, 400, S, soft, S * 1.6]);
    if (Number.isFinite(l.expected))
      rows.push([`Пришли ${l.present ?? l.expected} из ${l.expected}`, 400, S, soft, S * 1.6]);
  } else {
    const nx = nextLessonOf(n.key);
    rows.push(["", 0, 0, "", 10, "rule"]);
    if (nx) rows.push([`Свободна · следующий урок в ${hhmm(nx.from)}`, 500, S, soft, S * 1.6]); // (no lesson left today: nothing said)
    if (nx && nx.group)
      rows.push([
        `${String(nx.group).trim()}${nx.teacher ? ` · ${String(nx.teacher).trim()}` : ""}`,
        400,
        S,
        muted,
        S * 1.6,
      ]);
  }
  rows.push([`Сейчас внутри: ${who.length ? who.join(", ") : "никого"}`, 500, S, "#1b2130", S * 1.7]);
  // the size, the place (opening from the plate, kept on the screen)
  ctx.font = font(700, B + 1);
  let cw = ctx.measureText(n.name).width + B * 1.2;
  for (const [t, wt, sz, , , kind] of rows)
    if (t) {
      ctx.font = font(wt, sz);
      cw = Math.max(cw, ctx.measureText(t).width + (kind === "tag" ? S * 1.8 : 0));
    }
  cw = Math.min(Math.max(cw + pad * 2, 220), 380);
  const ch = pad * 2 + (B + 1) * 1.5 + rows.reduce((a, r) => a + r[4], 0) + (l ? 6 : 0);
  const cx = Math.round(Math.max(8, Math.min(W - cw - 8, sx - cw / 2))),
    cy = Math.round(Math.max(8, Math.min(H - HUD - ch, y - 4)));
  if (n.key === plateHover) cardBox = { key: n.key, x: cx, y: cy, w: cw, h: ch };
  // the box on its way from the pill to the card (e: how far), its writing showing as it grows
  const mix = (a, b) => a + (b - a) * e,
    bx = mix(x, cx),
    by = mix(y, cy),
    bw = mix(w, cw),
    bh = mix(h, ch),
    br = mix(h / 2, 14);
  ctx.globalAlpha = Math.min(1, e * 1.6);
  softShadow(bx, by, bw, bh, br, mix(1.2, 4));
  ctx.fillStyle = rgba(mixRgb(hue, WHITE, mix(0.8, 0.9)), mix(0.8, 0.97));
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, br);
  ctx.fill();
  ctx.strokeStyle = rgba(hue, 0.55);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx + 0.5, by + 0.5, bw - 1, bh - 1, br);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, br);
  ctx.clip();
  ctx.globalAlpha = Math.max(0, (e - 0.3) / 0.7);
  ctx.translate(bx - cx, by - cy); // (the writing keeps its place in the box as it grows)
  // the name, its colour as a dot
  let line = cy + pad + (B + 1) * 0.75;
  ctx.fillStyle = rgba(hue);
  ctx.beginPath();
  ctx.arc(cx + pad + 4.5, line, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = deep;
  ctx.font = font(700, B + 1);
  ctx.fillText(n.name, cx + pad + 15, line + 0.5);
  line = cy + pad + (B + 1) * 1.5;
  for (const [t, wt, sz, col, rh, kind] of rows) {
    const mid = line + rh / 2;
    if (kind === "rule") {
      ctx.fillStyle = rgba(hue, 0.3);
      ctx.fillRect(cx + pad, Math.round(mid) - 0.5, cw - pad * 2, 1);
    } else if (kind === "tag") {
      ctx.font = font(wt, sz);
      const tw = ctx.measureText(t).width + S * 1.8,
        th = S * 1.7;
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.roundRect(cx + pad, mid - th / 2, tw, th, th / 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx + pad + S * 0.7, mid, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(t, cx + pad + S * 1.2, mid + 0.5);
    } else {
      ctx.fillStyle = col;
      ctx.font = font(wt, sz);
      ctx.fillText(t, cx + pad, mid + 0.5);
    }
    line += rh;
  }
  if (l) {
    // along the foot: how much of the lesson has gone
    const done = Math.max(0, Math.min(1, (minutesOf(pickedAt || new Date()) - l.from) / Math.max(1, l.to - l.from)));
    ctx.fillStyle = "rgba(34, 197, 94, .18)";
    ctx.fillRect(cx, cy + ch - 4, cw, 4);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(cx, cy + ch - 4, cw * done, 4);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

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
  for (const b of document.querySelectorAll("[data-floor]"))
    b.setAttribute("aria-selected", String(+b.dataset.floor === n));
  tip.hidden = true;
  try {
    localStorage.setItem("office-v2-floor", String(n));
  } catch (e) {
    /* ignore */
  }
  if (wasOpen) editors[n].toggle(true);
}

document.querySelector(".hud").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.floor) {
    if (+b.dataset.floor !== world.n) setFloor(+b.dataset.floor);
    return;
  }
  const act = b.dataset.act;
  if (act === "left") turn(-1);
  if (act === "right") turn(1);
  if (act === "in") zoomAt(1.5, W / 2, (H - HUD) / 2);
  if (act === "out") zoomAt(1 / 1.5, W / 2, (H - HUD) / 2);
  if (act === "fit") fitView();
});
const KEYS = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
};
addEventListener("keydown", e => {
  if (e.defaultPrevented) return; // the admin panel used it (arrows move the selected item)
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    (e.target && e.target.closest && e.target.closest("input, textarea, select"))
  )
    return;
  if (KEYS[e.code]) {
    keys.add(KEYS[e.code]);
    camera.stopPan();
    e.preventDefault();
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyQ") turn(-1);
  else if (e.code === "KeyE") turn(1);
  else if (e.key === "+" || e.key === "=") zoomAt(1.5, W / 2, (H - HUD) / 2);
  else if (e.key === "-" || e.key === "_") zoomAt(1 / 1.5, W / 2, (H - HUD) / 2);
  else if (e.key === "0" || e.code === "KeyF") fitView();
  else if (e.key === "1" || e.key === "2") {
    if (+e.key !== world.n) setFloor(+e.key);
  }
});
addEventListener("keyup", e => {
  if (KEYS[e.code]) keys.delete(KEYS[e.code]);
});
addEventListener("blur", () => keys.clear());

// drag to pan (it glides on when let go), two fingers to pinch, the wheel to zoom round the pointer
const ptrs = new Map();
let drag = null,
  pinch = null;
cv.addEventListener("pointerdown", e => {
  // the admin panel: a click picks or places, a drag moves or draws (Shift or the right button pan the map always)
  if (adminOpen() && e.button === 0 && !e.shiftKey && !ptrs.size && edHook.down(editEvent(e))) {
    editing = true;
    cv.setPointerCapture(e.pointerId);
    tip.hidden = true;
    camera.stop();
    return;
  }
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  camera.stop();
  tip.hidden = true;
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: cam.z };
    drag = null;
  } else drag = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0, moved: 0 };
  cv.classList.add("drag");
});
cv.addEventListener("pointermove", e => {
  if (editing) return edHook && edHook.move(editEvent(e));
  if (adminOpen() && !ptrs.size) {
    cv.style.cursor = edHook.cursor();
    edHook.hover(editEvent(e));
    tip.hidden = true;
    return;
  }
  if (!ptrs.has(e.pointerId)) {
    hoverAt = [e.clientX, e.clientY];
    hover(e.clientX, e.clientY);
    return;
  }
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      mx = (a[0] + b[0]) / 2,
      my = (a[1] + b[1]) / 2;
    const z = clampZ((pinch.z * d) / pinch.d),
      wx = cam.x + (mx - W / 2) / cam.z,
      wy = cam.y + (my - H / 2) / cam.z;
    cam.z = z;
    cam.x = wx - (mx - W / 2) / z;
    cam.y = wy - (my - H / 2) / z;
    if (pinch.mx !== undefined) {
      cam.x -= (mx - pinch.mx) / z;
      cam.y -= (my - pinch.my) / z;
    }
    pinch.mx = mx;
    pinch.my = my;
    clampCam();
    return;
  }
  if (!drag) return;
  const now = performance.now(),
    dx = e.clientX - drag.x,
    dy = e.clientY - drag.y,
    dtm = Math.max(4, now - drag.t);
  cam.x -= dx / cam.z;
  cam.y -= dy / cam.z;
  clampCam();
  // the hand's speed in screen pixels per second, smoothed
  drag.vx = drag.vx * 0.5 + (dx / dtm) * 1000 * 0.5;
  drag.vy = drag.vy * 0.5 + (dy / dtm) * 1000 * 0.5;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.t = now;
  drag.moved += Math.abs(dx) + Math.abs(dy);
});
const up = e => {
  if (editing) {
    editing = false;
    if (edHook) edHook.up(editEvent(e));
    return;
  }
  ptrs.delete(e.pointerId);
  // a tap (a finger has no hover): opens the plate tapped, or shows who was tapped
  const tap = drag && drag.moved < 6 && !ptrs.size && e.type === "pointerup";
  if (drag && ptrs.size === 0 && drag.moved > 6 && performance.now() - drag.t < 60 && Math.hypot(drag.vx, drag.vy) > 60)
    camera.glide(drag.vx, drag.vy);
  drag = null;
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 1) {
    const [p] = ptrs.values();
    drag = { x: p[0], y: p[1], t: performance.now(), vx: 0, vy: 0, moved: 99 };
  }
  if (!ptrs.size) cv.classList.remove("drag");
  if (tap && e.pointerType !== "mouse") hover(e.clientX, e.clientY);
};
cv.addEventListener("pointerup", up);
cv.addEventListener("pointercancel", up);
// (a finger lifted leaves the map too: what its tap opened stays open, till a tap elsewhere)
cv.addEventListener("pointerleave", e => {
  if (!ptrs.size && e.pointerType === "mouse") {
    hoverAt = null;
    plateHover = null;
    tip.hidden = true;
    if (adminOpen()) edHook.hover(null);
  }
});
cv.addEventListener("dblclick", e => {
  if (!adminOpen()) zoomAt(2, e.clientX, e.clientY);
});
cv.addEventListener(
  "wheel",
  e => {
    e.preventDefault();
    // lines and pages count as pixels; a trackpad pinch comes as a wheel with ctrl held
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
    zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
  },
  { passive: false },
);

// the hint by the pointer, kept on the screen (over the pointer near the bottom, where the buttons are)
function placeTip(sx, sy) {
  tip.hidden = false;
  const w = tip.offsetWidth,
    h = tip.offsetHeight;
  tip.style.left = `${Math.max(4, Math.min(sx + 14, W - w - 6))}px`;
  tip.style.top = `${sy + 14 + h > H - HUD ? Math.max(4, sy - h - 10) : sy + 14}px`;
}
// the person under the pointer
function hover(sx, sy) {
  if (!world || drag || pinch || adminOpen()) return;
  // a room's plate under the pointer opens (the last drawn is on top)
  let plate = null;
  for (const p of plates) if (sx >= p.x && sx <= p.x + p.w && sy >= p.y && sy <= p.y + p.h) plate = p;
  // (an open card stays open while the pointer is on it)
  const c = cardBox;
  if (!plate && c && sx >= c.x && sx <= c.x + c.w && sy >= c.y && sy <= c.y + c.h) plate = c;
  plateHover = plate ? plate.key : null;
  if (plate) {
    cv.style.cursor = "pointer";
    tip.hidden = true;
    return;
  }
  const X = cam.x + (sx - W / 2) / cam.z,
    Y = cam.y + (sy - H / 2) / cam.z;
  let rb = null;
  for (const r of world.robots)
    if (r.hit && Math.hypot(r.hit.x - X, r.hit.y - Y) < r.hit.r && (!rb || r.d > rb.d)) rb = r;
  const v = world.vaseHit,
    onVase = !rb && v && Math.hypot(v.x - X, v.y - Y) < v.r;
  cv.style.cursor = rb || onVase ? "pointer" : "";
  if (onVase) {
    tip.replaceChildren(
      Object.assign(document.createElement("b"), { textContent: "Ваза с цветами" }),
      Object.assign(document.createElement("span"), { textContent: "нарисована в коде · Аудитория 3" }),
    );
    placeTip(sx, sy);
    return;
  }
  if (!rb) {
    tip.hidden = true;
    return;
  }
  const room = world.L.byId[rb.room] || {};
  if (rb.staff) {
    tip.replaceChildren(
      Object.assign(document.createElement("b"), { textContent: rb.staff.name }),
      Object.assign(document.createElement("span"), {
        textContent: `${rb.staff.role}${room.name ? " · " + room.name : ""}`,
      }),
    );
    placeTip(sx, sy);
    return;
  }
  tip.replaceChildren(
    Object.assign(document.createElement("b"), {
      textContent:
        (rb.lessonTeacher || (rb.teacher && rb.realName)) && SHOW_TEACHER_NAMES
          ? rb.person
          : rb.teacher
            ? "Учитель"
            : "Студент",
    }),
    Object.assign(document.createElement("span"), {
      textContent: `${room.name || ""}${rb.lesson ? " · на уроке" : ""}${rb.moving ? " · идёт" : ""}`,
    }),
  );
  placeTip(sx, sy);
}

// ---------- the admin panel ----------
// v1's editor (house-editor.js), the same items and the same browser storage per floor: place, move, resize, turn and
// delete furniture and walls. Here the floor is rebuilt from its items at each change (at most once a frame while
// dragging), the people keep walking; the selected item and the one about to be placed are outlined over the map.
let edHook = null,
  selId = null,
  ghost = null,
  pendingCustom = null,
  editing = false;
const adminBtn = document.querySelector("[data-act=admin]");
const hostOf = n => () => (world && world.n === n ? host : null);
const host = {
  get layout() {
    return world.L;
  },
  setCustom(objs, quick = false) {
    pendingCustom = { objs, quick: quick && !(pendingCustom && !pendingCustom.quick) };
  },
  setEditor(h) {
    edHook = h;
    if (!h) {
      editing = false;
      cv.style.cursor = "";
    }
  },
  setGhost(g) {
    ghost = g;
    if (g && g.piece !== "box") load(g.piece);
  },
  setSelected(id) {
    selId = id;
  },
};
const editors = {};
for (const n of [1, 2]) {
  const f = FLOORS[n];
  editors[n] = createEditor(hostOf(n), {
    key: f.key,
    defaults: f.defaults,
    title: n === 1 ? "Админ · 1 этаж" : "Админ · 2 этаж",
    temporary: true,
  });
  editors[n].setButton(adminBtn);
  document.body.append(editors[n].el);
}
const adminOpen = () => !!(edHook && edHook.active());
adminBtn.addEventListener("click", () => editors[world.n].toggle());
function applyCustom() {
  const { objs, quick } = pendingCustom,
    old = world;
  pendingCustom = null;
  world = buildFloor(old.n, objs);
  // the same people, walking on; their paths are found anew round the new furniture (on drop, not at every step)
  // the same people go on: while an item is dragged they keep the old floor's places, after it they start afresh on
  // the new one (wherever they stand)
  world.robots = old.robots;
  world.live = old.live;
  if (quick) world.crowd = old.crowd;
  else {
    world.crowd = createCrowd(
      world.L,
      world.robots,
      Math.random,
      EXITS[world.n],
      e => logEvent(world.n, e),
      stairsOf(world.n),
    );
    if (schedule) nameTeachers();
    world.crowd.setLessons(world.live || new Map());
  }
  worlds.set(world.n, world);
  view = null;
}
// how tall an item stands (tiles), for finding it under the pointer and outlining it
const heightOf = o =>
  o.flat ? 0.03 : o.piece === "box" ? (o.H || 20) * 0.03 * M : ((PIECE[o.piece] && PIECE[o.piece].h) || 0.9) * M;
// the front-most editor item whose box covers the point (camera space): its floor, its sides or its top
function pickCustom(X, Y) {
  setTurn(cam.a);
  let best = null,
    bestKey = -Infinity;
  for (const o of world.L.objects) {
    if (!o.custom) continue;
    const h = heightOf(o),
      x0 = o.ci - o.L / 2 - 0.05,
      x1 = o.ci + o.L / 2 + 0.05,
      y0 = o.cj - o.D / 2 - 0.05,
      y1 = o.cj + o.D / 2 + 0.05;
    let hit = false;
    for (let z = 0, steps = Math.max(1, Math.ceil(h / 0.2)); z <= steps && !hit; z++) {
      const [i, j] = unproject(X, Y + ((h * z) / steps) * ZPX);
      hit = i >= x0 && i <= x1 && j >= y0 && j <= y1;
    }
    if (!hit) continue;
    const key = (o.flat ? 0 : 1000) + depth(o.ci, o.cj);
    if (key > bestKey) {
      bestKey = key;
      best = o;
    }
  }
  return best ? best.id : null;
}
function editEvent(e) {
  setTurn(cam.a);
  const X = cam.x + (e.clientX - W / 2) / cam.z,
    Y = cam.y + (e.clientY - H / 2) / cam.z,
    [i, j] = unproject(X, Y);
  return { i, j, hit: pickCustom(X, Y) };
}
// a box's outline (and a pale fill for the item about to be placed), in camera space
function outline(o, fill) {
  const h = Math.max(heightOf(o), 0.03),
    x0 = o.ci - o.L / 2,
    x1 = o.ci + o.L / 2,
    y0 = o.cj - o.D / 2,
    y1 = o.cj + o.D / 2;
  const c = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    lo = c.map(p => px(p[0], p[1], 0)),
    hi = c.map(p => px(p[0], p[1], h));
  const z = cam.z;
  ctx.save();
  if (fill) {
    ctx.fillStyle = fill;
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4;
      ctx.fill(pathOf([lo[k], lo[m], hi[m], hi[k]]));
    }
    ctx.fill(pathOf(hi));
  }
  ctx.setLineDash([6 / z, 4 / z]);
  ctx.lineWidth = 2 / z;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke(pathOf(lo));
  ctx.stroke(pathOf(hi));
  const v = new Path2D();
  for (let k = 0; k < 4; k++) {
    v.moveTo(...lo[k]);
    v.lineTo(...hi[k]);
  }
  ctx.stroke(v);
  ctx.restore();
}
function drawEditing() {
  if (!adminOpen()) return;
  setTurn(cam.a);
  // (in camera space again: the room names left the canvas in screen pixels)
  const [k, e, f] = base;
  ctx.setTransform(k, 0, 0, k, e, f);
  const sel = selId && world.L.objects.find(o => o.custom && o.id === selId);
  if (sel) outline(sel);
  if (ghost) outline(ghost, "rgba(56,189,248,.35)");
}

// ---------- the schedule: people go to the lessons ----------
// The rooms' schedule (the office's schedule service, or the Academy's classrooms service) says which lesson is on in
// which room; a room keeps the name it has at the Academy, so a lesson finds its room by name. The floor's people
// (crowd.js) wander freely; a lesson's own ten students and its teacher go to its room and stay there while it is on,
// everybody else keeps out of it. The room's plate shows the group, when it ends and the teacher.
let schedule = null,
  pickedAt = null; // pickedAt: the moment chosen with the time button (null: now)
// The office's own numbers (backend /api/office, its database; nothing without the backend): per day, per group how
// many students it has and how many came (the teacher's marks), and the staff on site. Today's are asked again every
// minute, another day's once.
const office = new Map(); // day -> { at, groups, staff }
// what the teachers and the staff wrote to show over their characters (the admin page's "Надпись над персонажем"):
// the person's name in small letters -> the line. Today's answer brings them, so a new one shows within a minute.
let says = new Map();
const groupKey = g => (g ? String(g).split(/\s+/).filter(Boolean).join(" ") : "");
const officeAsked = new Map(); // day -> the request on its way
const officeFailed = new Map(); // day -> when the service last failed to answer
function officeOf(day) {
  if (!BACKEND) return Promise.resolve(null);
  const had = office.get(day),
    today = day === dayOf(new Date());
  if (had && (!today || Date.now() - had.at < 60_000)) return Promise.resolve(had);
  // (one request per day at a time: the time slider dragged asked for the same day again at every step)
  // (the service not answering: asked again a minute later, not at every check of the lessons)
  if (Date.now() - (officeFailed.get(day) || 0) < 60_000) return Promise.resolve(had || null);
  let ask = officeAsked.get(day);
  if (!ask) {
    ask = fetchOffice(day, had, today);
    officeAsked.set(day, ask);
    ask.finally(() => officeAsked.delete(day));
  }
  return ask;
}
async function fetchOffice(day, had, today) {
  try {
    const res = await fetch(`${BACKEND}/api/office?date=${day}`);
    if (!res.ok) throw new Error(String(res.status));
    const o = await res.json();
    office.set(day, { at: Date.now(), groups: o.groups || {}, staff: o.staff || [] });
    if (today)
      says = new Map(Object.entries(o.says || {}).map(([name, text]) => [groupKey(name).toLowerCase(), String(text)]));
    officeFailed.delete(day);
    if (today || !staffNow) placeStaff(o.staff || []);
    return office.get(day);
  } catch (e) {
    officeFailed.set(day, Date.now());
    if (had) had.at = Date.now();
    return had || null;
  }
}
// the staff on the floors: each on the floor given (with none: the one their id falls to); again at every lesson check
// (a floor rebuilt by the admin panel has new people)
// The people who live on the map always, with their own avatars (AVATARS), the office's list or not: one of the
// floor's people for good, as one of the staff; not when the list or the schedule's teachers have them already.
// (stay: where they always are, standing: "sofa", by the hall's yellow sofa)
const RESIDENTS = [
  { id: "resident:rafayel-zakharyan", name: "Rafayel Zakharyan", roleLabel: "", floor: 1, stay: "sofa" },
];
// a resident's place on the floor w: { i, j, flip, back, stand } (which way they look: v1's flip and back)
function stayOn(w, p) {
  const s = p.stay === "sofa" && w.L.bySofa;
  if (!s) return null;
  const [fi, fj] = s.face,
    flip = Math.abs(fi) > Math.abs(fj);
  return { i: s.i, j: s.j, flip, back: (flip ? fi : fj) < 0, stand: true };
}
let staffNow = null;
function placeStaff(list) {
  staffNow = list;
  const has = new Set(list.map(p => nameKey(p.name)));
  for (const w of worlds.values())
    for (const rb of w.robots) if (rb.realName && !rb.ghost) has.add(nameKey(rb.realName));
  const all = [...list, ...RESIDENTS.filter(p => !has.has(nameKey(p.name)))];
  const fl = p => p.floor || ([...String(p.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 2) + 1;
  for (const w of worlds.values())
    w.crowd.setStaff(all.filter(p => fl(p) === w.n).map(p => (p.stay ? { ...p, stay: stayOn(w, p) } : p)));
}
// On both floors. atOnce: the lessons are put in place at once (only when the page opens and the schedule first comes);
// else a lesson's people hurry to it and the others hurry out.
function syncLessons(atOnce = false) {
  const at = pickedAt || new Date(),
    now = schedule ? liveLessons(schedule, at) : new Map();
  // (each lesson with its group's numbers, when the office has them: how many students, how many came)
  const o = office.get(dayOf(at));
  for (const l of now.values()) {
    const g = o && o.groups[groupKey(l.group)];
    l.expected = g ? g.expected : undefined;
    l.present = g ? g.present : undefined;
  }
  placeStaff(staffNow || []);
  officeOf(dayOf(at)).then(x => {
    if (x && x !== o) syncLessons();
  });
  for (const w of worlds.values()) {
    const names = new Set(w.L.rooms.map(r => r.name));
    w.live = new Map([...now].filter(([room]) => names.has(room)));
    w.crowd.setLessons(w.live, atOnce);
  }
}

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

// ---------- the day and time chooser ----------
// "Время" opens a small box: a day and a time of day (Yerevan time). The rooms then show what is on at that moment and
// people go there; "Сейчас" goes back to the present.
const timeBtn = document.getElementById("time-btn"),
  timeBox = document.getElementById("timebox"),
  tbDate = document.getElementById("tb-date"),
  tbSlider = document.getElementById("tb-slider"),
  tbTime = document.getElementById("tb-time"),
  tbNote = document.getElementById("tb-note");
const DAY_RU = { Sun: "Вс", Mon: "Пн", Tue: "Вт", Wed: "Ср", Thu: "Чт", Fri: "Пт", Sat: "Сб" };
const atMoment = (day, minutes) => new Date(`${day}T${hhmm(minutes)}:00+04:00`); // Yerevan is UTC+4 all year
function pickMoment(day, minutes) {
  if (!day || !Number.isFinite(minutes)) return;
  pickedAt = atMoment(day, Math.max(0, Math.min(1439, minutes)));
  tbDate.value = day;
  tbSlider.value = String(Math.max(360, Math.min(1380, minutes)));
  showMoment();
  syncLessons();
}
function showMoment() {
  const now = pickedAt || new Date(),
    day = dayOf(now),
    mins = minutesOf(now);
  tbTime.textContent = hhmm(mins);
  timeBtn.textContent = pickedAt ? `${DAY_RU[weekdayOf(day)]} ${hhmm(mins)}` : "Сейчас";
  const live = world && world.live ? world.live.size : 0;
  tbNote.textContent = !schedule
    ? "Расписание ещё загружается…"
    : live
      ? `В это время идут занятия в комнатах: ${[...world.live.keys()].join(", ")}.`
      : "В это время на этом этаже занятий нет.";
}
timeBtn.addEventListener("click", () => {
  const open = timeBox.hidden;
  timeBox.hidden = !open;
  timeBtn.setAttribute("aria-expanded", String(open));
  if (open) {
    const now = pickedAt || new Date();
    tbDate.value = dayOf(now);
    tbSlider.value = String(Math.max(360, Math.min(1380, minutesOf(now))));
    showMoment();
  }
});
timeBox.querySelector(".tb-close").addEventListener("click", () => {
  timeBox.hidden = true;
  timeBtn.setAttribute("aria-expanded", "false");
});
tbSlider.addEventListener("input", () => pickMoment(tbDate.value || dayOf(new Date()), +tbSlider.value));
tbDate.addEventListener("change", () => pickMoment(tbDate.value, +tbSlider.value));
timeBox.querySelector(".tb-now").addEventListener("click", () => {
  pickedAt = null;
  tbDate.value = dayOf(new Date());
  tbSlider.value = String(Math.max(360, Math.min(1380, minutesOf(new Date()))));
  showMoment();
  syncLessons();
});
for (const b of timeBox.querySelectorAll(".tb-step"))
  b.addEventListener("click", () => {
    const now = pickedAt || new Date(),
      t = new Date(+now + +b.dataset.step * 60_000);
    pickMoment(dayOf(t), minutesOf(t));
  });
// the box follows what the map shows (a floor switch, a new schedule)
setInterval(() => {
  if (!timeBox.hidden) showMoment();
}, 1500);
// On a narrow screen the three panels (the time, the logs, the admin panel) share one place over the buttons: opening
// one shuts the others. Escape shuts the time box, then the logs (the admin panel takes it first, to deselect).
const narrow = matchMedia("(max-width: 600px)");
const shutTime = () => {
  timeBox.hidden = true;
  timeBtn.setAttribute("aria-expanded", "false");
};
const shutAdmin = () => {
  if (adminOpen()) editors[world.n].toggle(false);
};
document.getElementById("logs-btn").addEventListener("click", () => {
  if (narrow.matches && !logs.el.hidden) {
    shutTime();
    shutAdmin();
  }
});
timeBtn.addEventListener("click", () => {
  if (narrow.matches && !timeBox.hidden) {
    logs.toggle(false);
    shutAdmin();
  }
});
adminBtn.addEventListener("click", () => {
  if (narrow.matches && adminOpen()) {
    logs.toggle(false);
    shutTime();
  }
});
// (on a narrow screen the lesser buttons, the logs, the admin panel and the management page, sit in a menu over the
// "more" button: it opens and shuts by the button, and shuts when one of them is chosen or the map is touched)
const moreBtn = document.getElementById("more-btn"),
  moreMenu = document.getElementById("more-menu");
const shutMore = () => {
  moreMenu.classList.remove("open");
  moreBtn.setAttribute("aria-expanded", "false");
};
moreBtn.addEventListener("click", () => {
  const open = !moreMenu.classList.contains("open");
  moreMenu.classList.toggle("open", open);
  moreBtn.setAttribute("aria-expanded", String(open));
});
moreMenu.addEventListener("click", e => {
  if (e.target.closest("button, a")) shutMore();
});
cv.addEventListener("pointerdown", shutMore);
addEventListener("keydown", e => {
  if (e.key !== "Escape" || e.defaultPrevented) return;
  if (moreMenu.classList.contains("open")) shutMore();
  else if (!timeBox.hidden) shutTime();
  else if (!logs.el.hidden) logs.toggle(false);
});

// The teachers' names, from the schedule: a teacher belongs to the floor where most of their lessons still to come are
// (one whose name a room bears, as Vardan Grigoryan's studio, to that room's floor: the room is theirs); each floor's
// teachers take its busiest ones' names for good.
function nameTeachers() {
  const clean = t => (t ? String(t).split(/\s+/).filter(Boolean).join(" ") : "");
  const today = dayOf(new Date()),
    floorOf = new Map(),
    count = new Map(),
    home = new Map();
  for (const w of worlds.values())
    for (const r of w.L.rooms) if (r.name && !floorOf.has(r.name)) floorOf.set(r.name, w.n);
  for (const it of schedule || []) {
    const t = clean(it.teacher),
      n = floorOf.get(it.roomName),
      end = new Date(it.endDate);
    if (!t || !n || t === "Students" || isNaN(end) || dayOf(end) < today) continue;
    const c = count.get(t) || new Map();
    c.set(n, (c.get(n) || 0) + 1);
    count.set(t, c);
  }
  for (const [room, n] of floorOf)
    if (count.has(room) || [...(schedule || [])].some(it => clean(it.teacher) === room)) home.set(room, n);
  const byFloor = new Map([...worlds.keys()].map(n => [n, []]));
  for (const [t, c] of count) {
    const n = home.has(t) ? home.get(t) : [...c].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    byFloor.get(n)?.push([t, [...c.values()].reduce((a, b) => a + b, 0)]);
  }
  for (const [t, n] of home) if (!byFloor.get(n).some(([x]) => x === t)) byFloor.get(n).push([t, 0]);
  for (const w of worlds.values()) {
    const list = byFloor
      .get(w.n)
      .sort((a, b) => home.has(b[0]) - home.has(a[0]) || b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([t]) => t);
    w.crowd.setTeachers(list, new Map([...home].filter(([, n]) => n === w.n).map(([room]) => [room, room])));
  }
}

async function watchSchedule() {
  const reload = async () => {
    try {
      const first = !schedule;
      schedule = (await loadSchedule()).items;
      nameTeachers();
      syncLessons(first);
    } catch (e) {
      /* no schedule: the office goes on as it was */
    }
  };
  await reload();
  setInterval(() => syncLessons(), 4_000);
  setInterval(reload, 5 * 60_000);
}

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
