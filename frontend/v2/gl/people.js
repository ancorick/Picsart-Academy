// The WebGL trial (?gl, gl.js): the people, v1's pictures as paint.js chooses them (the pose by what the person does,
// which way they look after the camera's turn), each a picture standing upright on the floor where the person stands,
// facing the screen: the depth buffer then hides what is behind a desk or a wall as it is in the room, with no order
// worked out. With each, as paint.js's drawRobot draws them: the ring under the one followed (focus.js), the soft
// shadow, the screen of the laptop they sit at lit before them, the avatar's halo floating over the head, the small
// scene of theirs now and then (gl/scenes.js); all of it lifted for a moment when they hop (taphop.js) or a lesson
// begins round them (lessonwave.js), on the screen only, as building.js lifts them (their place in depth is kept); in
// the map's first moments each grows from where they stand at their moment (intro.js, gl/intro.js).
// Those on the flight between the floors too, as building.js shows them (flights.js). Both floors at once (both.js):
// those of the other floor too, where scene.js's OTHER puts that floor.
// (the map's modules are asked for at the address app.js has them at, with the deploy's stamp on it, read from this
// module's own address: tools/stamp.mjs stamps the imports of v2/ and not of gl/, and a module asked for at another
// address is another module, with a state of its own)
const V = new URL(import.meta.url).search;
const [
  THREE,
  { app },
  { PIECES },
  Pics,
  { scootOn },
  P,
  { U, OTHER, PROJECT, CLIP, LOW_D },
  { hopLift },
  { waveLift },
  F,
  C,
  Sc,
  In,
] = await Promise.all([
  import(`./three.min.js${V}`),
  import(`../state.js${V}`),
  import(`../../house-pieces.js${V}`),
  import(`../pictures.js${V}`),
  import(`../paint.js${V}`),
  import(`../projection.js${V}`),
  import(`./scene.js${V}`),
  import(`../taphop.js${V}`),
  import(`../lessonwave.js${V}`),
  import(`../focus.js${V}`),
  import(`../colour.js${V}`),
  import(`./scenes.js${V}`),
  import(`./intro.js${V}`),
]);
const { ROBOT_H, PX, px } = P,
  { picture, quarterOf } = Pics,
  avatarOf = rb => Pics.avatarOf(rb); // (pictures.js sets it once the avatars are made: read off the module)

// (paint.js's: a person sitting with their back to the camera who has no picture of that takes one like them)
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
function masterSide(sx, sy) {
  const ax = Math.abs(sx),
    ay = Math.abs(sy);
  if (ax > 2 * ay) return [sx > 0 ? "master-right" : "master-left", false];
  if (sy > 0) return ax * 2 < ay ? ["master-front", false] : ["master-front-left", sx > 0];
  return ax * 2 < ay ? ["master-back", false] : ["master-back-right", sx < 0];
}

/**
 * The picture of a person now, as paint.js's drawRobot chooses it.
 * @param {any} rb @param {number} t seconds @param {number} q the camera's quarter
 * @returns {{ pic: any, meta: any, h: number, lift: number, flip: boolean, seated: boolean, av: any } | null}
 */
