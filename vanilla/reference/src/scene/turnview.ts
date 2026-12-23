// @ts-nocheck
// The shapes for one turn of the camera: the floor's solids, pictures and people put in drawing order for the angle
// the camera looks from, made again when it turns, and made ahead for the next turns. app.js's state: state.js.
import { BACK_H, LOWER_PART, M, STRETCH } from "../office/storeys";
import { NORMAL } from "../office/walls";
import { ellipsePath, grow, pathOf, shapesOf, solidShape, spriteShape } from "./shapes";
import { stage } from "./stage";
import { sim } from "../view/session";
import { FEATURES, LQ } from "../config/features";
import * as Reception from "../office/models/reception";
import { WINDOWS1, WINDOWS2 } from "../office/models/windows";
import { PX, ZPX, VC, VS, stretch, setStretch, px } from "../office/projection";
import { orderShapes } from "../office/order";
import { img, fresh, load, quarterOf, quarter, UNDER } from "./pictures";
import { fitX, lightNow } from "./building";
import { alikeShape } from "./alike";
import { bakeAhead, bakeStale, bakedPx, BAKE_MAX } from "./paint";
import { bakeK } from "./intro";

// ---------- the shapes for one turn of the camera ----------
const CLOSED = /staff only/i; // a closed room, by its caption or name (floor.js)
export let exactTurn = true;
function buildView(a) {
  stage.setTurn(a);
  exactTurn = Math.abs(a - Math.round(a / (Math.PI / 2)) * (Math.PI / 2)) < 1e-9;
  const { L } = stage.world,
    q = quarterOf(a),
    shapes = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  // While the camera turns close in, what is well off the screen is not made at all (its place on the floor, kept from
  // when it was last made, says where it is); with the whole floor in view (following it) nothing is left out
  const cull = !exactTurn && !stage.camera.following && stage.W > 0;
  const m = Math.max(160 / stage.cam.z, 130),
    vx0 = stage.cam.x - stage.W / 2 / stage.cam.z - m,
    vx1 = stage.cam.x + stage.W / 2 / stage.cam.z + m,
    vy0 = stage.cam.y - stage.H / 2 / stage.cam.z - m,
    vy1 = stage.cam.y + stage.H / 2 / stage.cam.z + m;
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
    stage.lowerMode &&
    !LOWER_PART.some(
      ([a, b, c, d]) =>
        x1 > a * M - 0.15 * M &&
        x0 < c * M + 0.15 * M &&
        y1 > b * M - 0.15 * M &&
        y0 < d * M + 0.15 * M,
    );
  for (const s of stage.world.solids) {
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
    if (stage.lowerMode ? s.mainOnly : s.lowerOnly) continue; // (the first floor seen by itself, or from the second)
    // what is painted into its own picture keeps its shape (and that picture) per standing turn, so a floor rebuilt
    // by the admin panel does not paint the sofa and the stairs afresh
    let sh;
    if (exactTurn && (s.kind === "mesh" || s.kind === "sofa")) {
      const kept = s.kept || (s.kept = new Map());
      // (per quarter: the camera's angle grows on past a full turn, the same view at a + 2π)
      const key = stage.lowerMode ? `low${q}` : q;
      sh = kept.get(key);
      if (!sh) kept.set(key, (sh = solidShape(s, q)));
    } else sh = exactTurn ? solidShape(s, q) : alikeShape(s, q); // (turning: things alike painted once, alike.js)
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
  // (pop: in the map's first moments a shadow comes with what casts it, not with the floor it lies on: intro.js)
  const shadows = shapes.flatMap(s =>
    (s.ground || []).map(g => ({ ...g, pop: ["thing", (s.fp[0] + s.fp[1]) / 2, (s.fp[2] + s.fp[3]) / 2] })),
  );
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
  for (const r of stage.world.n === 2 ? [] : L.rooms) {
    if (r.hole) continue; // (an opening down to the floor below: no floor, no shadow)
    const c = [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0 + r.w, r.j0 + r.d],
      [r.i0, r.j0 + r.d],
    ];
    ground.push({ path: pathOf(c.map(p => px(p[0], p[1], -0.25 * M))), fill: "rgba(40,55,85,.10)" });
  }
  // (a soft neon line along the building's outer edge, so the eye finds the building against the night; FEATURES.floorRim)
  // (on the first floor's part seen from the second, apart: drawn before that part is cut to its column, building.js)
  const rim = FEATURES.floorRim ? rimOf(L.rooms) : null;
  if (rim && !stage.lowerMode) ground.push(...rim);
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
    // Only where a wall stands and the shade reads as its own. None in a closed room (under its roof); none in a
    // small piece of an open space (a nook of the hall under 2.2 m across: the shade filled most of it, a dark patch
    // by the doors); and none across an open way (a side's open doorways are left out: it lay as a dark band over
    // the bare floor of a passage, where no wall is).
    const doors = (r.doors || []).filter(d => d.open);
    if (CLOSED.test(`${r.caption || r.plan || ""} ${r.name || ""}`)) continue;
    if (doors.length && Math.min(r.w, r.d) < 2.2 * M) continue;
    for (const [side, n] of Object.entries(NORMAL)) {
      const nu = n[0] * VC - n[1] * VS,
        nv = n[0] * VS + n[1] * VC;
      if (nu + nv > -1e-6) continue;
      // the side's stretches with a wall: all of it but its open doorways (from..to along the side, tiles)
      const along = side[0] === "j",
        len = along ? r.w : r.d;
      let runs = [[0, len]];
      for (const d of doors) {
        if (d.side !== side) continue;
        const a = d.at - (d.w || 1),
          b = d.at + (d.w || 1);
        runs = runs.flatMap(([p, q]) =>
          b <= p || a >= q ? [[p, q]] : [...(a > p ? [[p, a]] : []), ...(b < q ? [[b, q]] : [])],
        );
      }
      for (const [p, q] of runs) {
        if (q - p < 0.3) continue;
        const at = side === "j1" ? r.j0 + r.d : side === "i1" ? r.i0 + r.w : along ? r.j0 : r.i0;
        const A = along ? [r.i0 + p, at] : [at, r.j0 + p],
          B = along ? [r.i0 + q, at] : [at, r.j0 + q];
        const A2 = [A[0] - n[0] * 0.9, A[1] - n[1] * 0.9],
          B2 = [B[0] - n[0] * 0.9, B[1] - n[1] * 0.9];
        const [ax, ay] = px((A[0] + B[0]) / 2, (A[1] + B[1]) / 2),
          [bx, by] = px((A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2);
        const g = stage.ctx.createLinearGradient(ax, ay, bx, by);
        // (darker right at the wall's foot, where it meets the floor)
        g.addColorStop(0, "rgba(45,30,18,.36)");
        g.addColorStop(0.2, "rgba(60,40,20,.16)");
        g.addColorStop(1, "rgba(60,40,20,0)");
        ground.push({
          path: pathOf([A, B, B2, A2].map(p2 => px(p2[0], p2[1]))),
          fill: g,
          pop: ["wall", (A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
        });
      }
    }
  }
  // the light of the north wall's windows on the floor: a pale patch per pane, slanting a little, fading into the
  // room; as strong as the day is bright at the moment shown (lightNow: none at night). Daylight is white, never
  // yellow: lightening a wooden or an olive floor alone left a tan patch, so the floor's own colour is taken out
  // under the light first (grey: the gradient's share of it), and the light is a shade cool
  for (const [a, b] of stage.world.n === 1 ? WINDOWS1 : WINDOWS2) {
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
      const g = stage.ctx.createLinearGradient(ax, ay, bx, by);
      g.addColorStop(0, "rgba(238,244,255,.5)");
      g.addColorStop(0.5, "rgba(238,244,255,.24)");
      g.addColorStop(1, "rgba(238,244,255,0)");
      const grey = stage.ctx.createLinearGradient(ax, ay, bx, by);
      grey.addColorStop(0, "rgba(128,128,128,1)");
      grey.addColorStop(0.5, "rgba(128,128,128,.6)");
      grey.addColorStop(1, "rgba(128,128,128,0)");
      ground.push({
        pop: ["wall", (x0 + x1) / 2, y0], // (the window's wall)
        draw(c, fade = 1) {
          const sun = lightNow().sun * fade;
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
  const rec = stage.world.solids.find(s => s.kind === "recwall");
  if (rec) ground.push(...Reception.ground(rec.R, px, PX));
  for (const t of ["tex-floor-oak", "tex-kitchen-tile"]) load(t);
  const rugs = [];
  for (const f of stage.world.flats) {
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
  for (const m of stage.world.marks)
    names.push({ at: px(m.x * M, m.y * M, m.z * M), name: m.name, plan: "", hue: "#fbbf24", plain: true });
  return { a, q, shapes, ground, rugs, names, bb, exact, grid, after, rim: stage.lowerMode ? rim : null };
}
// the shapes for the camera's turn: kept per quarter while the camera stands, made afresh each frame while it turns
export function currentView() {
  const still = stage.cam.a === stage.cam.aTo;
  if (!still) return buildView(stage.cam.a);
  const q = quarter() + (stage.lowerMode ? "low" : "");
  let v = stage.world.views.get(q);
  // pictures arriving while the page loads remake the shapes at most four times a second
  // (the same quarter a full turn on is the same view: the angle grows on as the camera goes round)
  if (!v || quarterOf(v.a) !== quarterOf(stage.cam.a) || (v.fresh !== fresh && performance.now() - v.made > 250)) {
    v = buildView(stage.cam.a);
    v.fresh = fresh;
    v.made = performance.now();
    stage.world.views.set(q, v);
  }
  return v;
}

// The views of every quarter of both floors (and of the first floor's part seen from the second) made ahead, one at a
// time while the page is idle and the camera stands: the first turn to a quarter then finds it made, no long frame
// at its end
export function prewarm() {
  const jobs = [];
  for (const n of [1, 2])
    for (let k = 0; k < 4; k++) {
      jobs.push([n, k, false]);
      if (n === 1) jobs.push([1, k, true]);
    }
  const one = () => {
    const [n, k, low] = jobs[0],
      w = sim.worlds.get(n);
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
    const keep = { world: stage.world, view: stage.view, lowerMode: stage.lowerMode, stretch };
    stage.world = w;
    stage.lowerMode = low;
    setStretch(low ? STRETCH : null);
    try {
      const v = buildView((k * Math.PI) / 2);
      v.fresh = fresh;
      v.made = performance.now();
      w.views.set(key, v);
    } finally {
      stage.world = keep.world;
      stage.view = keep.view;
      stage.lowerMode = keep.lowerMode;
      setStretch(keep.stretch);
      stage.setTurn(stage.cam.a);
    }
    jobs.shift();
  };
  const idle =
    window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 10, didTimeout: false }), 200));
  const step = dl => {
    // (not while the camera turns or the admin panel edits a floor)
    if (stage.cam.a === stage.cam.aTo && !stage.pendingCustom && jobs.length && (dl.timeRemaining() > 8 || dl.didTimeout))
      one();
    if (jobs.length) idle(step, { timeout: 400 });
  };
  idle(step, { timeout: 400 });
}
// The pictures of the things in the views the camera may turn to (the other quarters of the floor shown, and of the
// first floor's part under the second), painted ahead at the zoom now, a couple of milliseconds in each frame while
// the camera stands (the map is never idle: its people walk in every frame): the first turn to a quarter ended with
// frames of painting them (60–90 ms each). Only once the zoom has stood for a moment, and within part of the budget of
// pictures (paint.js), so none is given back to be painted again in turn.
let zoomWas = 0,
  zoomSince = 0,
  bakedFor = "";
/** @param {number} ms the time to spend at most (one picture may take longer) */
export function bakeSome(ms) {
  const k = stage.base[0],
    now = performance.now();
  if (k !== zoomWas) {
    zoomWas = k;
    zoomSince = now;
    return;
  }
  if (LQ || bakeK() || now - zoomSince < 1000 || bakedPx > BAKE_MAX * 0.6) return;
  const views = [...app.world.views.values()];
  if (stage.world.n === 2 && sim.worlds.get(1)) views.push(...app.worlds.get(1).views.values());
  // (all done for this zoom and these views: nothing to look through)
  const at = `${k}|${views.map(v => v.made).join()}`;
  if (at === bakedFor) return;
  for (const v of views)
    for (const s of v.shapes) {
      if (!s.bake || !bakeStale(s, k)) continue;
      if (performance.now() - now > ms) return; // (the rest in the next frames)
      bakeAhead(s, k);
    }
  bakedFor = at;
}

// The building's outer edge, glowing softly like a white neon tube: a wide faint haze, a narrower brighter one, a
// bright core. Only the edges with no floor past them, drawn under the floors, a little out past the outer walls' foot
// (they stand on the floor's edge), so only its outer half shows, below the building.
// Seen from the second floor the edge is the building's outline as it shows there, the first floor's part a storey
// lower on the screen (building.js):
// - the second floor's own edge, but not where it would lie over the part or over the part's side (the side stands
//   from the part's floor up to the second floor: on the screen, the part's place moved towards the camera by up to a
//   storey);
// - the part's own outer edge and, where they face the camera, its cut sides (the first floor goes on past them, not
//   drawn), up to where the second floor comes over it on the screen: there the second floor's edge takes over;
// - upright at a corner where the part's edge ends and the second floor's edge goes on a storey higher (the step
//   seen from its side).
// The ends are found exactly (looked for between two steps along the edge), so the pieces meet in corners.
const RIM_OUT = 0.24, // tiles out from the floor's edge
  RIM_STEP = 0.25, // tiles: how finely an edge is looked along
  RIM_EPS = 0.02, // tiles: slack where two edges lie on one line
  RIM_TUBE = 0.06; // tiles: half the bright tube across (an upright stands clear of the wall's corner by it)
function rimOf(rooms) {
  const M = M,
    O = RIM_OUT,
    low = stage.lowerMode,
    box = r => [r.i0, r.j0, r.i0 + r.w, r.j0 + r.d],
    rects = rooms.filter(r => !r.hole).map(box),
    own = rooms.map(box),
    inside = (list, i, j, e = 0) => list.some(q => i > q[0] - e && i < q[2] + e && j > q[1] - e && j < q[3] + e),
    // the first floor's part seen from the second, on the first floor's plan and on the second's (UNDER-moved and
    // fitted east-west as it is drawn there, building.js)
    part = LOWER_PART.map(b => b.map(v => v * M)),
    partHere = LOWER_PART.map(([x0, y0, x1, y1]) => [
      (fitX(x0, 0, 1) + UNDER[0]) * M,
      (y0 + UNDER[1]) * M,
      (fitX(x1, 0, 1) + UNDER[0]) * M,
      (y1 + UNDER[1]) * M,
    ]),
    toUpper = (i, j) => [(fitX(i / M, 0, 1) + UNDER[0]) * M, j + UNDER[1] * M],
    two = low ? sim.worlds.get(2) : null,
    upper = two ? two.L.rooms.filter(r => !r.hole).map(box) : [],
    // a storey: the part is drawn that much lower; one tile lower on the screen is (gx, gy) tiles over the floor
    // towards the camera
    S = BACK_H,
    gx = (ZPX / PX) * (VC + VS),
    gy = (ZPX / PX) * (VC - VS);
  // does the line from (i, j) to (i - di, j - dj) touch the box q grown by e?
  const reaches = (q, e, i, j, di, dj) => {
    let t0 = 0,
      t1 = 1;
    for (const [p, d, lo, hi] of [
      [i, -di, q[0] - e, q[2] + e],
      [j, -dj, q[1] - e, q[3] + e],
    ]) {
      if (Math.abs(d) < 1e-9) {
        if (p < lo || p > hi) return false;
        continue;
      }
      const a = (lo - p) / d,
        b = (hi - p) / d;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
    return t0 <= t1;
  };
  // is the edge at (i, j), looking out along (nx, ny), one to light (no floor shown past it)?
  const lit = (i, j, nx, ny) => {
    const qi = i + nx * 0.3,
      qj = j + ny * 0.3;
    if (!low) return !inside(own, qi, qj);
    if (!inside(part, i, j, 0.05)) return false;
    if (!inside(own, qi, qj)) return true;
    // (floor past it, but outside the part, so not drawn: the part's cut side, lit where it faces the camera)
    return !inside(part, qi, qj) && nx * gx + ny * gy > 0.01;
  };
  // is the glow's own place (i, j) not the outline on the screen?
  const hidden = low
    ? (i, j) => {
        // (the second floor comes over it, or its edge's glow does)
        const [a, b] = toUpper(i, j);
        return inside(upper, a + gx * S, b + gy * S, O + RIM_EPS);
      }
    : stage.world.n === 2
      ? (i, j) =>
          partHere.some(q => {
            const e = O + RIM_EPS,
              // (past the part on a side that faces the camera: a storey above the part's own glow there)
              front =
                (gx > 0.01 && i > q[2]) ||
                (gx < -0.01 && i < q[0]) ||
                (gy > 0.01 && j > q[3]) ||
                (gy < -0.01 && j < q[1]);
            return (
              // over the part's edge, give or take the walls there
              (!front && inside([q], i, j, e)) ||
              // over the part or its side: up to the upright line of the part's corner on the screen
              reaches(q, RIM_TUBE / 2, i, j, gx * S, gy * S) ||
              // over the part's own glow, a storey lower
              inside([q], i - gx * S, j - gy * S, e)
            );
          })
      : () => false;
  const line = new Path2D();
  for (const [x0, y0, x1, y1] of rects)
    for (const [ax, ay, bx, by, nx, ny] of [
      [x0, y0, x1, y0, 0, -1],
      [x1, y0, x1, y1, 1, 0],
      [x1, y1, x0, y1, 0, 1],
      [x0, y1, x0, y0, -1, 0],
    ]) {
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 1e-6) continue;
      const n = Math.max(1, Math.ceil(len / RIM_STEP)),
        ux = (bx - ax) / len,
        uy = (by - ay) / len,
        T = k => ((k + 0.5) / n) * len,
        litAt = t => lit(ax + ux * t, ay + uy * t, nx, ny),
        hidAt = t => hidden(ax + ux * t + nx * O, ay + uy * t + ny * O),
        openAt = t => litAt(t) && !hidAt(t),
        // where f turns true between no (false there) and yes (true there)
        turn = (f, no, yes) => {
          for (let m = 0; m < 16; m++) {
            const mid = (no + yes) / 2;
            if (f(mid)) yes = mid;
            else no = mid;
          }
          return yes;
        },
        // the end of a run of open steps past step k, on the side s (-1: its start, 1: its end): where along the
        // edge, and whether it is cut there by what is over it on the screen (else it is the edge's own end: drawn a
        // wall's width longer, so the corners meet)
        end = (k, s) => {
          const tk = T(k),
            out = k + s < 0 || k + s >= n,
            tn = out ? (s < 0 ? 0 : len) : T(k + s);
          let tb = tn;
          if (!out) {
            if (litAt(tn)) return { t: turn(openAt, tn, tk), cut: true, tb: tn };
            tb = turn(litAt, tn, tk);
          }
          const te = tb + s * O;
          if (hidAt(te)) return { t: turn(t => !hidAt(t), te, tk), cut: true, tb };
          return { t: te, cut: false, tb };
        },
        at = (t, z = 0) => px(ax + ux * t + nx * O, ay + uy * t + ny * O, z),
        // upright at an end: the part's own end (no other room's edge goes on from it), on a side facing the camera,
        // the side round the corner not (the step is seen from its side), and the second floor going on past it a
        // storey higher
        upright = (e, s) =>
          low &&
          !e.cut &&
          nx * gx + ny * gy > 0.01 &&
          s * (ux * gx + uy * gy) < -0.01 &&
          !litAt(e.tb + s * 0.5) &&
          inside(upper, ...toUpper(ax + ux * (e.tb + s * 0.5) - nx * 0.3, ay + uy * (e.tb + s * 0.5) - ny * 0.3)),
        // where the upright stands along the edge: on the screen along the corner of the walls, the tube just clear of
        // it (the glow lies out in front of the wall, so its corner is a little along the edge from the wall's); the
        // second floor's edge comes to the same line (hidden, above). Measured on the second floor's plan (the part is
        // fitted to it)
        corner = e => {
          const r = Math.max(-3, Math.min(3, (ux * gx + uy * gy) / (nx * gx + ny * gy))),
            d = (O - RIM_TUBE) * r;
          if (Math.abs(ux) < 0.5) return e.tb + d;
          const x = fitX(fitX((ax + ux * e.tb) / M, 0, 1) + (ux * d) / M, 1, 0) * M;
          return (x - ax) / ux;
        };
      let from = -1;
      for (let k = 0; k <= n; k++) {
        const open = k < n && openAt(T(k));
        if (open && from < 0) from = k;
        if (!open && from >= 0) {
          const e0 = end(from, -1),
            e1 = end(k - 1, 1);
          from = -1;
          const up0 = upright(e0, -1),
            up1 = upright(e1, 1),
            t0 = up0 ? corner(e0) : e0.t,
            t1 = up1 ? corner(e1) : e1.t;
          if (t1 - t0 < 1e-3) continue;
          const p = at(t0),
            q = at(t1);
          if (up0) {
            const top = at(t0, S);
            line.moveTo(top[0], top[1]);
            line.lineTo(p[0], p[1]);
          } else line.moveTo(p[0], p[1]);
          line.lineTo(q[0], q[1]);
          if (up1) {
            const top = at(t1, S);
            line.lineTo(top[0], top[1]);
          }
        }
      }
    }
  // (white light with some body: a wide cool haze, a warmer white glow, a bright tube with a hot core)
  return [
    { path: line, stroke: "rgba(200, 215, 255, .06)", lw: 30 },
    { path: line, stroke: "rgba(225, 233, 255, .11)", lw: 16 },
    { path: line, stroke: "rgba(255, 255, 255, .22)", lw: 8 },
    { path: line, stroke: "rgba(255, 255, 255, .7)", lw: 3.4 },
    { path: line, stroke: "#ffffff", lw: 1.4 },
  ];
}
