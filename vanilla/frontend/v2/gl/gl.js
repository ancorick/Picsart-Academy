// The map drawn by WebGL (three.js), as it is shown to all: app.js asks for this module unless ?old is in the address
// (the lines of app.js marked "GL"); with ?old nothing of it is loaded or run, the map is its former version, the 2D
// canvas's. Where WebGL does not work here (none given, lost and not given back, a shader the card cannot make) this
// module loads the page anew with ?old (toOld). To take it away: this folder and those lines.
//
// The floor, its walls and furniture and its people are drawn by the graphics card from the same data (floor.js,
// crowd.js) and with the same projection as the 2D map (projection.js: a point of the floor to a point of the screen),
// so the camera, the rooms' plates, the panels, the search, the clicks and the small map work as they are. The plates
// and the names are drawn on the 2D canvas (#map), now clear, over the card's (#map-gl) under it.
// The person followed and the room looked at (focus.js), the lesson's wave (lessonwave.js) and the first moments
// (intro.js: the floor, the walls, the things, the stairs step by step, the people, the plates growing into their
// places) as the 2D map has them, and so a floor built on a change of floors (floorbuild.js; or the frames faded,
// floorfade.js), the frame left kept whole (frame), and both floors at once (both.js: the other floor whole, a storey
// and the gap between them under or over the one shown, scene.js's OTHER; its people, its things, its ground).
// (the map's modules are asked for at the address app.js has them at, with the deploy's stamp on it, read from this
// module's own address: tools/stamp.mjs stamps the imports of v2/ and not of gl/, and a module asked for at another
// address is another module, with a state of its own)
const V = new URL(import.meta.url).search;
// (Safari before 27, WebKit's bug 242740: a module that waits for others of its own, as these do, asked for by two at once
// is given to the second before it is made, and this map does not come. So those asked for by several, scene.js,
// scenes.js and intro.js, are made first, one after another; the files of all are fetched at once meanwhile)
for (const f of ["three.min", "scene", "scenes", "intro", "people", "ground", "drawn", "nogl"]) {
  const link = document.createElement("link");
  link.rel = "modulepreload";
  link.href = new URL(`./${f}.js${V}`, import.meta.url).href;
  document.head.append(link);
}
await import(`./scene.js${V}`);
await Promise.all([import(`./scenes.js${V}`), import(`./intro.js${V}`)]);
const [
  THREE,
  { app },
  P,
  Pics,
  B,
  { drawNames },
  S,
  { drawPeople },
  G,
  { drawDrawn },
  { waveTick, waveLift },
  { drawFocus },
  { introTick },
  In,
  Both,
  { NO_GL },
] = await Promise.all([
  import(`./three.min.js${V}`),
  import(`../state.js${V}`),
  import(`../projection.js${V}`),
  import(`../pictures.js${V}`),
  import(`../building.js${V}`),
  import(`../names.js${V}`),
  import(`./scene.js${V}`),
  import(`./people.js${V}`),
  import(`./ground.js${V}`),
  import(`./drawn.js${V}`),
  import(`../lessonwave.js${V}`),
  import(`../focus.js${V}`),
  import(`../intro.js${V}`),
  import(`./intro.js${V}`),
  import(`../both.js${V}`),
  import(`./nogl.js${V}`),
]);
const { px } = P,
  { quarterOf, UNDER, FLIGHT } = Pics,
  { U, OTHER, buildFloorMeshes, lowerOf, otherOf, rgbaOf, lapsOf, hopsOf, popsOf, clampsOf } = S;

// (the light version, ?lq or chosen by itself, features.js: the trial draws it as the 2D map has it, by what reads LQ
// there, app.js (not turned) and the map's own modules it draws with (the moving extras off, FEATURES))
let failed = false, // (WebGL does not work here: the page is being loaded anew with ?old, toOld)
  renderer = null,
  camera = null,
  scene = null,
  glcv = null,
  shown = null,
  under = null, // the first floor's part, a storey down under the second floor shown
  aside = null; // the other floor whole, both floors at once (both.js)
