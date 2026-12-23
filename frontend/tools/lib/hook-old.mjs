// The old site's page given the new page's window.__office (src/app/testHook.ts, docs/port/17-checks.md 3.1), so that
// the checks, the comparison and the bench speak to both sites with one code.
//
//   const page = await browser.page(`${base}/old/?test&snow=0&backend=${base}/backend`);
//   await adapt(page);                       at once: the keys of people are by the floor they are on when it is called
//   await page.ready();                      then everything of the contract is there: __office.v === 3
//   const list = await page.eval("[...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers)");
//
// What the old page cannot do, or does another way:
// - `robots` are plain copies here too. How a person looks and how far they have walked (way, gone) the old page works out
//   only when it draws them: for a floor not shown yet `way` is null and `gone` 0. Show the floor, wait a frame, read.
// - What is drawn is read as the last frame left it: after look(), step(), give(), still() wait a frame.
// - people()[].h is the robot itself (80.625 px at zoom 1, .84 of it sitting), hit the whole picture's circle, a hat and all.
// - settled() goes by the clock where the old page does (the floors fading, both floors parting): not with the clock held.
// - quality(): only what it runs in; another one is a reload with ?lq. show(): "shadows" and "post" change nothing, the
//   blots under things are painted into the floor; nor "effects", they are drawn together with the furniture.
// - moment() moves the lessons and the light, the time box's own words stay.
// - after give() life does not go on: step() and still(false) throw, a page to be stepped is opened anew.
// - raw: the page's former __office, for looking by hand.

