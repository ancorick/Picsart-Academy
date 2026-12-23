// A phone's fingers further: two of them, a second tap held, a throw; the sheets pulled up, down and away; the "more" menu; the
// phone turned with a sheet open or under the finger. The site measures a hand's speed by the page's clock: it is held while
// a finger is down here and goes on by so many ms a move, so a pull is as fast on a busy computer as on a free one.
import { sleep } from "../lib/chrome.mjs";

const W = 440,
  H = 950,
  size = { w: W, h: H, mobile: true },
  QUARTER = Math.PI / 2;
const CLOCK = `(() => {
  const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  let held = null, ahead = 0;
  performance.now = () => held ?? now() + ahead;
  window.requestAnimationFrame = f => raf(t => f(held ?? t + ahead));
  // (on only, never back: held and so many ms further; let go, it runs on from there)
  window.__clock = ms => (held = performance.now() + ms);
  window.__free = () => { if (held !== null) ahead = Math.max(ahead, held - now()); held = null; return 1; };
})();`;

const near = (a, b, by) => Math.abs(a - b) <= by;
const on = (p, ms) => p.eval(`__clock(${ms}); 1`);
const free = p => p.eval(`__free()`);
/** The fingers from where they are to where `at(k)` has them, k: 0..1; each move `ms` of the page's clock. */
async function go(p, at, steps = 10, ms = 16) {
  for (let k = 1; k <= steps; k++) {
    await on(p, ms);
    await p.touch("touchMove", at(k / steps));
    // (the browser gives a move to the page with its next frame: the clock goes on once it is there)
    await p.frames(2);
  }
}
/** So many ms of the page's life at 60 frames a second, the camera at each. */
const film = (p, ms) =>
  p.eval(`(async () => {
    const c = __office.cam, seen = [];
    for (let left = ${ms}; left > 0; left -= 16) {
      __clock(16);
      await new Promise(requestAnimationFrame);
      seen.push([c.x, c.y, c.z]);
    }
    return seen;
  })()`);
/** what of camera space is under a point of the screen */
const under = (c, x, y) => [c.x + (x - W / 2) / c.z, c.y + (y - H / 2) / c.z];
/** px of the screen between where a point was and where it is now */
const slid = (a, b, x, y) => {
  const [ax, ay] = under(a, x, y),
    [bx, by] = under(b, x, y);
  return Math.hypot(ax - bx, ay - by) * b.z;
};
/** a place of the map with no plate, no card and nobody on it, the nearest to the middle of the screen */
const freePlace = p =>
  p.waitFor(
    () =>
      p.json(`(() => {
        const o = __office, plates = o.plates(), all = o.people().filter(r => r.hit), found = [];
        for (let y = 250; y < 640; y += 19) for (let x = 90; x < 350; x += 17)
          if (document.elementFromPoint(x, y)?.closest("#map") && !plates.some(q => x > q.x - 12 && x < q.x + q.w + 12 && y > q.y - 12 && y < q.y + q.h + 12) &&
            !all.some(({ hit: h }) => Math.hypot(h.x - x, h.y - y) < h.r + 14)) found.push([x, y]);
        const far = ([x, y]) => Math.hypot(x - 220, y - 440);
        return found.sort((a, b) => far(a) - far(b))[0] ?? null;
      })()`),
    Boolean,
    10000,
  );

// ---------------------------------------------------------------- the page's own things
const box = (p, sel) =>
  p.json(
    `(() => { const e = document.querySelector(${JSON.stringify(sel)}), r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })()`,
  );
/** A tap on a thing of the page, once it stands still. */
async function press(p, sel) {
  let was = "";
  await p.waitFor(async () => {
    const now = JSON.stringify(await box(p, sel)),
      same = now === was;
    was = now;
    return same;
  });
  const b = await box(p, sel);
  await p.tap(b.x, b.y);
}
const sheetOf = (p, sel) =>
  p.json(`(() => {
    const e = document.querySelector(${JSON.stringify(sel)}), r = e.getBoundingClientRect(), a = document.activeElement;
    return {
      open: e.id ? !e.hidden : e.classList.contains("open") && !e.classList.contains("shut"),
      full: e.classList.contains("full"), top: r.top, h: r.height, foot: innerHeight - r.bottom,
      still: !e.matches(".pull, .settle") && !e.style.height && !e.style.transform && !e.getAnimations().some(a => a.playState === "running"),
      focus: a === document.body ? "" : a.id || a.className,
    };
  })()`);
