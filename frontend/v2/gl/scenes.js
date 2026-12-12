// The WebGL trial (?gl, gl.js): the small live scenes by the people (scenes.js: the cleaner's dust, the technician's
// sparks, the bubble of two talking, the teacher's card), painted each frame by that same code onto a sheet (2D), each
// round its person, and put on the screen by the card at that person's place in depth, a hair in front of them (as
// paint.js draws a scene over its person), so what stands in front of them covers it as it covers them. Lifted with
// the person (a hop, a lesson's wave). Nothing is painted while no one is in a scene.
// (the map's modules at their own addresses, with the deploy's stamp read from this module's: gl.js)
const V = new URL(import.meta.url).search;
const [THREE, { app }, P, { sceneOf }, { U }] = await Promise.all([
  import(`./three.min.js${V}`),
  import(`../state.js${V}`),
  import(`../projection.js${V}`),
  import(`../scenes.js${V}`),
  import(`./scene.js${V}`),
]);
const { ROBOT_H, ZPX } = P;

const PAD = 2, // pixels round each scene on the sheet
  SHEET_W = 1024,
  SHEET_H_MAX = 2048,
  // the box round a person's feet (camera pixels) all of their scenes are drawn in (scenes.js: the card beside
  // them, the bubble by the head, the dust at the broom)
  BOX = [-(0.4 * ROBOT_H + 32), -(ROBOT_H + 8), 0.4 * ROBOT_H + 32, 12],
  // (in front of the person's plane, in the depth's units: people.js's bias and a hair more)
  NEAR = 0.72;