/** Runs in the page. Everything it needs is inside: its text is sent there. */
async function install() {
  const o = window.__office;
  if (!o || o.v === 3) return !!o;
  // Who is who: before anything is waited for, while everybody is on the floor they begin on. A stand-in (one of the
  // second floor's walking the first for them, out of the building or in) is them
  const keys = new WeakMap(),
    self = rb => rb.ghostOf ?? rb;
  for (const [n, w] of o.worlds) for (const rb of w.robots) keys.set(rb, `${rb.base ?? n}/${rb.id}`);

  const root = new URL(".", document.querySelector('script[src*="v2/app.js"]').src),
    get = name => import(new URL(`${name}.js`, root).href);
  // (the modules' own copies: app.js asks for gl/ with its stamp, and the site is served without one)
  const names = ["state", "focus", "both", "building", "intro", "masterwalk", "names", "pictures", "projection", "boot", "features", "paint", "officeMap", "gl/gl"],
    [S, Focus, Both, Building, Intro, Walk, Names, Pics, Proj, Boot, Features, Paint, Map2, GL] = await Promise.all(names.map(get));
  const { app } = S,
    { worlds, flyers, cam, camera, STAIR, flightSteps } = o,
    all = () => [...Map.prototype.values.call(worlds)],
    cv = document.getElementById("map"),
    snowCv = [...document.querySelectorAll("body > canvas")].find(c => !c.id && c.style.zIndex === "2"),
    frames = n => new Promise(ok => requestAnimationFrame(function next() { n-- > 0 ? requestAnimationFrame(next) : ok(); }));

  const keyOf = rb => (self(rb).me ? "me" : (keys.get(self(rb)) ?? null)),
    stoodFor = () => new Set([...all().flatMap(w => w.robots), ...flyers.map(f => f.rb)].map(rb => rb.ghostOf).filter(Boolean));
  const seatOf = (rb, L) => {
    const s = rb.moving ? L && Paint.scootOn(L, rb.i, rb.j) : rb.sitAt;
    return s ? { flip: !!s.flip, back: !!s.back, sofa: !!s.sofa } : null;
  };
  const viewOf = (rb, w) => {
    const seat = seatOf(rb, w && w.L),
      me = self(rb);
    return {
      key: keyOf(rb),
      id: String(me.id),
      floor: w ? w.n : 0,
      i: rb.i,
      j: rb.j,
      z: w ? w.heightAt(rb.i, rb.j) : rb.z,
      moving: !!rb.moving,
      out: !!(rb.out || rb.gone),
      seat,
      cup: !!rb.cup && !rb.moving && !seat,
      way: rb.walk3d?.way ?? null,
      gone: rb.walk3d?.gone ?? 0,
      teacher: !!rb.teacher,
      worker: !!rb.worker,
      staff: !!me.staff,
      me: !!me.me,
      name: me.realName || me.person || "",
      wear: [...(rb.wear || [])],
    };
  };
  const listOf = w => {
    const stood = stoodFor();
    return w.robots.filter(rb => !stood.has(rb)).map(rb => viewOf(rb, w));
  };

  // ---- life stopped and stepped by hand: the crowds' own steps asked through these (the frame asks for the worlds first)
  let stands = false,
    byHand = false,
    given = false,
    stepMs = 0;
  const watched = new WeakSet(),
    speeds = new Map(),
    rev = { 1: 0, 2: 0 };
  function watch({ crowd }) {
    if (watched.has(crowd)) return;
    watched.add(crowd);
    const { step, short } = crowd;
    crowd.step = dt => {
      if (stands && !byHand) return;
      const at = performance.now();
      step(dt);
      stepMs = performance.now() - at;
    };
    // (else a floor short of students calls some from the other one)
    crowd.short = () => (stands && !byHand ? 0 : short());
  }
  worlds.values = function () {
    all().forEach(watch);
    return Map.prototype.values.call(this);
  };
  worlds.set = function (n, w) {
    rev[n]++;
    return Map.prototype.set.call(this, n, w);
  };
  function holdStairs(on) {
    if (on) for (const f of flyers) speeds.set(f, f.speed), (f.speed = 0);
    else for (const [f, v] of speeds) f.speed = v;
    if (!on) speeds.clear();
  }
  // (the people given have no path and no plans: the old crowd would fall over them)
  const alive = () => {
    if (given) throw new Error("the people were given: the old page's life does not go on after it");
  };
  function still(on) {
    if (on === stands) return;
    alive();
    stands = on;
    holdStairs(on);
  }
  function step(seconds) {
    alive();
    if (stands) holdStairs(false);
    byHand = true;
    for (let k = Math.round(seconds * 10); k > 0; k--) {
      for (const w of worlds.values()) w.crowd.step(0.1);
      flightSteps(0.1);
    }
    byHand = false;
    if (stands) holdStairs(true);
  }
  function give(list) {
    still(true);
    given = true;
    const by = new Map();
    for (const rb of [...all().flatMap(w => w.robots), ...flyers.map(f => f.rb)]) by.set(keyOf(rb), self(rb));
    const home = new Map(all().flatMap(w => w.robots.map(rb => [self(rb), w.n])));
    for (const w of all()) w.robots.length = 0;
    flyers.length = 0;
    speeds.clear();
    const unknown = [];
    for (const v of list) {
      const rb = by.get(v.key);
      if (!rb) {
        unknown.push(v.key);
        continue;
      }
      by.delete(v.key);
      const sits = v.seat && !v.moving ? { ...v.seat, i: v.i, j: v.j } : null;
      Object.assign(rb, { i: v.i, j: v.j, z: v.z, moving: v.moving, out: v.out, gone: v.out, cup: v.cup, sitAt: sits, scoot: null, place: null, path: null, onFlight: v.floor === 0, wear: [...v.wear] });
      // (way null: by the seat, or as the plan has them, on the next frame)
      rb.walk3d = { i: v.i, j: v.j, way: v.way, gone: v.gone, side: 0, on: v.moving, at: 0 };
      if (v.floor) worlds.get(v.floor).robots.push(rb);
      else flyers.push({ rb, s: (STAIR.bottom - v.j) / (STAIR.bottom - STAIR.top), dir: 1, speed: 0, hurry: false });
    }
    for (const rb of by.values()) {
      rb.out = true;
      worlds.get(home.get(rb) ?? 1).robots.push(rb);
    }
    if (unknown.length) console.warn(`[give] nobody by the key ${unknown.join(", ")}`);
  }

  // ---- the screen
  const scr = ([x, y]) => [app.W / 2 + (x - cam.x) * cam.z, app.H / 2 + (y - cam.y) * cam.z];
  function project(i, j, h = 0, floor = app.world.n) {
    app.setTurn(cam.a);
    if (floor === app.world.n) return scr(Proj.px(i, j, h));
    const where = Both.bothShown() ? 2 : floor === 1 ? 1 : 0;
    return where ? Map2.officeMap.at(i, j, h * Proj.ZPX, where).slice(0, 2) : [NaN, NaN];
  }
  function people() {
    const stood = stoodFor();
    return app.world.robots
      .filter(rb => rb.hit && !stood.has(rb))
      .map(rb => {
        // (asked again it could turn whoever stands one side further than the frame has them: not while it thinks it just did)
        const m = rb.walk3d,
          at = m.at;
        m.at = Infinity;
        const p = Walk.masterPose(rb);
        m.at = at;
        const lacks = rb.shown?.lacks ?? [],
          thing = file => file.replace(/^wear\//, "").replace(/(-(s|stand|front|back|left|right|front-left|front-right|back-left|back-right))?(\.json)?$/, "");
        const [x, y] = scr(rb.at),
          [hx, hy] = scr([rb.hit.x, rb.hit.y]);
        return { key: keyOf(rb), x, y, h: p.height(465) * cam.z, frame: p.name.replace("master3d-", ""), worn: rb.shown ? (rb.wear || []).filter(w => !lacks.some(f => thing(f) === w.split(":")[0])) : [], hit: { x: hx, y: hy, r: rb.hit.r * cam.z } };
      });
  }
  // the plates' words are nowhere but on the canvas: they are written once more on one nobody sees, and what is written
  // in a plate's box is its text
  const aside = document.createElement("canvas").getContext("2d");
  function plates() {
    const said = [],
      target = app.target;
    aside.fillText = (text, x, y) => said.push([String(text), x, y]);
    app.target = { cv, ctx: aside, W: app.W, H: app.H, dpr: app.dpr };
    try {
      if (Both.bothOn()) return [];
      Names.drawNames();
    } finally {
      app.target = target;
    }
    return Names.plates.map(({ key, x, y, w, h }) => ({ key, text: said.filter(([, a, b]) => a >= x && a < x + w && b >= y && b < y + h).map(([t]) => t).join(" "), x, y, w, h }));
  }
  function bothBoxes() {
    const lift = Both.bothLift();
    if (lift === null) return null;
    app.setTurn(cam.a);
    const { b1, b2 } = Building.bothGeom(lift),
      box = b => [...scr([b[0], b[1]]), ...scr([b[2], b[3]])];
    return { b1: box(b1), b2: box(b2) };
  }

  // ---- what is shown
  const hidden = {},
    { renderer } = window.__gl ?? (await frames(2), window.__gl),
    gl = renderer.getContext(),
    render = renderer.render.bind(renderer);
  // (the people and the blots under them: gl/people.js alone draws from 4.5 to under 6)
  renderer.render = (scene, camera3) => {
    const off = hidden.people ? scene.children.filter(m => m.visible && m.renderOrder >= 4.5 && m.renderOrder < 6 && m.isMesh) : [];
    for (const m of off) m.visible = false;
    render(scene, camera3);
    for (const m of off) m.visible = true;
  };
  function show(what) {
    for (const [k, on] of Object.entries(what)) hidden[k] = !on;
    cv.style.opacity = hidden.labels ? "0" : "";
    if (snowCv) snowCv.style.visibility = hidden.snow ? "hidden" : "";
  }
  function shot() {
    app.view = GL.view();
    GL.draw(performance.now() / 1000);
    if (hidden.labels) {
      app.ctx.setTransform(1, 0, 0, 1, 0, 0);
      app.ctx.clearRect(0, 0, cv.width, cv.height);
    }
    const all = GL.frame(true),
      out = Object.assign(document.createElement("canvas"), { width: all.width, height: all.height }),
      g = out.getContext("2d");
    g.drawImage(all, 0, 0);
    if (snowCv && !hidden.snow) g.drawImage(snowCv, 0, 0, out.width, out.height);
    return out;
  }

  // ---- waiting
  let changedAt = -Infinity;
  const tabs = new MutationObserver(() => (changedAt = performance.now()));
  for (const b of document.querySelectorAll("[data-floor]")) tabs.observe(b, { attributes: true, attributeFilter: ["aria-selected"] });
  const FADES = 1400; // ms: both floors together again (760), then the frames fading (520)
  // frames: who stands turns round a side in 70 ms, three frames alike could be between two of them
  const QUIET = 8;
  async function settled() {
    let was = "",
      shown = [];
    for (let quiet = 0; quiet < QUIET; ) {
      await frames(1);
      const now = [cam.x, cam.y, cam.z, cam.a, cam.aTo, Both.bothLift(), app.world.n].join(),
        seen = app.world.robots.filter(rb => rb.hit).map(rb => rb.shown),
        // (life still, nobody's picture changes but for a better one)
        same = !stands || (seen.length === shown.length && seen.every((p, k) => p === shown[k]));
      const rest = now === was && same && cam.a === cam.aTo && !Boot.boot && Pics.imgDone >= Pics.imgAsked && !seen.some(p => p.rough) && performance.now() - changedAt > FADES;
      quiet = rest ? quiet + 1 : 0;
      was = now;
      shown = seen;
    }
  }

  // ---- the contract
  const views = new Map(
    [1, 2].map(n => [
      n,
      {
        n,
        get L() {
          return worlds.get(n).L;
        },
        get robots() {
          return listOf(worlds.get(n));
        },
        get lessons() {
          return new Map([...worlds.get(n).crowd.lessons()].map(([room, l]) => [room, { group: l.lesson.group, teacher: l.lesson.teacher, people: [...l.students, l.teacher].filter(Boolean).map(keyOf) }]));
        },
        get solids() {
          return worlds.get(n).solids.length;
        },
        get rev() {
          return rev[n];
        },
        get door() {
          const d = n === 1 && worlds.get(1).crowd.door();
          return d ? [d.i, d.j] : null;
        },
      },
    ]),
  );
  const mode = Features.LQ ? "low" : "high";
  window.__office = {
    v: 3,
    M: o.M,
    worlds: views,
    get view() {
      return o.view;
    },
    get world() {
      return views.get(app.world.n);
    },
    get flyers() {
      return flyers.map(f => (app.flightPoint(f), viewOf(f.rb, null)));
    },
    cam,
    camera,
    setFloor: n => (Both.bothOn() ? Both.leaveBoth(n) : n !== app.world.n && o.setFloor(n)),
    look: o.look,
    project,
    state() {
      const shown = Both.bothShown(),
        who = Focus.focusedPerson();
      return {
        floor: app.world.n,
        W: app.W,
        H: app.H,
        hud: app.HUD,
        dpr: app.dpr,
        ready: !!app.view && !Boot.boot,
        boot: Boot.boot ? "on" : document.getElementById("boot") ? "fading" : "gone",
        intro: Intro.introTick(),
        quality: mode,
        auto: Features.quality === "auto",
        both: { on: Both.bothOn(), shown, lift: Both.bothLift() },
        room: Focus.focusedRoom(),
        dim: Focus.focusDim(),
        person: who && keyOf(who),
        tracking: camera.tracking,
        following: camera.following,
        moving: cam.a !== cam.aTo || camera.tracking,
        card: Names.cardBox?.key ?? null,
        hoverAt: app.hoverAt && [...app.hoverAt],
        tip: app.tip.hidden ? null : app.tip.textContent,
        lost: gl.isContextLost(),
      };
    },
    plates,
    people,
    bothBoxes,
    snow: (ground = false) => window.__snow?.(ground) ?? [],
    still,
    step,
    give,
    moment(at) {
      app.pickedAt = at;
      app.syncLessons();
    },
    quality(q) {
      if (q !== mode && q !== "auto") throw new Error(`the old page runs in ${mode}: open it anew with ?lq for another quality`);
    },
    intro: o.intro,
    show,
    settled,
    shot,
    loseContext() {
      const ext = gl.getExtension("WEBGL_lose_context");
      ext.loseContext();
      return { restore: () => ext.restoreContext() };
    },
    // (cpuMs: a frame drawn now and timed)
    stats() {
      const at = performance.now();
      GL.draw(at / 1000);
      const { render: r, memory, programs } = renderer.info;
      return { calls: r.calls, triangles: r.triangles, programs: programs.length, geometries: memory.geometries, textures: memory.textures, cpuMs: performance.now() - at, gpuMs: null, stepMs, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight] };
    },
    raw: o,
  };
  return true;
}

/** To be run in the old page: true once window.__office is the contract's; false: the old one is not there yet. */
export const ADAPT = `(${install})()`;

/** @param {{ until(js: string): Promise<unknown> }} page of chrome.mjs, the old site's with ?test */
export async function adapt(page) {
  await page.until("!!window.__office");
  if (!(await page.eval(ADAPT))) throw new Error("the old page has no __office: opened without ?test?");
}
