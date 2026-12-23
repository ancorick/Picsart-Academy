// The snow: the floor's own, all over it whatever the camera has just looked at, and on both floors when both are shown.
import { sleep } from "../lib/chrome.mjs";

export default [
  {
    name: "snow",
    url: "&snow=1",
    async run(p, report) {
      await p.ready();
      await p.home(1);
      // (how wide the flakes lie on the screen, the outer tenth left out)
      const wide = () => p.eval(`(() => { const x = __office.snow().map(q => q[0]).sort((a, b) => a - b); return x.length < 50 ? 0 : x[Math.floor(x.length * .95)] - x[Math.floor(x.length * .05)]; })()`);
      const before = await wide(),
        z = await p.eval(`__office.camera.stop(); __office.cam.z`);
      await p.eval(`__office.cam.z = ${z} * 5; 1`);
      await sleep(1500);
      await p.eval(`__office.cam.z = ${z}; 1`);
      await sleep(300);
      // (in half a minute all the flakes have fallen anew, wherever they were left: not waited for)
      const after = await p.waitFor(wide, w => w > before * 0.8, 1000);
      report("snow: all over the floor after zooming in and out", before > 300 && after > before * 0.8, { before, after });
    },
  },
  {
    name: "snow, both floors",
    url: "&snow=1",
    async run(p, report) {
      await p.ready();
      const r = {};
      for (const n of [2, 1]) {
        await p.home(n);
        await p.press("3", "Digit3", 51);
        await p.waitFor(p.state, s => s.both.on);
        await sleep(1000);
        await p.still();
        // (where each will land, within a tile or two of a floor's box)
        const land = () =>
            p.json(`(() => {
              const { b1, b2 } = __office.bothBoxes(), pad = 70 * __office.cam.z, all = __office.snow(true), on = (b, q) => q[0] >= b[0] - pad && q[0] <= b[2] + pad && q[1] >= b[1] - pad && q[1] <= b[3] + pad,
                two = all.filter(q => on(b2, q)).length, one = all.filter(q => on(b1, q) && !on(b2, q)).length;
              return { n: all.length, two, one, out: all.length - two - one };
            })()`),
          lies = a => a.n > 100 && a.out <= a.n * 0.02 && a.two > a.n * 0.15 && a.one > a.n * 0.15;
        r[n] = await p.waitFor(land, lies, 1000);
        r[`ok${n}`] = lies(r[n]);
        await p.press("Escape", "Escape", 27);
        await p.waitFor(p.state, s => !s.both.shown);
      }
      report("snow with both floors at once: on each floor where it is drawn, entered from either", r.ok2 && r.ok1, r);
    },
  },
];
