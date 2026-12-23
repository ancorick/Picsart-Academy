// The old site's modules (../vanilla/frontend, read only) run in node, for the golden numbers and for comparing by hand.
//
//   import { old, oldFloor, office } from "./old.mjs";          (a script elsewhere: the full path as a file:// URL)
//   const { lookOf } = await old("wear");                       any module by its name: v2/ first, then the site's own folder
//   const { floorLayout } = await old("house-floor");
//   const w = await oldFloor(1);                                a floor made whole by the old floor.js, as the page has it
//     w.L      rooms, objects, seats, spots, benches, bySofa    (tiles; w.L.objects: the walk grid's, code-drawn included)
//     w.solids w.flats w.marks w.centre w.laptops w.heightAt    (tiles, heights too; kind: box, table, pane, mesh, sprite...)
//     w.robots w.crowd                                          (live: w.crowd.step(0.1))
//   await oldFloor(1, { items: [...] })                         with these items of the editor instead of the plan's own
//   await oldFloor(1, { seed: 7 })                              other dice: Math.random is seeded, two runs are equal
//   const o = await office();                                   what app.js makes: { M, WALL_H, BACK_H, WALL_T, FLOORS, EXITS,
//     worlds, flights, shapes, tables, walls, pictures, building, projection, events, asked, cam }
//
// Every call of oldFloor makes a new floor and puts it into o.worlds, where the stairs (o.flights.flightSteps) find it: call
// it for 1 and 2 before people may change floors. o.events: what logEvent was told, o.asked: the pictures asked for.
// A Path2D here keeps its commands: path.ops = [["moveTo", x, y], ...]. Canvases draw nothing and measure nothing: what a
// module paints into a picture cannot be read here; for that a real page is needed (tools/lib/chrome.mjs).
// This file replaces window, document and the like in the process: do not import it into a test of the new site.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { OLD_SITE } from "../lib/oldSite.mjs";


// ---------------------------------------------------------------- a page that is not there
/** Answers everything with itself: enough for code that makes elements and draws while it loads. */
const nothing = () =>
  new Proxy(function () {}, {
    get: (t, k) => {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === "then") return undefined;
      return Object.hasOwn(t, k) && k !== "prototype" ? t[k] : nothing();
    },
    set: (t, k, v) => ((t[k] = v), true),
    apply: () => nothing(),
    construct: () => nothing(),
  });
class PathKept {
  ops = [];
  addPath(p) {
    this.ops.push(...(p.ops ?? []));
  }
}
for (const k of ["moveTo", "lineTo", "closePath", "rect", "roundRect", "arc", "arcTo", "ellipse", "quadraticCurveTo", "bezierCurveTo"])
  PathKept.prototype[k] = function (...a) {
    this.ops.push([k, ...a]);
  };
const nowhere = { getItem: () => null, setItem() {}, removeItem() {} },
  page = nothing();
const STUBS = {
  window: globalThis,
  document: Object.assign(nothing(), { querySelectorAll: () => [], addEventListener() {}, hidden: false, fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]) } }),
  // (?old: nothing of gl/ is asked for; ?test: no first moments, no light version by itself)
  location: new URL("http://localhost/v2/?old&test"),
  navigator: { userAgent: "node", language: "ru", deviceMemory: 8, hardwareConcurrency: 8, maxTouchPoints: 0 },
  localStorage: nowhere,
  sessionStorage: nowhere,
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => true,
  requestAnimationFrame: () => 0,
  cancelAnimationFrame() {},
  innerWidth: 1600,
  innerHeight: 900,
  devicePixelRatio: 1,
  screen: { width: 1600, height: 900 },
  getComputedStyle: () => page,
  Path2D: PathKept,
  fetch: () => new Promise(() => {}),
};
for (const k of ["Image", "OffscreenCanvas", "DOMMatrix", "ResizeObserver", "MutationObserver", "IntersectionObserver", "Worker"])
  STUBS[k] = function () {
    return nothing();
  };
for (const [k, value] of Object.entries(STUBS)) Object.defineProperty(globalThis, k, { value, writable: true, configurable: true });

// ---------------------------------------------------------------- the modules
/** A module of the old site by its name ("wear", "gl/people", "house-floor"). */
export function old(name) {
  const file = [join(OLD_SITE, "v2", `${name}.js`), join(OLD_SITE, `${name}.js`)].find(existsSync);
  if (!file) throw new Error(`the old site has no ${name}.js`);
  return import(pathToFileURL(file).href);
}

