// The admin panel's editor: an item copied, turned and taken away, the floor made anew each time and its people left where
// they were. The first item of its list; the buttons under its fields are turn, copy, remove. (A chair taken away takes its
// place with it: src/office's own tests.)
import { sleep } from "../lib/chrome.mjs";

export default [
  {
    name: "the editor",
    async run(p, report) {
      await p.ready();
      const floors = [],
        moved = [];
      // (life stands meanwhile: a busy computer makes a floor in seconds, and those called to a lesson run far in them)
      await p.eval(`__office.still(true); 1`);
      for (const n of [1, 2]) {
        await p.home(n);
        await p.push("[data-act=admin]");
        await sleep(800);
        const f = { floor: n, panel: await p.eval(`[...document.querySelectorAll(".house-admin")].some(e => !e.hidden && e.offsetWidth > 0)`), made: 0, solids: [], items: [] };
        floors.push(f);
        if (!f.panel) continue;
        const count = async () => f.items.push(await p.eval(`document.querySelectorAll(".house-admin:not([hidden]) .ha-item").length`)),
          size = () => p.eval(`[...document.querySelectorAll(".house-admin:not([hidden]) .ha-sel input[type=number]")].map(i => i.value).join()`),
          places = () => p.json(`[...__office.worlds.values()].flatMap(w => w.robots.map(r => ({ key: r.key, n: w.n, i: r.i, j: r.j, sits: !!r.seat, moving: r.moving })))`);
        const press = async k => {
          const rev = await p.eval(`__office.world.rev`),
            before = new Map((await places()).map(r => [r.key, r]));
          await p.eval(`document.querySelectorAll(".house-admin:not([hidden]) .ha-sel .ha-row button")[${k}].click(); 1`);
          if ((await p.waitFor(() => p.eval(`__office.world.rev`), v => v !== rev)) !== rev) f.made++;
          const after = (await places()).filter(r => before.has(r.key) && before.get(r.key).n === r.n),
            far = after.filter(r => Math.hypot(r.i - before.get(r.key).i, r.j - before.get(r.key).j) > 4),
            stood = after.filter(r => before.get(r.key).sits && !r.sits && !r.moving);
          moved.push({ people: before.size, kept: after.length, thrown: far.length, stood: stood.length });
          await sleep(300);
          f.solids.push(await p.eval(`__office.world.solids`));
        };
        await p.push(".house-admin:not([hidden]) .ha-item");
        await sleep(400);
        await count();
        await press(1); // a copy (it is the one chosen now)
        await count();
        const was = await size();
        await press(0);
        f.turned = (await size()) !== was; // its length and its width changed about
        await press(2);
        await count();
        await p.push("[data-act=admin]");
        await sleep(500);
      }
      report(
        "the editor: an item copied, turned and removed remakes the floor",
        floors.every(f => f.panel && f.made === 3 && f.solids.every(n => n > 100) && f.items[1] === f.items[0] + 1 && f.items[2] === f.items[0] && f.turned),
        floors,
      );
      report(
        "the floor made anew leaves everybody where they were",
        moved.length === 6 && moved.every(m => m.people >= 90 && m.kept > m.people - 6 && m.thrown === 0 && m.stood === 0),
        moved,
      );
    },
  },
];
