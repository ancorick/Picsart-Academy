// The pictures: v1's furniture models and the robots, loaded, recoloured and halved for the screen; the furniture drawn
// in code, made once per floor; where the first floor lies under the second, and the flight between them. app.js's
// state: state.js.
import { app } from "./state.js";
import { PIECES } from "../house-pieces.js";
import { celestialPieces } from "./celestial.js";
import { makeSofa } from "./sofa.js";
import { makeBooths, coatRack } from "./booths.js";
import { makeStairs } from "./stairs.js";
import * as Reception from "./reception.js";
import { makePod, makeBin, makeScreen } from "./pod.js";
import { makeTechSupport } from "./techsupport.js";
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
import { pane } from "./glass.js";
import { makeEntrance } from "./entrance.js";
import { makeCeoDesk } from "./ceo.js";
import { makeWindows, WINDOWS2 } from "./windows.js";
import { makeWorkspace2 } from "./workspace2.js";
import { makeWorkspace2East } from "./workspace2e.js";
import { makeWorkspace2West } from "./workspace2w.js";
import { makeHack } from "./hack.js";
import { ROBOT_H } from "./projection.js";
import { nameKey } from "./words.js";
import { bare, frameOf, sheetOf, dressed } from "./dress.js";
import { partsOf } from "./wear.js";
import { FEATURES } from "./features.js";

// ---------- pictures: v1's furniture models and robots ----------
const DIR = new URL("../piecesV2/", import.meta.url).href;
// (the deploy's stamp of this script, tools/stamp.mjs, on the pictures too: a deploy's pictures are its own, so the
// browser may keep them for good, vercel.json; none when the site runs unstamped, locally)
const STAMP = new URL(import.meta.url).search;
export const img = {},
  asked = new Set(),
  cache = new Map();
export let fresh = 0; // pictures that arrived since the shapes were last made
export let imgAsked = 0,
  imgDone = 0; // pictures asked for, and those that came (or failed): the first moments' card
// Pictures asked ahead of need (floor.js: every pose of every person, most of the page's bytes) are held back while the
// card of the first moments is up and asked as it goes (boot.js): the card waits only for those its frames drew, and
// the network is theirs meanwhile. A pose drawn before its picture is here shows the person standing (paint.js), as it
// always did while a picture loads.
let holding = true;
const held = new Set();
export function releaseAhead() {
  if (!holding) return;
  holding = false;
  for (const name of held) load(name, true);
  held.clear();
}
// (one that did not come, as when a phone loses its network for a moment, is asked for again after so many ms, a few
// times, before it is given up; the first moments' card does not wait for that)
const AGAIN = [1500, 4000, 10000],
  late = new Set(); // (of what the robots wear, those being asked for again: the robot is shown without them meanwhile)
