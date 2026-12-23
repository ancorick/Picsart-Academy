// @ts-nocheck
// The WebGL trial (?gl, gl.js): the things drawn by hand in the 2D map's code (cooler.js's coolers, bins and cup
// holders, plants.js's leaves, the steam over a kettle, the padlock on a closed room, the reception's walls), painted
// by that same code, each frame the camera moved, onto a sheet (2D), and put on the screen by the card in its place
// among the rest, so what stands in front of one covers it and it covers what is behind. A thing's place in depth is
// an upright sheet facing the camera through the corner of its footprint nearest the camera (nothing of it is in front
// of that), or, for the reception's walls, the wall's own plane. Pixel for pixel as the 2D map paints them: the sheet
// is painted at the screen's own scale, a pixel of it to a pixel of the screen. Lifted for a moment in the wave of a
// lesson beginning, on the screen only (lessonwave.js, as building.js lifts them); growing into their places in the
// map's first moments (intro.js, gl/intro.js); seen a storey down, cut to the column over the first floor's part
// (scene.js's CLIP); both floors at once (both.js), those of the other floor where scene.js's OTHER puts it.
// (the map's modules at their own addresses, with the deploy's stamp read from this module's: gl.js)
import { solidShape } from "../shapes";
import { stage } from "../stage";
import { sim } from "../../view/session";
import * as THREE from "three";
import * as P from "../../office/projection";
import { paint, drawLive, drawSpriteShape } from "../paint";
import * as B from "../building";
import * as S from "./solids";
import { waveLift } from "../lessonwave";
import * as In from "./intro";
import * as Both from "../both";
const { PX, ZPX } = P,
  { U, CLIP, CLAMP_FS } = S;

const PAD = 2, // pixels round each thing on the sheet
  SHEET_W = 2048,
  SHEET_H_MAX = 4096;

// what of a floor is drawn here: { s, rider } (a rider: a plant drawn in code among a piece's boxes, stairs.js)
const ofFloor = new Map();
function drawnOf(w) {
  let list = ofFloor.get(w);
  if (list) return list;
  list = [];
  for (const s of w.solids) {
    if (s.kind === "custom") {
      if ((s.onWall && s.bakeable) || s.seatPiece) continue; // (scene.js: made of their own boxes)
      list.push({ s, at: s.fp, anchor: s.fp, wall: null });
    } else if (s.kind === "recwall" || s.kind === "recend" || s.kind === "vase" || s.kind === "sprite")
      list.push({ s, at: null, wall: s.kind === "recwall" ? 0 : s.kind === "recend" ? 1 : null });
    else if (s.kind === "mesh" && s.boxes)
      for (const it of s.boxes) if (it.rider) list.push({ s: it.rider, rider: it, host: s, at: it.rider.fp });
  }
  ofFloor.set(w, list);
  return list;
}

// ---------- the sheet ----------
const sheet = document.createElement("canvas");
sheet.width = SHEET_W;
sheet.height = 256;
const sg = /** @type {CanvasRenderingContext2D} */ (sheet.getContext("2d"));
const tex = new THREE.CanvasTexture(sheet);
tex.minFilter = tex.magFilter = THREE.NearestFilter;
tex.generateMipmaps = false;
tex.premultiplyAlpha = true;
tex.flipY = false;

