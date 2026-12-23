// Visitors whose browser is not like ours: no WebGL 2, less motion wanted; a page left open; the two other pages.
import { sleep } from "../lib/chrome.mjs";

const NO_WEBGL2 = `for (const C of [HTMLCanvasElement, OffscreenCanvas]) {
  const get = C.prototype.getContext;
  C.prototype.getContext = function (kind, ...more) { return kind === "webgl2" ? null : get.call(this, kind, ...more); };
}`;

export default [
  {
    // signed in and out: as another tab tells of it
    name: "the admin's buttons",
    url: "&guest",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      await sleep(1000);
      const seen = () => p.eval(`["logs", "admin"].filter(a => document.querySelector(".hud [data-act=" + a + "]")).join() + "|" + !document.getElementById("logs").hidden + "|" + !!document.querySelector('.hud a[href="admin/"]')`),
        tell = how =>
          p.eval(`(() => { const k = "office-admin-token@" + new URLSearchParams(location.search).get("backend"); localStorage.${how}; dispatchEvent(new StorageEvent("storage", { key: k })); return 1; })()`),
        r = { guest: await seen() };
      await tell(`setItem(k, "made-up")`);
      r.admin = await p.waitFor(seen, v => v.startsWith("logs,admin"), 5000);
      await p.eval(`document.getElementById("logs-btn").click(); 1`);
      r.open = await p.waitFor(seen, v => v.includes("|true|"), 5000);
      await tell("removeItem(k)");
      r.out = await p.waitFor(seen, v => v === "|false|false", 5000);
      report(
        "the logs, the editor and the management page have buttons for a signed-in admin only; signed out, open logs are shut",
        r.guest === "|false|false" && r.admin === "logs,admin|false|true" && r.open === "logs,admin|true|true" && r.out === "|false|false",
        r,
      );
    },
  },
  {
    name: "no WebGL 2",
    before: NO_WEBGL2,
    sites: ["new"],
    async run(p, report) {
      const r = {};
      r.boot = await p.waitFor(() => p.eval(`document.readyState === "complete" && !document.getElementById("boot")`).catch(() => false));
      r.card = await p.waitFor(() => p.eval(`document.querySelector(".hello")?.textContent ?? ""`), t => t.includes("WebGL недоступен"), 5000);
      report("without WebGL 2 the loading card goes and another says why there is no map", r.boot && r.card.includes("В этом браузере не работает WebGL 2"), r);
      await p.picture(p.out("no-webgl.png"));
      await p.press("k", "KeyK", 75, { modifiers: 2 });
      const search = await p.waitFor(() => p.eval(`document.querySelector(".search")?.offsetWidth > 0`), Boolean, 5000);
      await p.set(".search input", "turing");
      const found = await p.waitFor(() => p.eval(`document.querySelector(".sr-list li")?.textContent ?? ""`), Boolean, 5000);
      await p.press("Escape", "Escape", 27);
      const now = await p.waitFor(() => p.eval(`document.querySelector(".now")?.textContent ?? ""`), Boolean, 5000);
      report("without WebGL 2 the search and the lessons are there", search && found.startsWith("Alan Turing") && !!now, { search, found, now: now.slice(0, 80) });
    },
  },
  {
    // floors change at once, both floors stand apart at once, no first moments, no snow
    name: "reduced motion",
    url: "&intro",
    prepare: p => p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }),
    async run(p, report) {
      await p.ready();
      const r = { intro: (await p.state()).intro, snow: await p.eval(`__office.snow().length`) };
      await p.eval(`__office.still(true); 1`);
      // (each floor seen once before: its people's pictures are made at its first showing, and come a little later)
      for (const n of [2, 1]) {
        await p.home(n);
        await p.eval(`__office.settled().then(() => 1)`);
      }
      await p.eval(`__office.setFloor(2); 1`);
      await p.frames(6);
      const at = await p.state();
      await p.keep("soon");
      await sleep(1500);
      await p.keep("late");
      // (small things that move by the clock are left: a floor half gone would be a tenth of the picture)
      r.floor = { n: at.floor, off: await p.differ("soon", "late") };
      await p.eval(`document.querySelector("[data-floor=both]").click(); 1`);
      await p.waitFor(p.state, s => s.both.on);
      await p.frames(6);
      const soon = (await p.state()).both.lift;
      await sleep(1500);
      r.both = { soon, late: (await p.state()).both.lift };
      report("with less motion: no first moments, no snow, floors change and part at once", !r.intro && r.snow === 0 && r.floor.n === 2 && r.floor.off < 1 && r.both.soon !== null && Math.abs(r.both.soon - r.both.late) < 0.01, r);
    },
  },
  {
    // a page left open asks for nothing but the clothes of people who came up or down the stairs
    name: "nothing asked for later",
    async run(p, report) {
      await p.ready();
      await p.eval(`__office.settled().then(() => 1)`);
      await sleep(8000);
      const files = () => p.eval(`performance.getEntriesByType("resource").filter(e => !/\\/backend\\/|\\/api\\//.test(e.name)).map(e => new URL(e.name).pathname)`),
        before = await files();
      for (let k = 0; k < 10; k++) {
        for (const act of ["in", "left", "out", "right"]) {
          await p.push(`[data-act=${act}]`);
          await sleep(1000);
        }
        await sleep(2000);
      }
      const later = (await files()).slice(before.length).filter(f => !f.includes("/wear/"));
      report("a minute of life with turns and zooms asks for no new file", before.length > 20 && !later.length, { before: before.length, later: later.slice(0, 5) });
    },
  },
  ...["schedules", "admin"].map(name => ({
    name: `the page ${name}/`,
    path: `${name}/`,
    service: true,
    async run(p, report) {
      const text = await p.waitFor(() => p.eval(`document.readyState === "complete" ? document.body.innerText.trim() : ""`).catch(() => ""), t => t.length > 40, 15000);
      await sleep(1500);
      await p.picture(p.out(`${name}.png`));
      report(`${name}/ opens`, text.length > 40 && !text.includes("не отвечает"), text.slice(0, 100).replace(/\s+/g, " "));
      const none = await p.eval(`performance.getEntriesByType("resource").filter(e => (e.responseStatus === 404 || e.responseStatus >= 500) && !e.name.includes("/_vercel/")).map(e => e.name)`);
      report(`${name}/ asks the service for nothing it does not have`, !none.length, none.slice(0, 3).join(", "));
    },
  })),
];
