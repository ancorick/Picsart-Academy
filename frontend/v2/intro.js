// @ts-check
// The first moments of the map (FEATURES.intro): when the card of the first moments goes, the floor comes first, then
// the walls, the furniture, the people, the rooms' plates and the snow, one after another from the floor's middle
// outwards. Each grows from nothing a little past its size and springs back, as a balloon let go: the floor from its
// middle (its width a moment ahead of its height, so it wobbles), a wall up from its foot (taller than it is, then
// down), a thing and a person from where they stand, a plate and a snowflake from their own middles. Nothing of the map is made otherwise for it: what is drawn
// is drawn as always, under a canvas scaled about its place (building.js, names.js). Not with "reduce motion", and not
// for the site's checks (?test), which look at the map as it stands (?test&intro shows it to them).
import { FEATURES } from "./features.js";
import { app } from "./state.js";
import { px, PX } from "./projection.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  asked = new URLSearchParams(location.search);
/** (the site's checks look at the map as it stands: nothing comes piece by piece for them, unless ?intro asks) */
export const SHOWN = !asked.has("test") || asked.has("intro");
const ON = FEATURES.intro && SHOWN;

// Each kind: when its first one begins (ms from the start), over how long the others begin after it (the further from
// the floor's middle, the later), how long one takes, how fast its spring dies (the lower, the further past its size)
const PLAN = {
  // (the floor a moment after the card begins to fade: it is seen coming from nothing)
  floor: { at: 320, spread: 0, time: 850, damp: 5.2 },
  wall: { at: 720, spread: 420, time: 620, damp: 4.6 },
  thing: { at: 1060, spread: 680, time: 560, damp: 4.4 },
  person: { at: 1600, spread: 480, time: 520, damp: 4.2 },
  plate: { at: 2060, spread: 320, time: 460, damp: 4.6 },
  // (the snow last, over the floor furnished: it is a thing of the floor as the rest is, snow.js)
  snow: { at: 2200, spread: 420, time: 480, damp: 4.4 },
};
const STAIR_AT = 140, // ms after the first things: the flight's lowest steps
  STAIR_STEP = 150; // ms later for every tile a part of the flight is higher
const JITTER = 80, // ms: things as far from the middle do not all begin on one beat
  LAG = 0.07, // the floor's height behind its width, of its time
  END = Math.max(...Object.values(PLAN).map(p => p.at + p.spread + p.time * (1 + LAG))) + JITTER;

let began = 0, // when it began (ms); 0: not going
  clock = 0, // ms since then, this frame
  plainK = 0; // the camera's own scale while a thing is drawn scaled (0: none is)
// what is kept per thing while it lasts: a shape's place and beat, a person's beat
let kept = new WeakMap();
// How it goes this time. The first moments: all of it, from the start. A floor built on a change of floors
// (floorbuild.js): faster, from a later moment; going up the floor under it stands as it is (lower: false); going down
// the floor is there already (floor: false) and so is what was seen of it from above (stand: is a point of the floor,
// in tiles, of that part?); the snow goes on as it was (snow: false).
const WHOLE = { rate: 1, from: 0, floor: true, lower: true, snow: true, stand: /** @type {any} */ (null) };
let how = WHOLE;

/**
 * The intro begun (the card of the first moments gone; a floor changed).
 * @param {boolean} [force] also where the first moments are off (the checks, a floor built)
 * @param {Partial<typeof WHOLE>} [as] how it goes, where not as in the first moments
 */
export function startIntro(force = false, as = {}) {
  if (!force && (!ON || calm.matches)) return;
  how = { ...WHOLE, ...as };
  white = whiteAsked && !force;
  whiteAsked = false;
  began = performance.now();
  clock = how.from;
  kept = new WeakMap();
}

/** Once a frame, before it is drawn: is the intro going? */
export function introTick() {
  if (!began) return false;
  clock = how.from + (performance.now() - began) * how.rate;
  if (clock > END) began = 0;
  return !!began;
}

/** (building.js: does the floor seen under the one shown come piece by piece too?) */
export const introLower = () => how.lower;

/** (paint.js: a picture baked for a thing is of the camera's own scale, not of the thing's size at the moment) */
export const bakeK = () => plainK;

