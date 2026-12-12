// The WebGL trial (?gl, gl.js): the people, v1's pictures as paint.js chooses them (the pose by what the person does,
// which way they look after the camera's turn), each a picture standing upright on the floor where the person stands,
// facing the screen: the depth buffer then hides what is behind a desk or a wall as it is in the room, with no order
// worked out. A soft shadow under each, the screen of the laptop they sit at lit before them. The halo and the small
// scenes are not in the trial.
// (the map's modules are asked for at the address app.js has them at, with the deploy's stamp on it, read from this
// module's own address: tools/stamp.mjs stamps the imports of v2/ and not of gl/, and a module asked for at another
// address is another module, with a state of its own)
const V = new URL(import.meta.url).search;
const [THREE, { app }, { PIECES }, Pics, { scootOn }, P, { U, PROJECT }] = await Promise.all([
  import(`./three.min.js${V}`),
  import(`../state.js${V}`),
  import(`../../house-pieces.js${V}`),
  import(`../pictures.js${V}`),
  import(`../paint.js${V}`),
  import(`../projection.js${V}`),
  import(`./scene.js${V}`),
]);
const { ROBOT_H, px } = P,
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
 * @returns {{ pic: any, meta: any, h: number, lift: number, flip: boolean, seated: boolean } | null}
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
  return pic ? { pic, meta, h, lift, flip, seated } : null;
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
    tex.needsUpdate = true;
    textures.set(pic, tex);
  }
  return tex;
}

