// @ts-nocheck
// The pictures: v1's furniture models and the robots, loaded, recoloured and halved for the screen; the furniture drawn
// in code, made once per floor; where the first floor lies under the second, and the flight between them. app.js's
// state: state.js.
import { stage } from "./stage";
import { nameOfPerson } from "../view/people";
import { PIECES } from "../config/pieces";
import { celestialPieces } from "./celestial";
import { ROBOT_H } from "../office/projection";
import { nameKey } from "../config/words";
import { bare, frameOf, sheetOf, dressed } from "./dress";
import { partsOf } from "../config/wear";
import { FEATURES } from "../config/features";

// ---------- pictures: v1's furniture models and robots ----------
const DIR = new URL("piecesV2/", document.baseURI).href;
const STAMP = "";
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
/** The things these people have on, asked ahead of need: a floor's, as it is shown (stage.js). @param {any[]} robots */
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
    const pic = robotPicture(name, wear, off ? 0 : p.height(PIECES[name].h) * stage.base[0]);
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
  if ((scarf && meta.scarf && !sc) || stage.budget <= 0) return im; // the scarf layer is still loading / later
  stage.budget--;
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
      if (stage.budget <= 0) break;
      stage.budget--;
      lv[k + 1] = halved(lv[k]);
    }
    k++;
  }
  return lv[k];
}
// the camera's quarter turn (0..3); a picture is mirrored on odd quarters, so it turns with the room
export const quarterOf = a => ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;
export let quarter;

// (what the stretch did as the page started, called by app.js where it was)
export function setupPictures() {
  avatarOf = rb => {
    if (FEATURES.whiteRobots) return null;
    const who = nameOfPerson(rb);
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
  quarter = () => quarterOf(stage.cam.aTo);
}