// from 0 to 1 past it and back: a spring let go, 1 - e^(-damp p) cos(2.5 pi p) (at p = 1 the cosine is 0: it ends on 1)
function spring(p, damp) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return 1 - Math.exp(-damp * p) * Math.cos(2.5 * Math.PI * p);
}
// The loading card turned into the floor (boot.js): the floor of the first moments to come is white as it grows, as the
// card was, and takes its colours as it settles.
let whiteAsked = false,
  white = false;
export const whiteFloor = () => (whiteAsked = true);
const silhouettes = new WeakMap();
const beat = (x, y) => {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (v - Math.floor(v)) * JITTER;
};
// how far a point of the floor (tiles) is from the floor's middle, 0..1 of the way to its furthest corner
const reach = new WeakMap();
function far(i, j) {
  const w = app.world;
  let r = reach.get(w);
  if (!r) {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (const room of w.L.rooms) {
      x0 = Math.min(x0, room.i0);
      x1 = Math.max(x1, room.i0 + room.w);
      y0 = Math.min(y0, room.j0);
      y1 = Math.max(y1, room.j0 + room.d);
    }
    reach.set(w, (r = Math.max(1, Math.hypot(x1 - x0, y1 - y0) / 2)));
  }
  return Math.min(1, Math.hypot(i - w.centre[0], j - w.centre[1]) / r);
}

// What `draw` paints, under the camera's canvas changed by x' = a x + tx, y' = b x + d y + ty (camera space). A plain
// scale (b 0, a = d) is told to the pictures too (app.base: paint.js places them by it); a wall's shear is not: a
// wall is plain paths.
export function drawUnder(a, b, d, tx, ty, draw) {
  const keep = app.base,
    [k, e, f] = keep,
    g = app.ctx;
  plainK = k;
  if (!b && a === d) app.base = [k * a, k * tx + e, k * ty + f];
  g.setTransform(k * a, k * b, 0, k * d, k * tx + e, k * ty + f);
  draw();
  app.base = keep;
  plainK = 0;
  g.setTransform(k, 0, 0, k, e, f);
}

/**
 * The floor (the ground under everything): from its middle, its width a moment ahead of its height.
 * @param {() => void} draw @param {boolean} [even] width and height together (pictures laid on the floor)
 */
export function popFloor(draw, even = false) {
  const P = PLAN.floor,
    p = (clock - P.at) / P.time,
    sx = spring(p, P.damp),
    sy = even ? sx : spring(p - LAG, P.damp);
  if (!how.floor) return draw();
  if (sx <= 0 || sy <= 0) return;
  if (sx === 1 && sy === 1) return draw();
  const [x, y] = px(app.world.centre[0], app.world.centre[1], 0);
  drawUnder(sx, 0, sy, x * (1 - sx), y * (1 - sy), draw);
}

/**
 * What lies on the floor (view.js's ground), painted by `paint`: the floor itself as it is, and what is cast on it by
 * a wall or a thing (pop: [kind, i, j]: the shade along a wall, a window's light, a thing's shadow) coming in as that
 * wall or thing begins to come, not with the bare floor.
 * @param {any[]} parts @param {(parts: any[]) => void} paint
 */
export function popGround(parts, paint) {
  const list = [];
  for (const p of parts) {
    if (!p.pop) {
      list.push(p);
      continue;
    }
    const [kind, i, j] = p.pop,
      P = PLAN[kind],
      a = how.stand && how.stand(i, j) ? 1 : (clock - P.at - P.spread * far(i, j) - beat(i, j)) / (P.time * 0.6);
    if (a <= 0) continue;
    if (a >= 1) list.push(p);
    else if (p.draw) list.push({ draw: c => p.draw(c, a) });
    else list.push({ ...p, alpha: (p.alpha ?? 1) * a });
  }
  paint(list);
  // (the card's white over the rooms' floors, one outline of them all, going as the floor settles)
  if (!white) return;
  const P = PLAN.floor,
    a = Math.min(1, (1 - (clock - P.at) / P.time) / 0.5);
  if (a <= 0) return;
  let all = silhouettes.get(parts);
  if (!all) {
    all = new Path2D();
    for (const p of parts) if (p.tex && p.path) all.addPath(p.path);
    silhouettes.set(parts, all);
  }
  const g = app.ctx;
  g.globalAlpha = a;
  g.fillStyle = "#f4f5f8";
  g.fill(all, "nonzero");
  g.globalAlpha = 1;
}

