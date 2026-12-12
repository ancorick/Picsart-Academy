// The WebGL trial (?gl, gl.js): a floor's solids (floor.js) made once into geometry for the graphics card, in the
// map's own units (tiles, z up). What the 2D map works out again for every angle of a turn (which faces show, how
// they are lit, how high a wall stands at the back, what is in front of what) the card does in its vertex shader and
// its depth buffer, from the camera's turn given as uniforms: a frame of a turn costs the same as a frame standing.
// The faces are coloured as shapes.js and stairs.js colour them (the same light, the same shades); textures, grain,
// edge lines and the pictures drawn by hand are not in the trial (those things stand as plain boxes).
// (the map's modules are asked for at the address app.js has them at, with the deploy's stamp on it, read from this
// module's own address: tools/stamp.mjs stamps the imports of v2/ and not of gl/, and a module asked for at another
// address is another module, with a state of its own)
const V = new URL(import.meta.url).search;
const [THREE, { app }] = await Promise.all([import(`./three.min.js${V}`), import(`../state.js${V}`)]);

// (stairs.js's materials, for its faces that name one)
const COL = {
  tread: [217, 211, 202],
  riser: [196, 189, 180],
  waist: [176, 170, 164],
  stringer: [62, 60, 62],
  rail: [30, 30, 33],
  cap: [242, 241, 237],
  work: [233, 231, 226],
  crt: [231, 225, 210],
  screen: [28, 33, 38],
  caseDark: [26, 27, 30],
  steel: [56, 56, 60],
  marble: [214, 214, 210],
  glass: [205, 232, 240],
};
// the colour of the things the trial draws as plain boxes, by kind
const STAND_IN = {
  sprite: [150, 160, 176],
  sofa: [214, 160, 48],
  custom: [140, 148, 160],
  vase: [210, 205, 196],
  recwall: [230, 228, 224],
  recend: [230, 228, 224],
  rider: [86, 140, 80],
};

// any colour the canvas knows, as [r, g, b, a] (0..255, a 0..1)
const probe = /** @type {CanvasRenderingContext2D} */ (
  document.createElement("canvas").getContext("2d", { willReadFrequently: true })
);
const parsed = new Map();
/** @param {string} css @returns {number[]} */
export function rgbaOf(css) {
  let v = parsed.get(css);
  if (v) return v;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  v = [d[0], d[1], d[2], d[3] / 255];
  parsed.set(css, v);
  return v;
}

