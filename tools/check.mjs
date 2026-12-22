// The site's checks, in one command, before a push:   node tools/check.mjs   [--backend URL] [--keep] [--old]
//   1. every script of the site parses (node --check);
//   2. the schedule service's own checks (backend/check.mjs; skipped if its packages are not installed: npm install);
//   3. the map in headless Chrome (the page opened with ?test, which lets the checks see its insides):
//      - nothing throws while both floors are shown, the people walk for a long while, the time is changed, the admin
//        panel opens and shuts, and the camera turns all the way round and zooms;
//      - the stairs: a second-floor student marked absent walks down the flight and out of the main door and back the
//        same way, never jumping; a second-floor teacher whose lesson is on the first floor walks there, gives it and
//        goes home, their name on one person only;
//      - a link to a room (?room=) opens on its floor with the camera on it; the panel of the lessons is there;
//      - looking closely (focus.js): a click on a room's plate takes the camera to the room and dims the rest, Escape
//        lets it go; a click on a person sets the camera on them, a drag lets them go; a phone's fingers: a tap beside
//        the room looked at lets it go and shuts its card, a mouse left on the map is not looked at once a finger is down;
//      - the search (search.js): Ctrl+K finds a room of the other floor and the camera goes there; the glass dark at any hour;
//      - one's own person (me.js): the wardrobe (wardrobe.js) asks for a name and a surname; saved, they are on the map, dressed as
//        chosen, and there again when the page is opened anew;
//      - both floors at once (both.js): the key 3 parts them, each whole on the screen; a click on a floor goes to it;
//      - pictures of both floors and of a phone's screen in tools/check-out/ (to look at; not kept in git).
// Chrome: found where it usually is, or given by CHROME=<path>. The page asks the schedule service on localhost:3001
// (or --backend): without one the checks that need the schedule are skipped, not failed. The map as it is shown (WebGL,
// gl/), or with --old its former version (?old: the 2D canvas's, where WebGL does not work).
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import {
  readFileSync,
  readdirSync,
  existsSync,
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
  statSync,
} from "node:fs";
import { join, extname, dirname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = join(ROOT, "frontend"),
  OUT = join(ROOT, "tools", "check-out");
const args = process.argv.slice(2);
const backend = args.includes("--backend") ? args[args.indexOf("--backend") + 1] : null;
const old = args.includes("--old");
const results = [];
const report = (name, ok, note = "") => {
  results.push({ name, ok, note });
  console.log(`${ok === null ? "–  skip" : ok ? "✓  ok  " : "✗  FAIL"}  ${name}${note ? `  (${note})` : ""}`);
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- 1. the scripts parse
{
  const files = [];
  const walk = dir => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) {
        if (f !== "node_modules" && f !== "piecesV2") walk(p);
      } else if (/\.(m?js)$/.test(f)) files.push(p);
    }
  };
  walk(SITE);
  walk(join(ROOT, "backend", "lib"));
  files.push(join(ROOT, "backend", "server.js"));
  const bad = files.filter(f => spawnSync(process.execPath, ["--check", f], { encoding: "utf8" }).status !== 0);
  report(`scripts parse (${files.length})`, !bad.length, bad.map(f => f.slice(ROOT.length + 1)).join(", "));
}

// ---- 2. the schedule service's checks
if (existsSync(join(ROOT, "backend", "node_modules"))) {
  const r = spawnSync(process.execPath, ["check.mjs"], {
    cwd: join(ROOT, "backend"),
    encoding: "utf8",
    timeout: 120000,
  });
  report(
    "backend checks",
    r.status === 0,
    r.status === 0 ? "" : (r.stdout + r.stderr).trim().split("\n").slice(-3).join(" | "),
  );
} else report("backend checks", null, "no backend/node_modules: run npm install in backend/");

// ---- 3. the map in Chrome
const chrome =
  process.env.CHROME ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].find(p => existsSync(p));

function finish() {
  const failed = results.filter(r => r.ok === false).length,
    skipped = results.filter(r => r.ok === null).length;
  console.log(
    `\n${failed ? `${failed} failed` : "all good"}${skipped ? `, ${skipped} skipped` : ""}. Pictures: tools/check-out/`,
  );
  process.exit(failed ? 1 : 0);
}