/** One more picture asked for; called when it came, or did not at the first try. */
function counted() {
  let told = false;
  imgAsked++;
  return () => {
    if (!told) imgDone++;
    told = true;
  };
}
export function load(name, ahead = false) {
  // (a sheet of what the white robots wear, "wear/hoodie-s", or where things lie in it, "wear/hoodie.json": robotPicture)
  const meta = name.startsWith("wear/") ? { file: name.endsWith(".json") ? name : `${name}.webp` } : PIECES[name];
  if (!meta || asked.has(name)) return;
  if (ahead && holding) {
    held.add(name);
    return;
  }
  held.delete(name);
  asked.add(name);
  if (name.startsWith("wear/")) {
    const json = name.endsWith(".json");
    const done = counted();
    const ask = tries =>
      fetch(DIR + meta.file + STAMP, ahead ? /** @type {any} */ ({ priority: "low" }) : undefined)
        .then(r => (r.ok ? (json ? r.json() : r.blob()) : null))
        .catch(() => {
          done();
          if (tries === AGAIN.length) return null; // (a thing that is not there: the robot without it, not no robot)
          late.add(name);
          return new Promise(then => setTimeout(then, AGAIN[tries])).then(() => ask(tries + 1));
        });
    ask(0).then(got => {
      late.delete(name);
      if (json) places[name.slice(5, -5)] = got;
      else img[name] = got;
      done();
    });
    return;
  }
  for (const [key, file] of [
    [name, meta.file],
    [`${name}.scarf`, meta.scarf],
  ]) {
    if (!file) continue;
    const im = new Image();
    im.decoding = "async";
    if (ahead) im.fetchPriority = "low";
    const done = counted();
    let tries = 0;
    im.onload = () => {
      img[key] = im;
      fresh++;
      done();
    };
    im.onerror = () => {
      done();
      if (tries < AGAIN.length) setTimeout(() => (im.src = DIR + file + STAMP), AGAIN[tries++]);
      else img[key] = null;
    };
    im.src = DIR + file + STAMP;
  }
}
// A person's own avatar, by the name shown for them (a teacher's from the schedule, one of the staff's): drawn in code
// (celestial.js) in v1's pictures' style and poses, its pictures made here, not loaded. Celestial Bot: white and gold,
// a halo floating over the head (drawn apart from the body, drawRobot), small angel wings.
const AVATARS = new Map([["rafayel zakharyan", "celestial"]]);
export let avatarOf;
export let overHead;
// A white robot's picture (masterwalk.js) with what they have on laid over it (dress.js), made once for each set of things
// in their colours. A thing's pictures are its sheets (piecesV2/wear): one of every frame at half the size, loaded for
// what is worn on the floor only; the whole size, by the side it is seen from, only once somebody is looked at closely, the
// half size shown till it is here. px: how high the robot's own picture is on the screen, in its pixels.
// The pictures not drawn for the longest are let go (dropped: their textures too, gl/people.js).
// (a large sharp screen has some forty people on it looked at closely, each with a walk's eight moments; a tablet some
// twenty-five, a phone ten; each of these pictures is over a megabyte with its texture)
const HALF_MAX = 640,
  FULL_MAX = !matchMedia("(pointer: coarse)").matches ? 160 : Math.min(screen.width, screen.height) < 600 ? 64 : 96,
  half = new Map(),
  full = new Map(),
  bares = new Map(), // the robot alone at half the size, by its picture
  frames = new Map(); // a thing's frames taken out of its sheets
export const dropped = { then: null };
/** Where a thing's frames lie in its sheets: { s, f } (things_to_site.py), by its id. */
const places = {};
/** What of a thing's the pictures need: its small sheet and where its frames lie. @param {string} id */
function loadThing(id, ahead = false) {
  load(`wear/${id}-s`, ahead);
  load(`wear/${id}.json`, ahead);
}
/** The things these people have on, asked ahead of need: a floor's, as it is shown (app.js). @param {any[]} robots */
export function loadWorn(robots) {
  for (const id of new Set(robots.flatMap(rb => (rb.wear || NOTHING).map(w => w.split(":")[0])))) loadThing(id, true);
}
const MASTER = /^master3d-((?:front|back)(?:-left|-right)?|left|right)-(\w+)$/;
// the things' frames for this picture; null: not all here yet (asked for); one that failed to load is left out, and from
// afar one being asked for again (lacks: which, for the picture to be made anew once it comes)
function worn(name, wear, small) {
  const [, side, k] = MASTER.exec(name) || [],
    of = `${side}-${k}`,
    on = [],
    lacks = [];
  let all = true;
  for (const w of wear) {
    const id = w.split(":")[0],
      sheet = `wear/${id}-${small ? "s" : k === "stand" ? "stand" : side}`,
      at = places[id];
    load(`wear/${id}.json`);
    const box = at && at[small ? "s" : "f"][of];
    if (at !== undefined && !box) continue; // (nothing of it is seen from there: a side's sheet may not be at all)
    if (small || at) load(sheet);
    if (at === undefined || img[sheet] === undefined) {
      const file = at === undefined ? `wear/${id}.json` : sheet;
      if (small && late.has(file)) lacks.push(file);
      else all = false;
      continue;
    }
    if (!img[sheet]) continue;
    const key = `${sheet}|${of}`;
    let f = frames.get(key);
    if (!f) {
      const g = sheetOf(img[sheet]);
      if (!g) {
        all = false;
        continue;
      }
      f = frameOf(g, box);
      keep(frames, key, f, small ? Infinity : CLOSE_MAX);
    }
    on.push({ w, f });
  }
  return all ? { on, lacks } : null;
}
// (the parts of the whole size are big: only the last few are kept)
const CLOSE_MAX = 2 * FULL_MAX,
  close = new Set();