// A thing on the screen: its box there (device pixels), where it lies on the sheet, and its depth at its corners
// (worked out here: the sheet through its nearest corner, or its wall); aPart: its corner in camera space and whether
// it is of the first floor's part seen a storey down (cut to its column: CLIP, its uLower on here); aWhere, aClamp: the
// sheet's point there on the floor and the walls near the thing (scene.js's drawnClampOf; none for one of the first
// floor's part or of the other floor), its depth kept on the 2D map's side of them (scene.js's CLAMP_FS)
const VS_SRC = /* glsl */ `
attribute vec2 aSheet;
attribute float aDepth;
attribute vec3 aPart;
attribute vec3 aWhere;
attribute vec4 aClamp;
uniform float uBias;
varying vec2 vSheet, vPart;
varying float vLow, vDepth;
varying vec3 vWhere;
varying vec4 vClamp;
void main() {
  vSheet = aSheet;
  vPart = aPart.xy;
  vLow = aPart.z;
  vDepth = aDepth;
  vWhere = aWhere;
  vClamp = aClamp;
  gl_Position = vec4(position.xy, -aDepth / 400.0 - uBias, 1.0);
}`;
const FS_SRC = /* glsl */ `
#define CLAMP 1
uniform sampler2D uSheet;
uniform vec2 uSize;
uniform vec3 uTint;
varying vec2 vSheet;
varying float vLow, vDepth;
${CLIP}
${CLAMP_FS}
void main() {
  if (vLow > 0.5 && outside()) discard;
  vec4 c = texture2D(uSheet, vSheet / uSize);
  if (c.a < 0.004) discard;
  gl_FragDepth = dot(vClamp, vec4(1.0)) > 0.5 ? 0.5 * (-clampD(vDepth) / 400.0 - uBias) + 0.5 : gl_FragCoord.z;
  gl_FragColor = vec4(c.rgb * uTint, c.a);
}`;
const mat = new THREE.ShaderMaterial({
  uniforms: {
    uSheet: { value: tex },
    uSize: { value: new THREE.Vector2(SHEET_W, 256) },
    uTint: U.uTint,
    uBias: U.uBias,
    uLower: { value: 1 },
    uVC: U.uVC,
    uVS: U.uVS,
    uCX: U.uCX,
    uCY: U.uCY,
    uBackH: U.uBackH,
    uColumn: U.uColumn,
    uClamp: U.uClamp,
    uClampSize: U.uClampSize,
    uZoom: U.uZoom,
    uOther: { value: new THREE.Vector4(0, 0, 0, 0) },
  },
  vertexShader: VS_SRC,
  fragmentShader: FS_SRC,
  transparent: true,
  premultipliedAlpha: true,
  depthWrite: true,
  side: THREE.DoubleSide,
});
const geo = new THREE.BufferGeometry();
const mesh = new THREE.Mesh(geo, mat);
mesh.frustumCulled = false;
mesh.renderOrder = 6;
let cap = 0,
  pos = new Float32Array(0),
  uv = new Float32Array(0),
  dep = new Float32Array(0),
  prt = new Float32Array(0),
  whr = new Float32Array(0),
  clm = new Float32Array(0);
function room(n) {
  if (n <= cap) return;
  cap = Math.ceil(n * 1.5);
  pos = new Float32Array(cap * 12);
  uv = new Float32Array(cap * 8);
  dep = new Float32Array(cap * 4);
  prt = new Float32Array(cap * 12);
  whr = new Float32Array(cap * 12);
  clm = new Float32Array(cap * 16);
  const idx = [];
  for (let k = 0; k < cap; k++) idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSheet", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("aDepth", new THREE.BufferAttribute(dep, 1));
  geo.setAttribute("aPart", new THREE.BufferAttribute(prt, 3));
  geo.setAttribute("aWhere", new THREE.BufferAttribute(whr, 3));
  geo.setAttribute("aClamp", new THREE.BufferAttribute(clm, 4));
  geo.setIndex(idx);
}

// the first floor's part seen from the second, placed in the second's floor (as scene.js's place: fitted east-west,
// moved UNDER, a storey down)
function placeLow(x, y, z) {
  const f = U.uFitFrom.value,
    t = U.uFitTo.value,
    a = x <= f.y,
    x0 = a ? f.x : f.y,
    x1 = a ? f.y : f.z,
    y0 = a ? t.x : t.y,
    y1 = a ? t.y : t.z,
    u = U.uUnder.value;
  return [y0 + ((x - x0) * (y1 - y0)) / (x1 - x0) + u.x, y + u.y, z + u.z];
}
// (u + v) of a point of the shown floor at the turn now
const sumOf = (x, y) => {
  const dx = x - P.CX,
    dy = y - P.CY;
  return dx * P.VC - dy * P.VS + (dx * P.VS + dy * P.VC);
};
// the depth (larger: nearer) at a point (X, Y) of camera space of an upright sheet facing the camera through the
// floor's point whose u + v is s
const onSheet = (s, Y) => s + (1.25 * ((s * PX) / 2 - Y)) / ZPX;
// ... of a wall x = c (ax 0) or y = c (ax 1) of the shown floor; null when it is seen edge-on
function onWall(ax, c, X, Y) {
  const VC = P.VC,
    VS = P.VS;
  let su;
  if (ax === 0) {
    const den = VS + VC;
    if (Math.abs(den) < 0.05) return null;
    const dx = c - P.CX,
      dy = (dx * (VC - VS) - X / PX) / den;
    su = dx * (VC + VS) + dy * (VC - VS);
  } else {
    const den = VC - VS;
    if (Math.abs(den) < 0.05) return null;
    const dy = c - P.CY,
      dx = (X / PX + dy * (VS + VC)) / den;
    su = dx * (VC + VS) + dy * (VC - VS);
  }
  return onSheet(su, Y);
}

let was = "",
  shown = 0,
  lifted = false; // (some lifted or growing on the screen now: put back as they stand once it is over)
