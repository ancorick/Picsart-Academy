// What goes wrong only on the way: the camera with somebody on the stairs, a flight to the other floor, the floors turned
// round half-way, the graphics card lost in a flight, a page put away for ten minutes or left open for days. Every step is
// reckoned by the page's own time and not by frames: a late frame's step is long and right, a jump is one time cannot tell of.
import { sleep } from "../lib/chrome.mjs";

const sites = ["new"];
/** In the page: every frame's moment and what `ask` (a function there) gives, till stopRecord(). */
const RECORD = `window.__record = ask => { const rows = []; let on = true;
  const next = t => { if (!on) return; rows.push([t, ask()]); requestAnimationFrame(next); };
  requestAnimationFrame(next); window.__stopRecord = () => { on = false; return rows; }; };`;
const record = (p, ask) => p.eval(`__record(${ask}); 1`);
const recorded = p => p.json(`__stopRecord()`);
/**
 * The longest step of points [x, y] (null: not there), and how much of it time does not tell of: over `speed` px a second.
 * (the page's frame may be drawn before or after this one looks: the longer of two frames' times is counted; and it goes
 * by the moment it is worked out, a few ms after the one the browser gives it)
 */
const LAG = 6;
function steps(rows, speed) {
  let most = 0,
    over = 0,
    ms = 0;
  for (let k = 1; k < rows.length; k++) {
    const [t, a] = rows[k],
      [t0, b] = rows[k - 1];
    if (!a || !b || a[0] === null || b[0] === null) continue;
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      time = Math.max(t - t0, k > 1 ? t0 - rows[k - 2][0] : 0, k + 1 < rows.length ? rows[k + 1][0] - t : 0) + LAG;
    if (d > most) [most, ms] = [d, time];
    over = Math.max(over, d - (speed * time) / 1000);
  }
  return { most, ms, over, frames: rows.length };
}
const settled = p => p.eval(`__office.settled().then(() => 1)`);
const zoomed = "__office.cam.z > __office.camera.fitZ() * 1.3";

/** Life put on till somebody sets foot on the stairs, on their way up or down; their key. */
const onStairs = (p, up) =>
  p.eval(`(() => { const o = __office;
    let was = new Set(o.flyers.map(f => f.key));
    for (let k = 0; k < 40000; k++) {
      const low = new Set(o.worlds.get(1).robots.map(r => r.key));
      for (let n = 0; n < 5; n++) {
        o.step(.1);
        const f = o.flyers.find(f => !was.has(f.key) && low.has(f.key) === ${up});
        if (f) return f.key;
        was = new Set(o.flyers.map(f => f.key));
      }
    }
    return null; })()`);