function poseOf(rb, t, q) {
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
    const was = rb.was;
    if (was && was.a === app.cam.a) {
      const sx = x - was.x,
        sy = y - was.y;
      if (sx * sx + sy * sy > 1e-6) {
        rb.away = sy < 0;
        rb.right = sx > 0;
        if (sp === "master") rb.side = masterSide(sx, sy);
      }
    }
    rb.was = { x, y, a: app.cam.a };
    const k = Math.floor(t * 4) % 2;
    if (sp === "master") [name, flip] = rb.side || ["master-front", false];
    else {
      name = rb.away ? (av ? `${av}-away${k ? 1 : 2}` : "master-back-right") : `${sp}-${k ? "walk1" : "walk2"}`;
      flip = rb.away ? !rb.right : rb.right;
    }
    lift = Math.abs(Math.sin(t * 8)) * 1.5;
  } else {
    rb.was = null;
    const sFlip = desk ? desk.flip : rb.flip,
      sBack = desk ? desk.back : rb.back;
    const dir0 = sFlip ? [sBack ? -1 : 1, 0] : [0, sBack ? -1 : 1];
    const c = Math.round(Math.cos((q * Math.PI) / 2)),
      s2 = Math.round(Math.sin((q * Math.PI) / 2));
    const du = dir0[0] * c - dir0[1] * s2,
      dv = dir0[0] * s2 + dir0[1] * c;
    flip = Math.abs(du) > Math.abs(dv);
    if (seated) {
      if (du + dv > 0) name = desk.sofa && PIECES[`${sp}-sofa`] ? `${sp}-sofa` : `${sp}-typing`;
      else if (PIECES[`${sp}-back`]) name = `${sp}-back`;
      else {
        name = `${SEATED_BACK[rb.sprite] || "joiner"}-back`;
        filter = SEATED_BACK_FILTER[rb.sprite] || null;
      }
      h = ROBOT_H * 0.84;
      lift = 9;
    } else if (sp === "master") name = "master-front";
    else name = rb.cup && PIECES[`${sp}-coffee`] ? `${sp}-coffee` : `${sp}-idle`;
  }
  let meta = PIECES[name],
    pic = meta && picture(name, filter, rb.color);
  if (!pic) {
    name = sp === "master" ? "master-front" : `${sp}-idle`;
    meta = PIECES[name];
    pic = meta && picture(name, null, rb.color);
    h = ROBOT_H;
    lift = 0;
  }
  return pic ? { pic, meta, h, lift, flip, seated, av } : null;
}

// ---------- the pictures as textures, made once each ----------
const textures = new WeakMap();
function textureOf(pic) {
  let tex = textures.get(pic);
  if (!tex) {
    tex = new THREE.Texture(pic);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    // (its edges soft as the 2D map's, blended: filtered with their alpha as a canvas filters them)
    tex.premultiplyAlpha = true;
    tex.needsUpdate = true;
    textures.set(pic, tex);
  }
  return tex;
}