const floors = new Map(); // a floor (floor.js) -> its meshes
const meshesOf = w => {
  let f = floors.get(w);
  if (!f) {
    const t0 = performance.now();
    f = buildFloorMeshes(w);
    floors.set(w, f);
    console.info(`[gl] floor ${w.n}: ${f.vertices} vertices, made in ${(performance.now() - t0).toFixed(0)} ms`);
  }
  return f;
};
// a point of the first floor (tiles) in its part seen from the second, with some room round it for a thing's middle and
// none for a person, as building.js chooses them
let inPart = null,
  inPartExactly = null;

const LOST_WAIT = 5000; // ms: how long WebGL, lost, is waited for
/**
 * WebGL does not work here: the page loaded anew as the map's former version (?old: app.js), and a word left for it
 * to say so (gl/nogl.js). Once: the frames stop meanwhile (failed).
 * @param {string} why @param {any} [e]
 */
function toOld(why, e) {
  if (failed) return;
  failed = true;
  console.error("[gl]", why, e ?? "");
  try {
    sessionStorage.setItem(NO_GL, "1");
  } catch {
    /* said in the console only */
  }
  // (the address's own words kept as they are written, ?gl of the old links left out)
  const url = new URL(location.href),
    kept = url.search
      .slice(1)
      .split("&")
      .filter(w => w && !["gl", "old"].includes(decodeURIComponent(w.split("=")[0])));
  url.search = [...kept, "old"].join("&");
  location.replace(url.href);
}
function setup() {
  glcv = document.createElement("canvas");
  glcv.id = "map-gl";
  glcv.setAttribute("aria-hidden", "true");
  Object.assign(glcv.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    display: "block",
    pointerEvents: "none",
  });
  app.cv.before(glcv);
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glcv,
      antialias: true,
      alpha: true,
      // (the second floor's floor marks where it lies: the first floor's part is seen only elsewhere, scene.js)
      stencil: true,
      powerPreference: "high-performance",
    });
  } catch (e) {
    toOld("no WebGL:", e);
    return false;
  }
  // (a program the card cannot make: three.js says so here, the frames would come without it)
  renderer.debug.onShaderError = (
    /** @type {WebGL2RenderingContext} */ gl,
    /** @type {WebGLProgram} */ program,
    /** @type {WebGLShader} */ vs,
    /** @type {WebGLShader} */ fs,
  ) =>
    toOld("a shader could not be made here:", [
      gl.getProgramInfoLog(program),
      gl.getShaderInfoLog(vs),
      gl.getShaderInfoLog(fs),
    ]);
  // (WebGL lost: the browser may give it back, three.js then makes all anew; not given back in LOST_WAIT, ?old)
  // (a phone takes it from a page put away and gives it back once the page is seen again: the wait is counted from then)
  /** @type {ReturnType<typeof setTimeout> | undefined} */ let lost;
  const wait = () => {
    clearTimeout(lost);
    lost = setTimeout(() => (document.hidden ? wait() : toOld("WebGL lost and not given back")), LOST_WAIT);
  };
  glcv.addEventListener("webglcontextlost", wait);
  glcv.addEventListener("webglcontextrestored", () => {
    clearTimeout(lost);
    lost = undefined;
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && lost !== undefined) wait();
  });
  renderer.setPixelRatio(1);
  // (clear: the sky and the floor are on ground.js's canvas under this one)
  renderer.setClearColor(0x000000, 0);
  G.setupGround(glcv);
  camera = new THREE.Camera();
  scene = new THREE.Scene();
  U.uWallH.value = app.WALL_H;
  U.uBackH.value = app.BACK_H;
  U.uFoldTo.value = 1.2 * app.M;
  // (the first floor's part seen from the second, placed as building.js places it: STRETCH, UNDER, a storey down)
  const M = app.M,
    [x0, y0, x1, y1] = B.LOWER_PART[0].map(v => v * M),
    tol = 0.15 * M;
  U.uFitFrom.value.set(5.1 * M, 16.475 * M, 24.99 * M);
  U.uFitTo.value.set(5.1 * M, (FLIGHT.x0 - UNDER[0]) * M, (24.9 - UNDER[0]) * M);
  U.uUnder.value.set(UNDER[0] * M, UNDER[1] * M, -app.BACK_H);
  U.uPart.value.set(x0, y0, x1, y1);
  // (the column over it on the screen: the part placed as the shader places it)
  U.uColumn.value.set(
    U.uFitTo.value.x + U.uUnder.value.x,
    y0 + U.uUnder.value.y,
    U.uFitTo.value.z + U.uUnder.value.x,
    y1 + U.uUnder.value.y,
  );
  inPart = (i, j) => i > x0 - tol && i < x1 + tol && j > y0 - tol && j < y1 + tol;
  inPartExactly = (i, j) => i > x0 && i < x1 && j > y0 && j < y1;
  globalThis.__gl = { renderer, scene, camera, floors };
  return true;
}

