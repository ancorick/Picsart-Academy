// Drawing: the camera's transform, the shapes painted with their textures and grain, the furniture pictures baked
// and blitted, the robots and what moves on the floor. app.js's state: state.js.
import { app } from "./state.js";
import { PIECES } from "../house-pieces.js";
import { drawVase } from "./vase.js";
import { screenGlow } from "./life.js";
import { bakeK } from "./intro.js";
import { PX, ZPX, ROBOT_H, VC, VS, px, depth } from "./projection.js";
import { img, avatarOf, picture, robotPicture, sized } from "./pictures.js";
import { LQ } from "./features.js";
import { ringUnder } from "./focus.js";
import { sceneOf } from "./scenes.js";
import { masterPose, isWhite } from "./masterwalk.js";

// ---------- drawing ----------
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
  app.ctx.globalAlpha = a;
  app.ctx.drawImage(blot, x - rx, y - rx / 2, rx * 2, rx);
  app.ctx.globalAlpha = 1;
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
    textures.set(name, (t = levels.map(c => ({ w: c.width, pat: app.ctx.createPattern(c, "repeat") }))));
  }
  let k = 0;
  while (k + 1 < t.length && t[k + 1].w >= px) k++;
  return t[k];
}
export const texNow = {};
export function layTextures() {
  // the floor's tiles in camera space (this turn), then the picture's pixels in tiles
  const a = (VC - VS) * PX,
    b = ((VC + VS) * PX) / 2,
    c = -(VS + VC) * PX,
    d = ((VC - VS) * PX) / 2,
    [e, f] = px(0, 0);
  const onScreen = 4 * Math.hypot(a, b) * app.cam.z * app.dpr;
  for (const name of ["tex-floor-oak", "tex-kitchen-tile"]) {
    const t = texture(name, onScreen);
    texNow[name] = t ? t.pat : null;
    if (t) {
      const k = 4 / t.w;
      t.pat.setTransform(new DOMMatrix([a * k, b * k, c * k, d * k, e, f]));
    }
  }
}
export let GRAIN;
export function paint(parts, g = app.ctx) {
  // (a colour set again as it is costs as much as a new one: the canvas reads the text each time)
  let fs = null,
    ss = null,
    moved = false;
  const lw0 = g.lineWidth,
    [k, e, f] = app.base;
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
export let bakedPx = 0;
const bakedPics = new Set();
// (the device's memory in GB, where the browser tells it)
const deviceMemory = /** @type {{ deviceMemory?: number }} */ (navigator).deviceMemory;
export const BAKE_MAX = (deviceMemory && deviceMemory <= 4) || matchMedia("(pointer: coarse)").matches ? 16e6 : 40e6;
export function trimBaked() {
  const old = [...bakedPics]
    .filter(s => s.cache && s.cache.used < app.frameNo)
    .sort((a, b) => a.cache.used - b.cache.used);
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
// the zoom step of a thing's picture at the scale k (no bigger than 2048 pixels a side)
function levelOf(s, k) {
  const [x0, y0, x1, y1] = s.bb,
    lvl = Math.pow(2, Math.ceil(Math.log2(k) * 4 - 1e-9) / 4);
  return Math.min(lvl, 2048 / Math.max(1, x1 - x0 + 4), 2048 / Math.max(1, y1 - y0 + 4));
}
// a thing's picture painted (anew) at the zoom step lvl, with its laptops as they are now (sig)
function bake(s, lvl, sig) {
  const c = s.cache,
    [x0, y0, x1, y1] = s.bb,
    pad = 2,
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
    used: app.frameNo,
  };
  bakedPics.add(s);
}
export function drawBaked(s) {
  // (a thing growing into its place in the first moments: its picture is of the camera's own scale, intro.js)
  const lvl = levelOf(s, bakeK() || app.base[0]),
    c = s.cache,
    sig = lapsOpen(s),
    stale = !c || c.lvl !== lvl || c.sig !== sig;
  // (pictures are painted a few milliseconds' worth a frame: after a turn hundreds of things want theirs at once, and
  // one long frame came at its end; one still without a picture is painted directly till its turn comes)
  if (stale && app.bakeLeft <= 0) {
    if (!c) {
      paint(s.parts);
      return;
    }
  } else if (stale) {
    const t0 = performance.now();
    bake(s, lvl, sig);
    app.bakeLeft -= performance.now() - t0;
  }
  const b = s.cache;
  b.used = app.frameNo;
  app.ctx.drawImage(b.c, b.x, b.y, b.w, b.h);
}
/**
 * Has a thing no picture of the zoom step of the scale k (with its laptops as they are now)? (view.js: painted ahead)
 * @param {any} s  @param {number} k
 */
export function bakeStale(s, k) {
  const c = s.cache;
  return !c || c.lvl !== levelOf(s, k) || c.sig !== lapsOpen(s);
}
/**
 * A thing's picture painted ahead, for the scale k (view.js: the views the camera may turn to next, while the page
 * is idle).
 * @param {any} s  @param {number} k
 */
export function bakeAhead(s, k) {
  bake(s, levelOf(s, k), lapsOpen(s));
}
// a picture at (x, y) in camera space, scaled by sc, maybe mirrored
function blit(pic, meta, x, y, sc, flip) {
  const [k, e, f] = app.base,
    src = sized(pic, meta.w * sc * k);
  app.ctx.setTransform(flip ? -k : k, 0, 0, k, e + k * x, f + k * y);
  app.ctx.drawImage(src, -meta.anchor[0] * sc, -meta.anchor[1] * sc, meta.w * sc, meta.h * sc);
  app.ctx.setTransform(k, 0, 0, k, e, f);
}
export function drawSpriteShape(s) {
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
export function scootOn(L, i, j) {
  for (const s of L.benches || []) if (i > s.b[0] && i < s.b[2] && j > s.b[1] && j < s.b[3]) return s;
  return null;
}
// A person sitting with their back to the camera: six of v1's people have a picture of that (sitting, seen from
// behind); each of the others takes the one of the person most like them from behind (the red helmets, the white heads
// with headphones, the plain white heads, the rainbow heads; the black hoodie the plain one darkened). They used to
// take the walkers' back, a plain white robot standing: it stood out from behind its chair and stood on a bench.
export const SEATED_BACKS = ["checker", "commenter", "joiner", "poster", "reels", "scout"];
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
// The floor's workers (floor.js, crowd.js): a cleaner with a broom, a repairman in a hard hat, and a plain white robot
// about the floor (all of them white robots now, features.js whiteRobots).
/** @type {[string, string][]} */
export const WORKERS = [
  ["friday-cleanup", "Клинер"],
  ["incident-check", "Техник"],
  ["master", "Робот"],
];
export const WORKER_COLOR = "#94a3b8";
// (a white robot: its own pictures, of eight sides and of a walk's moments, masterwalk.js; its sway is in them)
function drawMaster(rb, t) {
  const [x, y] = rb.at,
    p = masterPose(rb);
  let name = p.name,
    pic = robotPicture(name, rb.wear || [], p.height(PIECES[name].h) * app.base[0]);
  if (!pic) pic = robotPicture((name = p.stand), rb.wear || [], p.height(PIECES[name].h) * app.base[0]);
  rb.hit = null;
  if (!pic) return;
  const meta = PIECES[name],
    sc = p.height(1),
    h = p.seated ? 0.84 * ROBOT_H : ROBOT_H;
  ringUnder(rb, x, y);
  shadowAt(x, y - p.lift, (p.seated ? 0.3 : 0.38) * PX, 0.2);
  if (p.seated && rb.lap) screenGlow(app.ctx, rb.lap, t);
  blit(pic, meta, x, y - p.lift, sc, false);
  sceneOf(rb, x, y, t);
  rb.hit = { x, y: y - h / 2, r: h / 2 };
}
export function drawRobot(rb, t, q) {
  if (isWhite(rb)) return drawMaster(rb, t);
  // a person sitting at a chair faces its table (the chair's own way); one moving along a bench sits on it, facing
  // its table (scootOn); anyone else stands
  const desk = rb.sitAt && !rb.moving ? rb.sitAt : rb.scoot || null;
  const seated = !!desk;
  const av = avatarOf(rb),
    sp = av || rb.sprite;
  let name,
    flip,
    lift = 0,
    h = ROBOT_H,
    filter = null;
  const [x, y] = rb.at;
  if (rb.moving && !rb.scoot) {
    // the step on screen, from the step on the floor turned with the camera (not from the screen, which moves when panned)
    const was = rb.was;
    if (was && was.a === app.cam.a) {
      const sx = x - was.x,
        sy = y - was.y;
      if (sx * sx + sy * sy > 1e-6) {
        rb.away = sy < 0;
        rb.right = sx > 0;
      }
    }
    rb.was = { x, y, a: app.cam.a };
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
      // (on the hall's sofa, facing the camera: sitting at ease, no laptop)
      if (du + dv > 0) name = desk.sofa && PIECES[`${sp}-sofa`] ? `${sp}-sofa` : `${sp}-typing`;
      else if (PIECES[`${sp}-back`]) name = `${sp}-back`;
      else {
        name = `${SEATED_BACK[rb.sprite] || "joiner"}-back`;
        filter = SEATED_BACK_FILTER[rb.sprite] || null;
      }
      h = ROBOT_H * 0.84;
      lift = 9;
    } else name = rb.cup && PIECES[`${sp}-coffee`] ? `${sp}-coffee` : `${sp}-idle`;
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
  ringUnder(rb, x, y); // (the person followed: a ring on the floor under them, focus.js)
  shadowAt(x, seated ? y - lift : y, (seated ? 0.3 : 0.38) * PX, 0.2);
  if (seated && rb.lap) screenGlow(app.ctx, rb.lap, t);
  blit(pic, meta, x, y - lift, h / meta.h, flip);
  // the avatar's halo over the head, floating slowly up and down (each one in its own time)
  const halo = av && meta.halo && PIECES[`${av}-halo`];
  if (halo) {
    const sc = h / meta.h,
      bob = LQ ? 0 : Math.sin(t * 2.2 + (rb.no || 0)) * 2.4;
    blit(
      img[`${av}-halo`],
      halo,
      x + (meta.halo[0] - meta.anchor[0]) * sc,
      y - lift - (meta.anchor[1] - meta.halo[1] + bob) * sc,
      sc,
      false,
    );
  }
  sceneOf(rb, x, y, t); // (a small scene of theirs now and then: scenes.js)
  rb.hit = { x, y: y - h / 2, r: h / 2 };
}

// The vase is drawn into its own picture about 15 times a second (its flowers sway slowly; a frame only copies the
// picture), and at once when the camera zooms or turns.
const vaseCache = { c: document.createElement("canvas"), key: "", at: 0 };
export function drawLive(s, t) {
  const [k, e, f] = app.base,
    [x0, y0, x1, y1] = s.bb,
    now = performance.now();
  const w = Math.ceil((x1 - x0) * k),
    h = Math.ceil((y1 - y0) * k),
    key = `${app.cam.a}|${k}|${s.bb.join(",")}`;
  if (w <= 0 || h <= 0 || w * h > 4e6) {
    app.ctx.save();
    app.world.vaseHit = drawVase(app.ctx, s.live, t, px, depth, PX, ZPX);
    app.ctx.restore();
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
  app.world.vaseHit = vc.hit;
  app.ctx.setTransform(1, 0, 0, 1, 0, 0);
  app.ctx.drawImage(vc.c, Math.round(e + x0 * k), Math.round(f + y0 * k));
  app.ctx.setTransform(k, 0, 0, k, e, f);
}

export let people = [];

// (what the stretch did as the page started, called by app.js where it was)
export function setupPaint() {
  // felt and fabric: a fine speckle over the colour, one device pixel per dot whatever the zoom
  GRAIN = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = c.getContext("2d");
    let s = 977;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 1400; k++) {
      g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.05 + r() * 0.08})` : `rgba(255,255,255,${0.04 + r() * 0.07})`;
      g.fillRect(Math.floor(r() * 96), Math.floor(r() * 96), 1, 1);
    }
    return app.ctx.createPattern(c, "repeat");
  })();
}