function keep(map, key, v, most) {
  map.set(key, v);
  if (most === Infinity) return;
  close.add(key);
  if (close.size <= most) return;
  const [old] = close;
  close.delete(old);
  frames.delete(old);
  bares.delete(old);
}
// (made as they are first asked for, but no more than a few milliseconds of it at a time, and after a long one as long a
// rest: a floor of people seen at once comes in over a few frames, and the map moves on meanwhile)
const SPARE = 5;
let since = 0,
  spent = 0;
function busy() {
  const now = performance.now();
  if (now - since > Math.max(14, spent * 3)) {
    since = now;
    spent = 0;
  }
  return spent > SPARE;
}
/**
 * @param {string} name @param {string[]} wear @param {number} px
 * @param {boolean} [now] made at once, however long it takes (the wardrobe)
 * @returns {any} a canvas, with .meta: its anchor and size in the robot's own picture's pixels, and .rough: a sharper one
 * is on its way; null: not here yet
 */
export function robotPicture(name, wear, px, now = false) {
  const meta = PIECES[name],
    small = px * 1.15 <= meta.h / 2,
    key = [name, ...wear].join("|"),
    kept = small ? half : full;
  let c = kept.get(key);
  const was = c;
  if (c && (!c.lacks.length || c.lacks.some(f => late.has(f)))) {
    kept.delete(key);
    kept.set(key, c); // (the last asked for: the last let go)
    c.rough = c.lacks.length > 0; // (it may have stood in for a larger one: below)
    return c;
  }
  if (img[name] === undefined) {
    load(name);
    for (const w of wear) loadThing(w.split(":")[0]);
    return null;
  }
  if (!img[name]) return null;
  if (!now && busy()) return null;
  const got = worn(name, wear, small);
  if (!got) {
    // (closer than its pictures here are sharp for: as from afar for a moment)
    if (small || !wear.every(w => asked.has(`wear/${w.split(":")[0]}-s`))) return null;
    const far = robotPicture(name, wear, 0, now);
    if (far) far.rough = true;
    return far;
  }
  const t = performance.now();
  const own = small ? name : `${name}|full`;
  let b = bares.get(own);
  if (!b) keep(bares, own, (b = bare(img[name], small)), small ? Infinity : CLOSE_MAX);
  const { c: pic, x0, y0 } = dressed(b, got.on, name.startsWith("master3d-back")),
    s = small ? 2 : 1,
    // (on wheels one stands so much higher; on a chair one sits as ever)
    up = /-(sit|sofa)$/.test(name) ? 0 : Math.max(0, ...wear.map(w => partsOf(w)?.t.lift || 0));
  c = pic;
  c.meta = { anchor: [meta.anchor[0] - x0 * s, meta.anchor[1] - y0 * s + up], w: c.width * s, h: c.height * s };
  c.lacks = got.lacks;
  c.rough = c.lacks.length > 0;
  spent += performance.now() - t;
  kept.delete(key);
  kept.set(key, c);
  if (was && dropped.then) dropped.then(was);
  if (kept.size > (small ? HALF_MAX : FULL_MAX)) {
    const [old, gone] = kept.entries().next().value;
    kept.delete(old);
    if (dropped.then) dropped.then(gone);
  }
  return c;
}
/**
 * A white robot on the map as they are now; while their picture is not made yet, the last one shown.
 * @param {any} rb @param {{ name: string, stand: string, height: (h: number) => number }} p masterwalk.js's masterPose
 * @param {boolean} [off] off the screen: no whole size made for them
 */
