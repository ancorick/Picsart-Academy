// @ts-nocheck
// The WebGL trial (?gl, gl.js): the floor and what lies on it, painted by the 2D map's own ways on a canvas of its own
// under the graphics card's (#map-ground): the sky, the boards and tiles (paint.js layTextures, paint), the rooms'
// colours, the shade along the walls at the back, the windows' light, the building's shadow, the neon edge, the rugs,
// the sofas' shadows, the reception's platform, the dotted way of the person followed (focus.js wayUnder); seen from
// the second floor the first floor's part a storey down, cut to its column. It is view.js's ground (buildView), made here for the turn now: view.js makes it together with all the
// shapes and their order, which the card does not need. Nothing on the floor stands in front of anything standing, so
// it is all under the card's picture, as the 2D map paints it first. Painted again only when the camera, the floor, the
// light, a picture or the way of the person followed changed, and each frame of the first moments (intro.js: the floor
// growing from its middle, what a wall or a thing casts on it coming with that wall or thing).
// (the map's modules at their own addresses, with the deploy's stamp read from this module's: gl.js)
import { BACK_H, LOWER_PART, M } from "../../office/storeys";
import { NORMAL } from "../../office/walls";
import { lightNow } from "../building";
import { ellipsePath, pathOf, solidShape, spriteShape } from "../shapes";
import { SKY, stage } from "../stage";
import { sim } from "../../view/session";
import * as P from "../../office/projection";
import { paint, layTextures, drawSpriteShape, texNow } from "../paint";
import * as Reception from "../../office/models/reception";
import { WINDOWS1, WINDOWS2 } from "../../office/models/windows";
import * as Pics from "../pictures";
import * as B from "../building";
import * as F from "../../config/features";
import * as Fo from "../focus";
import * as I from "../intro";
import * as Both from "../both";
const { PX, ZPX, px } = P,
  { UNDER, img, load, quarterOf } = Pics,
  { fitX, shiftOf, LOWER_PART } = B;

const CLOSED = /staff only/i; // a closed room, by its caption or name (as view.js)

// A shape painted on the floor at one turn, for another: a point of the floor (at height 0) goes to the screen by a
// map straight in it (the turn, then the squash of the view), so the picture at one turn is the picture at another
// through one plain map. ref: the turn it was made at ({ VC, VS }); the map to the turn now.
function fromTurn(ref) {
  const c = P.VC * ref.VC + P.VS * ref.VS,
    s = P.VS * ref.VC - P.VC * ref.VS;
  // S R(now - ref) S^-1, S the view's squash: (u, v) -> ((u - v) PX, (u + v) PX / 2)
  const S = [PX, -PX, PX / 2, PX / 2],
    Si = [1 / (2 * PX), 1 / PX, -1 / (2 * PX), 1 / PX],
    R = [c, -s, s, c],
    mul = (a, b) => [
      a[0] * b[0] + a[1] * b[2],
      a[0] * b[1] + a[1] * b[3],
      a[2] * b[0] + a[3] * b[2],
      a[2] * b[1] + a[3] * b[3],
    ],
    m = mul(mul(S, R), Si);
  return new DOMMatrix([m[0], m[2], m[1], m[3], 0, 0]);
}
const moved = (path, ref) => {
  const p = new Path2D();
  p.addPath(path, fromTurn(ref));
  return p;
};

// ---------- the neon edge (view.js rimOf, as it is there) ----------
const RIM_OUT = 0.24,
  RIM_STEP = 0.25,
  RIM_EPS = 0.02,
  RIM_TUBE = 0.06;