// A laptop is open in front of a person sitting at it and gone from the empty places, as building.js's laptopsInUse
// has it (looked at a few times a second): the laptops' `on`, and each person's `lap`, the one they sit at.
function laptopsInUse(world, now) {
  if (now - world.lapsAt < 110) return;
  world.lapsAt = now;
  for (const list of world.laptops.values()) for (const l of list) l.on = false;
  for (const rb of world.robots) {
    rb.lap = null;
    if (rb.moving || rb.out || !rb.sitAt) continue;
    const ci = Math.floor(rb.i),
      cj = Math.floor(rb.j);
    for (let a = ci - 1; a <= ci + 1; a++)
      for (let b = cj - 1; b <= cj + 1; b++)
        for (const l of world.laptops.get(`${a}|${b}`) || []) {
          const dx = rb.i - l.at[0],
            dy = rb.j - l.at[1],
            ux = l.user[0] - l.at[0],
            uy = l.user[1] - l.at[1];
          if (dx * dx + dy * dy < 0.95 * 0.95 && dx * ux + dy * uy > 0.1) {
            l.on = true;
            rb.lap = l;
          }
        }
  }
}

/** A frame, in place of building.js's draw. @param {number} t seconds */
export function draw(t) {
  if (failed || (!renderer && !setup())) return;
  app.frameNo++;
  app.budget = 12; // (pictures.js: a few recoloured pictures a frame)
  Both.bothTick(); // (both floors at once: a little further apart, or closer)
  // the first moments, or a floor built (intro.js): each thing growing into its place (the plates and the snow read
  // its clock too)
  const coming = introTick();
  app.setTurn(app.cam.a);
  const W = app.W,
    H = app.H,
    dpr = app.dpr,
    w = Math.round(W * dpr),
    h = Math.round(H * dpr);
  if (glcv.width !== w || glcv.height !== h) renderer.setSize(w, h, false);
  const f = meshesOf(app.world);
  if (shown !== f) {
    if (shown) scene.remove(shown.group);
    scene.add(f.group);
    shown = f;
  }
  // both floors at once (both.js): the other floor whole, a storey and the gap between them under or over the one
  // shown, as building.js's drawStorey puts it; else, the second floor shown, the first floor's part a storey down,
  // seen through the void
  const lift = app.worlds.get(1) && app.worlds.get(2) ? Both.bothLift() : null,
    other = lift !== null ? app.worlds.get(app.world.n === 2 ? 1 : 2) : null,
    one = !other && app.world.n === 2 && app.worlds.get(1),
    low = one ? lowerOf(meshesOf(one)) : null,
    far = other ? otherOf(meshesOf(other)) : null;
  if (under !== low) {
    if (under) scene.remove(under);
    if (low) scene.add(low);
    under = low;
  }
  if (aside !== far) {
    if (aside) scene.remove(aside);
    if (far) scene.add(far);
    aside = far;
  }
  if (other) {
    // (building.js shiftOf and drawStorey: a point of the other floor is where its point moved by UNDER (towards the
    // first floor, under the second) is on the shown floor's map, a storey and the gap lower (the first) or higher)
    const k = other.n === 1 ? 1 : -1,
      up = (B.STOREY + lift / P.ZPX) * -k;
    OTHER.uOther.value.set(UNDER[0] * app.M * k, UNDER[1] * app.M * k, up, 1);
  }
  // the laptops open where someone sits
  const ms = performance.now();
  laptopsInUse(app.world, ms);
  lapsOf(f, false);
  if (one) {
    laptopsInUse(one, ms);
    lapsOf(meshesOf(one), true);
  }
  if (other) {
    laptopsInUse(other, ms);
    lapsOf(meshesOf(other), 2);
  }
  // (what goes into walls, on the side of them the 2D map puts it for the turn now: scene.js's CLAMP_FS)
  clampsOf(f, false);
  if (one) clampsOf(meshesOf(one), true);
  if (other) clampsOf(meshesOf(other), 2);
  // a lesson begun on the floor shown: a wave along its room, its things and people hopping (lessonwave.js)
  const waving = waveTick();
  hopsOf(f, waving, waveLift);
  popsOf(f, coming ? In.popOf : null);
  // (the first floor's part under it comes piece by piece too in the first moments, in its own camera space: building.js)
  if (one) {
    if (coming && In.lowerToo()) In.asLower(() => popsOf(meshesOf(one), In.popOf, true));
    else popsOf(meshesOf(one), null, true);
  }
  // (projection.js's turn now: read off the module, as it changes)
  U.uVC.value = P.VC;
  U.uVS.value = P.VS;
  U.uCX.value = P.CX;
  U.uCY.value = P.CY;
  U.uCamX.value = app.cam.x;
  U.uCamY.value = app.cam.y;
  U.uZoom.value = app.cam.z;
  U.uW.value = W;
  U.uH.value = H;
  // the hour's light over all of it, as building.js lays it (a cool dusk at night)
  const tint = app.lightNow().tint,
    tv = tint ? rgbaOf(tint) : [255, 255, 255];
  U.uTint.value.set(tv[0] / 255, tv[1] / 255, tv[2] / 255);
  // (felt's grain laid from where the 2D map lays it: the corner of the camera's space, in device pixels)
  U.uGrainAt.value.set(dpr * (W / 2 - app.cam.x * app.cam.z), dpr * (H / 2 - app.cam.y * app.cam.z));
  U.uViewH.value = h;
  G.drawGround(coming, other);
  drawPeople(scene, t, one ? inPartExactly : null, waving, coming, other);
  drawDrawn(scene, t, one ? inPart : null, waving, coming, other);
  renderer.render(scene, camera);
  // the 2D layer over it: clear, with the rooms' plates and the names
  const ctx = app.ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, app.cv.width, app.cv.height);
  const z = app.cam.z;
  app.base = [dpr * z, dpr * (W / 2 - app.cam.x * z), dpr * (H / 2 - app.cam.y * z)];
  drawFocus(); // (a room or a person looked at closely: focus.js, as building.js draws it)
  // (both floors at once: a plate by each floor in place of the rooms', both.js)
  if (!Both.bothOn()) drawNames();
  Both.drawBothPlates();
}