async function browserChecks() {
  // the site's files over http (as on the published site)
  const TYPES = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".woff2": "font/woff2",
  };
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = join(SITE, path);
    if (!file.startsWith(SITE) || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", () => r(null)));
  const base = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}/?test${old ? "&old" : ""}${backend ? `&backend=${encodeURIComponent(backend)}` : ""}`;
  mkdirSync(OUT, { recursive: true });
  try {
    // the long run: errors, the stairs
    await page(base, "1600,900", async p => {
      await p.ready();
      const errs = await p.eval(SWEEP);
      report(
        "no errors on the map (floors, a long walk, time, admin, turns, zoom)",
        !p.errors.length && errs === "[]",
        p.errors
          .concat(errs === "[]" ? [] : [errs])
          .slice(0, 3)
          .join(" | "),
      );
      const t = JSON.parse(await p.eval(STAIRS));
      const a = t.absent;
      report(
        "stairs: an absent student goes down and out, and back up",
        a.back && a.ghosts === 0 && a.jump < 0.3,
        JSON.stringify(a),
      );
      const tt = t.teacher;
      report(
        "stairs: a teacher walks to their lesson on the other floor and home",
        tt.taught && tt.home && tt.names === 1,
        JSON.stringify(tt),
      );
      for (const n of [1, 2]) {
        await p.eval(`__office.setFloor(${n}); __office.camera.fitView(true); 1`);
        await sleep(1500);
        await p.shot(join(OUT, `floor${n}.png`));
      }
    });
    // a link to a room; the lessons' panel
    await page(base + "&room=Ada%20Lovelace", "1600,900", async p => {
      await p.ready();
      await sleep(2500);
      const r = JSON.parse(
        await p.eval(
          `JSON.stringify({ floor: __office.world.n, z: __office.cam.z, fit: __office.camera.fitZ(), panel: !!document.querySelector(".now") })`,
        ),
      );
      report("a link to a room opens on it", r.floor === 1 && r.z > r.fit * 1.3, JSON.stringify(r));
      report("the lessons' panel is there", r.panel);
      await p.shot(join(OUT, "link-room.png"));
      if (!p.errors.length) return;
      report("no errors with a link", false, p.errors.slice(0, 3).join(" | "));
    });
    // one's own person: no name, nobody added; both names, in by the door; dressed, in the colours chosen, what cannot be
    // worn together not on at once, a step back and forward over a colour; there after the page is loaded anew. The others:
    // each in one to four things, the same at every visit
    await page(base, "1600,900", async p => {
      await p.ready();
      const ME = `[...__office.worlds.values()].flatMap(w => w.robots).filter(r => r.me)
        .map(r => [r.person, ...r.wear, !!r.lesson].join())`;
      const r = JSON.parse(
        await p.eval(`(async () => {
        const sl = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), out = {};
        q("#settings-btn").click(); q("[data-open=me]").click(); await sl(300);
        const tab = id => q("[data-tab=" + id + "]").click(), thing = id => q("[data-thing=" + id + "]").click(),
          dot = c => q(".wd-dots.on [data-color=" + c + "]").click(), said = () => q(".wd-look").getAttribute("aria-label");
        const put = (id, v) => { q(id).value = v; q(id).dispatchEvent(new Event("input", { bubbles: true })); };
        tab("clothes"); thing("tuxedo"); thing("jeans"); thing("hoodie"); dot("red"); const red = said();
        q("[aria-label='Отменить']").click(); out.undone = said() !== red;
        q("[aria-label='Вернуть']").click(); out.redone = said() === red;
        tab("extras"); thing("headphones"); await sl(500);
        put("#wd-first", " Арам "); q(".wd-save").click();
        out.half = ${ME}; out.asked = q("#wd-last-err").textContent;
        put("#wd-last", "Петросян"); q(".wd-save").click();
        out.added = ${ME}; out.floor = __office.world.n; await sl(300);
        return JSON.stringify(out);
      })()`),
      );
      await p.shot(join(OUT, "me.png"));
      const LOOKS = `[...__office.worlds.values()].flatMap(w => w.robots).filter(r => !r.me).map(r => r.id + r.wear)`;
      const before = await p.eval(LOOKS);
      await p.eval(`location.reload()`);
      await sleep(1500);
      await p.ready();
      r.again = await p.eval(ME);
      const looks = await p.eval(LOOKS);
      report(
        "everyone on the map has a look of their own, the same at every visit",
        looks.length > 20 && looks.sort().join() === before.sort().join() && new Set(looks.map(l => l.length)).size > 3,
        looks.slice(0, 3).join(" | "),
      );
      const want = "Арам Петросян,jeans:blue,hoodie:red,headphones:black,false";
      report(
        "one's own person: both names asked for, on the map as dressed, kept",
        r.undone &&
          r.redone &&
          !r.half.length &&
          !!r.asked &&
          r.added.join() === want &&
          r.again.join() === want &&
          !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // the admin panel's editor: an item copied, turned and taken away, the floor made anew each time
    await page(base, "1600,900", async p => {
      await p.ready();
      const r = JSON.parse(await p.eval(EDIT));
      const ok = r.every(f => f.panel && f.made === 3 && f.solids.every(n => n > 100) && f.items[1] === f.items[0] + 1);
      report(
        "the editor: an item copied, turned and removed remakes the floor",
        ok && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // the hand on the map: a drag pans, the wheel zooms, the arrows move, a number changes the floor, the pointer over
    // the floor shows who is there
    await page(base, "1600,900", async p => {
      await p.ready();
      const CAM = `(() => { const c = __office.cam; return JSON.stringify({ x: c.x, y: c.y, z: c.z, n: __office.world.n }); })()`;
      const cam = async () => JSON.parse(await p.eval(CAM));
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1500);
      const r = {};
      await p.eval(`__office.cam.z = __office.cam.z * 2.5; 1`);
      await sleep(500);
      let a = await cam();
      await p.mouse("mousePressed", 800, 450, { buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 8; k++) await p.mouse("mouseMoved", 800 - k * 20, 450 - k * 10, { buttons: 1 });
      await p.mouse("mouseReleased", 640, 370, { clickCount: 1 });
      await sleep(400);
      let b = await cam();
      r.drag = Math.round(b.x - a.x);
      a = b;
      await p.mouse("mouseWheel", 800, 450, { deltaX: 0, deltaY: -400, button: "none" });
      await sleep(900);
      b = await cam();
      r.wheel = +(b.z / a.z).toFixed(2);
      a = b;
      await p.key("rawKeyDown", "ArrowRight", "ArrowRight", { windowsVirtualKeyCode: 39 });
      await sleep(500);
      await p.key("keyUp", "ArrowRight", "ArrowRight", { windowsVirtualKeyCode: 39 });
      await sleep(300);
      b = await cam();
      r.key = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
      await p.key("keyDown", "2", "Digit2", { text: "2", windowsVirtualKeyCode: 50 });
      await p.key("keyUp", "2", "Digit2", { windowsVirtualKeyCode: 50 });
      await sleep(800);
      r.floor = (await cam()).n;
      // (the pointer goes over the floor till the tip shows someone)
      await p.eval(`__office.camera.fitView(true); 1`);
      await sleep(1200);
      r.tip = false;
      for (let y = 200; y < 760 && !r.tip; y += 20)
        for (let x = 300; x < 1300 && !r.tip; x += 20) {
          await p.mouse("mouseMoved", x, y, { button: "none" });
          r.tip = await p.eval(`!document.querySelector(".tip").hidden`);
        }
      report(
        "the hand: drag, wheel, arrows, a floor's number, the tip",
        r.drag > 50 && r.wheel > 1.3 && r.key > 5 && r.floor === 2 && r.tip && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // looking closely (focus.js): a room by its plate, a person by a click on them
    await page(base, "1600,900", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1500);
      const click = async (x, y) => {
        await p.mouse("mouseMoved", x, y, { button: "none" });
        await p.mouse("mousePressed", x, y, { buttons: 1, clickCount: 1 });
        await p.mouse("mouseReleased", x, y, { clickCount: 1 });
      };
      const STATE = `(async () => { const f = await import("/v2/focus.js"), { app } = await import("/v2/state.js"); return JSON.stringify({ room: f.focusedRoom(), dim: f.focusDim(), who: !!f.focusedPerson(), tracking: app.camera.tracking, z: app.cam.z, fit: app.camera.fitZ() }); })()`;
      const state = async () => JSON.parse(await p.eval(STATE));
      const PLATE = `(async () => { const { app } = await import("/v2/state.js"); const q = app.plates.find(q => q.key === "Kitchen"); return JSON.stringify(q ? [q.x + q.w / 2, q.y + q.h / 2] : null); })()`;
      // (someone standing still, clear of the plates, where the pointer finds them and no one nearer the eye)
      const PERSON = `(async () => { const { app } = await import("/v2/state.js"); const z = app.cam.z, at = r => [app.W / 2 + (r.hit.x - app.cam.x) * z, app.H / 2 + (r.hit.y - app.cam.y) * z]; const on = (x, y) => app.plates.some(q => x >= q.x - 4 && x <= q.x + q.w + 4 && y >= q.y - 4 && y <= q.y + q.h + 4); const all = app.world.robots.filter(r => r.hit && !r.moving); const rb = all.find(r => { const [x, y] = at(r); return x > 200 && x < 1200 && y > 150 && y < 700 && !on(x, y) && !all.some(o => o !== r && o.d > r.d && Math.hypot(o.hit.x - r.hit.x, o.hit.y - r.hit.y) < o.hit.r + r.hit.r); }); return JSON.stringify(rb ? at(rb) : null); })()`;
      const r = {};
      const plate = JSON.parse(await p.eval(PLATE));
      if (plate) await click(plate[0], plate[1]);
      await sleep(1300);
      let a = await state();
      r.room = a.room === "Kitchen" && a.dim === 1 && a.z > a.fit * 1.3;
      await p.shot(join(OUT, "focus-room.png"));
      await p.key("keyDown", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
      await p.key("keyUp", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
      await sleep(500);
      a = await state();
      r.left = a.room === null && a.dim === 0;
      await p.eval(`__office.camera.fitView(true); 1`);
      await sleep(900);
      const person = JSON.parse(await p.eval(PERSON));
      if (person) await click(person[0], person[1]);
      await sleep(1300);
      a = await state();
      r.person = a.who && a.tracking;
      await p.shot(join(OUT, "focus-person.png"));
      await p.mouse("mousePressed", 500, 300, { buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 6; k++) {
        await p.mouse("mouseMoved", 500 + k * 12, 300 + k * 6, { buttons: 1 });
        await sleep(30);
      }
      await p.mouse("mouseReleased", 572, 336, { clickCount: 1 });
      await sleep(300);
      a = await state();
      r.dragged = !a.who && !a.tracking;
      report(
        "looking closely: a room by its plate and Escape, a person by a click and a drag",
        r.room && r.left && r.person && r.dragged && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // both floors at once (both.js): the key 3 parts them, each whole on the screen; a click on a floor goes to it
    await page(base, "1600,900", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1500);
      const key = async (k, code, vk) => {
        await p.key("keyDown", k, code, { windowsVirtualKeyCode: vk });
        await p.key("keyUp", k, code, { windowsVirtualKeyCode: vk });
      };
      // (the two floors' boxes on the screen, the second first)
      const STATE = `(async () => { const b = await import("/v2/both.js"), g = await import("/v2/building.js"), { app } = await import("/v2/state.js"); const on = b.bothOn(), { cam, W, H } = app; const box = q => [W / 2 + (q[0] - cam.x) * cam.z, H / 2 + (q[1] - cam.y) * cam.z, W / 2 + (q[2] - cam.x) * cam.z, H / 2 + (q[3] - cam.y) * cam.z]; const geom = on ? g.bothGeom(b.bothLift()) : null; return JSON.stringify({ on, shown: b.bothShown(), n: app.world.n, W, H: H - app.HUD, boxes: geom ? [box(geom.b2), box(geom.b1)] : null }); })()`;
      const state = async () => JSON.parse(await p.eval(STATE));
      const r = {};
      await key("3", "Digit3", 51);
      await sleep(1600);
      let a = await state();
      const inside = q => q[0] >= 0 && q[1] >= 0 && q[2] <= a.W && q[3] <= a.H;
      // (each whole on the screen, the second over the first and clear of it)
      r.apart = a.on && !!a.boxes && a.boxes.every(inside) && a.boxes[0][3] < a.boxes[1][1] + 1;
      await p.shot(join(OUT, "both-floors.png"));
      if (a.boxes) {
        const q = a.boxes[0],
          x = (q[0] + q[2]) / 2,
          y = (q[1] + q[3]) / 2;
        await p.mouse("mouseMoved", x, y, { button: "none" });
        await p.mouse("mousePressed", x, y, { buttons: 1, clickCount: 1 });
        await p.mouse("mouseReleased", x, y, { clickCount: 1 });
      }
      await sleep(1500);
      a = await state();
      r.second = !a.on && !a.shown && a.n === 2;
      // (the key by where it is, not by what it types: the Armenian layout's top row types letters)
      await key("փ", "Digit3", 51);
      await sleep(1300);
      r.armenian = (await state()).on;
      await key("Escape", "Escape", 27);
      await sleep(1300);
      a = await state();
      r.back = !a.shown && a.n === 2;
      report(
        "both floors at once: the key 3 (in the Armenian layout too) parts them whole on the screen, a click on a floor and Escape go back",
        r.apart && r.second && r.armenian && r.back && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // the search (search.js): Ctrl+K, a room of the other floor typed, Enter: the camera on it; the glass dark at night and by day
    await page(base, "1600,900", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1200);
      const r = {};
      await p.key("keyDown", "k", "KeyK", { windowsVirtualKeyCode: 75, modifiers: 2 });
      await p.key("keyUp", "k", "KeyK", { windowsVirtualKeyCode: 75, modifiers: 2 });
      await sleep(300);
      r.open = await p.eval(
        `!document.querySelector(".search").hidden && document.activeElement === document.querySelector(".search input")`,
      );
      r.found = await p.eval(
        `(() => { const f = document.querySelector(".search input"); f.value = "turing"; f.dispatchEvent(new Event("input")); return document.querySelector(".sr-list li").textContent.startsWith("Alan Turing"); })()`,
      );
      await p.key("keyDown", "Enter", "Enter", { windowsVirtualKeyCode: 13 });
      await p.key("keyUp", "Enter", "Enter", { windowsVirtualKeyCode: 13 });
      await sleep(1500);
      r.went = JSON.parse(
        await p.eval(
          `(async () => { const f = await import("/v2/focus.js"); return JSON.stringify(f.focusedRoom() === "Alan Turing" && __office.world.n === 2 && document.querySelector(".search").hidden); })()`,
        ),
      );
      r.night = await p.eval(
        `(async () => { const { app } = await import("/v2/state.js"); app.pickedAt = new Date("2026-12-11T22:30:00+04:00"); await new Promise(r => setTimeout(r, 3500)); const night = document.documentElement.classList.contains("night"); app.pickedAt = new Date("2026-12-11T12:00:00+04:00"); await new Promise(r => setTimeout(r, 3500)); return night && document.documentElement.classList.contains("night"); })()`,
      );
      report(
        "the search: Ctrl+K, a room of the other floor found and flown to; the glass dark at night and by day",
        r.open && r.found && r.went && r.night && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // the snow: the floor's own, all over it whatever the camera has just looked at
    await page(base + "&snow=1", "1600,900", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1500);
      // (how wide the flakes lie on the screen, the outer tenth left out)
      const WIDE = `(() => { const x = __snow().map(q => q[0]).sort((a, b) => a - b); return x.length < 50 ? 0 : x[Math.floor(x.length * 0.95)] - x[Math.floor(x.length * 0.05)]; })()`;
      const before = await p.eval(WIDE);
      const z = await p.eval(`__office.camera.stop(); __office.cam.z`);
      await p.eval(`__office.cam.z = ${z} * 5; 1`);
      await sleep(1500);
      await p.eval(`__office.cam.z = ${z}; 1`);
      await sleep(300);
      const after = await p.eval(WIDE);
      report(
        "snow: all over the floor after zooming in and out",
        before > 300 && after > before * 0.8,
        JSON.stringify({ before: Math.round(before), after: Math.round(after) }),
      );
    });
    // the snow with both floors at once (both.js): it lands on the two floors where each is drawn, on each of them,
    // entered from either floor
    await page(base + "&snow=1", "1600,900", async p => {
      await p.ready();
      const r = {};
      for (const n of [2, 1]) {
        await p.eval(`__office.setFloor(${n}); __office.camera.fitView(true); 1`);
        await sleep(1500);
        await p.key("keyDown", "3", "Digit3", { windowsVirtualKeyCode: 51 });
        await p.key("keyUp", "3", "Digit3", { windowsVirtualKeyCode: 51 });
        await sleep(1700);
        const LAND = `(async () => { const b = await import("/v2/both.js"), g = await import("/v2/building.js"), { app } = await import("/v2/state.js"); const { cam, W, H } = app, z = cam.z, pad = 70 * z; const geom = g.bothGeom(b.bothLift()); const box = q => [W / 2 + (q[0] - cam.x) * z - pad, H / 2 + (q[1] - cam.y) * z - pad, W / 2 + (q[2] - cam.x) * z + pad, H / 2 + (q[3] - cam.y) * z + pad]; const boxes = [box(geom.b2), box(geom.b1)], pts = __snow(true); const inBox = (q, p) => p[0] >= q[0] && p[0] <= q[2] && p[1] >= q[1] && p[1] <= q[3]; const two = pts.filter(p => inBox(boxes[0], p)).length, one = pts.filter(p => inBox(boxes[1], p) && !inBox(boxes[0], p)).length; return JSON.stringify({ n: pts.length, two, one, out: pts.length - two - one }); })()`;
        const a = JSON.parse(await p.eval(LAND));
        r[n] = a;
        r["ok" + n] = a.n > 100 && a.out <= a.n * 0.02 && a.two > a.n * 0.15 && a.one > a.n * 0.15;
        await p.key("keyDown", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
        await p.key("keyUp", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
        await sleep(1300);
      }
      report(
        "snow with both floors at once: on each floor where it is drawn, entered from either",
        r.ok2 && r.ok1 && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // a phone
    await page(base, "440,950", async p => {
      await p.ready();
      await sleep(1500);
      await p.shot(join(OUT, "phone.png"));
      report("phone opens without errors", !p.errors.length, p.errors.slice(0, 3).join(" | "));
      // the first moments (intro.js; off for the checks, begun here by hand): the map gone at its start, a part of it
      // there on the way, all of it back at the end. How much of the canvas is not the sky (its corner's colour); with
      // WebGL, of the picture made of its canvases (gl/gl.js's frame: the ground's, WebGL's, the 2D layer over them):
      const INK = `(async () => { const c = document.getElementById("map-gl") ? (await import("/v2/gl/gl.js")).frame(true) : document.getElementById("map"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0, all = 0; for (let k = 0; k < d.length; k += 4 * 53) { all++; if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 36) n++; } return n / all; })()`;
      const still = await p.eval(INK);
      await p.eval(`__office.intro(); 1`);
      await sleep(120);
      const start = await p.eval(INK);
      await sleep(900);
      const mid = await p.eval(INK);
      await sleep(3000);
      const end = await p.eval(INK);
      report(
        "the first moments: the map comes piece by piece and stands whole",
        still > 0.1 && start < still * 0.15 && mid > start && Math.abs(end - still) < still * 0.05 && !p.errors.length,
        JSON.stringify({ still, start, mid, end }, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v)),
      );
    });
    // A phone's fingers and what is looked at closely (focus.js). A room by its plate, then a tap beside it: let go,
    // its card shut with it (a finger has no hover after the tap to shut it by: it stayed open). A mouse left on the
    // map over someone, then a finger down elsewhere: where the mouse was is not looked at any more (the tip of
    // whoever was under it kept coming up).
    await page(base, "440,950", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1500);
      const tap = async (x, y) => {
        await p.touch("touchStart", [{ x, y }]);
        await sleep(40);
        await p.touch("touchEnd", []);
      };
      const STATE = `(async () => { const f = await import("/v2/focus.js"), { app } = await import("/v2/state.js"); return JSON.stringify({ room: f.focusedRoom(), card: app.plateHover, tip: !app.tip.hidden, at: app.hoverAt }); })()`;
      const state = async () => JSON.parse(await p.eval(STATE));
      // (points of the map itself, nothing of the page over them: a plate whole on the screen; a place with no plate,
      // no card, nobody and no vase on it; someone standing still, clear of the plates, no one nearer the eye)
      const FIND = `(async () => { const { app } = await import("/v2/state.js"); const z = app.cam.z, map = (x, y) => document.elementFromPoint(x, y) === app.cv, near = (q, x, y) => q && x >= q.x - 6 && x <= q.x + q.w + 6 && y >= q.y - 6 && y <= q.y + q.h + 6, on = (x, y) => near(app.cardBox, x, y) || app.plates.some(q => near(q, x, y)), at = r => [app.W / 2 + (r.hit.x - app.cam.x) * z, app.H / 2 + (r.hit.y - app.cam.y) * z], all = app.world.robots.filter(r => r.hit); const q = app.plates.find(q => q.x > 10 && q.x + q.w < app.W - 10 && q.y > 100 && q.y + q.h < app.H - app.HUD - 60 && map(q.x + q.w / 2, q.y + q.h / 2)); const v = app.world.vaseHit, taken = (x, y) => { const X = app.cam.x + (x - app.W / 2) / z, Y = app.cam.y + (y - app.H / 2) / z; return (v && Math.hypot(v.x - X, v.y - Y) < v.r + 6) || all.some(r => Math.hypot(r.hit.x - X, r.hit.y - Y) < r.hit.r + 6); }; let free = null; for (let y = 110; y < app.H - app.HUD - 60 && !free; y += 23) for (let x = 20; x < app.W - 20 && !free; x += 17) if (map(x, y) && !on(x, y) && !taken(x, y)) free = [x, y]; const rb = all.find(r => { const [x, y] = at(r); return !r.moving && x > 20 && x < app.W - 20 && y > 110 && y < app.H - app.HUD - 60 && map(x, y) && !on(x, y) && !all.some(o => o !== r && o.d > r.d && Math.hypot(o.hit.x - r.hit.x, o.hit.y - r.hit.y) < o.hit.r + r.hit.r); }); return JSON.stringify({ plate: q ? [q.x + q.w / 2, q.y + q.h / 2, q.key] : null, free, person: rb ? at(rb) : null }); })()`;
      const find = async () => JSON.parse(await p.eval(FIND));
      const r = {};
      let f = await find();
      if (f.plate) await tap(f.plate[0], f.plate[1]);
      await sleep(1300);
      let a = await state();
      r.opened = !!f.plate && a.room === f.plate[2] && a.card === f.plate[2];
      f = await find();
      if (f.free) await tap(f.free[0], f.free[1]);
      await sleep(500);
      a = await state();
      r.shut = !!f.free && a.room === null && a.card === null;
      await p.eval(`__office.camera.fitView(true); 1`);
      await sleep(900);
      f = await find();
      if (f.person) await p.mouse("mouseMoved", f.person[0], f.person[1], { button: "none" });
      await sleep(200);
      a = await state();
      r.mouse = !!f.person && a.tip && !!a.at;
      if (f.free) await tap(f.free[0], f.free[1]);
      await sleep(500);
      a = await state();
      r.finger = !!f.free && !a.tip && a.at === null;
      report(
        "a phone's fingers: a tap beside the room looked at shuts its card, a mouse left on the map is let go",
        r.opened && r.shut && r.mouse && r.finger && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
  } finally {
    server.close();
  }
}

// One page in a fresh headless Chrome: p.eval(code) (awaits promises), p.shot(file), p.errors (exceptions, console errors).
async function page(url, size, body) {
  const dir = mkdtempSync(join(tmpdir(), "office-check-")),
    port = 9400 + Math.floor(Math.random() * 400);
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${dir}`,
      `--window-size=${size}`,
      "--no-first-run",
      "--no-default-browser-check",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let ws;
  try {
    let list = [];
    for (let k = 0; k < 75 && !list.length; k++) {
      try {
        list = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter(t => t.type === "page");
      } catch {
        /* not up yet */
      }
      if (!list.length) await sleep(200);
    }
    if (!list.length) throw new Error("Chrome did not start");
    ws = new WebSocket(list[0].webSocketDebuggerUrl);
    await new Promise((r, j) => {
      ws.onopen = r;
      ws.onerror = j;
    });
    let id = 0;
    const wait = new Map(),
      errors = [];
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && wait.has(d.id)) {
        wait.get(d.id)(d);
        wait.delete(d.id);
      }
      if (d.method === "Runtime.exceptionThrown")
        errors.push(d.params.exceptionDetails.exception?.description?.split("\n")[0] || d.params.exceptionDetails.text);
      if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error")
        errors.push(d.params.args.map(a => a.value ?? a.description).join(" "));
    };
    const send = (method, params = {}) =>
      new Promise(r => {
        const i = ++id;
        wait.set(i, r);
        ws.send(JSON.stringify({ id: i, method, params }));
      });
    await send("Runtime.enable");
    await send("Page.enable");
    const [w, h] = size.split(",").map(Number);
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url });
    const p = {
      errors,
      async eval(code) {
        const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
        if (r.result.exceptionDetails)
          throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
        return r.result.result.value;
      },
      async ready() {
        for (let k = 0; k < 150; k++) {
          if (
            await p
              .eval(`!!(globalThis.__office && __office.view && !document.getElementById("boot"))`)
              .catch(() => false)
          )
            return;
          await sleep(200);
        }
        throw new Error("the map did not open in 30 s");
      },
      // (a real mouse and real keys, as Chrome's own input: pointer capture and the like work as with a hand)
      mouse(type, x, y, more = {}) {
        return send("Input.dispatchMouseEvent", { type, x, y, button: "left", ...more });
      },
      key(type, key, code, more = {}) {
        return send("Input.dispatchKeyEvent", { type, key, code, ...more });
      },
      // (real fingers: the points [{ x, y }] down now; none: lifted)
      touch(type, points) {
        return send("Input.dispatchTouchEvent", { type, touchPoints: points });
      },
      async shot(file) {
        const s = await send("Page.captureScreenshot", { format: "png" });
        writeFileSync(file, Buffer.from(s.result.data, "base64"));
      },
    };
    await body(p);
  } finally {
    try {
      ws && ws.close();
    } catch {
      /* gone */
    }
    proc.kill();
    await sleep(300);
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* Chrome still holds it: the system's temp folder */
    }
  }
}