// The vertex shader of the solids. A vertex carries its face's normal and base colour, how it is lit (aShade.x:
// 0 as shapes.js lights a box's sides, 1 as stairs.js lights a piece's faces, 2 its colour as it is), and, for what
// rises, sinks or goes as the camera turns (aShade.y, bits): 1 a wall standing tall at the back (aN: its outward
// normals), 2 a cut-away part folding down (aFace: the way its front looks), 4 no higher than aZ.y, 8 there only
// while it looks at the camera (a laptop's screen), 16 gone while turned quite away (a closed room's lid); aShade.z:
// a vertex of the top; aZ: the box's foot and top.
// (uLower: the first floor's part seen a storey down from the second, placed as building.js places it: fitted
// east-west piece by piece, uFitFrom to uFitTo, moved by uUnder, and cut to uPart, the part in the first floor's plan)
export const PROJECT = /* glsl */ `
uniform float uVC, uVS, uCX, uCY, uCamX, uCamY, uZoom, uW, uH, uBias, uLower;
uniform vec3 uFitFrom, uFitTo, uUnder;
varying vec2 vPart;
const float PX = 30.0, ZPX = 24.0, DK = 1.25, DR = 400.0;
vec2 turnUV(vec2 n) { return vec2(n.x * uVC - n.y * uVS, n.x * uVS + n.y * uVC); }
vec3 place(vec3 p) {
  vPart = p.xy;
  if (uLower < 0.5) return p;
  bool a = p.x <= uFitFrom.y;
  float x0 = a ? uFitFrom.x : uFitFrom.y, x1 = a ? uFitFrom.y : uFitFrom.z;
  float y0 = a ? uFitTo.x : uFitTo.y, y1 = a ? uFitTo.y : uFitTo.z;
  return vec3(y0 + (p.x - x0) * (y1 - y0) / (x1 - x0), p.y, p.z) + uUnder;
}
vec4 project(vec3 p) {
  vec2 t = turnUV(p.xy - vec2(uCX, uCY));
  float X = (t.x - t.y) * PX, Y = (t.x + t.y) * PX * 0.5 - p.z * ZPX;
  float d = t.x + t.y + DK * p.z;
  return vec4((X - uCamX) * uZoom * 2.0 / uW, -(Y - uCamY) * uZoom * 2.0 / uH, -d / DR - uBias, 1.0);
}`;
const SOLID_VS = /* glsl */ `
attribute vec3 aNormal;
attribute vec4 aColor;
attribute vec4 aShade;
attribute vec2 aZ;
attribute vec4 aN;
attribute vec2 aFace;
// (a wall round the void, seen a storey down from the second floor: it stands up to the second floor while at the
// back, aRaise.xy its outward side, or always, aRaise.z 2; building.js's lowerMode)
attribute vec3 aRaise;
uniform float uWallH, uBackH, uFoldTo;
uniform vec3 uTint;
varying vec4 vColor;
${PROJECT}
float rise(vec2 n) {
  vec2 t = turnUV(n);
  float k = clamp(-(t.x + t.y) / 0.7, 0.0, 1.0);
  return uWallH + (uBackH - uWallH) * k * k * (3.0 - 2.0 * k);
}
float frontness(vec2 f) {
  vec2 t = turnUV(f);
  float k = clamp((t.x + t.y + 0.3) / 0.6, 0.0, 1.0);
  return k * k * (3.0 - 2.0 * k);
}
bool bit(float m, float b) { return mod(floor(m / b), 2.0) > 0.5; }
void main() {
  // (32: hung on a wall that rises and sinks, aN.xy its outward normal: there while the wall stands up to aZ.y, the
  // thing's top, as shapes.js shows what is onWall; its place is its own)
  float model = aShade.x, mode = mod(aShade.y, 32.0);
  vec3 p = position;
  bool gone = aShade.y > 31.5 && rise(aN.xy) < aZ.y - 0.01, raised = uLower > 0.5 && aRaise.z > 0.5;
  if (mode > 0.5 || raised) {
    float z1 = aZ.y;
    if (raised) z1 = aRaise.z > 1.5 ? uBackH : rise(aRaise.xy);
    else if (bit(mode, 1.0)) {
      float r = rise(aN.xy);
      if (aN.z != 0.0 || aN.w != 0.0) r = max(r, rise(aN.zw));
      z1 = bit(mode, 4.0) ? min(r, aZ.y) : r;
    }
    if (bit(mode, 2.0) && z1 > uFoldTo) z1 = uFoldTo + (z1 - uFoldTo) * frontness(aFace);
    if (bit(mode, 8.0) && frontness(aFace) < 0.5) gone = true;
    if (bit(mode, 16.0) && frontness(aFace) < 0.02) gone = true;
    if (z1 <= aZ.x + 0.01) gone = true;
    p.z = aShade.z > 0.5 ? z1 : aZ.x;
  }
  vec3 n = normalize(aNormal);
  vec2 t = turnUV(n.xy);
  // (the faces turned away from the camera are not drawn, as the 2D map leaves them out)
  if (t.x + t.y + DK * n.z <= 1e-4) gone = true;
  if (gone) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColor = vec4(0.0);
    return;
  }
  float k = 1.0;
  if (model < 0.5) {
    float l = length(t);
    k = 0.78 + 0.14 * (l > 1e-6 ? (t.x * 0.55 - t.y * 0.8) / l : 0.0);
  } else if (model < 1.5) {
    k = 0.55 + 0.55 * max(0.0, (t.x * 0.45 - t.y * 0.55 + n.z) / 1.2263);
  }
  vColor = vec4(clamp(aColor.rgb * k + aShade.w, 0.0, 1.0) * uTint, aColor.a);
  gl_Position = project(place(p));
}`;
// (the first floor's part: nothing past it)
export const CLIP = /* glsl */ `
uniform float uLower;
uniform vec4 uPart;
varying vec2 vPart;
bool outside() {
  return uLower > 0.5 && (vPart.x < uPart.x || vPart.x > uPart.z || vPart.y < uPart.y || vPart.y > uPart.w);
}`;
const PLAIN_FS = /* glsl */ `
varying vec4 vColor;
${CLIP}
void main() {
  if (outside()) discard;
  gl_FragColor = vColor;
}`;

