// The WebGL trial (?gl, gl.js): the map's first moments (intro.js) and a floor built on a change of floors
// (floorbuild.js) for the card. intro.js says how far each thing has grown by drawing it under a map of camera space
// (drawUnder): asked here with a context that paints nothing and keeps that map, which the card then lays on the thing
// (scene.js's popAt, people.js, drawn.js). So each comes as in the 2D map, at its moment, the stairs step by step.
// (the map's modules at their own addresses, with the deploy's stamp read from this module's: gl.js)
const V = new URL(import.meta.url).search;
const [{ app }, I] = await Promise.all([import(`../state.js${V}`), import(`../intro.js${V}`)]);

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
 * Asked of intro.js with the context that paints nothing, camera space as it is (app.base: no scale, no move).
 * @param {(draw: () => void) => void} ask  @returns {number[] | null | 1} the map; 1 as it is; null not there yet
 */
function mapOf(ask) {
  const keep = { target: app.target, base: app.base };
  app.target = { cv: null, ctx: dry, W: app.W, H: app.H, dpr: 1 };
  app.base = [1, 0, 0];
  let out = null;
  try {
    ask(() => {
      out = got ? [...got] : 1;
    });
  } finally {
    app.target = keep.target;
    app.base = keep.base;
    got = null;
  }
  return out;
}

// a thing as intro.js reads it (a shape: its footprint and its solid), one each, kept while the page lasts
const shapes = new WeakMap();
/** @param {any} s a solid @param {number[] | null} [fp] its footprint, if known */
export function shapeOf(s, fp = null) {
  let sh = shapes.get(s);
  if (sh) return sh;
  if (!fp)
    try {
      const made = app.solidShape(s);
      fp = made && made.fp;
    } catch {
      fp = null;
    }
  sh = fp ? { fp, src: s } : null;
  shapes.set(s, sh);
  return sh;
}

/**
 * A thing now: null not there yet, 1 as it is, else the map of camera space it is drawn under: x' = a x + e,
 * y' = b x + d y + f, as [a, b, d, e, f].
 * @param {any} sh shapeOf's
 */
export function thingNow(sh) {
  const m = mapOf(draw => I.popShape(sh, draw));
  return m === null || m === 1 ? m : [m[0], m[1], m[3], m[4], m[5]];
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