/** The sheet once it stands as it should; the last seen if it never does. */
const stands = (p, sel, good) =>
  p.waitFor(
    () => sheetOf(p, sel),
    s => s.still && good(s),
    5000,
  );
/** By its grip or its head so many px down (less than 0: up), each move `step` px in 16 ms: 3 is slow, 40 is thrown. */
async function pull(p, handle, dy, step, by = {}) {
  const b = await box(p, handle),
    x = by.x ?? b.x;
  await on(p, 0);
  await p.touch("touchStart", [{ x, y: b.y }]);
  await go(p, k => [{ x, y: b.y + dy * k }], Math.ceil(Math.abs(dy) / step));
  if (by.held) await by.held();
  await p.touch("touchEnd", []);
  await free(p);
}
/** px the view has gone up by since the camera was `was`, come to rest */
async function risen(p, was) {
  await p.still();
  const now = await p.cam();
  return (now.y - was.y) * now.z;
}
const turned = (p, w, h) =>
  p.send("Emulation.setDeviceMetricsOverride", {
    width: w,
    height: h,
    deviceScaleFactor: 1,
    mobile: true,
    screenOrientation: w > h ? { type: "landscapePrimary", angle: 90 } : { type: "portraitPrimary", angle: 0 },
  });
/** The hour of the day with the most lessons, so that there is what to pull. */
const lessons = async p => {
  await p.eval(`__office.moment(new Date("2026-12-11T14:30:00+04:00")); 1`);
  await p.home(1);
};
const all = r => Object.values(r).every(v => v !== false);