// A person: a picture upright on the floor (uFoot, the feet), its rectangle uRect in the camera's pixels at zoom 1
// round the feet (left, top, right, bottom; the top up the screen), a little in front of where they stand (uBias), so
// the chair they sit on is under them and not over them; lifted uUp camera pixels on the screen, not in depth
// (building.js draws a person hopping in their place among the rest). Their edges blended over what is behind them,
// so the people are drawn from the farthest to the nearest (renderOrder). (Seen a storey down: CLIP.)
const PERSON_VS = /* glsl */ `
uniform vec3 uFoot;
uniform vec4 uRect;
uniform float uFlip, uUp;
varying vec2 vUv;
${PROJECT}
void main() {
  vec2 c = position.xy;
  float ox = mix(uRect.x, uRect.z, c.x), oy = mix(uRect.y, uRect.w, c.y);
  float a = 1.0 / (2.0 * PX);
  vec3 p = place(uFoot) + vec3(ox * a * (uVC - uVS), -ox * a * (uVS + uVC), -oy / ZPX);
  vUv = vec2(uFlip > 0.5 ? 1.0 - c.x : c.x, 1.0 - c.y);
  vec3 q = camOf(p);
  gl_Position = clipOf(vec2(q.x, q.y - uUp), q.z);
}`;
const PERSON_FS = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTint;
varying vec2 vUv;
${CLIP}
void main() {
  if (outside()) discard;
  // (a level of detail a little finer than the card picks: as sharp as pictures.js sized, which the 2D map draws)
  vec4 c = texture2D(uMap, vUv, -0.6);
  if (c.a < 0.02) discard;
  gl_FragColor = vec4(c.rgb * uTint, c.a);
}`;
const quad = new THREE.BufferGeometry();
quad.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
quad.setIndex([0, 1, 2, 0, 2, 3]);
// (how far in front of where they stand a person is drawn, in the depth's units: tiles along the camera's way)
const BIAS = 0.7 / 400;
/** @param {number} bias */
function personMesh(bias) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uBias: { value: bias },
      uLower: { value: 0 }, // (a person of the first floor's part seen from the second)
      uOther: { value: new THREE.Vector4(0, 0, 0, 0) }, // (… of the other floor, both floors at once: OTHER's)
      uFoot: { value: new THREE.Vector3() },
      uRect: { value: new THREE.Vector4() },
      uFlip: { value: 0 },
      uUp: { value: 0 },
      uMap: { value: null },
    },
    vertexShader: PERSON_VS,
    fragmentShader: PERSON_FS,
    side: THREE.DoubleSide,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: true,
  });
  const mesh = new THREE.Mesh(quad, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}

// ---------- quads made anew each frame ----------
/**
 * A mesh of quads filled each frame (fillQuads), its attributes { name: size } (position among them).
 * @param {string} vs @param {string} fs @param {Record<string, number>} attrs @param {any} uniforms @param {number} order
 */
function quadMesh(vs, fs, attrs, uniforms, order) {
  const mesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vs,
      fragmentShader: fs,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.userData = { cap: 0, attrs, arr: /** @type {Record<string, Float32Array>} */ ({}) };
  return mesh;
}
/**
 * n quads into the mesh, each put by put(k, arrays) at its 4 vertices (k * 4 ...).
 * @param {any} mesh @param {number} n @param {(k: number, a: Record<string, Float32Array>) => void} put
 */
function fillQuads(mesh, n, put) {
  const d = mesh.userData,
    g = mesh.geometry;
  if (n > d.cap) {
    d.cap = Math.ceil(n * 1.5) + 4;
    for (const [name, size] of Object.entries(d.attrs)) {
      d.arr[name] = new Float32Array(d.cap * 4 * size);
      g.setAttribute(name, new THREE.BufferAttribute(d.arr[name], size));
    }
    const idx = [];
    for (let k = 0; k < d.cap; k++) idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    g.setIndex(idx);
  }
  for (let k = 0; k < n; k++) put(k, d.arr);
  if (d.cap) for (const name in d.attrs) g.attributes[name].needsUpdate = true;
  g.setDrawRange(0, n * 6);
}

// ---------- what lies under a person: the shadow, the ring of the one followed ----------
// Each a quad on the screen round a point by the feet (aOff.xy: its corner from the feet, camera pixels; aOff.zw: the
// corner from the mark's middle), as paint.js draws them with the person: the shadow (paint.js's blot, aCol.w 0), the
// ring (focus.js's, 1: its fill and its line, aGeo.w wide). In depth on the person's own plane (what stands in front
// of them covers it, what is behind does not), and never under the floor there; lifted aUp on the screen only.
const MARK_VS = /* glsl */ `
attribute vec4 aOff;
attribute vec4 aCol;
attribute vec4 aGeo;
attribute float aUp;
varying vec4 vCol, vGeo;
varying vec2 vAt;
varying float vPlane, vFloor, vPush;
${PROJECT}
void main() {
  vec3 f = camOf(place(position));
  vPush = pushD();
  vCol = aCol;
  vGeo = aGeo;
  vAt = aOff.zw;
  vPlane = f.z - DK * aOff.y / ZPX;
  vFloor = f.z + aOff.y * 2.0 / PX;
  gl_Position = clipOf(vec2(f.x + aOff.x, f.y + aOff.y - aUp), vPlane);
}`;
const MARK_FS = /* glsl */ `
uniform vec3 uTint;
uniform float uBias;
varying vec4 vCol, vGeo;
varying vec2 vAt;
varying float vPlane, vFloor, vPush;
${CLIP}
void main() {
  if (outside()) discard;
  gl_FragDepth = 0.5 * (-(max(vPlane, vFloor + 0.05) + vPush) / 400.0 - uBias) + 0.5;
  vec4 o;
  if (vCol.w < 0.5) {
    // (paint.js's blot: full at its middle, .55 at six tenths out, none at its edge)
    float r = length(vAt / vGeo.yz);
    o = vec4(vCol.rgb, vGeo.x * (r < 0.6 ? mix(1.0, 0.55, r / 0.6) : mix(0.55, 0.0, min(1.0, (r - 0.6) / 0.4))));
  } else {
    // (the ring: its ellipse filled faintly, its line over it; how far from the ellipse, in camera pixels)
    vec2 p = vAt, r2 = vGeo.yz * vGeo.yz;
    float f = dot(p * p, 1.0 / r2) - 1.0, g = 2.0 * length(p / r2), d = f / max(g, 1e-5),
      aa = max(fwidth(d), 1e-4) * 0.6;
    float fill = 0.22 * (1.0 - smoothstep(-aa, aa, d)),
      line = 0.95 * (1.0 - smoothstep(vGeo.w * 0.5 - aa, vGeo.w * 0.5 + aa, abs(d)));
    vec3 edge = mix(vCol.rgb, vec3(1.0), 0.25);
    float a = line + fill * (1.0 - line);
    o = vec4((edge * line + vCol.rgb * fill * (1.0 - line)) / max(a, 1e-5), a);
  }
  if (o.a < 0.003) discard;
  gl_FragColor = vec4(o.rgb * uTint, o.a);
}`;
const MARK_ATTRS = { position: 3, aOff: 4, aCol: 4, aGeo: 4, aUp: 1 };
// (one mesh for the floor shown, one for the first floor's part seen from the second, one for the other floor whole;
// a hair behind the person)
const marks = [0, 1, 2].map(k =>
  quadMesh(
    MARK_VS,
    MARK_FS,
    MARK_ATTRS,
    {
      ...U,
      uBias: { value: BIAS - 0.02 / 400 },
      uLower: { value: k === 1 ? 1 : 0 },
      ...(k === 2 ? { uOther: OTHER.uOther } : {}),
    },
    4.5,
  ),
);
const BLOT = [30 / 255, 40 / 255, 70 / 255];
const hueOf = rb => C.rgbOf(rb.worker || !rb.color ? "#94a3b8" : rb.color);
/**
 * @typedef {{ at: number[], cx: number, cy: number, rx: number, ry: number, col: number[], kind: number, a: number,
 *   lw: number, up: number }} Mark
 */
/** @param {any} mesh @param {Mark[]} list */
function fillMarks(mesh, list) {
  fillQuads(mesh, list.length, (k, a) => {
    const m = list[k],
      ex = m.rx + m.lw + 1,
      ey = m.ry + m.lw + 1;
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].forEach(([sx, sy], n) => {
      const o = k * 4 + n;
      a.position.set(m.at, o * 3);
      a.aOff.set([m.cx + sx * ex, m.cy + sy * ey, sx * ex, sy * ey], o * 4);
      a.aCol.set([m.col[0], m.col[1], m.col[2], m.kind], o * 4);
      a.aGeo.set([m.a, m.rx, m.ry, m.lw], o * 4);
      a.aUp[o] = m.up;
    });
  });
}

// The screens of the laptops lit for the people sitting at them (life.js's screenGlow): a pale blue over the screen's
// face while it looks at the camera, breathing, now and then brighter for a moment (the picture on it changing). One
// mesh for the floor shown, one for the first floor's part seen from the second; made anew each frame. (aA: how lit,
// and how far its person is lifted now.)
const GLOW_VS = /* glsl */ `
attribute vec2 aA;
varying float vA;
${PROJECT}
void main() {
  vA = aA.x;
  vec3 c = camOf(place(position));
  gl_Position = clipOf(vec2(c.x, c.y - aA.y), c.z);
}`;
const GLOW_FS = /* glsl */ `
uniform vec3 uTint;
varying float vA;
void main() {
  gl_FragColor = vec4(vec3(170.0, 210.0, 255.0) / 255.0 * uTint, vA);
}`;
const SCREEN = "#3e5c84"; // (laptop.js's screen)
const glows = [0, 1, 2].map(k =>
  quadMesh(
    GLOW_VS,
    GLOW_FS,
    { position: 3, aA: 2 },
    { ...U, uLower: { value: k === 1 ? 1 : 0 }, ...(k === 2 ? { uOther: OTHER.uOther } : {}) },
    4,
  ),
);
/**
 * A lit screen's quad and how lit, or null (its back to the camera, or no screen of its own).
 * @param {any} l the laptop @param {number} t seconds
 */
function glowOf(l, t) {
  if (l.screen === undefined) l.screen = (l.parts || []).find(q => q.role === "front" && q.c === SCREEN) || null;
  const p = l.screen;
  if (!p || !p.facing) return null;
  const [x0, y0, x1, y1, z0, z1] = p.b,
    n = p.facing;
  if (n[0] * P.VC - n[1] * P.VS + (n[0] * P.VS + n[1] * P.VC) <= 0) return null;
  // (a hair off the face, towards the camera)
  const e = 0.004;
  const pts = n[1]
    ? [x0, x1, x1, x0].map((x, k) => [x, (n[1] > 0 ? y1 : y0) + n[1] * e, k < 2 ? z0 : z1])
    : [y0, y1, y1, y0].map((y, k) => [(n[0] > 0 ? x1 : x0) + n[0] * e, y, k < 2 ? z0 : z1]);
  const ph = (l.at[0] * 7.1 + l.at[1] * 3.7) % 6.28;
  let a = 0.4 + 0.12 * Math.sin(t * 1.7 + ph);
  if (Math.sin(t * 0.9 + ph * 3) > 0.985) a += 0.25;
  return { pts, a, up: 0 };
}
/** @param {any} mesh @param {{ pts: number[][], a: number, up: number }[]} list */
function fillGlow(mesh, list) {
  fillQuads(mesh, list.length, (k, a) =>
    list[k].pts.forEach((q, m) => {
      a.position.set(q, (k * 4 + m) * 3);
      a.aA.set([list[k].a, list[k].up], (k * 4 + m) * 2);
    }),
  );
}

// (u + v) + the depth of height, of a point of the floor shown, (low) of the first floor's part placed under it or
// (aside) of the other floor whole, as scene.js's camOf has it, pushed as its pushD: the people drawn from the farthest
function depthOf(i, j, z, low, aside = false) {
  let push = low ? -LOW_D : 0;
  if (aside) {
    const o = OTHER.uOther.value;
    i += o.x;
    j += o.y;
    z += o.z;
    push = Math.sign(o.z) * LOW_D;
  } else if (low) {
    const f = U.uFitFrom.value,
      to = U.uFitTo.value,
      a = i <= f.y,
      x0 = a ? f.x : f.y,
      x1 = a ? f.y : f.z,
      y0 = a ? to.x : to.y,
      y1 = a ? to.y : to.z,
      u = U.uUnder.value;
    i = y0 + ((i - x0) * (y1 - y0)) / (x1 - x0) + u.x;
    j += u.y;
    z += u.z;
  }
  const dx = i - P.CX,
    dy = j - P.CY;
  return dx * P.VC - dy * P.VS + (dx * P.VS + dy * P.VC) + 1.25 * z + push;
}

const meshes = new Map(); // person -> { body, halo }
let added = null; // the scene the people are in

/**
 * The people of the floor shown for this frame, and with the second floor shown those of the first floor's part
 * seen a storey down (`part`: is a point of the first floor in it), or, both floors at once, those of the other floor
 * (`other`); those on the flight between the floors where building.js shows them. waving: a lesson's wave going
 * (lessonwave.js waveTick); coming: the first moments (intro.js introTick).
 * @param {any} scene the three.js scene @param {number} t seconds
 * @param {((i: number, j: number) => boolean) | null} part @param {boolean} waving @param {boolean} [coming]
 * @param {any} [other]
 */
export function drawPeople(scene, t, part, waving, coming = false, other = null) {
  if (added !== scene) {
    scene.add(...marks, ...glows);
    added = scene;
  }
  const w = app.world,
    q = quarterOf(app.cam.a),
    seen = new Set(),
    drawn = [], // [mesh, depth]
    mk = /** @type {Mark[][]} */ ([[], [], []]), // (the shadows and the ring: of the floor shown, of the part, of the other)
    lit = [[], [], []], // (the lit screens: of the floor shown, of the part seen a storey down, of the other floor)
    acts = [], // (who may be in a scene of theirs: gl/scenes.js)
    who = F.focusedPerson();
  const one = part && app.worlds.get(1);
  // [person, their floor, seen a storey down, on the flight (null: no; else seen from above its half), of the other
  // floor whole]
  /** @type {[any, any, boolean, any, boolean][]} */
  const all = w.robots.map(rb => [rb, w, false, null, false]);
  if (one) for (const rb of one.robots) all.push([rb, one, true, null, false]);
  if (other) for (const rb of other.robots) all.push([rb, other, false, null, true]);
  // (on the flight, as building.js: from the first floor all of it; from the second its upper half, the lower half
  // with the first floor's part; the floors apart, all of it the first floor's)
  for (const f of app.flyers)
    if (other) all.push([f.rb, w.n === 1 ? w : other, false, { f, upper: false }, w.n !== 1]);
    else if (w.n === 2) {
      if (f.s > app.FLIGHT_UPPER) all.push([f.rb, w, false, { f, upper: true }, false]);
      else if (one) all.push([f.rb, one, true, { f, upper: false }, false]);
    } else if (f.s <= 1) all.push([f.rb, w, false, { f, upper: false }, false]);
  const o = OTHER.uOther.value,
    // (where a person of the other floor is on the shown floor's map)
    atOf = (rb, aside) => (aside ? px(rb.i + o.x, rb.j + o.y, rb.z + o.z) : px(rb.i, rb.j, rb.z));
  for (const [rb, wr, lower, fly, aside] of all) {
    if (fly) {
      app.flightPoint(fly.f, fly.upper);
      rb.at = atOf(rb, aside);
      rb.scoot = null;
      rb.hit = null;
    } else {
      if (rb.out || (lower && !part(rb.i, rb.j))) {
        if (!lower) rb.hit = null;
        continue;
      }
      rb.z = wr.heightAt(rb.i, rb.j);
      rb.at = atOf(rb, aside);
      rb.scoot = rb.moving ? scootOn(wr.L, rb.i, rb.j) : null;
    }
    // (the first moments: each grows from where they stand, at their moment; seen a storey down too, in the first
    // floor's part's own space, unless the floor shown is one built over it on a change of floors)
    const pv =
      !coming || aside ? 1 : !lower ? In.personNow(rb) : In.lowerToo() ? In.asLower(() => In.personNow(rb)) : 1;
    const pose = pv > 0 ? poseOf(rb, t, q) : null;
    if (!pose) {
      rb.hit = null;
      continue;
    }
    let m = meshes.get(rb);
    if (!m) {
      m = { body: personMesh(BIAS), halo: null };
      meshes.set(rb, m);
    }
    const body = m.body;
    if (body.parent !== scene) scene.add(body);
    body.visible = true;
    seen.add(rb);
    const { pic, meta, h, lift, flip, seated, av } = pose,
      sc = h / meta.h,
      left = -meta.anchor[0] * sc * pv,
      right = (meta.w - meta.anchor[0]) * sc * pv,
      top = (-meta.anchor[1] * sc - lift) * pv,
      bottom = ((meta.h - meta.anchor[1]) * sc - lift) * pv;
    // lifted for a moment: hopping, or in the wave of a lesson beginning (not seen a storey down), as building.js
    // (not in the first moments)
    const hop = coming ? 0 : hopLift(rb),
      up = (waving && !lower && !aside && !coming ? waveLift(rb.i, rb.j) : 0) + hop;
    const u = body.material.uniforms;
    u.uFoot.value.set(rb.i, rb.j, rb.z);
    if (flip) u.uRect.value.set(-right, top, -left, bottom);
    else u.uRect.value.set(left, top, right, bottom);
    u.uFlip.value = flip ? 1 : 0;
    u.uMap.value = textureOf(pic);
    u.uLower.value = lower ? 1 : 0;
    if (aside) u.uOther.value.copy(o);
    else u.uOther.value.set(0, 0, 0, 0);
    u.uUp.value = up;
    const d = depthOf(rb.i, rb.j, rb.z, lower, aside);
    drawn.push([body, d]);
    // the avatar's halo over the head, floating slowly up and down (each one in its own time), as paint.js
    const hm = av && meta.halo && PIECES[`${av}-halo`],
      him = hm && Pics.img[`${av}-halo`];
    if (him) {
      if (!m.halo) m.halo = personMesh(BIAS + 0.01 / 400);
      const halo = m.halo;
      if (halo.parent !== scene) scene.add(halo);
      halo.visible = true;
      const bob = Math.sin(t * 2.2 + (rb.no || 0)) * 2.4,
        hx = (meta.halo[0] - meta.anchor[0]) * sc - hm.anchor[0] * sc,
        hy = -lift - (meta.anchor[1] - meta.halo[1] + bob) * sc - hm.anchor[1] * sc,
        hu = halo.material.uniforms;
      hu.uFoot.value.copy(u.uFoot.value);
      hu.uRect.value.set(hx * pv, hy * pv, (hx + hm.w * sc) * pv, (hy + hm.h * sc) * pv);
      hu.uFlip.value = 0;
      hu.uMap.value = textureOf(him);
      hu.uLower.value = u.uLower.value;
      hu.uOther.value.copy(u.uOther.value);
      hu.uUp.value = up;
      drawn.push([halo, d + 1e-3]);
    } else if (m.halo) m.halo.visible = false;
    const [x, y] = rb.at;
    rb.hit = lower || fly || aside ? null : { x, y: y - h / 2, r: h / 2 };
    const at = [rb.i, rb.j, rb.z],
      to = mk[aside ? 2 : lower ? 1 : 0];
    // (the person followed: a ring on the floor under them, staying there when they hop; not sitting: focus.js)
    if (who === rb && !lower && !aside && !(rb.sitAt && !rb.moving))
      to.push({
        at,
        cx: 0,
        cy: 0,
        rx: 17 * pv,
        ry: 8.5 * pv,
        col: hueOf(rb).map(v => v / 255),
        kind: 1,
        a: 1,
        lw: Math.max(1.5 / app.cam.z, 2.2) * pv,
        up: up - hop,
      });
    // (a person sitting: the shadow under them on the seat, not on the floor below, paint.js)
    const rx = (seated ? 0.3 : 0.38) * PX * pv;
    to.push({ at, cx: 0, cy: seated ? -lift * pv : 0, rx, ry: rx / 2, col: BLOT, kind: 0, a: 0.2, lw: 0, up });
    if (pv < 1) continue; // (growing: not yet at their laptop, nor in a scene of theirs)
    if (seated && rb.lap) {
      const glow = glowOf(rb.lap, t);
      if (glow) {
        glow.up = up;
        lit[aside ? 2 : lower ? 1 : 0].push(glow);
      }
    }
    if (!lower && !fly) acts.push({ rb, x, y, up, d });
  }
  marks.forEach((m, k) => fillMarks(m, mk[k]));
  glows.forEach((g, k) => fillGlow(g, lit[k]));
  // (from the farthest to the nearest: their soft edges over those behind them)
  drawn.sort((a, b) => a[1] - b[1]);
  drawn.forEach(([mesh], k) => (mesh.renderOrder = 5 + k * 1e-6));
  for (const [rb, m] of meshes)
    if (!seen.has(rb)) {
      m.body.visible = false;
      if (m.halo) m.halo.visible = false;
    }
  Sc.drawScenes(scene, acts, t);
}