// The frame as it is on the screen made one picture: the ground's canvas, the card's over it, the 2D layer over them.
// What floorfade.js and floorbuild.js keep of the floor left (and both.js of the frame before), and what floorfade.js
// lays over it while the floors change. `again`: asked between frames (a floor's button, a key), the card's picture is
// drawn anew first, as it was (its canvas is not kept once shown). `fades`: the frames to fade from it (floorfade.js),
// which then asks for each frame a while: made only then, else the 2D layer is given, which floorfade.js leaves alone.
let whole = null,
  wantedTill = 0;
/** @param {boolean} [again] @param {boolean} [fades] */
export function frame(again = false, fades = false) {
  if (failed || !renderer) return app.cv;
  const ms = performance.now();
  if (fades) wantedTill = ms + 1000;
  else if (!again && ms > wantedTill) return app.cv;
  const w = app.cv.width,
    h = app.cv.height;
  whole = whole || document.createElement("canvas");
  if (whole.width !== w || whole.height !== h) {
    whole.width = w;
    whole.height = h;
  }
  if (again) renderer.render(scene, camera);
  const g = whole.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  const ground = G.groundCanvas();
  if (ground && ground.width) g.drawImage(ground, 0, 0, w, h);
  g.drawImage(glcv, 0, 0, w, h);
  g.drawImage(app.cv, 0, 0);
  return whole;
}