export default [
  {
    name: "followed on the stairs",
    url: "&snow=0",
    sites,
    before: RECORD,
    async run(p, report) {
      await p.ready();
      for (const up of [true, false]) {
        const from = up ? 1 : 2,
          to = 3 - from,
          way = up ? "up" : "down";
        await p.home(from);
        const key = await onStairs(p, up);
        if (!key) {
          report(`somebody followed ${way} the stairs`, null, "nobody took them");
          continue;
        }
        await p.frames(3); // (drawn where they are now: life was put on by minutes between two frames)
        await p.eval(`__office.follow(${JSON.stringify(key)}); 1`);
        // (come to them first: the flight is another check's)
        await p.waitFor(p.state, s => s.tracking && !s.moving);
        await record(p, `() => { const o = __office, s = o.state(), all = [...o.worlds.values()].flatMap(w => w.robots).concat(o.flyers), r = all.find(r => r.key === ${JSON.stringify(key)});
          const [x, y] = o.project(r.i, r.j, r.z, r.floor); return [x - s.W / 2, y - s.H / 2, s.floor, r.floor, s.person === ${JSON.stringify(key)}]; }`);
        const there = await p.waitFor(
          () => p.eval(`(() => { const o = __office; return o.state().floor === ${to} && o.worlds.get(${to}).robots.some(r => r.key === ${JSON.stringify(key)}); })()`),
          Boolean,
          25000,
        );
        await sleep(400);
        const rows = await recorded(p),
          floors = [...new Set(rows.map(r => r[1][2]))],
          off = Math.max(...rows.map(([, r]) => Math.hypot(r[0], r[1]))),
          // (where they are is known by steps of life, ten a second: a step's walk on the screen at once)
          s = steps(rows, 600);
        report(
          `somebody followed ${way} the stairs: the floor changes once with them, they stay by the screen's middle, nothing jumps`,
          there && floors.join() === `${from},${to}` && rows.every(r => r[1][4]) && off < 160 && s.over < 20,
          { key, floors, off, ...s },
        );
      }
    },
  },
  {
    name: "flight to the other floor",
    url: "&snow=0",
    sites,
    before: RECORD,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const go = async (name, floor) => {
        await record(p, `() => { const { x, y, z } = __office.cam; return [x, y, z, __office.state().floor]; }`);
        await p.frames(3); // (the floor left is seen in the record, however busy the computer)
        await p.press("k", "KeyK", 75, { modifiers: 2 });
        await p.waitFor(() => p.eval(`document.activeElement === document.querySelector(".search input")`));
        await p.set(".search input", name);
        await p.waitFor(() => p.eval(`!!document.querySelector(".sr-list li")?.textContent.toLowerCase().startsWith("${name}")`));
        await p.press("Enter", "Enter", 13);
        await p.waitFor(async () => (await p.state()).floor === floor && (await p.eval(zoomed)));
        await p.still();
        const rows = await recorded(p),
          first = rows.findIndex(r => r[1][3] === floor),
          flight = rows.slice(Math.max(0, first)),
          [, from] = flight[0],
          to = flight.at(-1)[1],
          whole = Math.hypot(to[0] - from[0], to[1] - from[1]),
          // the flight's own top speed: 2 / .55 s of its whole length; of the zoom the same
          s = steps(flight.map(([t, r]) => [t, [r[0], r[1]]]), (whole * 2) / 0.55),
          z = steps(flight.map(([t, r]) => [t, [r[2], 0]]), (Math.abs(to[2] - from[2]) * 2) / 0.55);
        report(`a flight to ${name}, floor ${floor}: no step of the camera longer than its time`, first > 0 && whole > 30 && s.over < 2 && z.over < 0.02, {
          first,
          whole,
          ...s,
          px: s.most * to[2],
          zoom: z.most,
          zoomOver: z.over,
        });
      };
      await go("alan turing", 2);
      await go("kitchen", 1);
    },
  },
  {
    name: "both floors turned round half-way",
    url: "&snow=0",
    sites,
    before: RECORD,
    async run(p, report) {
      await p.ready();
      const TELL = `() => { const o = __office, s = o.state(), b = o.bothBoxes(); return b && s.both.shown ? [b.b2[0], b.b2[1], b.b1[0], b.b1[1], s.both.lift] : null; }`;
      for (const from of [1, 2])
        for (const key of ["1", "2", "3"]) {
          await p.home(from);
          await record(p, TELL);
          // (in the page, by its own frames: the floors take 760 ms, a word from here may come later than that)
          await p.eval(`(async () => {
            const hit = k => window.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: "Digit" + k, bubbles: true })), on = document.activeElement?.blur();
            hit("3");
            const t0 = performance.now(), frame = () => new Promise(r => requestAnimationFrame(r));
            let t = 0;
            while (!__office.state().both.on) { if (performance.now() - t0 > 5000) throw new Error("3 did nothing"); await frame(); }
            for (let was = performance.now(); t < 380; ) { await frame(); const now = performance.now(); t += Math.min(100, now - was); was = now; }
            hit("${key}");
          })()`);
          const to = key === "3" ? from : Number(key),
            end = await p.waitFor(p.state, s => !s.both.on && !s.both.shown && s.floor === to);
          await p.still();
          const rows = await recorded(p),
            parts = rows.filter(r => r[1]);
          // the second floor and the first, each by its corner: over the fastest either may go
          const range = k => Math.max(...parts.map(r => r[1][k])) - Math.min(...parts.map(r => r[1][k])),
            two = steps(rows.map(([t, r]) => [t, r && [r[0], r[1]]]), (3.2 * Math.hypot(range(0), range(1))) / 0.55),
            one = steps(rows.map(([t, r]) => [t, r && [r[2], r[3]]]), (3.2 * Math.hypot(range(2), range(3))) / 0.55);
          report(`3 on floor ${from}, then ${key} half-way: floor ${to}, neither floor jumps`, end.floor === to && !end.both.shown && parts.length > 5 && two.over < 5 && one.over < 5, {
            floor: end.floor,
            two,
            one,
          });
        }
    },
  },
  {
    name: "two floors' keys in one frame",
    url: "&snow=0",
    sites,
    async run(p, report) {
      await p.ready();
      const hit = keys =>
        p.eval(`for (const k of ${JSON.stringify(keys)}) window.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: "Digit" + k, bubbles: true })); 1`);
      for (const keys of [["2", "1"], ["2", "1", "2"], ["3", "2", "1"], ["3", "3"]]) {
        await p.home(1);
        const was = await p.cam();
        await hit(keys);
        await settled(p);
        const s = await p.state(),
          c = await p.cam(),
          last = keys.at(-1) === "3" ? 1 : Number(keys.at(-1)),
          // (the camera is home again, on whichever floor)
          home = c.z / c.fit;
        const ok = s.floor === last && !s.both.on && !s.both.shown && Math.abs(home - 1) < 0.01 && (last === 2 || Math.hypot(c.x - was.x, c.y - was.y) < 1);
        report(`${keys.join(", ")} within one frame: the last one holds`, ok, { floor: s.floor, both: s.both, home });
      }
    },
  },
  {
    name: "quality on the way",
    url: "&snow=0",
    sites,
    before: RECORD,
    async run(p, report) {
      await p.ready();
      const change = async (where, asWas) => {
        const ink = [];
        for (const q of ["medium", "low", "high"]) {
          await p.eval(`__office.quality("${q}"); 1`);
          await p.waitFor(p.state, s => s.quality === q);
          await p.frames(3);
          ink.push(await p.keep(q));
          ink.push(asWas(await p.state()) ? 1 : 0);
        }
        await settled(p);
        ink.push(await p.keep("end"));
        report(`the quality changed ${where}: the map is there all the time and stays as it was`, ink.every(v => v > 0.1), { ink });
      };
      await p.home(1);
      await p.eval(`__office.setFloor(2); 1`);
      await change("as the floors change", s => s.floor === 2 && !s.both.shown);
      await p.press("3", "Digit3", 51, { text: "3" });
      await p.waitFor(p.state, s => s.both.on);
      await change("as the floors part", s => s.both.on);
      const a = await p.json(`__office.bothBoxes()`);
      await change("with both floors shown", s => s.both.on);
      const b = await p.json(`__office.bothBoxes()`);
      report("both floors stand where they stood", !!a && !!b && [...a.b1, ...a.b2].every((v, k) => Math.abs(v - [...b.b1, ...b.b2][k]) < 1), { a, b });
      await p.press("Escape", "Escape", 27);
      const s = await p.waitFor(p.state, s => !s.both.shown);
      report("and Escape brings them together", s.floor === 2 && !s.both.shown);
    },
  },
  {
    name: "card lost in a flight",
    url: "&snow=0",
    sites,
    async run(p, report) {
      await p.ready();
      const lose = async (what, start, good) => {
        await p.home(1);
        await p.eval(`(async () => { const o = __office, frame = () => new Promise(r => requestAnimationFrame(r)); ${start}
          for (let k = 0; k < 6; k++) await frame();
          const lost = o.loseContext(); await new Promise(r => setTimeout(r, 300)); lost.restore(); })()`);
        await p.waitFor(p.state, s => !s.lost);
        await settled(p);
        const s = await p.state(),
          ink = await p.keep("now");
        report(`the graphics card lost ${what} and given back: it ends where it was going, the picture is there`, good(s) && !s.lost && ink > 0.1, { floor: s.floor, both: s.both, room: s.room, ink });
        await p.picture(p.out(`lost-${what.replaceAll(" ", "-")}.png`));
      };
      await lose("in a floor's change", `o.setFloor(2);`, s => s.floor === 2 && !s.both.shown);
      await lose("in a turn", `document.querySelector("[data-act=left]").click();`, s => s.floor === 1 && !s.moving);
      await lose("as the floors part", `window.dispatchEvent(new KeyboardEvent("keydown", { key: "3", code: "Digit3", bubbles: true }));`, s => s.both.on && s.both.lift > 0);
    },
  },
  {
    // The page's clocks are put on by ten minutes and its frames held: the same as a tab put away, in a moment.
    name: "hidden for ten minutes",
    url: "&snow=0",
    sites,
    before: `${RECORD}
      { let ahead = 0, away = false; const held = [], now = performance.now.bind(performance), date = Date.now, raf = window.requestAnimationFrame.bind(window);
        performance.now = () => now() + ahead; Date.now = () => date() + ahead;
        window.requestAnimationFrame = f => raf(t => away ? held.push(f) : f(t + ahead));
        for (const [name, value] of [["hidden", () => away], ["visibilityState", () => away ? "hidden" : "visible"]]) Object.defineProperty(document, name, { configurable: true, get: value });
        window.__away = on => { away = on; if (!on) { ahead += 600000; for (const f of held.splice(0)) window.requestAnimationFrame(f); } document.dispatchEvent(new Event("visibilitychange")); }; }`,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      await p.eval(`for (let k = 0; k < 20; k++) __office.step(1); 1`);
      const away = async (what, start) => {
        await p.eval(start);
        const r = await p.eval(`(async () => {
          const o = __office, frame = () => new Promise(r => requestAnimationFrame(r)),
            all = () => new Map([...o.worlds.values()].flatMap(w => w.robots).concat(o.flyers).filter(r => !r.out).map(r => [r.key, [r.i, r.j, r.floor]]));
          for (let k = 0; k < 6; k++) await frame();
          __away(true);
          await new Promise(r => setTimeout(r, 400));
          let was = all(), cam = { ...o.cam }, far = 0, who = "", moved = 0, camFar = 0, frames = 0, first = 0;
          __away(false);
          for (; frames < 40; frames++) {
            await frame();
            const now = all();
            for (const [key, a] of now) { const b = was.get(key); if (!b || a[2] !== b[2]) continue; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > .001) moved++; if (d > far) { far = d; who = key; } if (frames < 2) first = Math.max(first, d); }
            camFar = Math.max(camFar, Math.hypot(o.cam.x - cam.x, o.cam.y - cam.y) * o.cam.z);
            was = now; cam = { ...o.cam };
          }
          return { far, first, who, moved, camFar };
        })()`);
        await settled(p).catch(() => {});
        const s = await p.state();
        return [what, r, s];
      };
      const [, r, s] = await away("standing", "1");
      // (a step of life is .1 s: .5 of a tile is faster than anybody runs)
      report("hidden for ten minutes: shown again, people go on from where they were", r.moved > 0 && r.far < 0.5 && r.camFar < 1 && !s.moving, r);
      const [, f, t] = await away("in a change of floors", "__office.setFloor(2); 1");
      report("hidden in a change of floors: it comes to its end", t.floor === 2 && !t.both.shown && !t.moving && f.far < 0.5, f);
    },
  },
  {
    // (the shaders' numbers are 32 bits: a clock never begun anew goes by steps of 31 ms after five days)
    name: "open for days",
    url: "&snow=0",
    sites,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      await p.eval(`__office.still(true); __office.show({ effects: false }); 1`);
      await settled(p);
      const wrap = 200 * Math.PI,
        ink = await p.keep("was"),
        fine = await p.eval(`__office.uptime(${wrap * 688})`);
      await p.keep("days");
      const same = await p.differ("was", "days");
      report("five days open: the shaders' clock is as fine as at first, the plants are where they would be", ink > 0.1 && fine < 0.001 && same < 0.15, { fine, same });
      await p.eval(`__office.still(false); 1`);
      const who = await p.json(`__office.people().find(r => r.hit)?.key ?? null`);
      report("and somebody can still be followed", await p.eval(`__office.follow(${JSON.stringify(who)})`));
    },
  },
  {
    name: "thirty changes of floor",
    url: "&snow=0",
    sites,
    async run(p, report) {
      await p.ready();
      await p.home(1);
      await p.eval(`__office.still(true); 1`);
      await p.send("Performance.enable");
      const round = async times => {
          for (let k = 0; k < times; k++) {
            await p.eval(`__office.setFloor(${k % 2 ? 1 : 2}); 1`);
            await p.waitFor(p.state, s => s.floor === (k % 2 ? 1 : 2));
            await p.frames(4);
          }
          await p.home(1);
          await settled(p);
          await sleep(2600); // (the frame left is let go two seconds after its last use)
          await p.send("HeapProfiler.collectGarbage");
          const { metrics } = (await p.send("Performance.getMetrics")).result,
            of = name => metrics.find(m => m.name === name).value,
            { geometries, textures } = await p.json(`__office.stats()`);
          return { geometries, textures, listeners: of("JSEventListeners"), nodes: of("Nodes") };
        },
        first = await round(6),
        last = await round(30);
      report(
        "30 changes of floor leave no textures, geometries, listeners or elements behind",
        last.geometries <= first.geometries && last.textures <= first.textures && last.listeners <= first.listeners + 2 && last.nodes <= first.nodes + 60,
        { first, last },
      );
    },
  },
];
