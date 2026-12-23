// The long run of everything, and a lesson as the schedule has it. The rules of life themselves (nobody teleports, the
// stairs, twelve minutes of lessons) are src/sim's own tests.
import { NOW, sleep } from "../lib/chrome.mjs";

export default [
  {
    name: "the long run",
    async run(p, report) {
      await p.ready();
      // (those who are where a chair of the plan is: sitting on it, or standing there)
      const seated = await p.json(`[...__office.worlds.values()].map(w => {
        const chairs = w.L.seats.filter(s => !s.standing), all = w.robots,
          there = all.filter(r => !r.moving && !r.worker && !r.out && chairs.some(s => Math.hypot(s.i - r.i, s.j - r.j) < .3));
        return { floor: w.n, people: all.length, sitting: there.filter(r => r.seat).length, standing: there.filter(r => !r.seat).length };
      })`);
      report("as the page opens everybody at a chair sits on it", seated.every(f => f.sitting > 5 && f.standing === 0), seated);
      // (as many as there are places for: 47 and 43, the teachers are none of the plan's; a floor whose seats went missing had 18 people fewer, and looked fine)
      report("the floors are full of people", seated.length === 2 && seated.every(f => f.people >= 42), seated);
      const errs = await p.eval(`(async () => {
        const sl = ms => new Promise(r => setTimeout(r, ms)), o = __office, errs = [], push = async (s, ms) => { document.querySelector(s).click(); await sl(ms); };
        addEventListener("error", e => errs.push("ERR " + e.message));
        addEventListener("unhandledrejection", e => errs.push("REJ " + (e.reason?.message ?? e.reason)));
        o.setFloor(2); await sl(2500); o.setFloor(1); await sl(2500);
        for (let k = 0; k < 30; k++) { o.step(10); await sl(20); }
        await sl(1000);
        await push("[data-act=time]", 800);
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        for (const v of ["600", "990", "1100"]) { const s = document.getElementById("tb-slider"); set.call(s, v); s.dispatchEvent(new Event("input", { bubbles: true })); await sl(900); }
        await push(".tb-now", 500);
        await push("[data-act=admin]", 1200); await push("[data-act=admin]", 500);
        for (const a of ["left", "left", "left", "left", "in", "out", "fit"]) await push("[data-act=" + a + "]", 700);
        o.setFloor(2); for (let k = 0; k < 4; k++) await push("[data-act=right]", 700);
        o.setFloor(1);
        await push(".tb-close", 0);
        // (the frames go on: a map standing still throws nothing)
        const z = o.cam.z; document.querySelector("[data-act=in]").click();
        for (let t = 0; t < 100 && !(o.cam.z > z); t++) await sl(100);
        if (!(o.cam.z > z)) errs.push("the map stands still");
        return errs;
      })()`);
      report("no errors on the map (floors, a long walk, time, admin, turns, zoom)", !errs.length, errs.slice(0, 3).join(" | "));
      for (const n of [1, 2]) {
        await p.home(n);
        const drawn = await p.eval(`__office.people().length`);
        report(`the people of floor ${n} are drawn`, drawn > 20, { drawn });
        await p.picture(p.out(`floor${n}.png`));
      }
    },
  },
  {
    name: "a lesson",
    async run(p, report) {
      await p.ready();
      // (as the made-up schedule of lib/chrome.mjs has it: on this Tuesday at 14:10)
      const taught = () =>
        p.json(`[...__office.worlds.values()].flatMap(w => {
          const by = new Map(w.robots.map(r => [r.key, r]));
          return [...w.lessons].map(([room, l]) => {
            const at = w.L.rooms.filter(r => r.name === room), inside = r => at.some(o => r.i >= o.i0 && r.i <= o.i0 + o.w && r.j >= o.j0 && r.j <= o.j0 + o.d);
            return { room, group: l.group, called: l.people.length, there: l.people.filter(k => by.has(k) && inside(by.get(k))).length };
          });
        })`);
      await p.eval(`__office.moment(new Date(${NOW})); 1`);
      await p.eval(`(async () => { for (let k = 0; k < 12; k++) { __office.step(10); await new Promise(r => setTimeout(r, 30)); } })()`);
      // (only now: before it a lesson of the page's own hour may be on)
      const on = await p.waitFor(taught, l => l.length > 0);
      const then = await p.waitFor(taught, l => l.length > 0 && l.every(r => r.there > 0), 8000);
      report("the lessons of a picked moment are on, somebody at each", on.length > 0 && then.length === on.length && then.every(r => r.there > 0), then);
      // the lesson on now in the logs' list of the day: a row among the others, not laid over the panel
      await p.push("#logs-btn");
      await p.push('.lg-tab[data-tab="day"]');
      const row = await p.waitFor(
        () =>
          p.json(`(() => {
            const li = document.querySelector(".lg-day li.lg-now"), list = li?.parentElement;
            if (!li) return null;
            const a = li.getBoundingClientRect(), b = list.getBoundingClientRect();
            return { position: getComputedStyle(li).position, inside: a.height > 0 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1 };
          })()`),
        Boolean,
        8000,
      );
      report("the lesson on now stands in its row of the logs", row?.position === "static" && row.inside, row);
      await p.push("#logs-btn");
      await p.eval(`__office.moment(new Date(${NOW + 14 * 3600e3})); 1`);
      const after = await p.waitFor(taught, l => !l.length, 8000);
      report("at night there are none", !after.length, after);
      await sleep(200);
    },
  },
];