// The footprints of a floor's things at a turn (shapes.js's fp), the shapes' only part focus.js reads (the outline
// round a room looked at); made when asked, kept per floor and turn
const prints = new Map(); // floor -> { a, list }
function printsOf(w) {
  const a = app.cam.a,
    k = prints.get(w);
  if (k && k.a === a) return k.list;
  const list = [];
  for (const s of w.solids) {
    try {
      const sh = app.solidShape(s);
      if (sh && sh.fp) list.push({ fp: sh.fp });
    } catch {
      // (a thing whose shape cannot be made at this turn: left out, as the 2D view leaves it)
    }
  }
  prints.set(w, { a, list });
  return list;
}
// (the view kept while the floor, its plan and the turn are the same, as view.js keeps its own: focus.js keeps what it
// works out of it by it)
let kept = { w: null, L: null, a: NaN, marks: -1, v: null };
/**
 * The view of the floor for the camera now, in place of view.js's currentView: what the modules beside app.js read
 * of it (its box on the screen, the rooms' plates, the things' footprints), and none of the 2D shapes.
 */
// The corners of a floor's rooms and walls, their convex hull's (kept per floor: view's box round them)
const hulls = new WeakMap();
/** @param {any} w @returns {number[][]} */
function cornersOf(w) {
  const kept = hulls.get(w);
  if (kept && kept.L === w.L && kept.solids === w.solids) return kept.hull;
  const pts = [];
  const add = (
    /** @type {number} */ x0,
    /** @type {number} */ y0,
    /** @type {number} */ x1,
    /** @type {number} */ y1,
  ) => pts.push([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  for (const r of w.L.rooms) if (r.w > 0 && r.d > 0) add(r.i0, r.j0, r.i0 + r.w, r.j0 + r.d);
  for (const s of w.solids) if (s.wall && s.b) add(s.b[0], s.b[1], s.b[2], s.b[3]);
  // (Andrew's monotone chain)
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const half = list => {
    const h = [];
    for (const p of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  const hull = pts.length < 3 ? pts : [...half(pts), ...half([...pts].reverse())];
  hulls.set(w, { L: w.L, solids: w.solids, hull });
  return hull;
}
export function view() {
  const w = app.world,
    L = w.L,
    M = app.M;
  app.setTurn(app.cam.a);
  if (kept.w === w && kept.L === L && kept.a === app.cam.a && kept.marks === w.marks.length && kept.v) return kept.v;
  // (the rooms, and the walls round them standing out of them by half their thickness, as the 2D shapes' boxes make
  // view.js's: the camera kept inside it, camera.js's clampCam, the whole floor's zoom, fitZ; the screen's box round
  // their corners is the box round their hull's, the projection being linear: only those turned, each frame of a turn)
  const bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of cornersOf(w))
    for (const zz of [0, app.BACK_H]) {
      const [sx, sy] = px(x, y, zz);
      if (sx < bb[0]) bb[0] = sx;
      if (sy < bb[1]) bb[1] = sy;
      if (sx > bb[2]) bb[2] = sx;
      if (sy > bb[3]) bb[3] = sy;
    }
  // (one plate per name, as view.js makes them)
  const named = L.rooms.filter(r => (r.label || r.card) && !r.noName),
    keep = new Map();
  for (const r of named) if (!keep.has(r.name) || (r.sub && !keep.get(r.name).sub)) keep.set(r.name, r);
  const names = named
    .filter(r => keep.get(r.name) === r)
    .map(r => {
      const [x, y] = r.label || [r.i0 + r.w / 2, r.j0 + r.d / 2];
      return {
        at: px(x, y, 0),
        key: r.name,
        name: r.name,
        plan: r.caption || r.plan || "",
        hue: r.tint ? r.tint.slice(0, 7) : "#ffffff",
        plain: /staff only/i.test(`${r.caption || r.plan || ""} ${r.name || ""}`),
      };
    });
  for (const m of w.marks)
    names.push({ at: px(m.x * M, m.y * M, m.z * M), name: m.name, plan: "", hue: "#fbbf24", plain: true });
  const v = {
    a: app.cam.a,
    q: quarterOf(app.cam.a),
    get shapes() {
      return printsOf(w);
    },
    ground: [],
    rugs: [],
    names,
    bb,
    exact: true,
    grid: null,
    after: [],
    rim: null,
    made: performance.now(),
  };
  kept = { w, L, a: app.cam.a, marks: w.marks.length, v };
  return v;
}