function rimOf(rooms) {
  const M = M,
    O = RIM_OUT,
    low = stage.lowerMode,
    box = r => [r.i0, r.j0, r.i0 + r.w, r.j0 + r.d],
    rects = rooms.filter(r => !r.hole).map(box),
    own = rooms.map(box),
    inside = (list, i, j, e = 0) => list.some(q => i > q[0] - e && i < q[2] + e && j > q[1] - e && j < q[3] + e),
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
    S = BACK_H,
    gx = (ZPX / PX) * (P.VC + P.VS),
    gy = (ZPX / PX) * (P.VC - P.VS);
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
  const lit = (i, j, nx, ny) => {
    const qi = i + nx * 0.3,
      qj = j + ny * 0.3;
    if (!low) return !inside(own, qi, qj);
    if (!inside(part, i, j, 0.05)) return false;
    if (!inside(own, qi, qj)) return true;
    return !inside(part, qi, qj) && nx * gx + ny * gy > 0.01;
  };
  const hidden = low
    ? (i, j) => {
        const [a, b] = toUpper(i, j);
        return inside(upper, a + gx * S, b + gy * S, O + RIM_EPS);
      }
    : stage.world.n === 2
      ? (i, j) =>
          partHere.some(q => {
            const e = O + RIM_EPS,
              front =
                (gx > 0.01 && i > q[2]) ||
                (gx < -0.01 && i < q[0]) ||
                (gy > 0.01 && j > q[3]) ||
                (gy < -0.01 && j < q[1]);
            return (
              (!front && inside([q], i, j, e)) ||
              reaches(q, RIM_TUBE / 2, i, j, gx * S, gy * S) ||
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
        turn = (f, no, yes) => {
          for (let m = 0; m < 16; m++) {
            const mid = (no + yes) / 2;
            if (f(mid)) yes = mid;
            else no = mid;
          }
          return yes;
        },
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
        upright = (e, s) =>
          low &&
          !e.cut &&
          nx * gx + ny * gy > 0.01 &&
          s * (ux * gx + uy * gy) < -0.01 &&
          !litAt(e.tb + s * 0.5) &&
          inside(upper, ...toUpper(ax + ux * (e.tb + s * 0.5) - nx * 0.3, ay + uy * (e.tb + s * 0.5) - ny * 0.3)),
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
  return line;
}
const RIM_LOOK = [
  ["rgba(200, 215, 255, .06)", 30],
  ["rgba(225, 233, 255, .11)", 16],
  ["rgba(255, 255, 255, .22)", 8],
  ["rgba(255, 255, 255, .7)", 3.4],
  ["#ffffff", 1.4],
];
// (the edge of a floor, worked out at the nearest quarter of a turn and kept: on the first floor it lies flat on the
// floor and is the same at every turn; seen from the second floor it changes with the turn, exact at the quarters)
const rims = new Map();
function rimNow(w, low) {
  // (the first floor's own edge lies flat on it: one for every turn)
  const q = low || w.n === 2 ? quarterOf(stage.cam.a) : 0,
    key = `${w.n}|${low}|${q}`;
  let r = rims.get(key);
  if (!r) {
    stage.setTurn((q * Math.PI) / 2);
    r = { path: rimOf(w.L.rooms), ref: { VC: P.VC, VS: P.VS } };
    rims.set(key, r);
    stage.setTurn(stage.cam.a);
  }
  const path = moved(r.path, r.ref);
  return RIM_LOOK.map(([stroke, lw]) => ({ path, stroke, lw }));
}

// a sofa's shadow on the floor (sofa.js), made once and turned with the floor (apart for the first floor's part seen
// from the second: spread east-west there)
const sofaShadows = [new Map(), new Map()];
// (a thing's middle on the floor, by its shape's footprint: what it casts comes with it, intro.js)
const middles = new WeakMap();
function sofaShadow(s) {
  const kept = sofaShadows[stage.lowerMode ? 1 : 0];
  let r = kept.get(s);
  if (r === undefined) {
    r = null;
    try {
      const sh = solidShape(s, quarterOf(stage.cam.a));
      if (sh && sh.ground) r = { ground: sh.ground, ref: { VC: P.VC, VS: P.VS } };
    } catch {
      r = null;
    }
    kept.set(s, r);
  }
  return r ? r.ground.map(g => ({ ...g, path: moved(g.path, r.ref) })) : [];
}

/** What lies on floor w (stage.world, the projection set for it) at the turn now: view.js's ground, and the rugs. */
function groundOf(w) {
  const L = w.L,
    M = M,
    ground = [];
  for (const r of w.n === 2 ? [] : L.rooms) {
    if (r.hole) continue;
    const c = [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0 + r.w, r.j0 + r.d],
      [r.i0, r.j0 + r.d],
    ];
    ground.push({ path: pathOf(c.map(p => px(p[0], p[1], -0.25 * M))), fill: "rgba(40,55,85,.10)" });
  }
  if (F.FEATURES.floorRim && !stage.lowerMode) ground.push(...rimNow(w, false));
  for (const r of [...L.rooms].sort((p, s) => (p.nested ? 1 : 0) - (s.nested ? 1 : 0))) {
    if (r.hole) continue;
    const pts = [
      [r.i0, r.j0],
      [r.i0 + r.w, r.j0],
      [r.i0 + r.w, r.j0 + r.d],
      [r.i0, r.j0 + r.d],
    ].map(p => px(p[0], p[1], 0));
    const floor = pathOf(pts);
    ground.push({ path: floor, tex: r.kitchen ? "tex-kitchen-tile" : "tex-floor-oak" });
    if (r.tint) ground.push({ path: floor, fill: r.tint });
    if (r.walls === false) continue;
    const doors = (r.doors || []).filter(d => d.open);
    if (CLOSED.test(`${r.caption || r.plan || ""} ${r.name || ""}`)) continue;
    if (doors.length && Math.min(r.w, r.d) < 2.2 * M) continue;
    for (const [side, n] of Object.entries(NORMAL)) {
      const nu = n[0] * P.VC - n[1] * P.VS,
        nv = n[0] * P.VS + n[1] * P.VC;
      if (nu + nv > -1e-6) continue;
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
          B2_ = along ? [r.i0 + q, at] : [at, r.j0 + q];
        const A2 = [A[0] - n[0] * 0.9, A[1] - n[1] * 0.9],
          B2 = [B2_[0] - n[0] * 0.9, B2_[1] - n[1] * 0.9];
        const [ax, ay] = px((A[0] + B2_[0]) / 2, (A[1] + B2_[1]) / 2),
          [bx, by] = px((A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2);
        const g = stage.ctx.createLinearGradient(ax, ay, bx, by);
        g.addColorStop(0, "rgba(45,30,18,.36)");
        g.addColorStop(0.2, "rgba(60,40,20,.16)");
        g.addColorStop(1, "rgba(60,40,20,0)");
        ground.push({
          path: pathOf([A, B2_, B2, A2].map(p2 => px(p2[0], p2[1]))),
          fill: g,
          pop: ["wall", (A[0] + B2_[0]) / 2, (A[1] + B2_[1]) / 2],
        });
      }
    }
  }
  // the windows' light (view.js: daylight white, the floor's own colour taken out under it first)
  for (const [a, b] of w.n === 1 ? WINDOWS1 : WINDOWS2) {
    const n = Math.max(1, Math.round((b - a) / 1.1)),
      wd = (b - a) / n,
      y0 = 0.13 * M,
      len = 3.4 * M,
      slant = 0.8 * M;
    for (let k = 0; k < n; k++) {
      const x0 = (a + k * wd + 0.06) * M,
        x1 = (a + (k + 1) * wd - 0.06) * M;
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
  // (what a thing casts comes with it in the first moments: its middle, view.js: the sofa's shadow)
  const withThing = (parts, s) => {
    let mid = middles.get(s);
    if (mid === undefined) {
      mid = null;
      try {
        const fp = solidShape(s).fp;
        if (fp) mid = [(fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2];
      } catch {
        mid = null;
      }
      middles.set(s, mid);
    }
    return mid ? parts.map(q => ({ ...q, pop: ["thing", mid[0], mid[1]] })) : parts;
  };
  for (const s of w.solids)
    if (s.kind === "sofa" && !(stage.lowerMode ? s.mainOnly : s.lowerOnly)) ground.push(...withThing(sofaShadow(s), s));
  const rec = w.solids.find(s => s.kind === "recwall");
  // (the reception's platform comes with the floor, as view.js lays it: no pop)
  if (rec) ground.push(...Reception.ground(rec.R, px, PX));
  for (const t of ["tex-floor-oak", "tex-kitchen-tile"]) load(t);
  const rugs = [],
    q = quarterOf(stage.cam.a);
  for (const f of w.flats) {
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
  return { ground, rugs };
}

// (building.js hull: the outline round some points)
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

let cv = null,
  g = null,
  was = "";
/** The ground canvas, made under the card's canvas `glcv`. @param {HTMLCanvasElement} glcv */
export function setupGround(glcv) {
  cv = document.createElement("canvas");
  cv.id = "map-ground";
  cv.setAttribute("aria-hidden", "true");
  Object.assign(cv.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    display: "block",
    pointerEvents: "none",
  });
  glcv.before(cv);
  g = cv.getContext("2d", { alpha: false });
}
/** (gl.js's frame: the ground's canvas, under the rest of the frame) */
export const groundCanvas = () => cv;

// one floor's ground, painted at the camera now (and the projection set for floor w)
function paintFloor(w, part, coming = false) {
  const z = stage.cam.z,
    dpr = stage.dpr,
    k = dpr * z,
    e = dpr * (stage.W / 2 - stage.cam.x * z),
    f = dpr * (stage.H / 2 - stage.cam.y * z);
  stage.base = [k, e, f];
  g.setTransform(k, 0, 0, k, e, f);
  g.lineWidth = 1 / z;
  layTextures();
  const { ground, rugs } = groundOf(w);
  if (part) {
    // the first floor's part seen from the second: its edge's glow, then all of it cut to the column over the part
    const column = new Path2D();
    for (const [x0, y0, x1, y1] of LOWER_PART) {
      const foot = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ].map(([x, y]) => px(x * M, y * M, 0));
      const h = hull([...foot, ...foot.map(([x, y]) => [x, y - B.STOREY * ZPX])]);
      column.moveTo(h[0][0], h[0][1]);
      for (const q of h.slice(1)) column.lineTo(q[0], q[1]);
      column.closePath();
    }
    if (F.FEATURES.floorRim) paint(rimNow(w, true), g);
    g.save();
    g.clip(column);
  }
  if (coming) {
    // (the first moments: the floor from its middle, what is cast on it coming with what casts it, building.js)
    I.popFloor(() => I.popGround(ground, parts => paint(parts, g)));
    I.popFloor(() => {
      for (const s of rugs) drawSpriteShape(s);
    }, true);
  } else {
    paint(ground, g);
    for (const s of rugs) drawSpriteShape(s);
  }
  if (part) g.restore();
}

// floor w painted as building.js's drawStorey puts it, against the shown floor: a storey and dy (camera pixels) lower
// (part: only the first floor's part seen from the second, stretched; else the whole of it)
function paintStorey(w, dy, part, coming) {
  const keep = { world: stage.world, x: stage.cam.x, y: stage.cam.y },
    [sx, sy] = shiftOf(w);
  stage.cam.x -= sx;
  stage.cam.y -= sy + dy;
  stage.world = w;
  stage.lowerMode = part;
  P.setStretch(part ? B.STRETCH : null);
  stage.setTurn(stage.cam.a);
  try {
    paintFloor(w, part, coming);
  } finally {
    stage.lowerMode = false;
    P.setStretch(null);
    stage.world = keep.world;
    stage.cam.x = keep.x;
    stage.cam.y = keep.y;
    stage.setTurn(stage.cam.a);
  }
}

/**
 * The ground for this frame (painted again only when something on it changed).
 * @param {boolean} [coming] the first moments going (intro.js): painted anew each frame
 * @param {any} [other] both floors at once (both.js): the other floor, whole, the gap between them both.js's
 */
export function drawGround(coming = false, other = null) {
  if (!cv) return;
  const W = stage.W,
    H = stage.H,
    dpr = stage.dpr,
    w = Math.round(W * dpr),
    h = Math.round(H * dpr);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  let tex = 0;
  for (const name in texNow) if (texNow[name]) tex++;
  // (the way of the person followed: where they are on it)
  const rb = Fo.focusedPerson(),
    way = rb && rb.moving && rb.path ? [rb.i.toFixed(2), rb.j.toFixed(2), rb.pathAt, rb.path.length].join() : "";
  const L = lightNow(),
    key = [
      stage.cam.x,
      stage.cam.y,
      stage.cam.z,
      stage.cam.a,
      stage.world.n,
      w,
      h,
      tex,
      L.sun.toFixed(2),
      L.tint,
      Pics.fresh,
      way,
      other ? Both.bothLift() : "",
    ].join("|");
  if (key === was && !coming) return;
  was = coming ? "" : key;
  const keep = { world: stage.world, x: stage.cam.x, y: stage.cam.y, base: stage.base, target: stage.target };
  // (paint.js and the sprites paint on app.ctx: this canvas for a while)
  stage.target = { cv, ctx: g, W, H, dpr };
  try {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = SKY;
    g.fillRect(0, 0, w, h);
    const one = sim.worlds.get(1),
      // (both floors at once: the other a storey and the gap lower (the first) or higher, the first painted first,
      // the second over it, as building.js)
      dy = other ? (B.STOREY * ZPX + Both.bothLift()) * (other.n === 1 ? 1 : -1) : 0;
    if (other && other.n === 1) paintStorey(other, dy, false, false);
    else if (!other && stage.world.n === 2 && one)
      // (building.js drawStorey: the first floor's part drawn a storey lower, its centre against the second's)
      paintStorey(one, B.STOREY * ZPX, true, coming && I.introLower());
    paintFloor(stage.world, false, coming);
    // the way the person followed is walking, dotted on the floor, under all that stands on it (building.js)
    const [k, e, f] = stage.base;
    g.setTransform(k, 0, 0, k, e, f);
    Fo.wayUnder();
    if (other && other.n === 2) paintStorey(other, dy, false, false);
    // the hour's light over it, as over all the map (building.js)
    if (L.tint) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "multiply";
      g.fillStyle = L.tint;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";
    }
  } finally {
    stage.target = keep.target;
    stage.base = keep.base;
  }
}