export function personPicture(rb, p, off = false) {
  const wear = rb.wear || NOTHING;
  for (const name of [p.name, p.stand]) {
    const pic = robotPicture(name, wear, off ? 0 : p.height(PIECES[name].h) * app.base[0]);
    if (pic) return (rb.shown = pic);
    if (rb.shown) return rb.shown;
  }
  return null;
}
const NOTHING = [];
function halved(src) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(src.width / 2));
  c.height = Math.max(1, Math.round(src.height / 2));
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
// a picture recoloured once (a CSS filter, as v1's house style does) or with the scarf in the room's colour
export function picture(name, filter, scarf) {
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
  if ((scarf && meta.scarf && !sc) || app.budget <= 0) return im; // the scarf layer is still loading / later
  app.budget--;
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
export function sized(src, px) {
  let lv = mips.get(src);
  if (!lv) mips.set(src, (lv = [src]));
  let k = 0;
  while (lv[k].width / 2 >= px * 1.2 && lv[k].width > 8) {
    if (!lv[k + 1]) {
      if (app.budget <= 0) break;
      app.budget--;
      lv[k + 1] = halved(lv[k]);
    }
    k++;
  }
  return lv[k];
}
// the camera's quarter turn (0..3); a picture is mirrored on odd quarters, so it turns with the room
export const quarterOf = a => ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;
export let quarter;

// The furniture drawn in code (the hall sofa, the booths, the pod, the staircase, Аудитория 7, the vase) is made once
// per floor: the admin panel rebuilds the floor at every step of a drag, and these do not change with it.
const extrasMade = new Map();
// floor 2: the felt screen with a white board and a coat rack against the column by the stairs: the screen along its
// north face (flush with its east side, so it reaches past the column towards the glass), the board looking into
// the hallway; on its west face the first floor's coat rack (booths.js) in wood, its
// arms reaching towards the stairs. The column is as wide as the rack (1.05 m, the booths' depth; it was 1.2 m).
export const COLUMN2 = { x0: 18.3, x1: 19.0, y0: 8.1, y1: 9.15 };
// Where the first floor lies under the second: the floors' plans do not share their corners, so the first floor goes
// (x, y metres, in the second floor's plan) so that the south-west corner of Ada Lovelace (x 5.1, y 19.6 m on the first
// floor) stands under the south-east corner of Shockley (x 4.45, y 18.09 m on the second), as the user joined them (Ada
// Lovelace's west wall under Shockley's east wall, its north end under the meeting rooms).
export const UNDER = [4.45 - 5.1, 18.09 - 19.6];
// The flight between the floors (stairs.js), as the user put it: in the second floor's opening (the plan's, x 16.85..17.86
// m), against Ada Lovelace's east wall, going down to the south, 14 steps as on the first floor's flight up (17 cm by
// 29 cm) for a storey of 2.4 m (STOREY). Its top is where the first floor's own flight has its top (y 12.25 m there),
// south of Ada Lovelace's doorway at the north end of that wall (y 10.1..11.3 m there), which stays free; from the bay's
// south edge (y 10.3 m) to the top the opening is a landing, a glass railing on its open sides (as along the bay). The
// second floor draws its top (down to 0.72 m under its floor); seen from the second floor, the first floor's part
// draws all of it (flightUp, in that floor's plan: UNDER back) in among its people, in place of its own flight up and
// the counter under it, which stay on the first floor seen by itself.
export const FLIGHT = { x0: 16.85, x1: 17.86, top: 12.25 + UNDER[1], run: (14 * 5.3) / 18, rise: 2.4, steps: 14 };
export const LANDING = { x0: 16.85, x1: 17.86, y0: 10.3, y1: FLIGHT.top, sirius: 11.1 };
export let flightOf;
function stairsDown() {
  const l = LANDING,
    T = v => v * app.M,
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
    s.pieces.push(pane(app.M, { ax: 0, c: l.x1 - 0.01, lo: l.y0, hi: l.y1, ...rail })); // the landing's east side
    s.blockers.push({ ci: T(l.x1 - 0.03), cj: T((l.y0 + l.y1) / 2), L: T(0.06), D: T(l.y1 - l.y0) });
  }
  if (l.y1 > l.sirius + 0.05) {
    s.pieces.push(pane(app.M, { ax: 0, c: l.x0 + 0.01, lo: l.sirius, hi: l.y1, ...rail })); // its west side, south of Sirius
    s.blockers.push({ ci: T(l.x0 + 0.03), cj: T((l.sirius + l.y1) / 2), L: T(0.06), D: T(l.y1 - l.sirius) });
  }
  return s;
}
export function flightUp() {
  const f = FLIGHT;
  // (in the first floor's plan: UNDER back, and the spread there (STRETCH) undone, so that drawn it comes to its place)
  const back = x => app.fitX(x - UNDER[0], 1, 0);
  const s = flightOf(back(f.x0), back(f.x1), f.top - UNDER[1]);
  for (const p of s.pieces) p.lowerOnly = true;
  return s.pieces;
}
export function extrasOf(n, L) {
  if (n === 2) {
    let x = extrasMade.get(n);
    if (!x) {
      const c = COLUMN2;
      x = {
        KNUTH: makeKnuth(app.M),
        SHOCK: makeShockley(app.M),
        TURING: makeTuring(app.M),
        PROX: makeProxima(app.M),
        DV: makeDarthVader(app.M),
        SHANNON: makeShannon(app.M),
        BAY: makeBay(app.M),
        SIRIUS: makeSirius(app.M),
        WS2: makeWorkspace2(app.M),
        WS2E: makeWorkspace2East(app.M),
        WS2W: makeWorkspace2West(app.M),
        WINDOWS: makeWindows(app.M, WINDOWS2),
        STAIRS2: stairsDown(),
        SCREEN: makeScreen({ x0: c.x1 - 1.1, x1: c.x1, y0: c.y0 - 0.38, y1: c.y0, board: "n" }, app.M),
        RACK: coatRack(
          { base: c.x0 - 0.02, dir: -1, y0: c.y0, y1: c.y1, color: "#b8662f", bags: null, t: 0.03 },
          app.M,
        ),
      };
      extrasMade.set(n, x);
    }
    return x;
  }
  if (n !== 1) return {};
  let x = extrasMade.get(n);
  if (!x) {
    const POD = makePod({}, app.M);
    x = {
      BOOTHS: makeBooths({}, app.M),
      REC: L.byId.reception ? Reception.reception(L.byId.reception) : null,
      ENTRANCE: makeEntrance(app.M),
      CEO: makeCeoDesk(app.M),
      WINDOWS: makeWindows(app.M),
      POD,
      BIN: makeBin(POD.bin, app.M),
      STAIRS: makeStairs({}, app.M),
      TECH: makeTechSupport(app.M),
      LEC: makeLecture(app.M),
      STUDIO: makeStudio(app.M),
      LIB: makeLibrary(app.M),
      HOP: makeHopper(app.M),
      KIT: makeKitchen(app.M),
      HACK: makeHack(app.M),
      SOFA: makeSofa(31.6, 25.0, app.M, 0.35),
    };
    extrasMade.set(n, x);
  }
  return x;
}