// The floor: v1's oak boards (tiles in a kitchen) laid along the floor, with the room's wash of colour over them
const FLOOR_VS = /* glsl */ `
attribute vec4 aTint;
attribute float aTex;
uniform vec3 uTint;
varying vec4 vTint;
varying vec2 vAt;
varying float vTex;
${PROJECT}
void main() {
  vTint = aTint;
  vAt = position.xy;
  vTex = aTex;
  gl_Position = project(place(position));
}`;
const FLOOR_FS = /* glsl */ `
uniform sampler2D uOak, uTile;
uniform vec2 uHas, uRepeat;
uniform vec3 uTint, uBare;
varying vec4 vTint;
varying vec2 vAt;
varying float vTex;
${CLIP}
void main() {
  if (outside()) discard;
  vec3 base = uBare;
  if (vTex < 0.5 && uHas.x > 0.5) base = texture2D(uOak, vAt / uRepeat.x).rgb;
  if (vTex > 0.5 && uHas.y > 0.5) base = texture2D(uTile, vAt / uRepeat.y).rgb;
  gl_FragColor = vec4(mix(base, vTint.rgb, vTint.a) * uTint, 1.0);
}`;

/** The uniforms every material of the trial shares (gl.js sets them each frame). */
export const U = {
  uVC: { value: 1 },
  uVS: { value: 0 },
  uCX: { value: 0 },
  uCY: { value: 0 },
  uCamX: { value: 0 },
  uCamY: { value: 0 },
  uZoom: { value: 1 },
  uW: { value: 1 },
  uH: { value: 1 },
  uBias: { value: 0 },
  uTint: { value: new THREE.Vector3(1, 1, 1) },
  uWallH: { value: 1 },
  uBackH: { value: 1 },
  uFoldTo: { value: 1 },
  uLower: { value: 0 },
  uFitFrom: { value: new THREE.Vector3(0, 1, 2) },
  uFitTo: { value: new THREE.Vector3(0, 1, 2) },
  uUnder: { value: new THREE.Vector3() },
  uPart: { value: new THREE.Vector4() },
};
const solidMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SOLID_VS,
  fragmentShader: PLAIN_FS,
  side: THREE.DoubleSide,
});
const clearMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SOLID_VS,
  fragmentShader: PLAIN_FS,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
});
export const floorU = {
  uOak: { value: null },
  uTile: { value: null },
  uHas: { value: new THREE.Vector2(0, 0) },
  uRepeat: { value: new THREE.Vector2(6, 3) },
  uBare: { value: new THREE.Vector3(0.47, 0.38, 0.29) },
};
const floorMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...floorU },
  vertexShader: FLOOR_VS,
  fragmentShader: FLOOR_FS,
  side: THREE.DoubleSide,
});

// ---------- the geometry, gathered in plain arrays and made into buffers once ----------
function bag() {
  return { pos: [], nrm: [], col: [], shd: [], zz: [], nn: [], ff: [], rr: [], idx: [], n: 0 };
}
/**
 * A flat polygon (3 or more points, in order round it), all of one face.
 * @param {any} g the bag @param {number[][]} pts @param {number[]} nrm @param {number[]} c rgba 0..1
 * @param {{ model?: number, mode?: number, top?: number[], add?: number, z?: number[], n?: number[], face?: number[], raise?: number[] }} o
 */
function poly(g, pts, nrm, c, o) {
  const base = g.n;
  pts.forEach((p, k) => {
    g.pos.push(p[0], p[1], p[2]);
    g.nrm.push(nrm[0], nrm[1], nrm[2]);
    g.col.push(c[0], c[1], c[2], c[3]);
    g.shd.push(o.model ?? 0, o.mode || 0, o.top ? o.top[k] : 0, o.add || 0);
    g.zz.push(...(o.z || [0, 0]));
    g.nn.push(...(o.n || [0, 0, 0, 0]));
    g.ff.push(...(o.face || [0, 0]));
    g.rr.push(...(o.raise || [0, 0, 0]));
  });
  for (let k = 1; k + 1 < pts.length; k++) g.idx.push(base, base + k, base + k + 1);
  g.n += pts.length;
}
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/**
 * A box (no bottom): its top and the four sides (but those `cut`, where two pieces of one long box meet).
 * @param {any} g @param {number[]} b [x0, y0, x1, y1, z0, z1] @param {number[]} c rgba 0..1, the sides' colour
 * @param {{ model?: number, topC?: number[], mode?: number, cut?: number, add?: number, n?: number[], face?: number[], raise?: number[], z?: number[] }} o
 */