// A person: a picture upright on the floor (uFoot, the feet), its rectangle uRect in the camera's pixels at zoom 1
// round the feet (left, top, right, bottom; the top up the screen), a little in front of where they stand (uBias), so
// the chair they sit on is under them and not over them.
const PERSON_VS = /* glsl */ `
uniform vec3 uFoot;
uniform vec4 uRect;
uniform float uFlip;
varying vec2 vUv;
${PROJECT}
void main() {
  vec2 c = position.xy;
  float ox = mix(uRect.x, uRect.z, c.x), oy = mix(uRect.y, uRect.w, c.y);
  float a = 1.0 / (2.0 * PX);
  vec3 p = place(uFoot) + vec3(ox * a * (uVC - uVS), -ox * a * (uVS + uVC), -oy / ZPX);
  vUv = vec2(uFlip > 0.5 ? 1.0 - c.x : c.x, 1.0 - c.y);
  gl_Position = project(p);
}`;
const PERSON_FS = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTint;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uMap, vUv);
  if (c.a < 0.02) discard;
  gl_FragColor = vec4(c.rgb * uTint, c.a);
}`;
const quad = new THREE.BufferGeometry();
quad.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
quad.setIndex([0, 1, 2, 0, 2, 3]);
// (how far in front of where they stand a person is drawn, in the depth's units: tiles along the camera's way)
const BIAS = 0.7 / 400;
function personMesh() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uBias: { value: BIAS },
      uLower: { value: 0 }, // (a person of the first floor's part seen from the second)
      uFoot: { value: new THREE.Vector3() },
      uRect: { value: new THREE.Vector4() },
      uFlip: { value: 0 },
      uMap: { value: null },
    },
    vertexShader: PERSON_VS,
    fragmentShader: PERSON_FS,
    side: THREE.DoubleSide,
    alphaToCoverage: true,
  });
  const mesh = new THREE.Mesh(quad, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}

// the shadows under the people: one quad each on the floor, all of them one mesh made anew each frame
const SHADOW_VS = /* glsl */ `
attribute vec2 aUv;
varying vec2 vUv;
${PROJECT}
void main() {
  vUv = aUv;
  gl_Position = project(place(position));
}`;
const SHADOW_FS = /* glsl */ `
varying vec2 vUv;
void main() {
  float r = length(vUv);
  gl_FragColor = vec4(0.0, 0.0, 0.0, 0.22 * (1.0 - smoothstep(0.35, 1.0, r)));
}`;
const shadowGeo = new THREE.BufferGeometry();
const shadowMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: SHADOW_VS,
  fragmentShader: SHADOW_FS,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
});
const shadows = new THREE.Mesh(shadowGeo, shadowMat);
shadows.frustumCulled = false;
shadows.renderOrder = 3;
let shadowCap = 0,
  shadowPos = new Float32Array(0),
  shadowUv = new Float32Array(0);

// The screens of the laptops lit for the people sitting at them (life.js's screenGlow): a pale blue over the screen's
// face while it looks at the camera, breathing, now and then brighter for a moment (the picture on it changing). One
// mesh for the floor shown, one for the first floor's part seen from the second; made anew each frame.
const GLOW_VS = /* glsl */ `
attribute float aA;
varying float vA;
${PROJECT}
void main() {
  vA = aA;
  gl_Position = project(place(position));
}`;
const GLOW_FS = /* glsl */ `
uniform vec3 uTint;
varying float vA;
void main() {
  gl_FragColor = vec4(vec3(170.0, 210.0, 255.0) / 255.0 * uTint, vA);
}`;
const SCREEN = "#3e5c84"; // (laptop.js's screen)
function glowMesh(lower) {
  const mesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      uniforms: { ...U, uLower: { value: lower ? 1 : 0 } },
      vertexShader: GLOW_VS,
      fragmentShader: GLOW_FS,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.userData = { cap: 0, pos: new Float32Array(0), a: new Float32Array(0) };
  return mesh;
}
const glows = [glowMesh(false), glowMesh(true)];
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
  return { pts, a };
}
/** @param {any} mesh @param {{ pts: number[][], a: number }[]} list */
function fillGlow(mesh, list) {
  const d = mesh.userData,
    g = mesh.geometry;
  if (list.length > d.cap) {
    d.cap = Math.ceil(list.length * 1.5) + 4;
    d.pos = new Float32Array(d.cap * 12);
    d.a = new Float32Array(d.cap * 4);
    const idx = [];
    for (let k = 0; k < d.cap; k++) idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    g.setAttribute("position", new THREE.BufferAttribute(d.pos, 3));
    g.setAttribute("aA", new THREE.BufferAttribute(d.a, 1));
    g.setIndex(idx);
  }
  list.forEach(({ pts, a }, k) =>
    pts.forEach((q, m) => {
      d.pos.set(q, (k * 4 + m) * 3);
      d.a[k * 4 + m] = a;
    }),
  );
  if (d.cap) {
    g.attributes.position.needsUpdate = true;
    g.attributes.aA.needsUpdate = true;
  }
  g.setDrawRange(0, list.length * 6);
}

const meshes = new Map(); // person -> mesh
let added = null; // the scene the people are in

/**
 * The people of the floor shown for this frame, and with the second floor shown those of the first floor's part
 * seen a storey down (`part`: is a point of the first floor in it).
 * @param {any} scene the three.js scene @param {number} t seconds
 * @param {((i: number, j: number) => boolean) | null} part
 */
export function drawPeople(scene, t, part) {
  if (added !== scene) {
    scene.add(shadows, ...glows);
    added = scene;
  }
  const w = app.world,
    q = quarterOf(app.cam.a),
    seen = new Set(),
    feet = [],
    lit = [[], []]; // (the lit screens: of the floor shown, of the part seen a storey down)
  const one = part && app.worlds.get(1),
    all = one ? [...w.robots.map(rb => [rb, w]), ...one.robots.map(rb => [rb, one])] : w.robots.map(rb => [rb, w]);
  for (const [rb, wr] of all) {
    const lower = wr !== w;
    if (rb.out || (lower && !part(rb.i, rb.j))) {
      if (!lower) rb.hit = null;
      continue;
    }
    rb.z = wr.heightAt(rb.i, rb.j);
    rb.at = px(rb.i, rb.j, rb.z);
    rb.scoot = rb.moving ? scootOn(wr.L, rb.i, rb.j) : null;
    const pose = poseOf(rb, t, q);
    if (!pose) {
      rb.hit = null;
      continue;
    }
    let mesh = meshes.get(rb);
    if (!mesh) {
      mesh = personMesh();
      meshes.set(rb, mesh);
    }
    if (mesh.parent !== scene) scene.add(mesh);
    mesh.visible = true;
    seen.add(rb);
    const { pic, meta, h, lift, flip, seated } = pose,
      sc = h / meta.h,
      left = -meta.anchor[0] * sc,
      right = (meta.w - meta.anchor[0]) * sc,
      top = -meta.anchor[1] * sc - lift,
      bottom = (meta.h - meta.anchor[1]) * sc - lift;
    const u = mesh.material.uniforms;
    u.uFoot.value.set(rb.i, rb.j, rb.z);
    if (flip) u.uRect.value.set(-right, top, -left, bottom);
    else u.uRect.value.set(left, top, right, bottom);
    u.uFlip.value = flip ? 1 : 0;
    u.uMap.value = textureOf(pic);
    u.uLower.value = lower ? 1 : 0;
    const [x, y] = rb.at;
    rb.hit = lower ? null : { x, y: y - h / 2, r: h / 2 };
    if (!lower) feet.push([rb.i, rb.j, rb.z + (seated ? 0.72 : 0.02), seated ? 0.32 : 0.4]);
    if (seated && rb.lap) {
      const glow = glowOf(rb.lap, t);
      if (glow) lit[lower ? 1 : 0].push(glow);
    }
  }
  fillGlow(glows[0], lit[0]);
  fillGlow(glows[1], lit[1]);
  for (const [rb, mesh] of meshes) if (!seen.has(rb)) mesh.visible = false;
  // the shadows
  if (feet.length > shadowCap) {
    shadowCap = Math.ceil(feet.length * 1.5);
    shadowPos = new Float32Array(shadowCap * 12);
    shadowUv = new Float32Array(shadowCap * 8);
    const idx = [];
    for (let k = 0; k < shadowCap; k++) idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
    shadowGeo.setAttribute("position", new THREE.BufferAttribute(shadowPos, 3));
    shadowGeo.setAttribute("aUv", new THREE.BufferAttribute(shadowUv, 2));
    shadowGeo.setIndex(idx);
  }
  feet.forEach(([i, j, z, r], k) => {
    const pts = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    pts.forEach(([a, b], m) => {
      // (a hair over the floor, which is in the depth buffer: gl/scene.js)
      shadowPos.set([i + a * r, j + b * r, z + 0.02], (k * 4 + m) * 3);
      shadowUv.set([a, b], (k * 4 + m) * 2);
    });
  });
  if (shadowCap) {
    shadowGeo.attributes.position.needsUpdate = true;
    shadowGeo.attributes.aUv.needsUpdate = true;
    shadowGeo.setDrawRange(0, feet.length * 6);
  }
}