// a shape's place and beat: a wall (a strip of wall, glass) rises from the line of its foot on the screen, y = m x + c;
// anything else grows from the point under its middle
function placeOf(s) {
  const f = s.fp,
    ci = (f[0] + f[1]) / 2,
    cj = (f[2] + f[3]) / 2,
    src = s.src,
    P = PLAN,
    wall =
      !!src &&
      !src.block &&
      (src.kind === "pane" ||
        src.kind === "recwall" ||
        src.kind === "recend" ||
        (src.kind === "box" && (src.wall || src.glass || src.tall)));
  // (the stairs are built from the bottom up, a few steps after a few steps: the higher a part of the flight, the
  // later; FEATURES.stairSteps)
  const plan = wall ? P.wall : P.thing,
    climbed = FEATURES.stairSteps && !!src && !!src.flight,
    at =
      how.stand && how.stand(ci, cj)
        ? -1e9
        : climbed
          ? plan.at + STAIR_AT + f[4] * STAIR_STEP
          : plan.at + plan.spread * far(ci, cj) + beat(ci, cj);
  if (wall) {
    const alongX = f[1] - f[0] >= f[3] - f[2],
      p = alongX ? px(f[0], cj, 0) : px(ci, f[2], 0),
      q = alongX ? px(f[1], cj, 0) : px(ci, f[3], 0);
    if (Math.abs(q[0] - p[0]) > 1e-3) {
      const m = (q[1] - p[1]) / (q[0] - p[0]);
      return { plan, at, wall: true, m, c: p[1] - m * p[0] };
    }
  }
  const [x, y] = px(ci, cj, f[4]);
  return { plan, at, wall: false, x, y };
}

/** A standing shape (a wall, a thing), drawn by `draw`. @param {any} s @param {() => void} draw */
export function popShape(s, draw) {
  let o = kept.get(s);
  if (!o) kept.set(s, (o = placeOf(s)));
  const v = spring((clock - o.at) / o.plan.time, o.plan.damp);
  if (v <= 0) return;
  if (v === 1) return draw();
  if (o.wall) drawUnder(1, (1 - v) * o.m, v, 0, (1 - v) * o.c, draw);
  else drawUnder(v, 0, v, o.x * (1 - v), o.y * (1 - v), draw);
}

/** A person, from where they stand (rb.at). @param {any} rb @param {() => void} draw */
export function popPerson(rb, draw) {
  let at = kept.get(rb);
  if (at === undefined) {
    const P = PLAN.person;
    kept.set(
      rb,
      (at = how.stand && how.stand(rb.i, rb.j) ? -1e9 : P.at + P.spread * far(rb.i, rb.j) + beat(rb.i, rb.j)),
    );
  }
  const v = spring((clock - at) / PLAN.person.time, PLAN.person.damp);
  if (v <= 0) return;
  if (v === 1) return draw();
  drawUnder(v, 0, v, rb.at[0] * (1 - v), rb.at[1] * (1 - v), draw);
}

/**
 * A snowflake falling to the point (i, j) of the floor (tiles): how big it is now, 0..1 and a little past (snow.js
 * draws it so; none before its turn, so it does not snow on a floor not there yet).
 * @param {number} i @param {number} j
 */
export function popSnow(i, j) {
  if (!began || !app.world || !how.snow) return 1;
  const P = PLAN.snow;
  return spring((clock - P.at - P.spread * far(i, j) - beat(i, j)) / P.time, P.damp);
}

/**
 * A plate over the map (a room's, a teacher's name): how big it is now, 0..1 and a little past (names.js draws it so
 * about its own middle). @param {number[]} at its place in camera space
 */
export function popPlate(at) {
  if (!began) return 1;
  const P = PLAN.plate,
    [x, y] = px(app.world.centre[0], app.world.centre[1], 0),
    r = Math.min(1, Math.hypot(at[0] - x, at[1] - y) / (PX * 28));
  return spring((clock - P.at - P.spread * r) / P.time, P.damp);
}
