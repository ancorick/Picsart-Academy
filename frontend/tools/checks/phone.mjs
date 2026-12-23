// A phone: it opens, the first moments, fingers and what is looked at closely, a double press. (The first moments go by the
// page's clock, which is held here: at so many ms the map is so far, however busy the computer.)
import { sleep } from "../lib/chrome.mjs";

const size = { w: 440, h: 950 };
const CLOCK = `(() => {
  const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  let held = null;
  performance.now = () => held ?? now();
  window.requestAnimationFrame = f => raf(t => f(held ?? t));
  // (only on from where it was: a clock that goes back is no clock)
  window.__clock = ms => (held = (held ?? now()) + ms);
})();`;

export default [
  {
    name: "a phone",
    size,
    before: CLOCK,
    async run(p, report) {
      await p.ready();
      await sleep(1500);
      await p.picture(p.out("phone.png"));
      // a frame at every 50 ms on, as they come to a visitor; then how much of the picture is not the sky
      const on = ms => p.eval(`(async () => { for (let left = ${ms}; left > 0; left -= 50) { __clock(Math.min(50, left)); await new Promise(requestAnimationFrame); } await new Promise(requestAnimationFrame); return 1; })()`),
        ink = () => p.keep("ink");
      await p.eval(`__clock(0); __office.still(true); 1`);
      const r = { still: await ink() };
      await p.eval(`__office.intro(); 1`);
      await on(33);
      r.start = await ink();
      await on(900);
      r.mid = await ink();
      await on(4000);
      r.end = await ink();
      r.over = !(await p.state()).intro;
      report(
        "the first moments: the map comes piece by piece and stands whole",
        r.still > 0.1 && r.start < r.still * 0.15 && r.mid > r.start && Math.abs(r.end - r.still) < r.still * 0.05 && r.over,
        r,
      );
    },
  },
  {
    // A room by its plate, then a tap beside it: let go, its card shut with it (a finger has no hover after the tap to shut it
    // by: it stayed open). A mouse left on the map over someone, then a finger down elsewhere: where the mouse was is not
    // looked at any more (the tip of whoever was under it kept coming up)
    name: "a phone's fingers",
    size,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const is = async good => good(await p.waitFor(p.state, good));
      // points of the map itself, nothing of the page over them: a plate whole on the screen; a place with no plate, no card
      // and nobody on it; someone standing still, clear of the plates, no one else near
      const find = () =>
        p.json(`(() => {
          const o = __office, { W, H, hud } = o.state(), plates = o.plates(), all = o.people().filter(r => r.hit), low = H - hud - 60,
            map = (x, y) => !!document.elementFromPoint(x, y)?.closest("#map"),
            on = (x, y) => plates.some(q => x >= q.x - 6 && x <= q.x + q.w + 6 && y >= q.y - 6 && y <= q.y + q.h + 6),
            q = plates.find(q => q.x > 10 && q.x + q.w < W - 10 && q.y > 100 && q.y + q.h < low && map(q.x + q.w / 2, q.y + q.h / 2)),
            still = new Set(o.world.robots.filter(r => !r.moving).map(r => r.key));
          let free = null;
          for (let y = 110; y < low && !free; y += 23) for (let x = 20; x < W - 20 && !free; x += 17)
            if (map(x, y) && !on(x, y) && !all.some(({ hit: h }) => Math.hypot(h.x - x, h.y - y) < h.r + 6)) free = [x, y];
          const r = all.find(({ key, hit: h }) => still.has(key) && h.x > 20 && h.x < W - 20 && h.y > 110 && h.y < low && map(h.x, h.y) && !on(h.x, h.y) && !all.some(b => b.key !== key && Math.hypot(b.hit.x - h.x, b.hit.y - h.y) < b.hit.r + h.r));
          return { plate: q ? [q.x + q.w / 2, q.y + q.h / 2, q.key] : null, free, person: r ? [r.hit.x, r.hit.y] : null };
        })()`);
      const r = {};
      let f = await p.waitFor(find, f => f.plate);
      if (f.plate) await p.tap(f.plate[0], f.plate[1]);
      r.opened = !!f.plate && (await is(s => s.room === f.plate[2] && s.card === f.plate[2]));
      await sleep(500);
      await p.still();
      await p.picture(p.out("phone-room.png"));
      f = await p.waitFor(find, f => f.free);
      if (f.free) await p.tap(f.free[0], f.free[1]);
      r.shut = !!f.free && (await is(s => s.room === null && s.card === null));
      await p.home(1);
      f = await p.waitFor(find, f => f.person && f.free);
      if (f.person) await p.move(f.person[0], f.person[1]);
      r.mouse = !!f.person && (await is(s => s.tip && s.hoverAt));
      if (f.free) await p.tap(f.free[0], f.free[1]);
      r.finger = !!f.free && (await is(s => !s.tip && !s.hoverAt));
      report("a phone's fingers: a tap beside the room looked at shuts its card, a mouse left on the map is let go", r.opened && r.shut && r.mouse && r.finger, { ...r, f });
    },
  },
  {
    // the wardrobe shut by a double press: the second one is not the map's, which is under the finger by then
    name: "a phone's double press",
    size,
    async run(p, report) {
      await p.ready();
      await p.push("#settings-btn");
      await sleep(60);
      await p.push("[data-open=me]");
      const open = () => p.eval(`!!document.querySelector("#wardrobe")?.open`);
      await p.waitFor(open);
      await sleep(600);
      const [x, y] = await p.eval(
          `(() => { window.__heard = 0; document.addEventListener("click", e => { if (e.isTrusted) __heard++; }); const b = document.querySelector(".wd-shut").getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`,
        ),
        heard = () => p.eval(`__heard`);
      await p.tap(x, y, 25);
      await sleep(60);
      await p.tap(x, y, 25);
      await sleep(1000);
      const twice = await heard(),
        left = await open();
      await p.tap(x, y, 25);
      const later = await p.waitFor(heard, n => n > twice, 5000);
      report("a phone's double press on the wardrobe's cross: the second is not the map's", !left && twice === 1 && later === 2, { open: left, twice, later });
    },
  },
];
