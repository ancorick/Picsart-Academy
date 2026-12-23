// The map's picture comes back to what it was: after a round of turns, of qualities, of floors made anew, after the graphics
// card was lost; and nothing is left behind in its memory. The picture is taken without what moves by the clock.
import { sleep } from "../lib/chrome.mjs";

// % of the pixels. Plants in the wind and the laptops' screens go by the clock: .04-.07 by themselves; the old page has more of
// the kind, and cannot leave it out.
const SAME = 0.15,
  SAME_OLD = 0.3;
const settled = p => p.eval(`__office.settled().then(() => 1)`);
async function calm(p) {
  await p.home(1);
  await p.eval(`__office.still(true); __office.show({ snow: false, effects: false }); 1`);
  await settled(p);
}
const memory = p => p.eval(`(({ geometries, textures, programs }) => ({ geometries, textures, programs }))(__office.stats())`);

export default [
  {
    name: "turning",
    url: "&snow=0",
    async run(p, report) {
      await p.ready();
      await calm(p);
      const ink = await p.keep("was"),
        from = await p.cam(),
        r = [];
      for (let k = 0; k < 4; k++) {
        await p.push("[data-act=left]");
        await sleep(100);
        await p.still();
        await settled(p);
        // (the camera's spring lets go within .2 % of the whole floor's zoom, on both sites: a pixel or two at the edge)
        if (k === 3) {
          const c = await p.cam();
          r.push(Math.abs(c.z / from.z - 1), Math.hypot(c.x - from.x, c.y - from.y));
          await p.home(1);
          await settled(p);
        }
        await p.keep(`turn${k}`);
        r.push(await p.differ("was", `turn${k}`));
      }
      const [q1, q2, q3, zoom, moved, whole] = r;
      report("a quarter turn four times over is the same picture, the ones between are others", ink > 0.1 && whole <= (p.old ? SAME_OLD : SAME) && [q1, q2, q3].every(v => v > 5), { ink, quarters: [q1, q2, q3], whole });
      report("and the camera is back where it was", zoom < 0.003 && moved < 1, { zoom, moved });
    },
  },
  {
    // (each quarter drawn over the last one's light would be brighter and wider with every turn)
    name: "light behind the house",
    url: "&snow=0",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      await calm(p);
      // how much lighter than the sky it is by the outermost corners of the floors' rooms, and where it is over
      const light = floors =>
        p.eval(`(() => {
          const c = __office.shot(), g = c.getContext("2d", { willReadFrequently: true }), k = c.width / __office.state().W, z = __office.cam.z,
            at = (x, y) => { const d = g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data; return d[0] + d[1] + d[2] - (22 + 35 + 59); },
            near = [], far = [], ends = [];
          for (const n of ${JSON.stringify(floors)}) {
            const pts = __office.worlds.get(n).L.rooms.flatMap(r => [[r.i0, r.j0], [r.i0 + r.w, r.j0], [r.i0, r.j0 + r.d], [r.i0 + r.w, r.j0 + r.d]]).map(([i, j]) => __office.project(i, j, 0, n));
            for (const s of [-1, 1]) {
              const [x, y] = pts.reduce((a, b) => (s * b[0] > s * a[0] ? b : a));
              near.push(at(x + s * 30 * z, y));
              ends.push([s, x, y]);
            }
          }
          for (const s of [-1, 1]) {
            const [, x, y] = ends.filter(e => e[0] === s).reduce((a, b) => (s * b[1] > s * a[1] ? b : a)), to = x + s * 280 * z;
            if (to > 0 && to < __office.state().W) far.push(at(to, y));
          }
          return { near, far };
        })()`);
      const look = async (name, floors, spread) => {
        const near = [], far = [];
        for (let q = 0; q < 4; q++) {
          const l = await light(floors);
          near.push(...l.near);
          far.push(...l.far);
          await p.push("[data-act=left]");
          await sleep(100);
          await p.still();
          await settled(p);
        }
        const lo = Math.min(...near), hi = Math.max(...near);
        report(`${name}: light by both outer corners at all four turns, as much at each`, lo > 25 && hi / lo < spread, { near });
        // (one floor fills the screen: there is no further off)
        if (floors.length > 1) report(`${name}: further off there is the sky alone`, far.length === 8 && far.every(v => Math.abs(v) <= 3), { far });
      };
      await look("floor 1", [1], 1.35);
      await p.home(2);
      await settled(p);
      await look("floor 2", [2], 1.6);
      await p.press("3", "Digit3", 51);
      await p.waitFor(p.state, s => s.both.on);
      await sleep(900);
      await settled(p);
      await p.picture(p.out("glow-both.png"));
      // (the floors' own plates stand by their corners)
      await p.eval(`__office.show({ labels: false }); 1`);
      await look("both floors", [1, 2], 1.6);
    },
  },
  {
    name: "context lost",
    url: "&snow=0",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      await calm(p);
      const ink = await p.keep("was");
      await p.eval(`window.__lost = __office.loseContext(); 1`);
      await sleep(500);
      const lost = (await p.state()).lost;
      await p.eval(`__lost.restore(); 1`);
      const back = await p.waitFor(p.state, s => !s.lost);
      await settled(p);
      await p.keep("now");
      const off = await p.differ("was", "now");
      await p.picture(p.out("context-back.png"));
      report("the graphics card lost for half a second: the same picture comes back", ink > 0.1 && lost && !back.lost && off <= SAME, { ink, lost, off });
      await p.eval(`window.__lost = __office.loseContext(); 1`);
      const card = await p.waitFor(() => p.eval(`[...document.querySelectorAll(".hello")].map(e => e.textContent).join()`), t => t.includes("WebGL недоступен"), 12000);
      report("lost and not back: a card says so", card.includes("Видеокарта перестала отвечать"), card);
      await p.press("k", "KeyK", 75, { modifiers: 2 });
      report("lost and not back: the panels work", await p.waitFor(() => p.eval(`document.querySelector(".search")?.offsetWidth > 0`), Boolean, 5000));
    },
  },
  {
    name: "quality",
    url: "&snow=0",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      await calm(p);
      const pass = async (q, name) => {
        await p.eval(`__office.quality("${q}"); 1`);
        await p.waitFor(p.state, s => s.quality === q);
        await settled(p);
        return { q, ink: await p.keep(name), was: (await p.state()).quality, ...(await memory(p)) };
      };
      const rows = [];
      for (const round of [1, 2]) for (const q of ["high", "medium", "low"]) rows.push(await pass(q, `${q}${round}`));
      rows.push(await pass("high", "end"));
      const off = await p.differ("high1", "end"),
        programs = rows.map(r => r.programs);
      report("high, medium, low and back: each shows the map, the last is as the first", rows.every(r => r.ink > 0.1 && r.was === r.q) && off <= SAME, { off, inks: rows.map(r => r.ink) });
      report("the second round of qualities makes no new shaders", Math.max(...programs.slice(3)) <= Math.max(...programs.slice(0, 4)), programs);
    },
  },
  {
    name: "no leak",
    url: "&snow=0",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      await calm(p);
      const round = async times => {
        for (let k = 0; k < times; k++) {
          await p.eval(`__office.setFloor(${(k % 2) + 1 === 1 ? 2 : 1}); 1`);
          await sleep(250);
        }
        await p.home(1);
        await p.push("[data-act=admin]");
        await sleep(600);
        await p.push(".house-admin:not([hidden]) .ha-item");
        await sleep(200);
        for (let k = 0; k < times; k++) {
          const rev = await p.eval(`__office.world.rev`);
          await p.eval(`document.querySelector(".house-admin:not([hidden]) .ha-sel .ha-row button").click(); 1`);
          if ((await p.waitFor(() => p.eval(`__office.world.rev`), v => v !== rev)) === rev) throw new Error("the floor was not made anew");
          await p.frames(2);
        }
        await p.push("[data-act=admin]");
        await sleep(500);
        for (let k = 0; k < times / 4; k++) {
          await p.push("#settings-btn");
          await sleep(60);
          await p.push("[data-open=me]");
          await p.waitFor(() => p.eval(`!!document.querySelector("#wardrobe")?.open`));
          await sleep(300);
          await p.push(".wd-shut");
          await p.waitFor(() => p.eval(`!document.querySelector("#wardrobe")?.open`));
          await sleep(300);
        }
        await p.home(1);
        await settled(p);
        return memory(p);
      };
      // (4 and 20: of each an even number, the floor and the turned table end as they were)
      const first = await round(4),
        last = await round(20);
      report("20 changes of floor, 20 floors made anew, the wardrobe opened 5 times: nothing is left behind", last.geometries <= first.geometries && last.textures <= first.textures, { first, last });
    },
  },
];
