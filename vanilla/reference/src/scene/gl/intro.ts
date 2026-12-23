// @ts-nocheck
// The WebGL trial (?gl, gl.js): the map's first moments (intro.js) and a floor built on a change of floors
// (floorbuild.js) for the card. intro.js says how far each thing has grown by drawing it under a map of camera space
// (drawUnder): asked here with a context that paints nothing and keeps that map, which the card then lays on the thing
// (scene.js's popAt, people.js, drawn.js). So each comes as in the 2D map, at its moment, the stairs step by step.
// (the map's modules at their own addresses, with the deploy's stamp read from this module's: gl.js)

// The first floor's part seen from the second (building.js drawStorey): it comes piece by piece too in the first
// moments (intro.js introLower), each thing as intro.js has it in that part's own camera space, which lies T off the
// shown floor's: the map asked there is carried over to the shown floor's (thingNow).
import { solidShape } from "../shapes";
import { stage } from "../stage";
import { sim } from "../../view/session";
import * as I from "../intro";
import * as P from "../../office/projection";
import * as B from "../building";
let T = [0, 0];
/** The first moments of the first floor's part come too (not a floor built over it on a change of floors). */
export const lowerToo = () => I.introLower();
/**
 * `ask` with the projection, the floor and the camera set as drawStorey sets them for the first floor's part.
 * @template R @param {() => R} ask @returns {R}
 */
export function asLower(ask) {
  const one = sim.worlds.get(1),
    keep = { world: stage.world, x: stage.cam.x, y: stage.cam.y },
    [sx, sy] = B.shiftOf(one),
    dy = B.STOREY * P.ZPX;
  T = [sx, sy + dy];
  stage.cam.x -= sx;
  stage.cam.y -= sy + dy;
  stage.world = one;
  stage.lowerMode = true;
  P.setStretch(B.STRETCH);
  stage.setTurn(stage.cam.a);
  try {
    return ask();
  } finally {
    T = [0, 0];
    stage.lowerMode = false;
    P.setStretch(null);
    stage.world = keep.world;
    stage.cam.x = keep.x;
    stage.cam.y = keep.y;
    stage.setTurn(stage.cam.a);
  }
}

// the map drawUnder set last ([a, b, c, d, e, f], as setTransform's), null: none since asked
let got = null;
const noop = () => {};
const dry = new Proxy(
  {},
  {
    get: (_, k) => (k === "setTransform" ? (...m) => (got = m) : noop),
    set: () => true,
  },
);
/**
 * Asked of intro.js with the context that paints nothing, camera space as it is (stage.base: no scale, no move).
 * @param {(draw: () => void) => void} ask  @returns {number[] | null | 1} the map; 1 as it is; null not there yet
 */
function mapOf(ask) {
  const keep = { target: stage.target, base: stage.base };
  stage.target = { cv: null, ctx: dry, W: stage.W, H: stage.H, dpr: 1 };
  stage.base = [1, 0, 0];
  let out = null;
  try {
    ask(() => {
      out = got ? [...got] : 1;
    });
  } finally {
    stage.target = keep.target;
    stage.base = keep.base;
    got = null;
  }
  return out;
}

// a thing as intro.js reads it (a shape: its footprint and its solid), one each, kept while the page lasts (one for
// the floor shown, one for the first floor's part: its footprint stretched there)
const shapes = [new WeakMap(), new WeakMap()];
/** @param {any} s a solid @param {number[] | null} [fp] its footprint, if known */
export function shapeOf(s, fp = null) {
  const kept = shapes[stage.lowerMode ? 1 : 0];
  let sh = kept.get(s);
  if (sh !== undefined) return sh;
  if (!fp)
    try {
      const made = solidShape(s);
      fp = made && made.fp;
    } catch {
      fp = null;
    }
  sh = fp ? { fp, src: s } : null;
  kept.set(s, sh);
  return sh;
}

/**
 * A thing now: null not there yet, 1 as it is, else the map of camera space it is drawn under: x' = a x + e,
 * y' = b x + d y + f, as [a, b, d, e, f].
 * @param {any} sh shapeOf's
 */
export function thingNow(sh) {
  const m = mapOf(draw => I.popShape(sh, draw));
  if (m === null || m === 1) return m;
  // (in the first floor's part, X = x + T on the shown floor: X' = a X + e + Tx (1 - a), Y' = b X + d Y + f - b Tx +
  // Ty (1 - d))
  const [a, b, , d, e, f] = m,
    [tx, ty] = T;
  return [a, b, d, e + tx * (1 - a), f - b * tx + ty * (1 - d)];
}
/**
 * The same for scene.js's popsOf: [r, g, b, a] as POP reads it, null as it is.
 * @param {any} s a solid
 */
export function popOf(s) {
  const sh = shapeOf(s);
  if (!sh) return null;
  const m = thingNow(sh);
  if (m === 1) return null;
  if (m === null) return [1, 0, 0, 0];
  const [a, b, d, e, f] = m;
  // (a thing: a plain scale; a wall: its height, along its foot's line)
  return !b && a === d ? [2 + a, 0, e, f] : [4 + d, b, 0, f];
}
/**
 * A person now, grown from where they stand: 0 not there yet, else their size (1: as they are).
 * @param {any} rb (rb.at set)
 */
export function personNow(rb) {
  const m = mapOf(draw => I.popPerson(rb, draw));
  return m === null ? 0 : m === 1 ? 1 : m[0];
}