export default [
  {
    name: "phone more: two fingers",
    size,
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const r = {},
        flat = (x, y, half) => [
          { x: x - half, y, id: 0 },
          { x: x + half, y, id: 1 },
        ];
      let a = await p.cam();
      await on(p, 0);
      await p.touch("touchStart", flat(220, 430, 50));
      await go(p, k => flat(220, 430, 50 + 40 * k));
      let b = await p.cam();
      // (the fingers' first move is told one by one: the point between them is half a move aside for a moment)
      r.apart = near(b.z / a.z, 1.8, 0.02) && slid(a, b, 220, 430) < 5 && near(b.a, a.a, 1e-6);
      // both go on together: the map with them
      a = b;
      await go(p, k => flat(220 + 40 * k, 430 + 30 * k, 90));
      b = await p.cam();
      r.together = near((a.x - b.x) * b.z, 40, 2) && near((a.y - b.y) * b.z, 30, 2) && near(b.z, a.z, 1e-6);
      // one is up: the other drags on from where it is, with no jump, and is no tap
      a = b;
      await p.touch("touchEnd", [{ x: 350, y: 460, id: 1 }]); // (the one named is lifted)
      await p.frames(2);
      b = await p.cam();
      r.lifted = slid(a, b, 220, 430) < 2;
      await go(p, k => [{ x: 170 + 40 * k, y: 460, id: 0 }]);
      b = await p.cam();
      r.oneDrags = near((a.x - b.x) * b.z, 40, 2);
      await on(p, 200);
      await p.touch("touchEnd", []);
      const s = await p.state();
      r.noTap = s.room === null && s.person === null;
      // together: no nearer to nothing than the furthest zoom
      await p.touch("touchStart", flat(220, 430, 150));
      await go(p, k => flat(220, 430, 150 - 140 * k));
      await on(p, 200);
      await p.touch("touchEnd", []);
      await free(p);
      await p.still();
      b = await p.cam();
      r.furthest = near(b.z / (await p.eval(`__office.camera.minZ()`)), 1, 0.01);
      report(
        "a phone's two fingers: a pinch zooms round the point between them and goes with it, one of them lifted the other drags on",
        all(r),
        { ...r, a, b },
      );
    },
  },
  {
    name: "phone more: the building turned",
    size,
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const r = {},
        x = 220,
        y = 430,
        pair = (turn, d = 100) =>
          [0, 1].map(id => ({
            x: x + d * Math.cos(turn + id * Math.PI),
            y: y + d * Math.sin(turn + id * Math.PI),
            id,
          }));
      /** the fingers round by so much; how the building stood under them, and where it came to */
      const round = async (by, far = 100) => {
        const a = await p.cam();
        await on(p, 0);
        await p.touch("touchStart", pair(0.3));
        await go(p, k => pair(0.3 + by * k, 100 + (far - 100) * k), 20);
        const held = await p.cam();
        await p.touch("touchEnd", []);
        await free(p);
        await p.still();
        const end = await p.cam();
        return { held: held.a - a.a, end: end.a - a.a, zoom: end.z / a.z };
      };
      const cw = await round(1.3),
        ccw = await round(-1.3),
        little = await round(0.7),
        // (a pinch always turns the fingers a little)
        pinch = await round(0.35, 135);
      r.withThem = cw.held > 0.95 && cw.held < 1.15 && ccw.held < -0.95 && ccw.held > -1.15;
      r.quarter = near(cw.end, QUARTER, 0.001) && near(ccw.end, -QUARTER, 0.001);
      r.back = little.held > 0.35 && little.held < 0.6 && near(little.end, 0, 0.001);
      r.pinchOnly = near(pinch.end, 0, 0.001) && near(pinch.held, 0, 0.25);
      r.sameZoom = near(cw.zoom, 1, 0.01);
      report(
        "a phone's two fingers turned: the building goes with them and on to the nearest quarter, a pinch does not turn it for good",
        all(r),
        { ...r, cw, ccw, little, pinch },
      );
    },
  },
  {
    name: "phone more: a second tap and a throw",
    size,
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const r = {};
      /** a tap, then a second finger down `after` ms later and dragged by dy */
      const second = async (after, dy) => {
        const at = await freePlace(p);
        if (!at) throw new Error("no free place on the map");
        const [x, y] = at;
        await on(p, 0);
        await p.touch("touchStart", [{ x, y }]);
        await on(p, 40);
        await p.touch("touchEnd", []);
        const a = await p.cam();
        await on(p, after);
        await p.touch("touchStart", [{ x, y }]);
        await go(p, k => [{ x, y: y + dy * k }]);
        const b = await p.cam();
        await on(p, 200);
        await p.touch("touchEnd", []);
        await free(p);
        await sleep(400); // (a double click of the browser's, if it makes one of them, is no zoom more)
        await p.still();
        const c = await p.cam();
        return { zoom: b.z / a.z, end: c.z / b.z, slid: slid(a, b, x, y), moved: (a.y - b.y) * b.z };
      };
      const closer = await second(120, 70),
        away = await second(120, -50),
        late = await second(500, 60);
      r.closer = near(closer.zoom, Math.exp(0.7), 0.03) && closer.slid < 2 && near(closer.end, 1, 0.01);
      r.away = near(away.zoom, Math.exp(-0.5), 0.03) && away.slid < 2 && near(away.end, 1, 0.01);
      r.late = near(late.zoom, 1, 0.001) && near(late.moved, 60, 2);
      report(
        "a phone's second tap held and dragged zooms round the place tapped; later than a double tap it is a drag",
        all(r),
        { ...r, closer, away, late },
      );

      // thrown: `step` px in each 16 ms, then as it goes on by itself
      const t = {};
      await p.home(1);
      await p.eval(`__office.camera.stop(); __office.cam.z *= 1.6; 1`);
      await p.still();
      const thrown = async (step, wait = 0) => {
        await on(p, 0);
        await p.touch("touchStart", [{ x: 330, y: 430 }]);
        await go(p, k => [{ x: 330 - step * 6 * k, y: 430 }], 6);
        if (wait) await on(p, wait);
        const from = await p.cam();
        await p.touch("touchEnd", []);
        const seen = await film(p, 4000);
        return {
          from,
          xs: seen.map(s => (s[0] - from.x) * from.z),
          end: seen.at(-1),
          moving: (await p.state()).moving,
        };
      };
      const steps = xs => xs.map((x, k) => x - (k ? xs[k - 1] : 0));
      let g = await thrown(12);
      // (each frame no further than the one before it: it only slows)
      const slows = steps(g.xs).every((d, k, all) => d > -0.01 && (k < 2 || d <= all[k - 1] + 0.01));
      t.glides = g.xs.at(-1) > 80 && slows && !g.moving;
      t.gone = Math.round(g.xs.at(-1));
      g = await thrown(12, 100);
      t.held = Math.abs(g.xs.at(-1)) < 1;
      // to the edge and twice against it: a little past it and calmly home, to the same place each time
      const ends = [];
      let past = 0,
        calm = true;
      for (let k = 0; k < 5; k++) {
        g = await thrown(45);
        ends.push(g.end[0]);
        if (k < 3) continue;
        const top = Math.max(0, ...g.xs),
          after = steps(g.xs).slice(g.xs.indexOf(Math.max(...g.xs)) + 1);
        past = Math.max(past, top);
        calm &&= after.every(d => d < 0.01) && !g.moving;
      }
      t.edge = near(ends[3], ends[4], 1) && near(ends[2], ends[4], 1);
      t.calm = calm && past < W * 0.4;
      t.past = Math.round(past);
      // (what is looked at there is the floor still, not the sky)
      const seen = await p.json(
        `(([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([i, j]) => __office.project(i, j)[0]))(__office.world.L.bounds)`,
      );
      t.floor = Math.max(...seen) > W / 2 - 60;
      await free(p);
      report(
        "a phone's map thrown glides and only slows, held before it is let go it stays; against the edge it comes calmly home",
        all(t),
        { ...t, ends, seen },
      );
    },
  },
  {
    // (a lower phone: all the lessons there are would be seen at once on a tall one, and the sheet have one height)
    name: "phone more: the lessons' sheet",
    size: { w: 360, h: 640, mobile: true },
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await lessons(p);
      const NOW = ".now",
        GRIP = ".now > .sh-grip",
        HEAD = ".nw-head",
        r = {},
        H = 640,
        cam = await p.cam();
      await press(p, HEAD);
      let s = await stands(p, NOW, s => s.open);
      const half = s.h;
      r.opens = s.open && !s.full && s.foot === 0 && half <= H * 0.5 + 1;
      r.view = near(await risen(p, cam), half / 2, 2);
      await p.picture(p.out("phone-lessons.png"));
      await pull(p, GRIP, -(H * 0.3), 3);
      s = await stands(p, NOW, s => s.full);
      r.up = s.full && s.h > half + 24 && s.top >= 0;
      const top = s.h;
      await pull(p, HEAD, top - half - 10, 3);
      s = await stands(p, NOW, s => !s.full);
      r.down = s.open && !s.full && near(s.h, half, 1);
      await pull(p, HEAD, 50, 3); // (not far enough to be shut, and no tap on the head)
      s = await stands(p, NOW, s => near(s.h, half, 1) && s.foot === 0);
      r.stays = s.open && !s.full && near(s.h, half, 1) && s.foot === 0;
      await pull(p, HEAD, -80, 40);
      r.thrownUp = (await stands(p, NOW, s => s.full)).full;
      await pull(p, HEAD, 80, 40);
      s = await stands(p, NOW, s => !s.full);
      r.thrownDown = s.open && !s.full;
      await pull(p, GRIP, 200, 3);
      s = await stands(p, NOW, s => !s.open);
      r.away = !s.open && s.top < 20;
      r.viewBack = near(await risen(p, cam), 0, 2);
      // (its head is the pill again, and opens it as before)
      await press(p, HEAD);
      s = await stands(p, NOW, s => s.open);
      r.again = s.open && near(s.h, half, 1);
      await press(p, HEAD);
      r.byHead = !(await stands(p, NOW, s => !s.open)).open;
      report(
        "a phone's lessons: pulled to the whole screen and back, thrown, pulled away; the view goes up with the sheet and back",
        all(r),
        { ...r, half, top, last: s },
      );
    },
  },
  {
    name: "phone more: the logs and the time box",
    size,
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await lessons(p);
      const r = {},
        cam = await p.cam();
      await press(p, "#more-btn");
      await press(p, "#logs-btn");
      let s = await stands(p, "#logs", s => s.open);
      const half = s.h;
      r.opens = s.open && !s.full;
      r.view = near(await risen(p, cam), Math.min(H * 0.62, half + s.foot) / 2, 2);
      // (its tabs are pressed, not pulled)
      await press(p, "#logs [data-tab=day]");
      s = await stands(p, "#logs", s => s.open);
      r.tab = await p.eval(`document.querySelector("#logs [data-tab=day]").getAttribute("aria-selected") === "true"`);
      await press(p, "#logs [data-tab=rooms]");
      s = await stands(p, "#logs", s => near(s.h, half, 1));
      await pull(p, "#logs .sh-grip", -80, 40);
      s = await stands(p, "#logs", s => s.full);
      r.up = s.full && s.h > half + 24 && s.top >= 0;
      await p.picture(p.out("phone-logs.png"));
      await pull(p, "#logs .sh-grip", 80, 40);
      s = await stands(p, "#logs", s => !s.full);
      r.down = s.open && near(s.h, half, 1);
      r.inside = s.focus.includes("lg-tab");
      await pull(p, "#logs .sh-grip", 80, 40);
      s = await stands(p, "#logs", s => !s.open);
      r.away = !s.open;
      r.focus = s.focus === "more-btn";
      report(
        "a phone's logs: opened from the menu, pulled up, down and away, the focus on the menu's button after",
        all(r),
        { ...r, half, last: s },
      );

      const t = {};
      await press(p, "#time-btn");
      s = await stands(p, "#timebox", s => s.open);
      const own = s.h;
      t.opens = s.open;
      await pull(p, "#timebox .sh-grip", -120, 3);
      s = await stands(p, "#timebox", s => near(s.h, own, 1));
      t.oneHeight = s.open && !s.full && near(s.h, own, 1);
      await press(p, "#timebox [data-step='30']");
      await pull(p, "#timebox .tb-head", 150, 3, { x: 120 });
      s = await stands(p, "#timebox", s => !s.open);
      t.away = !s.open;
      t.focus = s.focus === "time-btn";
      // the map dragged beside it: it stays; tapped: it is shut, and nothing has the focus
      await press(p, "#time-btn");
      await stands(p, "#timebox", s => s.open);
      await press(p, "#timebox [data-step='30']");
      await p.still();
      await on(p, 0);
      await p.touch("touchStart", [{ x: 220, y: 300 }]);
      await go(p, k => [{ x: 220 + 60 * k, y: 300 }]);
      await on(p, 200);
      await p.touch("touchEnd", []);
      await free(p);
      t.dragged = (await sheetOf(p, "#timebox")).open;
      await p.tap(220, 300);
      s = await stands(p, "#timebox", s => !s.open);
      const now = await p.state();
      t.beside = !s.open && s.focus === "" && now.room === null && now.person === null;
      await p.still();
      report(
        "a phone's time box: one height, pulled away with the focus on its button; the map dragged beside it leaves it, a tap shuts it and only that",
        all(t),
        { ...t, own, last: s },
      );
    },
  },
  {
    name: "phone more: nobody signed in",
    size,
    sites: ["new"],
    url: "&guest",
    async run(p, report) {
      await p.ready();
      await sleep(1000);
      const r = await p.json(`{ row: [...document.querySelectorAll(".hud .group.panels button")].filter(b => b.getClientRects().length).map(b => b.dataset.act), wide: document.documentElement.scrollWidth <= innerWidth && document.querySelector(".hud").getBoundingClientRect().right <= innerWidth }`);
      await press(p, ".hud .group > [data-act=search]");
      r.search = await p.waitFor(() => p.eval(`!!document.querySelector(".search:not([hidden])")`), Boolean, 5000);
      report("a phone with nobody signed in: the search in the row, no menu", r.row.join() === "search,time" && r.wide && r.search, r);
    },
  },
  {
    name: "phone more: the menu",
    size,
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await lessons(p);
      const r = {},
        MENU = "#more-menu",
        menu = () =>
          p.json(`(() => {
            const m = document.querySelector("#more-menu"), b = document.querySelector("#more-btn"), at = b.getBoundingClientRect();
            return { open: m.classList.contains("open"), said: b.getAttribute("aria-expanded"), still: !m.getAnimations().some(a => a.playState === "running"),
              items: [...m.children].map(e => { const q = e.getBoundingClientRect(); return { text: e.textContent.trim(), y: q.y, h: q.height, seen: q.width > 0 && document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)?.closest("#more-menu") === m, over: q.bottom <= at.top + 1 }; }),
              panels: ["logs", "timebox"].filter(id => !document.getElementById(id).hidden), admin: document.querySelector(".hud [data-act=admin]").getAttribute("aria-expanded"), search: !!document.querySelector(".search:not([hidden])") };
          })()`),
        is = good => p.waitFor(menu, m => m.still && good(m), 5000);
      await press(p, "#more-btn");
      let m = await is(m => m.open && m.items.every(i => i.seen));
      await p.picture(p.out("phone-menu.png"));
      // (the search the nearest to the button, the management page the furthest)
      const byHeight = [...m.items].sort((a, b) => b.y - a.y).map(i => i.text);
      r.opens =
        m.open &&
        m.said === "true" &&
        m.items.every(i => i.seen && i.over && i.h >= 36) &&
        byHeight[0] === "Поиск" &&
        byHeight.join() === "Поиск,Логи,Админ,Управление";
      await p.press("Escape", "Escape", 27);
      r.escape = !(await is(m => !m.open)).open;
      await press(p, "#more-btn");
      await is(m => m.open);
      await p.tap(120, 300);
      r.beside = !(await is(m => !m.open)).open;
      await press(p, "#more-btn");
      await is(m => m.open);
      await press(p, "#logs-btn");
      m = await is(m => !m.open && m.panels.includes("logs"));
      r.logs = !m.open && m.panels.join() === "logs";
      // one press: the logs are shut and the menu is open
      await stands(p, "#logs", s => s.open);
      await press(p, "#more-btn");
      m = await is(m => m.open && !m.panels.length);
      r.inOne = m.open && !m.panels.length;
      await press(p, `${MENU} [data-act=admin]`);
      m = await is(m => !m.open && m.admin === "true");
      r.admin = !m.open && m.admin === "true";
      await press(p, "#more-btn");
      m = await is(m => m.open && m.admin === "false");
      r.adminShut = m.open && m.admin === "false";
      await press(p, `${MENU} [data-act=search]`);
      m = await is(m => !m.open && m.search);
      r.search = !m.open && m.search;
      report(
        "a phone's menu: over its button, shut by Escape, a tap beside and a choice; opened over a panel, that is shut in the same press",
        all(r),
        { ...r, byHeight, m },
      );
    },
  },
  {
    name: "phone more: the phone turned",
    size,
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await lessons(p);
      const r = {},
        cam = async () => (await p.still(), p.cam());
      // open and at the whole screen's height, laid on its side and back: a sheet at its lower height again
      await press(p, "#more-btn");
      await press(p, "#logs-btn");
      const half = (await stands(p, "#logs", s => s.open)).h;
      await pull(p, "#logs .sh-grip", -80, 40);
      await stands(p, "#logs", s => s.full);
      await turned(p, H, W);
      let s = await p.waitFor(
        () => sheetOf(p, "#logs"),
        s => !s.full && s.still,
        5000,
      );
      r.side = s.open && !s.full && s.still && s.top >= 0 && s.foot >= 0;
      // (the whole floor was on the screen: it is again, in the middle)
      const lay = await cam();
      await p.eval(`__office.camera.fitView(true); 1`);
      const whole = await p.cam();
      r.fitted =
        near(lay.z / whole.z, 1, 0.01) &&
        near((lay.x - whole.x) * whole.z, 0, 2) &&
        near((lay.y - whole.y) * whole.z, 0, 2);
      await p.picture(p.out("phone-turned.png"));
      await turned(p, W, H);
      s = await stands(p, "#logs", s => near(s.h, half, 1));
      r.back = s.open && !s.full && near(s.h, half, 1);
      await pull(p, "#logs .sh-grip", 80, 40);
      r.away = !(await stands(p, "#logs", s => !s.open)).open;

      // under the finger: the pull is over, the head answers the next tap
      const NOW = ".now",
        HEAD = ".nw-head";
      for (const [name, w, h] of [
        ["wide", H, W],
        ["small", 568, 320],
      ]) {
        if (name === "small") await turned(p, 320, 568);
        await p.home(1);
        const was = await cam();
        await press(p, HEAD);
        await stands(p, NOW, s => s.open);
        await pull(p, HEAD, -60, 3, { x: 100, held: () => turned(p, w, h).then(() => p.frames(3)) });
        s = await stands(p, NOW, s => s.top >= 0);
        r[`${name} whole`] = s.still && s.open && s.top >= 0 && s.foot >= 0;
        await press(p, HEAD);
        r[`${name} tap`] = !(await stands(p, NOW, s => !s.open)).open;
        await press(p, HEAD);
        r[`${name} tap again`] = (await stands(p, NOW, s => s.open)).open;
        await turned(p, ...(name === "small" ? [320, 568] : [W, H]));
        await p.frames(3);
        s = await stands(p, NOW, s => s.open);
        r[`${name} back`] = s.open && !s.full && s.foot === 0;
        await press(p, HEAD);
        r[`${name} shut`] = !(await stands(p, NOW, s => !s.open)).open;
        const now = await cam();
        r[`${name} view`] = near((now.y - was.y) * now.z, 0, 3);
      }
      report(
        "a phone turned with a sheet open or under the finger: the sheet stands whole, its head answers the next tap",
        all(r),
        { ...r, last: s },
      );
    },
  },
];