function box(g, b, c, o = {}) {
  const [x0, y0, x1, y1, z0, z1] = b,
    corners = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
  const common = { mode: o.mode || 0, add: o.add || 0, z: o.z || [z0, z1], n: o.n, face: o.face, raise: o.raise };
  // the top: lit as it is in the 2D map, which does not change with the turn
  poly(
    g,
    corners.map(p => [p[0], p[1], z1]),
    [0, 0, 1],
    o.topC || c,
    { ...common, model: o.topC ? 2 : (o.model ?? 0), top: [1, 1, 1, 1] },
  );
  for (let k = 0; k < 4; k++) {
    if (o.cut && o.cut & (1 << k)) continue;
    const p = corners[k],
      q = corners[(k + 1) % 4];
    poly(
      g,
      [
        [p[0], p[1], z0],
        [q[0], q[1], z0],
        [q[0], q[1], z1],
        [p[0], p[1], z1],
      ],
      [SIDES[k][0], SIDES[k][1], 0],
      c,
      { ...common, model: o.model ?? 0, top: [0, 0, 1, 1] },
    );
  }
}
const k255 = (rgb, k = 1, a = 1) => [(rgb[0] * k) / 255, (rgb[1] * k) / 255, (rgb[2] * k) / 255, a];
/** a "#rrggbb" (or any colour) as rgba 0..1 */
const cssOf = (css, k = 1) => {
  const v = rgbaOf(css);
  return k255(v, k, v[3]);
};

/**
 * A box solid of the floor (shapes.js boxShape): walls rising at the back, cut-away parts folding, glass.
 * @param {any} s @param {any} opaque @param {any} clear
 */
function boxSolid(s, opaque, clear) {
  const b = s.b.slice();
  let mode = 0;
  if (s.tall) b[5] = app.BACK_H;
  else if (s.wall && s.n) mode |= 1;
  if (s.fold === "roof") mode |= 16;
  else if (s.fold) mode |= 2;
  const glass = !!s.glass,
    c = cssOf(s.c, 1);
  if (glass) c[3] = 0.38;
  const topC = cssOf(s.c, s.wall ? 0.92 : 1.04);
  if (glass) topC[3] = 0.38;
  box(glass ? clear : opaque, b, c, {
    model: 0,
    topC,
    mode,
    cut: s.cut,
    n: s.n ? [s.n[0], s.n[1], s.n2 ? s.n2[0] : 0, s.n2 ? s.n2[1] : 0] : undefined,
    face: s.facing,
    raise: s.raise ? [s.raise[0], s.raise[1], s.raiseAlways ? 2 : 1] : undefined,
  });
}