// ---------- the sheet ----------
const sheet = document.createElement("canvas");
sheet.width = SHEET_W;
sheet.height = 128;
const sg = /** @type {CanvasRenderingContext2D} */ (sheet.getContext("2d"));
const tex = new THREE.CanvasTexture(sheet);
tex.minFilter = tex.magFilter = THREE.NearestFilter;
tex.generateMipmaps = false;
tex.premultiplyAlpha = true;
tex.flipY = false;
const VS_SRC = /* glsl */ `
attribute vec2 aSheet;
attribute float aDepth;
uniform float uBias;
varying vec2 vSheet;
void main() {
  vSheet = aSheet;
  gl_Position = vec4(position.xy, -aDepth / 400.0 - uBias, 1.0);
}`;
const FS_SRC = /* glsl */ `
uniform sampler2D uSheet;
uniform vec2 uSize;
uniform vec3 uTint;
varying vec2 vSheet;
void main() {
  vec4 c = texture2D(uSheet, vSheet / uSize);
  if (c.a < 0.004) discard;
  gl_FragColor = vec4(c.rgb * uTint, c.a);
}`;
const mat = new THREE.ShaderMaterial({
  uniforms: {
    uSheet: { value: tex },
    uSize: { value: new THREE.Vector2(SHEET_W, sheet.height) },
    uTint: U.uTint,
    uBias: U.uBias,
  },
  vertexShader: VS_SRC,
  fragmentShader: FS_SRC,
  transparent: true,
  premultipliedAlpha: true,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const geo = new THREE.BufferGeometry();
const mesh = new THREE.Mesh(geo, mat);
mesh.frustumCulled = false;
mesh.renderOrder = 5.9;
let cap = 0,
  pos = new Float32Array(0),
  uv = new Float32Array(0),
  dep = new Float32Array(0),
  shown = 0,
  used = 0; // (the sheet's rows painted last time)
function room(n) {
  if (n <= cap) return;
  cap = Math.ceil(n * 1.5) + 4;
  pos = new Float32Array(cap * 12);
  uv = new Float32Array(cap * 8);
  dep = new Float32Array(cap * 4);
  const idx = [];
  for (let k = 0; k < cap; k++) idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSheet", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("aDepth", new THREE.BufferAttribute(dep, 1));
  geo.setIndex(idx);
}

// (who is in a scene now: scenes.js asked with a context that paints nothing and counts its save(), which each scene
// calls once it draws)
let saves = 0;
const noop = () => {};
const dry = new Proxy(
  {},
  {
    get: (_, k) => (k === "save" ? () => saves++ : noop),
    set: () => true,
  },
);

/**
 * The scenes of this frame. list: the people of the floor shown, with their feet (camera space, not lifted), how far
 * they are lifted and their depth there (people.js).
 * @param {any} scene @param {{ rb: any, x: number, y: number, up: number, d: number }[]} list @param {number} t seconds
 */
export function drawScenes(scene, list, t) {
  if (!mesh.parent) scene.add(mesh);
  const z = app.cam.z,
    dpr = app.dpr,
    k = dpr * z,
    e = dpr * (app.W / 2 - app.cam.x * z),
    f = dpr * (app.H / 2 - app.cam.y * z),
    W = app.W * dpr,
    H = app.H * dpr;
  // who is in a scene, on the screen
  const keep = { target: app.target, base: app.base };
  const now = [];
  app.target = { cv: sheet, ctx: dry, W: SHEET_W, H: sheet.height, dpr: 1 };
  try {
    for (const p of list) {
      const X0 = Math.floor((p.x + BOX[0]) * k + e) - PAD,
        Y0 = Math.floor((p.y - p.up + BOX[1]) * k + f) - PAD,
        X1 = Math.ceil((p.x + BOX[2]) * k + e) + PAD,
        Y1 = Math.ceil((p.y - p.up + BOX[3]) * k + f) + PAD;
      if (X1 < 0 || X0 > W || Y1 < 0 || Y0 > H || X1 - X0 > SHEET_W) continue;
      const was = saves;
      sceneOf(p.rb, p.x, p.y - p.up, t);
      if (saves > was) now.push({ p, X0, Y0, w: X1 - X0, h: Y1 - Y0 });
    }
  } finally {
    app.target = keep.target;
  }
  // their places on the sheet, row by row
  let x = 0,
    y = 0,
    row = 0;
  const placed = [];
  for (const it of now) {
    if (x + it.w > SHEET_W) {
      x = 0;
      y += row;
      row = 0;
    }
    if (y + it.h > SHEET_H_MAX) break;
    placed.push({ ...it, sx: x, sy: y });
    x += it.w;
    row = Math.max(row, it.h);
  }
  if (!placed.length && !shown) {
    app.base = keep.base;
    return;
  }
  const need = Math.min(SHEET_H_MAX, Math.max(128, 2 ** Math.ceil(Math.log2(Math.max(1, y + row)))));
  if (need > sheet.height) {
    sheet.height = need;
    mat.uniforms.uSize.value.set(SHEET_W, need);
    tex.dispose();
  } else {
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.clearRect(0, 0, SHEET_W, used);
  }
  used = y + row;
  // painted by scenes.js on the sheet (app.ctx: the sheet for a while)
  app.target = { cv: sheet, ctx: sg, W: SHEET_W, H: sheet.height, dpr: 1 };
  try {
    for (const it of placed) {
      const ee = e - it.X0 + it.sx,
        ff = f - it.Y0 + it.sy;
      app.base = [k, ee, ff];
      sg.save();
      sg.beginPath();
      sg.rect(it.sx, it.sy, it.w, it.h);
      sg.clip();
      sg.setTransform(k, 0, 0, k, ee, ff);
      sceneOf(it.p.rb, it.p.x, it.p.y - it.p.up, t);
      sg.restore();
    }
  } finally {
    app.target = keep.target;
    app.base = keep.base;
  }
  tex.needsUpdate = true;
  // the quads: in depth on the person's plane (upright through the feet, facing the camera), not lifted
  room(placed.length);
  placed.forEach((it, n) => {
    const { p } = it;
    [
      [it.X0, it.Y0],
      [it.X0 + it.w, it.Y0],
      [it.X0 + it.w, it.Y0 + it.h],
      [it.X0, it.Y0 + it.h],
    ].forEach(([X, Y], m) => {
      const o = n * 4 + m;
      pos[o * 3] = (X / W) * 2 - 1;
      pos[o * 3 + 1] = 1 - (Y / H) * 2;
      pos[o * 3 + 2] = 0;
      uv[o * 2] = it.sx + (X - it.X0);
      uv[o * 2 + 1] = it.sy + (Y - it.Y0);
      const cy = (Y - f) / k + p.up;
      dep[o] = p.d + NEAR + (1.25 * (p.y - cy)) / ZPX;
    });
  });
  shown = placed.length;
  geo.setDrawRange(0, shown * 6);
  if (cap) {
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aSheet.needsUpdate = true;
    geo.attributes.aDepth.needsUpdate = true;
  }
}