/** The old code's own generator of dice (house-floor.js): the same row of numbers for the same seed. */
export function dice(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- what app.js does before its first frame
let made = null;
export const office = () => (made ??= makeOffice());

async function makeOffice() {
  const { share } = await old("state"),
    plan = await old("house-floor"),
    [projection, building, pictures, walls] = [await old("projection"), await old("building"), await old("pictures"), await old("walls")],
    [{ createShapes }, { createTables }, { createFlights }, { createFloorBuilder }] = [await old("shapes"), await old("tables"), await old("flights"), await old("floor")];
  const M = plan.S,
    WALL_H = M,
    BACK_H = 2.4 * M,
    WALL_T = 0.22,
    worlds = new Map(),
    events = [],
    asked = new Set(),
    cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 };
  let shown = null,
    base = [1, 0, 0],
    budget = 0;
  const FLOORS = {
    1: { layout: plan.floorLayout, key: "office-v2-floor1-items-r1", defaults: plan.defaultItems },
    2: { layout: plan.floorLayout2, key: "office-v2-floor2-items-r1", defaults: plan.defaultItems2 },
  };
  const load = (name, also) => also || (asked.add(name), undefined),
    logEvent = (n, e) => events.push([n, e]);
  share({
    M: () => M,
    WALL_H: () => WALL_H,
    BACK_H: () => BACK_H,
    FLOORS: () => FLOORS,
    fitX: () => building.fitX,
    STRETCH: () => building.STRETCH,
    LOWER_PART: () => building.LOWER_PART,
    PIECE: () => walls.PIECE,
    NORMAL: () => walls.NORMAL,
    cam: () => cam,
    worlds: () => worlds,
    world: [() => shown, v => (shown = v)],
    view: () => null,
    base: [() => base, v => (base = v)],
    budget: [() => budget, v => (budget = v)],
    lowerMode: () => false,
    frameNo: () => 0,
    dpr: () => 1,
    W: () => 1600,
    H: () => 900,
    load: () => load,
    logEvent: () => logEvent,
    nameOfPerson: () => () => null,
    setTurn: () => a => projection.setTurn(a, shown.centre),
  });
  pictures.setupPictures();
  building.setupBuilding();
  const EXITS = { 1: [18.32, 19.1], 2: [17.35, 10.7] },
    flights = createFlights({ worlds, M, FLIGHT: pictures.FLIGHT, logEvent });
  const shapes = createShapes({ M, WALL_H, BACK_H, GRAIN: null, cam, ctx: page, img: pictures.img, tableShape: s => tables.tableShape(s), lowerMode: () => false, exactTurn: () => true }),
    tables = createTables({ M, PIECE: walls.PIECE, boxShape: shapes.boxShape });
  const build = createFloorBuilder({
    M,
    WALL_H,
    WALL_T,
    FLOORS,
    CHAIR_GREY: "grayscale(1) brightness(0.4) contrast(1.15)",
    SHOW_PEOPLE: true,
    SKIP_ON_WALL: walls.SKIP_ON_WALL,
    COLUMN2: pictures.COLUMN2,
    LANDING: pictures.LANDING,
    EXITS,
    SEATED_BACKS: [],
    extrasOf: pictures.extrasOf,
    flightOf: pictures.flightOf,
    flightUp: pictures.flightUp,
    glassEnds: shapes.glassEnds,
    linkWalls: shapes.linkWalls,
    load,
    logEvent,
    padlock: shapes.padlock,
    savedItems: walls.savedItems,
    shapesOf: tables.shapesOf,
    stairsOf: flights.stairsOf,
    tablePieces: tables.tablePieces,
    wallPieces: walls.wallPieces,
  });
  return { M, WALL_H, BACK_H, WALL_T, FLOORS, EXITS, worlds, flights, shapes, tables, walls, pictures, building, projection, events, asked, cam, build };
}

/** Floor 1 or 2 as the old page has it at its start. items: the editor's list in place of the plan's own. */
export async function oldFloor(n, { items = null, seed = 1 } = {}) {
  const o = await office(),
    { customObject } = await old("house-floor"),
    random = Math.random;
  // (the crowd keeps the dice it was made with)
  Math.random = dice(seed);
  try {
    const w = o.build(n, items && items.map(i => customObject(i, o.FLOORS[n].layout())));
    // (the old floor.js leaves one blocker more in the model it keeps at every build: taken back, so that each is as the first)
    if (n === 2) o.pictures.extrasOf(2).WS2.blockers.pop();
    o.worlds.set(n, w);
    return w;
  } finally {
    Math.random = random;
  }
}