// ---- what runs in the page
// (a long run of everything: errors caught by the page are returned)
const SWEEP = `(async () => {
  const sl = ms => new Promise(r => setTimeout(r, ms)), o = __office, errs = [];
  addEventListener("error", e => errs.push("ERR " + e.message));
  addEventListener("unhandledrejection", e => errs.push("REJ " + (e.reason && e.reason.message || e.reason)));
  o.setFloor(2); await sl(2500); o.setFloor(1); await sl(2500);
  for (let s = 0; s < 3000; s++) { for (const w of o.worlds.values()) w.crowd.step(0.1); o.flightSteps(0.1); }
  await sl(1000);
  document.querySelector("[data-act=time]").click(); await sl(800);
  const sld = document.getElementById("tb-slider");
  for (const v of [600, 990, 1100]) { sld.value = v; sld.dispatchEvent(new Event("input", { bubbles: true })); await sl(900); }
  document.querySelector(".tb-now").click(); await sl(500);
  const admin = document.querySelector("[data-act=admin]"); admin.click(); await sl(1200); admin.click(); await sl(500);
  for (const a of ["left", "left", "left", "left", "in", "out", "fit"]) { document.querySelector("[data-act=" + a + "]").click(); await sl(700); }
  o.setFloor(2); for (const a of ["right", "right", "right", "right"]) { document.querySelector("[data-act=" + a + "]").click(); await sl(700); }
  o.setFloor(1);
  document.querySelector(".tb-close").click();
  return JSON.stringify(errs);
})()`;
// (the admin panel's editor on both floors: the first item of its list chosen; the three buttons under its fields are
// turn, copy, remove. made: how many times the floor was made anew; items: the list's length before, with the copy, after)
const EDIT = `(async () => {
  const sl = ms => new Promise(r => setTimeout(r, ms)), o = __office, out = [];
  for (const n of [1, 2]) {
    o.setFloor(n); await sl(1500);
    const admin = document.querySelector("[data-act=admin]"); admin.click(); await sl(800);
    const panel = [...document.querySelectorAll(".house-admin")].find(e => !e.hidden);
    const f = { floor: n, panel: !!panel, made: 0, solids: [], items: [] };
    if (panel) {
      const count = () => panel.querySelectorAll(".ha-item").length;
      const press = async k => {
        const before = o.world;
        panel.querySelectorAll(".ha-sel .ha-row button")[k].click(); await sl(700);
        if (o.world !== before) f.made++;
        f.solids.push(o.world.solids.length);
      };
      panel.querySelector(".ha-item").click(); await sl(400);
      f.items.push(count());
      await press(1); f.items.push(count());   // a copy (it is the one chosen now)
      await press(0);                          // turned
      await press(2); f.items.push(count());   // removed
      admin.click(); await sl(500);
    }
    out.push(f);
  }
  return JSON.stringify(out);
})()`;
// (the stairs, stepped by hand: an absent student of the second floor; a second-floor teacher with a lesson on the first)
const STAIRS = `(() => {
  const o = __office, W1 = o.worlds.get(1), W2 = o.worlds.get(2), M = o.M;
  const tick = () => { W1.crowd.step(0.05); W2.crowd.step(0.05); o.flightSteps(0.05); };
  W1.live = new Map(); W2.live = new Map(); W1.crowd.setLessons(W1.live); W2.crowd.setLessons(W2.live);
  // the absent student: where they show (metres, one line through both floors' plans), the biggest step between frames
  const rb = W2.robots.find(r => !r.teacher && !r.staff && !r.moving && !r.gone);
  const off = (12.25 - 10.74);
  const where = () => {
    const f = o.flyers.find(f => f.rb === rb || f.rb.ghostOf === rb);
    if (f) return ["flight", f.rb.i / M, f.rb.j / M];
    const g = W1.robots.find(r => r.ghostOf === rb);
    if (g) return ["down", g.i / M, g.j / M];
    return rb.gone ? ["away"] : ["up", rb.i / M, rb.j / M + off];
  };
  let state = null, prev = null, jump = 0, seen = [];
  const watch = () => { const w = where(); if (w[0] !== state) { seen.push(w[0]); state = w[0]; prev = null; } if (w.length > 1) { if (prev) jump = Math.max(jump, Math.hypot(w[1] - prev[0], w[2] - prev[1])); prev = [w[1], w[2]]; } };
  rb.absent = true; rb.wait = 0;
  for (let s = 0; s < 6000 && !(state === "away" && seen.length > 3); s++) { tick(); watch(); }
  rb.absent = false;
  for (let s = 0, k = 0; s < 6000; s++) { tick(); watch(); if (state === "up" && ++k > 40) break; }
  const absent = { seen: seen.join(">"), jump: +jump.toFixed(3), back: state === "up" && W2.robots.includes(rb) && !rb.coming, ghosts: W1.robots.filter(r => r.ghost).length };
  // the teacher
  W2.crowd.setTeachers(["Check Teacher"]);
  const tt = W2.robots.find(r => r.realName === "Check Teacher");
  const room = W1.L.rooms.find(r => /Classroom/.test(r.caption || r.plan || "")).name;
  const lesson = new Map([[room, { teacher: "Check Teacher", group: "check", roomName: room }]]);
  let taught = false, home = false;
  for (let k = 0; k < 8000; k++) {
    if (k % 80 === 0) { W1.live = k < 3000 ? lesson : new Map(); W1.crowd.setLessons(W1.live); }
    tick();
    if (W1.robots.includes(tt) && tt.lessonTeacher) taught = true;
    if (k > 3000 && W2.robots.includes(tt) && !o.flyers.some(f => f.rb === tt)) { home = true; break; }
  }
  W1.live = new Map(); W1.crowd.setLessons(W1.live);
  const names = [...W1.robots, ...W2.robots].filter(r => r.realName === "Check Teacher" || r.person === "Check Teacher").length;
  return JSON.stringify({ absent, teacher: { taught, home, names } });
})()`;

if (!chrome) {
  report("map in Chrome", null, "no Chrome found: set CHROME=<path>");
  finish();
} else
  await browserChecks()
    .catch(e => report("map in Chrome", false, String((e && e.stack) || e)))
    .finally(finish);