// (what the stretch did as the page started, called by app.js where it was)
export function setupPictures() {
  avatarOf = rb => {
    if (FEATURES.whiteRobots) return null;
    const who = app.nameOfPerson(rb);
    return (who && AVATARS.get(nameKey(who))) || null;
  };
  // how high over a person's feet the names and bubbles over the head stand (over an avatar's halo)
  overHead = rb => ROBOT_H * (avatarOf(rb) ? 1.02 : 0.92);
  {
    const { pieces, pictures } = celestialPieces();
    Object.assign(PIECES, pieces);
    for (const [k, c] of Object.entries(pictures)) {
      img[k] = c;
      asked.add(k);
    }
  }
  quarter = () => quarterOf(app.cam.aTo);
  // the flight as the first floor's own (stairs.js makeStairs): the stringer against the wall, the glass and the handrail on
  // its open side, the sloped underside, the column at its top, the marble counter with the old computers under its high
  // end; on the second floor (z a storey down) only its top part, the rest drawn with the first floor's part
  flightOf = (x0, x1, top) => {
    const s = makeStairs(
      {
        wall: x0 * app.M,
        top: top * app.M,
        run: FLIGHT.run,
        width: x1 - x0,
        rise: FLIGHT.rise,
        steps: FLIGHT.steps,
        fit: FLIGHT.run / 5.3,
        section: FLIGHT.rise + 1.2,
      },
      app.M,
    );
    // (the counter is under the flight: rel)
    const key = {};
    s.pieces.forEach((p, k) => {
      if (k < s.flight) p.flight = key;
      else if (!p.column) p.under = key;
    });
    return s;
  };
}