// What decal.js hangs on a wall (the windows, the posters, the bricks, the shelves: a few hundred thin boxes each), read
// back out of its own drawing, so it is made of the same boxes in the same colours. Its build() is given a projection
// that numbers the points asked of it (a point's number for its x on the "screen", the square of it for y: never one
// map of the wall's plane, so decal.js draws face by face) and a canvas that keeps the outlines it fills; the camera
// is turned so the decal's front is lit at a hair over 1: the colours come out as they are. A face into the room
// alone is a flat thing; one followed by a top is a thick one (decal.js paints its front, its top, its end), made a
// box. null where the drawing is not of that kind (then it is not drawn).
const DECAL_LIT = ((1.0001 - 0.55) / 0.55) * (Math.hypot(0.45, -0.55, 1) / 0.45);
class Outlines {
  constructor() {
    this.polys = [];
    this.cur = null;
  }
  moveTo(x) {
    this.cur = [x];
    this.polys.push(this.cur);
  }
  lineTo(x) {
    if (this.cur) this.cur.push(x);
  }
  closePath() {}
}
function decalPieces(s) {
  const n = s.onWall,
    fx = -n[0],
    fy = -n[1],
    pts = [];
  const px = (x, y, z = 0) => {
    pts.push([x, y, z]);
    const i = pts.length - 1;
    return [i, i * i + 0.5];
  };
  const filled = [];
  let cur = null,
    bad = false;
  const g = {
    fillStyle: "",
    beginPath() {
      cur = new Outlines();
    },
    moveTo(x) {
      cur.moveTo(x);
    },
    lineTo(x) {
      cur.lineTo(x);
    },
    closePath() {},
    fill(p) {
      const o = p || cur;
      if (!(o instanceof Outlines) || typeof g.fillStyle !== "string") bad = true;
      else for (const q of o.polys) filled.push({ ids: q, c: g.fillStyle });
    },
    save() {},
    restore() {},
    transform() {
      bad = true;
    },
    setTransform() {},
  };
  const keep = globalThis.Path2D;
  try {
    globalThis.Path2D = /** @type {any} */ (Outlines);
    const V = {
      px,
      depth: () => 0,
      VC: fx ? DECAL_LIT / fx : 0,
      VS: fx ? 0 : -DECAL_LIT / fy,
      PX: 30,
      ZPX: 24,
    };
    const sh = s.build(V);
    for (const part of sh.parts || []) part.draw(g);
  } catch {
    bad = true;
  } finally {
    globalThis.Path2D = keep;
  }
  if (bad) return null;
  const out = [];
  for (const { ids, c } of filled) {
    if (ids.length < 3) continue;
    const P = ids.map(i => pts[i]);
    if (P.some(p => !p)) return null;
    // the face's normal (Newell's), to tell the front, the top and the end apart
    let nx = 0,
      ny = 0,
      nz = 0;
    for (let k = 0; k < P.length; k++) {
      const a = P[k],
        b = P[(k + 1) % P.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
    if (Math.abs(nz) > 0.9) {
      // a top: of the thick thing whose front was the face before it
      const last = out[out.length - 1];
      if (last && !last.top) last.top = P;
      continue;
    }
    if (Math.abs(nx * fx + ny * fy) > 0.9 && m) out.push({ P, rgb: [+m[1], +m[2], +m[3]], top: null });
    // (an end: the box made of the front and the top has both)
  }
  return out;
}

/**
 * A floor made into meshes: { group, counts, vertices }.
 * @param {any} world  floor.js's floor
 */
export function buildFloorMeshes(world) {
  const opaque = bag(),
    clear = bag(),
    flats = bag(),
    floor = { pos: [], tint: [], tex: [], idx: [], n: 0 };
  const counts = {};
  const M = app.M;
  const standIn = (kind, s) => {
    let fp;
    try {
      const sh = app.solidShape(s);
      fp = sh && sh.fp;
    } catch {
      return;
    }
    if (!fp || !(fp[1] > fp[0]) || !(fp[3] > fp[2])) return;
    const top = Math.max(fp[5], fp[4] + 0.05 * M);
    box(opaque, [fp[0], fp[2], fp[1], fp[3], fp[4], top], k255(STAND_IN[kind] || [150, 150, 150]), { model: 1 });
  };
  for (const s of world.solids) {
    counts[s.kind] = (counts[s.kind] || 0) + 1;
    if (s.kind === "box") boxSolid(s, opaque, clear);
    else if (s.kind === "table") {
      for (const l of s.legs || []) boxSolid(l, opaque, clear);
      boxSolid(s.top, opaque, clear);
      for (const d of s.divs || []) boxSolid(d, opaque, clear);
      for (const { l } of s.laps || [])
        for (const p of l.parts) {
          if (p.facing) {
            // (a laptop's screen: only while it looks at the camera, else the lid hides it)
            const c = cssOf(p.c);
            box(opaque, p.b, c, { model: 0, topC: cssOf(p.c, 1.04), mode: 8, face: p.facing });
          } else boxSolid(p, opaque, clear);
        }
    } else if (s.kind === "mesh" && s.boxes) {
      // (one hung on a wall that rises and sinks: there while the wall stands up to its top, shapes.js)
      const onWall = s.onWall && s.fp ? { mode: 32, n: [s.onWall[0], s.onWall[1], 0, 0], z: [0, s.fp[5]] } : {};
      for (const it of s.boxes) {
        if (it.rider) {
          box(opaque, it.b, k255(STAND_IN.rider), { model: 1, ...onWall });
          continue;
        }
        const c = k255(it.rgb || [150, 150, 150]);
        box(opaque, it.b, c, {
          model: 1,
          topC: k255(it.rgb || [150, 150, 150], 0.9785),
          add: (it.add || 0) / 255,
          ...onWall,
        });
      }
    } else if (s.kind === "mesh" && s.faces) {
      const onWall = s.onWall && s.fp ? { mode: 32, n: [s.onWall[0], s.onWall[1], 0, 0], z: [0, s.fp[5]] } : {};
      for (const f of s.faces) {
        const rgb = f.rgb || COL[f.mat] || [150, 150, 150];
        if (f.mat === "glass" || f.alpha)
          poly(clear, f.pts, f.n, k255(rgb, 1, f.alpha || 0.35), { model: 2, ...onWall });
        else poly(opaque, f.pts, f.n, k255(rgb), { model: 1, add: (f.add || 0) / 255, ...onWall });
      }
    } else if (s.kind === "pane") {
      // a pane of glass along x (ax 1) or y, on the line c, from lo to hi; a door in a rising wall no higher than it
      const h = s.t / 2,
        z0 = s.z0 || 0,
        b = s.ax === 1 ? [s.lo, s.c - h, s.hi, s.c + h, z0, s.z1] : [s.c - h, s.lo, s.c + h, s.hi, z0, s.z1];
      const c = k255([190, 226, 238], 1, 0.36);
      if (s.n) {
        b[5] = s.zMax || 1e6;
        box(clear, b, c, { model: 0, topC: c, mode: 1 | 4, n: [s.n[0], s.n[1], 0, 0] });
      } else box(clear, b, c, { model: 0, topC: c });
    } else if (s.kind === "cyl") {
      const [x, y] = s.at,
        N = 14,
        c = cssOf(s.c),
        ring = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2;
        ring.push([x + Math.cos(a) * s.r, y + Math.sin(a) * s.r]);
      }
      poly(
        opaque,
        ring.map(p => [p[0], p[1], s.h]),
        [0, 0, 1],
        cssOf(s.c, 1.04),
        { model: 2 },
      );
      for (let k = 0; k < N; k++) {
        const p = ring[k],
          q = ring[(k + 1) % N],
          a = ((k + 0.5) / N) * Math.PI * 2;
        poly(
          opaque,
          [
            [p[0], p[1], 0],
            [q[0], q[1], 0],
            [q[0], q[1], s.h],
            [p[0], p[1], s.h],
          ],
          [Math.cos(a), Math.sin(a), 0],
          c,
          { model: 0 },
        );
      }
    } else if (s.kind === "ball") {
      const [x, y, z] = s.at,
        c = cssOf(s.c),
        R = 8,
        Q = 12;
      const at = (i, j) => {
        const t = (i / R) * Math.PI,
          f = (j / Q) * Math.PI * 2;
        return [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)];
      };
      for (let i = 0; i < R; i++)
        for (let j = 0; j < Q; j++) {
          const ps = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
            m = at(i + 0.5, j + 0.5);
          poly(
            opaque,
            ps.map(p => [x + p[0] * s.r, y + p[1] * s.r, z + p[2] * s.r]),
            m,
            c,
            { model: 1 },
          );
        }
    } else if (s.kind === "custom" && s.onWall && s.bakeable) {
      // what decal.js hangs on a wall: its flat things on the wall's face, its thick ones boxes, there while the wall
      // stands up to the top of it all
      const pieces = decalPieces(s);
      if (!pieces) {
        counts.lost = (counts.lost || 0) + 1;
        continue;
      }
      const wall = { model: 1, mode: 32, n: [s.onWall[0], s.onWall[1], 0, 0], z: [0, s.fp[5]] };
      for (const it of pieces) {
        const c = k255(it.rgb);
        if (!it.top) {
          poly(opaque, it.P, [-s.onWall[0], -s.onWall[1], 0], c, wall);
          continue;
        }
        const xs = it.top.map(p => p[0]),
          ys = it.top.map(p => p[1]),
          zs = it.P.map(p => p[2]);
        box(
          opaque,
          [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), Math.min(...zs), Math.max(...zs)],
          c,
          wall,
        );
      }
    } else if (s.kind === "custom" && s.onWall) {
      // (a thing drawn by hand on a wall, not decal.js's: drawn.js)
    } else standIn(s.kind, s);
  }
  // the floor of each room
  for (const r of world.L.rooms) {
    if (r.hole || !(r.w > 0) || !(r.d > 0)) continue;
    const tint = r.tint ? rgbaOf(r.tint) : [0, 0, 0, 0],
      t = [tint[0] / 255, tint[1] / 255, tint[2] / 255, tint[3]];
    const base = floor.n,
      pts = [
        [r.i0, r.j0],
        [r.i0 + r.w, r.j0],
        [r.i0 + r.w, r.j0 + r.d],
        [r.i0, r.j0 + r.d],
      ];
    // (rooms nested in others lie a hair over them)
    const z = r.nested ? 0.002 : 0;
    for (const p of pts) {
      floor.pos.push(p[0], p[1], z);
      floor.tint.push(...t);
      floor.tex.push(r.kitchen ? 1 : 0);
    }
    floor.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    floor.n += 4;
  }
  // what lies flat on the floor: rugs, carpets, round mats
  for (const f of world.flats) {
    if (f.sprite || !f.b) continue;
    const [x0, y0, x1, y1] = f.b,
      c = cssOf(f.c);
    if (f.round) {
      const N = 28,
        cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2,
        r = (x1 - x0) / 2,
        ring = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2;
        ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.01]);
      }
      poly(flats, ring, [0, 0, 1], c, { model: 2 });
    } else
      poly(
        flats,
        [
          [x0, y0, 0.01],
          [x1, y0, 0.01],
          [x1, y1, 0.01],
          [x0, y1, 0.01],
        ],
        [0, 0, 1],
        c,
        { model: 2 },
      );
  }
  const group = new THREE.Group();
  const add = (g, mat, order) => {
    if (!g.n) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute("aNormal", new THREE.Float32BufferAttribute(g.nrm, 3));
    geo.setAttribute("aColor", new THREE.Float32BufferAttribute(g.col, 4));
    geo.setAttribute("aShade", new THREE.Float32BufferAttribute(g.shd, 4));
    geo.setAttribute("aZ", new THREE.Float32BufferAttribute(g.zz, 2));
    geo.setAttribute("aN", new THREE.Float32BufferAttribute(g.nn, 4));
    geo.setAttribute("aFace", new THREE.Float32BufferAttribute(g.ff, 2));
    geo.setAttribute("aRaise", new THREE.Float32BufferAttribute(g.rr, 3));
    geo.setIndex(g.idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
  };
  if (floor.n) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(floor.pos, 3));
    geo.setAttribute("aTint", new THREE.Float32BufferAttribute(floor.tint, 4));
    geo.setAttribute("aTex", new THREE.Float32BufferAttribute(floor.tex, 1));
    geo.setIndex(floor.idx);
    const mesh = new THREE.Mesh(geo, floorMat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 0;
    group.add(mesh);
  }
  add(flats, clearMat, 1);
  add(opaque, solidMat, 2);
  add(clear, clearMat, 10);
  return { group, counts, vertices: opaque.n + clear.n + flats.n + floor.n, lower: null };
}

// the materials of the first floor's part seen from the second: as the others, with uLower on
const lowered = new Map();
const LOWER = { uLower: { value: 1 } };
/**
 * The first floor's meshes again, as its part seen a storey down from the second (the geometry shared).
 * @param {any} built  buildFloorMeshes's
 */
export function lowerOf(built) {
  if (built.lower) return built.lower;
  const group = new THREE.Group();
  for (const m of built.group.children) {
    let mat = lowered.get(m.material);
    if (!mat) {
      mat = m.material.clone();
      mat.uniforms = { ...m.material.uniforms, ...LOWER };
      lowered.set(m.material, mat);
    }
    const mesh = new THREE.Mesh(m.geometry, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = m.renderOrder;
    group.add(mesh);
  }
  built.lower = group;
  return group;
}