const items = [];
/** @type {{ it: any, sx: number, sy: number, X0: number, Y0: number, w: number, h: number }[]} */
let placed = [];
// the things of floor w (app.world, the projection set for it), each made for the turn now, put on the list with its
// box on the screen (camera space of the shown floor: off added), where it stands in depth; low: the first floor's
// part seen from the second (only what is in it); aside: the other floor whole, both floors at once
function gather(w, off, low, inPart, aside = false) {
  // (the screen in floor w's own camera space: the camera is moved there already, by off, as drawStorey moves it)
  const z = stage.cam.z,
    vx0 = stage.cam.x - stage.W / 2 / z - 40 / z,
    vx1 = stage.cam.x + stage.W / 2 / z + 40 / z,
    vy0 = stage.cam.y - stage.H / 2 / z - 40 / z,
    vy1 = stage.cam.y + stage.H / 2 / z + 40 / z;
  for (const it of drawnOf(w)) {
    const s = it.s;
    if (stage.lowerMode ? (it.host || s).mainOnly : (it.host || s).lowerOnly) continue;
    let sh;
    try {
      sh = it.rider ? s.build({ px: P.px, depth: P.depth, VC: P.VC, VS: P.VS, PX, ZPX }) : solidShape(s);
    } catch {
      continue;
    }
    if (!sh || !sh.bb || !(sh.parts || sh.live || sh.sprite)) continue;
    const bb = sh.bb;
    if (bb[2] - bb[0] < 0.05 || bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1) continue;
    const fp = sh.fp || s.fp;
    if (low && fp && !inPart((fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2)) continue;
    // (its middle, by which the wave lifts it, as building.js: the shape's footprint; a rider's, its piece's)
    const host = it.host,
      hb = host && (host.fp ? [host.fp[0], host.fp[2], host.fp[1], host.fp[3]] : host.b),
      mid = hb
        ? [(hb[0] + hb[2]) / 2, (hb[1] + hb[3]) / 2]
        : fp
          ? [(fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2]
          : s.at || null;
    items.push({ sh, s, off, fp, low, aside, mid });
  }
}
// where each stands in depth, with the shown floor's projection: the footprint's corner nearest the camera (a padlock,
// lying on its room's lid drawn flat to the screen and reaching below its point there, over the lid), or its wall
function settle(it) {
  const { s, sh, fp, low, aside } = it,
    o = S.OTHER.uOther.value,
    at = (x, y) => (low ? placeLow(x, y, 0) : aside ? [x + o.x, y + o.y] : [x, y]);
  let near = -Infinity;
  if (fp)
    for (const x of [fp[0], fp[1]])
      for (const y of [fp[2], fp[3]]) {
        const q = at(x, y);
        near = Math.max(near, sumOf(q[0], q[1]));
      }
  else if (s.at) {
    const q = at(s.at[0], s.at[1]);
    near = sumOf(q[0], q[1]);
  } else near = 0;
  it.near = near + (s.kind === "custom" && s.build.length === 0 ? 2 : 0.05);
  it.wall = null;
  if (sh.plane && (s.kind === "recwall" || s.kind === "recend")) {
    const pl = sh.plane,
      c = low
        ? pl.ax === 0
          ? placeLow(pl.c, 0, 0)[0]
          : placeLow(0, pl.c, 0)[1]
        : aside
          ? pl.c + (pl.ax === 0 ? o.x : o.y)
          : pl.c;
    it.wall = { ax: pl.ax, c };
  }
}

/**
 * The hand-drawn things for this frame: painted again when the camera moved (or something of them moves by itself).
 * @param {any} scene @param {number} t seconds @param {null | ((i: number, j: number) => boolean)} inPart
 * @param {boolean} waving a lesson's wave going (lessonwave.js) @param {boolean} [coming] the first moments (intro.js)
 * @param {any} [other] both floors at once (both.js): the other floor, whole
 */
export function drawDrawn(scene, t, inPart, waving, coming = false, other = null) {
  if (!mesh.parent) scene.add(mesh);
  const lift = other ? Both.bothLift() : null,
    key = [stage.cam.x, stage.cam.y, stage.cam.z, stage.cam.a, stage.world.n, stage.W, stage.H, stage.dpr, lift].join();
  // (the steam, the plants swaying (life.js: not kept as pictures, bakeable false) and what is drawn afresh each frame,
  // painted every frame; the rest only when the camera moved)
  const moving = items.some(it => it.s.steam || it.sh.live || it.s.bakeable === false);
  if (key === was && !moving) {
    // (the same pictures, some lifted by the wave or growing, or put back as they stand)
    if (waving || coming || lifted) quads(waving, coming);
    return;
  }
  was = key;
  items.length = 0;
  const one = sim.worlds.get(1);
  if (stage.world.n === 2 && one && inPart) {
    // (building.js drawStorey: the first floor drawn a storey lower, its centre against the second's)
    const keep = { world: stage.world, x: stage.cam.x, y: stage.cam.y },
      [sx, sy] = B.shiftOf(one),
      dy = B.STOREY * ZPX;
    stage.cam.x -= sx;
    stage.cam.y -= sy + dy;
    stage.world = one;
    stage.lowerMode = true;
    P.setStretch(B.STRETCH);
    stage.setTurn(stage.cam.a);
    try {
      gather(one, [sx, sy + dy], true, inPart);
    } finally {
      stage.lowerMode = false;
      P.setStretch(null);
      stage.world = keep.world;
      stage.cam.x = keep.x;
      stage.cam.y = keep.y;
      stage.setTurn(stage.cam.a);
    }
    // (the places in depth of those were worked out with the shown floor's turn: projection set back above)
  }
  if (other) {
    // (both floors at once, building.js drawStorey: the other floor whole, a storey and the gap lower or higher)
    const keep = { world: stage.world, x: stage.cam.x, y: stage.cam.y },
      [sx, sy] = B.shiftOf(other),
      dy = (B.STOREY * ZPX + lift) * (other.n === 1 ? 1 : -1);
    stage.cam.x -= sx;
    stage.cam.y -= sy + dy;
    stage.world = other;
    stage.setTurn(stage.cam.a);
    try {
      gather(other, [sx, sy + dy], false, null, true);
    } finally {
      stage.world = keep.world;
      stage.cam.x = keep.x;
      stage.cam.y = keep.y;
      stage.setTurn(stage.cam.a);
    }
  }
  gather(stage.world, [0, 0], false, null);
  for (const it of items) settle(it);
  paintSheet(t);
  quads(waving, coming);
}

// each thing painted at its place on the sheet
function paintSheet(t) {
  const z = stage.cam.z,
    dpr = stage.dpr,
    k = dpr * z,
    e = dpr * (stage.W / 2 - stage.cam.x * z),
    f = dpr * (stage.H / 2 - stage.cam.y * z),
    W = stage.W * dpr,
    H = stage.H * dpr;
  // places on the sheet, row by row
  let x = 0,
    y = 0,
    row = 0;
  placed = [];
  for (const it of items) {
    const [ox, oy] = it.off,
      bb = it.sh.bb,
      X0 = Math.floor((bb[0] + ox) * k + e) - PAD,
      Y0 = Math.floor((bb[1] + oy) * k + f) - PAD,
      X1 = Math.ceil((bb[2] + ox) * k + e) + PAD,
      Y1 = Math.ceil((bb[3] + oy) * k + f) + PAD;
    // (cut to the screen: a thing larger than it, close in, is painted only where it shows)
    const cx0 = Math.max(X0, -PAD),
      cy0 = Math.max(Y0, -PAD),
      cx1 = Math.min(X1, W + PAD),
      cy1 = Math.min(Y1, H + PAD),
      w = cx1 - cx0,
      h = cy1 - cy0;
    if (w <= 0 || h <= 0 || w > SHEET_W) continue;
    if (x + w > SHEET_W) {
      x = 0;
      y += row;
      row = 0;
    }
    if (y + h > SHEET_H_MAX) break;
    placed.push({ it, sx: x, sy: y, X0: cx0, Y0: cy0, w, h });
    x += w;
    row = Math.max(row, h);
  }
  const need = Math.min(SHEET_H_MAX, Math.max(256, 2 ** Math.ceil(Math.log2(Math.max(1, y + row)))));
  if (sheet.height !== need) {
    sheet.height = need;
    mat.uniforms.uSize.value.set(SHEET_W, need);
    tex.dispose();
  } else sg.clearRect(0, 0, SHEET_W, y + row);
  // painted with the map's own drawing (paint.js on app.ctx: the sheet for a while)
  const keep = { target: stage.target, base: stage.base };
  stage.target = { cv: sheet, ctx: sg, W: SHEET_W, H: sheet.height, dpr: 1 };
  try {
    for (const p of placed) {
      const [ox, oy] = p.it.off;
      // camera space of the thing's own floor -> the sheet: as to the screen, moved to its place on the sheet
      const ee = e + ox * k - p.X0 + p.sx,
        ff = f + oy * k - p.Y0 + p.sy;
      stage.base = [k, ee, ff];
      sg.save();
      sg.beginPath();
      sg.rect(p.sx, p.sy, p.w, p.h);
      sg.clip();
      sg.setTransform(k, 0, 0, k, ee, ff);
      sg.lineWidth = 1 / z;
      const sh = p.it.sh;
      if (sh.sprite) drawSpriteShape(sh);
      else if (sh.live) drawLive(sh, t);
      else paint(sh.parts, sg);
      sg.restore();
    }
  } finally {
    stage.target = keep.target;
    stage.base = keep.base;
  }
  tex.needsUpdate = true;
}
// each thing's quad on the screen, lifted by the wave, growing in the first moments (on the screen only, its depth as
// it stands)
function quads(waving, coming) {
  const z = stage.cam.z,
    dpr = stage.dpr,
    k = dpr * z,
    e = dpr * (stage.W / 2 - stage.cam.x * z),
    f = dpr * (stage.H / 2 - stage.cam.y * z),
    W = stage.W * dpr,
    H = stage.H * dpr;
  lifted = false;
  room(placed.length);
  placed.forEach((p, n) => {
    const it = p.it,
      up = waving && !coming && !it.low && !it.aside && it.mid ? waveLift(it.mid[0], it.mid[1]) * k : 0;
    if (up) lifted = true;
    // (the first moments: the map of camera space intro.js draws it under now; a rider grows with its piece; one of
    // the first floor's part as there, carried over to the shown floor's space: gl/intro.js asLower)
    const now = () => {
        const sh = In.shapeOf(it.host || it.s, it.host ? null : it.fp);
        return sh ? In.thingNow(sh) : 1;
      },
      m = !coming || it.aside ? 1 : !it.low ? now() : In.lowerToo() ? In.asLower(now) : 1;
    if (m !== 1) lifted = true;
    const corners = [
      [p.X0, p.Y0],
      [p.X0 + p.w, p.Y0],
      [p.X0 + p.w, p.Y0 + p.h],
      [p.X0, p.Y0 + p.h],
    ];
    // (the walls near it: one of the shown floor)
    const walls = !it.low && !it.aside ? S.drawnClampOf(stage.world, it.s) : null;
    corners.forEach(([X, Y], c) => {
      const o = n * 4 + c;
      let sx = X,
        sy = Y - up;
      if (m === null)
        sx = sy = -1e4; // (not there yet)
      else if (m !== 1) {
        const [a, b, d, e2, f2] = m,
          cx0 = (X - e) / k,
          cy0 = (Y - f) / k;
        sx = (a * cx0 + e2) * k + e;
        sy = (b * cx0 + d * cy0 + f2) * k + f;
      }
      pos[o * 3] = (sx / W) * 2 - 1;
      pos[o * 3 + 1] = 1 - (sy / H) * 2;
      pos[o * 3 + 2] = 0;
      uv[o * 2] = p.sx + (X - p.X0);
      uv[o * 2 + 1] = p.sy + (Y - p.Y0);
      // its depth there: camera space of the shown floor
      const cx = (X - e) / k,
        cy = (Y - f) / k;
      let d = it.wall ? onWall(it.wall.ax, it.wall.c, cx, cy) : null;
      if (d === null) d = onSheet(it.near, cy);
      // (the first floor's part further back, the other floor whole further back or nearer: scene.js's pushD)
      dep[o] = it.low ? d - S.LOW_D : it.aside ? d + Math.sign(S.OTHER.uOther.value.z) * S.LOW_D : d;
      prt[o * 3] = (sx - e) / k;
      prt[o * 3 + 1] = (sy - f) / k;
      prt[o * 3 + 2] = it.low ? 1 : 0;
      // (the sheet's point there, back from camera space and depth: projection.js's px and depth turned round)
      const z = (d * PX * 0.5 - cy) / (1.25 * PX * 0.5 + ZPX),
        su = d - 1.25 * z,
        df = cx / PX,
        u = (su + df) / 2,
        v = (su - df) / 2;
      whr[o * 3] = P.CX + u * P.VC + v * P.VS;
      whr[o * 3 + 1] = P.CY - u * P.VS + v * P.VC;
      whr[o * 3 + 2] = z;
      for (let q = 0; q < 4; q++) clm[o * 4 + q] = walls ? walls[q] : 0;
    });
  });
  shown = placed.length;
  geo.setDrawRange(0, shown * 6);
  if (cap) {
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aSheet.needsUpdate = true;
    geo.attributes.aDepth.needsUpdate = true;
    geo.attributes.aPart.needsUpdate = true;
    geo.attributes.aWhere.needsUpdate = true;
    geo.attributes.aClamp.needsUpdate = true;
  }
}
