// The site's checks, in one command, before a push:   node tools/check.mjs   [--backend URL] [--old] [--one] [--only NAME]
//   1. every script of the site parses (node --check);
//   2. the schedule service's own checks (backend/check.mjs; skipped if its packages are not installed: npm install);
//   3. the map in headless Chrome (the page opened with ?test, which lets the checks see its insides):
//      - nothing throws while both floors are shown, the people walk for a long while, the time is changed, the admin
//        panel opens and shuts, and the camera turns all the way round and zooms;
//      - as the page opens the floors are full of people, everybody at a chair sits on it, nobody stands beside theirs;
//      - the stairs: a second-floor student marked absent walks down the flight and out of the main door and back the
//        same way, never jumping; a second-floor teacher whose lesson is on the first floor walks there, gives it and
//        goes home, their name on one person only;
//      - the lessons: whoever came to one stays to its end, nobody stands inside another; the floor made anew by the
//        admin panel leaves everybody where they were; a chair taken away or moved there takes its place with it;
//      - a thing's picture that did not come (a phone's network): everybody is there without it, dressed once it has come;
//      - a link to a room (?room=) opens on its floor with the camera on it; the panel of the lessons is there;
//      - looking closely (focus.js): a click on a room's plate takes the camera to the room and dims the rest, Escape
//        lets it go; a click on a person sets the camera on them, a drag lets them go; a phone's fingers: a tap beside
//        the room looked at lets it go and shuts its card, a mouse left on the map is not looked at once a finger is down;
//      - the search (search.js): Ctrl+K finds a room of the other floor and the camera goes there; the glass dark at any hour;
//      - one's own person (me.js): the wardrobe (wardrobe.js) asks for a name and a surname; saved, they are on the map, dressed as
//        chosen, and there again when the page is opened anew; the wardrobe has an address (?wardrobe): "back" shuts it
//        and leaves the page open, "forward" opens it again, a link to it opens it over the map; a double press on its
//        cross does not press the map under it;
//      - both floors at once (both.js): the key 3 parts them, each whole on the screen; a click on a floor goes to it;
//      - pictures of both floors and of a phone's screen in tools/check-out/ (to look at; not kept in git).
// Chrome: found where it usually is, or given by CHROME=<path>. The page asks the schedule service on localhost:3001
// (or --backend): without one the checks that need the schedule are skipped, not failed. The map as it is shown (WebGL,
// gl/), or with --old its former version (?old: the 2D canvas's, where WebGL does not work).
// Each of the map's pages has a Chrome of its own, a few of them side by side (--one: one after another). One that
// fails, hangs or loses its Chrome is reported, and the others go on. --only: the pages with this in their name alone
// (as "both floors"), the scripts and the service not looked at.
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
import { tmpdir, availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = join(ROOT, "frontend"),
  OUT = join(ROOT, "tools", "check-out");
const args = process.argv.slice(2);
const backend = args.includes("--backend") ? args[args.indexOf("--backend") + 1] : null;
const old = args.includes("--old");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] || "" : null;
// how many of the map's pages at once, and the longest one of them may take
const SIDE_BY_SIDE = args.includes("--one") ? 1 : Math.max(1, Math.min(4, Math.floor(availableParallelism() / 3))),
  PAGE_MAX = 300000;
const results = [];
const report = (name, ok, note = "") => {
  results.push({ name, ok, note });
  console.log(`${ok === null ? "–  skip" : ok ? "✓  ok  " : "✗  FAIL"}  ${name}${note ? `  (${note})` : ""}`);
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Asked again and again till it is as it should be: what an animation comes to is waited for, not a time in which it
// ought to be there (on a busy computer it is not). The last answer, right or not.
async function until(ask, good, ms = 30000) {
  for (const end = Date.now() + ms; ; await sleep(80)) {
    const v = await ask();
    if (good(v) || Date.now() > end) return v;
  }
}

// ---- 1. the scripts parse
if (only === null) {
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
if (only !== null) {
  /* the pages asked for alone */
} else if (existsSync(join(ROOT, "backend", "node_modules"))) {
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
  const failed = results.filter(r => r.ok !== null && !r.ok).length,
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
  const missing = new Set(); // what the pages asked for and the site has not (Vercel's own script is there on Vercel only)
  const cut = new Map(); // the files whose requests are cut off, below, and until when
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    // (a page opened with &lost=...: that file's requests are cut off for its first 8 s, as on a phone whose network went)
    const lost = new URL(req.headers.referer || "http://x").searchParams.get("lost");
    if (lost && path.endsWith(lost) && !(Date.now() > cut.get(lost))) {
      if (!cut.has(lost)) cut.set(lost, Date.now() + 8000);
      req.socket.destroy();
      return;
    }
    const file = join(SITE, path);
    if (!file.startsWith(SITE) || !existsSync(file) || statSync(file).isDirectory()) {
      if (!path.startsWith("/_vercel/")) missing.add(path);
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
  /** @type {(() => Promise<void>)[]} */
  const pages = [];
  const page = (name, url, size, body) => {
    if (only !== null && !name.includes(only)) return;
    pages.push(() =>
      inChrome(url, size, body).catch(e => report(`the page of "${name}"`, false, String((e && e.stack) || e))),
    );
  };
  try {
    // the long run: errors, the stairs
    page("the long run", base, "1600,900", async p => {
      await p.ready();
      const s = JSON.parse(await p.eval(SEATED));
      report(
        "as the page opens everybody at a chair sits on it",
        s.every(f => f.sitting > 5 && f.standing === 0),
        JSON.stringify(s),
      );
      // (as many as there are places for: 55 and 48; a floor whose seats went missing had 18 people fewer, and looked fine)
      report("the floors are full of people", s.length === 2 && s.every(f => f.people >= 45), JSON.stringify(s));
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
        a.seen.startsWith("up>flight>down>away>down>flight>up") &&
          a.back &&
          a.ghosts === 0 &&
          a.jump < 0.3 &&
          a.hop < 0.6,
        JSON.stringify(a),
      );
      const tt = t.teacher;
      report(
        "stairs: a teacher walks to their lesson on the other floor and home",
        tt.taught && tt.home && tt.names === 1 && tt.most === 1,
        JSON.stringify(tt),
      );
      for (const n of [1, 2]) {
        await p.eval(`__office.setFloor(${n}); __office.camera.fitView(true); 1`);
        await sleep(1500);
        await p.shot(join(OUT, `floor${n}.png`));
      }
    });
    // a link to a room; the lessons' panel
    page("a link to a room", base + "&room=Alan%20Turing", "1600,900", async p => {
      await p.ready();
      const LINK = `(async () => JSON.stringify({ room: (await import("/v2/focus.js")).focusedRoom(), floor: __office.world.n, z: __office.cam.z, fit: __office.camera.fitZ(), panel: !!document.querySelector(".now") }))()`;
      const link = async () => JSON.parse(await p.eval(LINK));
      await until(link, r => r.panel && r.room);
      await p.still();
      const r = await link();
      report(
        "a link to a room of the other floor opens on it",
        r.room === "Alan Turing" && r.floor === 2 && r.z > r.fit * 1.3,
        JSON.stringify(r),
      );
      report("the lessons' panel is there", r.panel);
      await p.shot(join(OUT, "link-room.png"));
      if (!p.errors.length) return;
      report("no errors with a link", false, p.errors.slice(0, 3).join(" | "));
    });
    // the wardrobe's address: a step of the browser's history, undone by "back" and by the panel's own ways to shut
    page("the wardrobe's address", base, "1600,900", async p => {
      await p.ready();
      const r = JSON.parse(
        await p.eval(`(async () => {
        const sl = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), out = [],
          is = () => (q("#wardrobe").open ? "open" : "shut") + (/[?&]wardrobe(&|$)/.test(location.search) ? "+" : "-"),
          go = () => { q("#settings-btn").click(); q("[data-open=me]").click(); },
          // (as it should be, and so a moment later too)
          to = async want => { for (let k = 0; k < 80 && is() !== want; k++) await sl(50); await sl(150); out.push(is()); };
        const n = history.length;
        go(); await to("open+");
        history.back(); await to("shut-");
        history.forward(); await to("open+");
        q(".wd-shut").click(); await to("shut-");
        go(); await to("open+");
        q("#wardrobe").requestClose(); await to("shut-"); out.push(history.length - n);
        // (a busy phone: the word that the panel is shut comes late, "forward" pressed before it; and opened again at once)
        const d = q("#wardrobe"), late = e => { if (e.late) return; e.stopImmediatePropagation(); setTimeout(() => d.dispatchEvent(Object.assign(new Event("close"), { late: true })), 400); };
        go(); await to("open+");
        d.addEventListener("close", late, true);
        history.back(); await to("shut-");
        history.forward(); await to("open+"); await sl(400); await to("open+");
        q(".wd-shut").click(); await to("shut-"); await sl(500);
        d.removeEventListener("close", late, true);
        go(); await to("open+");
        q(".wd-shut").click(); go(); await sl(300); await to("open+");
        q(".wd-shut").click(); await to("shut-");
        return JSON.stringify(out);
      })()`),
      );
      const want = "open+,shut-,open+,shut-,open+,shut-,1,open+,shut-,open+,open+,shut-,open+,open+,shut-";
      report('the wardrobe\'s address: "back" shuts it, "forward" opens it', r.join() === want, r.join());
      report("no errors with the wardrobe's address", !p.errors.length, p.errors.slice(0, 3).join(" | "));
    });
    page("a link to the wardrobe", base + "&wardrobe", "1600,900", async p => {
      await p.ready();
      const is = open =>
        until(
          () => p.eval(`document.querySelector("#wardrobe").open + location.search`),
          v => v.startsWith(open),
        );
      const r = [await is("true")];
      await p.again();
      r.push(await is("true"));
      await p.eval(`history.back()`);
      r.push(await is("false"));
      report(
        "a link to the wardrobe opens it over the map, loaded anew too",
        r[0].startsWith("true?") && r[1] === r[0] && r[2] === "false" + r[0].slice(4).replace("&wardrobe", ""),
        r.join(" | "),
      );
    });
    // one's own person: no name, nobody added; both names, in by the door; dressed, in the colours chosen, what cannot be
    // worn together not on at once, a step back and forward over a colour; there after the page is loaded anew. The others:
    // each in one to four things, the same at every visit
    page("one's own person", base, "1600,900", async p => {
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
        q(".wd-strip").click(); out.bare = /без вещей/.test(said()) && q(".wd-strip").disabled;
        q("[aria-label='Отменить']").click();
        tab("extras"); thing("headphones"); await sl(500);
        q(".wd-save").click(); put("#wd-first", " Арам "); q(".wd-save").click();
        out.half = ${ME}; out.asked = q("#wd-last-err").textContent;
        put("#wd-last", "Петросян"); q(".wd-save").click();
        out.added = ${ME};
        const w1 = __office.worlds.get(1), me = w1.robots.find(r => r.me), door = w1.crowd.door();
        out.door = Math.hypot(me.i - door.i, me.j - door.j) < 1; await sl(300);
        return JSON.stringify(out);
      })()`),
      );
      await p.shot(join(OUT, "me.png"));
      const gone = JSON.parse(
        await p.eval(`(async () => {
        const v2 = new URL("./v2/", document.querySelector("base")?.href || location.origin + "/"),
          { WEAR, LOOKS, COLORS, asWorn } = await import(new URL("wear.js", v2).href), out = [];
        await Promise.all(WEAR.map(async t => {
          const at = await fetch(new URL("../piecesV2/wear/" + t.id + ".json", v2)).then(r => r.json()).catch(() => null);
          if (!at || Object.keys(at.s).length < 60 || !Object.keys(at.f).length) out.push(t.id);
          // (its sheets: the small one, the standing one, one for each side it is seen from: pictures.js worn)
          for (const s of new Set(["s", ...Object.keys(at?.f || {}).map(k => (k.endsWith("-stand") ? "stand" : k.replace(/-\\w+$/, "")))]))
            if (!(await fetch(new URL("../piecesV2/wear/" + t.id + "-" + s + ".webp", v2), { method: "HEAD" })).ok) out.push(t.id + "-" + s);
          if (t.colors.length !== 5 || !t.colors.every(c => COLORS[c])) out.push(t.id + " colours");
        }));
        for (const [name, wear] of LOOKS) if (asWorn(wear).length !== wear.length) out.push(name);
        return JSON.stringify(out);
      })()`),
      );
      report(
        "the wardrobe: each thing has its pictures and five colours, each look goes on whole",
        !gone.length,
        gone.join(),
      );
      // (those on the stairs too, and nobody twice: a stand-in goes down for whoever is away)
      const LOOKS = `[...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers.map(f => f.rb)).filter(r => !r.me && !r.ghost).map(r => r.id + r.wear)`;
      const before = await p.eval(LOOKS);
      await p.again();
      r.again = await until(
        () => p.eval(ME),
        a => a.length,
      );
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
          r.bare &&
          r.door &&
          !r.half.length &&
          !!r.asked &&
          r.added.join() === want &&
          r.again.join() === want &&
          !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // a thing's picture that did not come: whoever has it on is there without it, and with it once it has come
    page("a lost picture", base + "&wear=hoodie:red,jeans:blue&lost=hoodie-s.webp", "1600,900", async p => {
      await p.ready();
      const WORN = `(() => { const l = __office.world.robots.filter(r => !r.out && !r.gone && r.at); return JSON.stringify({ people: l.length, shown: l.filter(r => r.shown).length, whole: l.filter(r => r.shown && !(r.shown.lacks || []).length).length }); })()`;
      const worn = async () => JSON.parse(await p.eval(WORN));
      const first = await worn();
      const then = await until(worn, r => r.people > 20 && r.whole === r.people);
      report(
        "clothes whose picture did not come: everybody is there without them, dressed once it has come",
        first.people > 20 &&
          first.shown === first.people &&
          first.whole === 0 &&
          then.whole === then.people &&
          cut.size === 1 &&
          !p.errors.length,
        JSON.stringify({ first, then, cut: [...cut.keys()] }) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // the lessons (given by hand, as the schedule gives them: anew every few seconds), and a floor made anew
    page("the lessons", base, "1600,900", async p => {
      await p.ready();
      const r = JSON.parse(await p.eval(LESSONS));
      report(
        "the lessons: who came to one stays to its end, nobody stands inside another",
        r.came.length > 3 &&
          r.came.every(n => n > 0) &&
          r.left === 0 &&
          r.away <= 2 &&
          r.inside === 0 &&
          !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
      report(
        "the floor made anew by the admin panel leaves everybody where they were",
        r.kept > 50 && r.thrown === 0 && r.stood === 0,
        JSON.stringify({ kept: r.kept, thrown: r.thrown, stood: r.stood }),
      );
    });
    // the admin panel's editor: an item copied, turned and taken away, the floor made anew each time
    page("the editor", base, "1600,900", async p => {
      await p.ready();
      const c = JSON.parse(await p.eval(CHAIRS));
      report(
        "a chair taken away or moved in the admin panel takes its place to sit with it",
        c.tried > 5 && !c.left.length && !c.beside.length && !c.others.length && c.back,
        JSON.stringify(c),
      );
      const r = JSON.parse(await p.eval(EDIT));
      const ok = r.every(
        f =>
          f.panel &&
          f.made === 3 &&
          f.solids.every(n => n > 100) &&
          f.items[1] === f.items[0] + 1 &&
          f.items[2] === f.items[0] &&
          f.turned,
      );
      report(
        "the editor: an item copied, turned and removed remakes the floor",
        ok && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // the hand on the map: a drag pans, the wheel zooms, the arrows move, a number changes the floor, the pointer over
    // the floor shows who is there
    page("the hand", base, "1600,900", async p => {
      await p.ready();
      const CAM = `(() => { const c = __office.cam; return JSON.stringify({ x: c.x, y: c.y, z: c.z, n: __office.world.n }); })()`;
      const cam = async () => JSON.parse(await p.eval(CAM));
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1000);
      await p.still();
      const r = {};
      await p.eval(`__office.cam.z = __office.cam.z * 2.5; 1`);
      await sleep(300);
      await p.still();
      let a = await cam();
      await p.mouse("mousePressed", 800, 450, { buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 8; k++) await p.mouse("mouseMoved", 800 - k * 20, 450 - k * 10, { buttons: 1 });
      // (looked at with the hand still on the map: let go, it glides on, which passed for a drag)
      let b = await until(cam, b => b.x - a.x > 50 && b.y - a.y > 25);
      r.drag = b.y - a.y > 25 ? Math.round(b.x - a.x) : 0;
      await p.mouse("mouseReleased", 640, 370, { clickCount: 1 });
      await p.still(); // (it glides on after the hand)
      a = await cam();
      await p.mouse("mouseWheel", 800, 450, { deltaX: 0, deltaY: -400, button: "none" });
      b = await until(cam, b => b.z / a.z > 1.3);
      r.wheel = +(b.z / a.z).toFixed(2);
      await p.still();
      a = await cam();
      await p.key("rawKeyDown", "ArrowRight", "ArrowRight", { windowsVirtualKeyCode: 39 });
      b = await until(cam, b => b.x - a.x > 8);
      await p.key("keyUp", "ArrowRight", "ArrowRight", { windowsVirtualKeyCode: 39 });
      r.key = Math.round(b.x - a.x);
      await sleep(200); // (let go, it moves the map no more)
      a = await cam();
      await sleep(300);
      b = await cam();
      r.rest = a.x === b.x;
      await p.key("keyDown", "2", "Digit2", { text: "2", windowsVirtualKeyCode: 50 });
      await p.key("keyUp", "2", "Digit2", { windowsVirtualKeyCode: 50 });
      r.floor = (await until(cam, b => b.n === 2)).n;
      // (the pointer goes over the floor till the tip shows someone)
      await p.eval(`__office.camera.fitView(true); 1`);
      await sleep(1000);
      await p.still();
      r.tip = false;
      for (let y = 200; y < 760 && !r.tip; y += 20)
        for (let x = 300; x < 1300 && !r.tip; x += 20) {
          await p.mouse("mouseMoved", x, y, { button: "none" });
          r.tip = await p.eval(`!document.querySelector(".tip").hidden`);
        }
      report(
        "the hand: drag, wheel, arrows, a floor's number, the tip",
        r.drag > 50 && r.wheel > 1.3 && r.key > 5 && r.rest && r.floor === 2 && r.tip && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // looking closely (focus.js): a room by its plate, a person by a click on them
    page("looking closely", base, "1600,900", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1500);
      const click = async (x, y) => {
        await p.mouse("mouseMoved", x, y, { button: "none" });
        await p.mouse("mousePressed", x, y, { buttons: 1, clickCount: 1 });
        await p.mouse("mouseReleased", x, y, { clickCount: 1 });
      };
      const STATE = `(async () => { const f = await import("/v2/focus.js"), { app } = await import("/v2/state.js"); return JSON.stringify({ room: f.focusedRoom(), dim: f.focusDim(), who: !!f.focusedPerson(), tracking: app.camera.tracking, z: app.cam.z, fit: app.camera.fitZ() }); })()`;
      const state = async () => JSON.parse(await p.eval(STATE)),
        at = good => until(state, good);
      const PLATE = `(async () => { const { app } = await import("/v2/state.js"); const q = app.plates.find(q => q.key === "Kitchen"); return JSON.stringify(q ? [q.x + q.w / 2, q.y + q.h / 2] : null); })()`;
      // (someone standing still, clear of the plates, where the pointer finds them and no one nearer the eye)
      const PERSON = `(async () => { const { app } = await import("/v2/state.js"); const z = app.cam.z, at = r => [app.W / 2 + (r.hit.x - app.cam.x) * z, app.H / 2 + (r.hit.y - app.cam.y) * z]; const on = (x, y) => app.plates.some(q => x >= q.x - 4 && x <= q.x + q.w + 4 && y >= q.y - 4 && y <= q.y + q.h + 4); const all = app.world.robots.filter(r => r.hit && !r.moving); const rb = all.find(r => { const [x, y] = at(r); return x > 200 && x < 1200 && y > 150 && y < 700 && !on(x, y) && !all.some(o => o !== r && o.d > r.d && Math.hypot(o.hit.x - r.hit.x, o.hit.y - r.hit.y) < o.hit.r + r.hit.r); }); return JSON.stringify(rb ? at(rb) : null); })()`;
      const r = {};
      await p.still();
      const plate = JSON.parse(await p.eval(PLATE));
      if (plate) await click(plate[0], plate[1]);
      const inRoom = a => a.room === "Kitchen" && a.dim === 1 && a.z > a.fit * 1.3;
      r.room = inRoom(await at(inRoom));
      await p.still();
      await p.shot(join(OUT, "focus-room.png"));
      await p.key("keyDown", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
      await p.key("keyUp", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
      const out = a => a.room === null && a.dim === 0;
      r.left = out(await at(out));
      await p.eval(`__office.camera.fitView(true); 1`);
      await sleep(500);
      await p.still();
      const person = await until(
        async () => JSON.parse(await p.eval(PERSON)),
        at => at,
      );
      if (person) await click(person[0], person[1]);
      const onThem = a => a.who && a.tracking && a.z > a.fit * 1.3;
      r.person = onThem(await at(onThem));
      await sleep(1000);
      await p.shot(join(OUT, "focus-person.png"));
      await p.mouse("mousePressed", 500, 300, { buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 6; k++) {
        await p.mouse("mouseMoved", 500 + k * 12, 300 + k * 6, { buttons: 1 });
        await sleep(30);
      }
      await p.mouse("mouseReleased", 572, 336, { clickCount: 1 });
      const letGo = a => !a.who && !a.tracking;
      r.dragged = letGo(await at(letGo));
      report(
        "looking closely: a room by its plate and Escape, a person by a click and a drag",
        r.room && r.left && r.person && r.dragged && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // both floors at once (both.js): the key 3 parts them, each whole on the screen; a click on a floor goes to it
    page("both floors at once", base, "1600,900", async p => {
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
      await p.still();
      await key("3", "Digit3", 51);
      await until(state, a => a.on);
      await sleep(500);
      await p.still();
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
      const two = a => !a.on && !a.shown && a.n === 2;
      a = await until(state, two);
      r.second = two(a);
      await p.still();
      // (the key by where it is, not by what it types: the Armenian layout's top row types letters)
      await key("փ", "Digit3", 51);
      r.armenian = (await until(state, a => a.on)).on;
      await sleep(500);
      await p.still();
      await key("Escape", "Escape", 27);
      a = await until(state, two);
      r.back = two(a);
      report(
        "both floors at once: the key 3 (in the Armenian layout too) parts them whole on the screen, a click on a floor and Escape go back",
        r.apart && r.second && r.armenian && r.back && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // the search (search.js): Ctrl+K, a room of the other floor typed, Enter: the camera on it; the glass dark at night and by day
    page("the search", base, "1600,900", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1200);
      const r = {};
      await p.key("keyDown", "k", "KeyK", { windowsVirtualKeyCode: 75, modifiers: 2 });
      await p.key("keyUp", "k", "KeyK", { windowsVirtualKeyCode: 75, modifiers: 2 });
      const yes = code =>
        until(
          () => p.eval(code),
          is => is,
        );
      r.open = await yes(
        `!document.querySelector(".search").hidden && document.activeElement === document.querySelector(".search input")`,
      );
      r.found = await p.eval(
        `(() => { const f = document.querySelector(".search input"); f.value = "turing"; f.dispatchEvent(new Event("input")); return document.querySelector(".sr-list li").textContent.startsWith("Alan Turing"); })()`,
      );
      await p.key("keyDown", "Enter", "Enter", { windowsVirtualKeyCode: 13 });
      await p.key("keyUp", "Enter", "Enter", { windowsVirtualKeyCode: 13 });
      r.went = await yes(
        `(async () => { const f = await import("/v2/focus.js"); return f.focusedRoom() === "Alan Turing" && __office.world.n === 2 && __office.cam.z > __office.camera.fitZ() * 1.3 && document.querySelector(".search").hidden; })()`,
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
    page("snow", base + "&snow=1", "1600,900", async p => {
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
      const after = await until(
        () => p.eval(WIDE),
        w => w > before * 0.8,
        1000, // (in half a minute all the flakes have fallen anew, wherever they were left: not waited for)
      );
      report(
        "snow: all over the floor after zooming in and out",
        before > 300 && after > before * 0.8,
        JSON.stringify({ before: Math.round(before), after: Math.round(after) }),
      );
    });
    // the snow with both floors at once (both.js): it lands on the two floors where each is drawn, on each of them,
    // entered from either floor
    page("snow, both floors", base + "&snow=1", "1600,900", async p => {
      await p.ready();
      const r = {};
      for (const n of [2, 1]) {
        await p.eval(`__office.setFloor(${n}); __office.camera.fitView(true); 1`);
        await sleep(1500);
        await p.key("keyDown", "3", "Digit3", { windowsVirtualKeyCode: 51 });
        await p.key("keyUp", "3", "Digit3", { windowsVirtualKeyCode: 51 });
        await sleep(1000);
        await p.still();
        const LAND = `(async () => { const b = await import("/v2/both.js"), g = await import("/v2/building.js"), { app } = await import("/v2/state.js"); const { cam, W, H } = app, z = cam.z, pad = 70 * z; const geom = g.bothGeom(b.bothLift()); const box = q => [W / 2 + (q[0] - cam.x) * z - pad, H / 2 + (q[1] - cam.y) * z - pad, W / 2 + (q[2] - cam.x) * z + pad, H / 2 + (q[3] - cam.y) * z + pad]; const boxes = [box(geom.b2), box(geom.b1)], pts = __snow(true); const inBox = (q, p) => p[0] >= q[0] && p[0] <= q[2] && p[1] >= q[1] && p[1] <= q[3]; const two = pts.filter(p => inBox(boxes[0], p)).length, one = pts.filter(p => inBox(boxes[1], p) && !inBox(boxes[0], p)).length; return JSON.stringify({ n: pts.length, two, one, out: pts.length - two - one }); })()`;
        const lies = a => a.n > 100 && a.out <= a.n * 0.02 && a.two > a.n * 0.15 && a.one > a.n * 0.15;
        r[n] = await until(async () => JSON.parse(await p.eval(LAND)), lies, 1000);
        r["ok" + n] = lies(r[n]);
        await p.key("keyDown", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
        await p.key("keyUp", "Escape", "Escape", { windowsVirtualKeyCode: 27 });
        await sleep(1000);
        await p.still();
      }
      report(
        "snow with both floors at once: on each floor where it is drawn, entered from either",
        r.ok2 && r.ok1 && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // a phone
    page("a phone", base, "440,950", async p => {
      await p.ready();
      await sleep(1500);
      await p.shot(join(OUT, "phone.png"));
      report("phone opens without errors", !p.errors.length, p.errors.slice(0, 3).join(" | "));
      // the first moments (intro.js; off for the checks, begun here by hand): the map gone at its start, a part of it
      // there on the way, all of it back at the end. How much of the canvas is not the sky (its corner's colour); with
      // WebGL, of the picture made of its canvases (gl/gl.js's frame: the ground's, WebGL's, the 2D layer over them):
      const INK = `(async () => { const c = document.getElementById("map-gl") ? (await import("/v2/gl/gl.js")).frame(true) : document.getElementById("map"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0, all = 0; for (let k = 0; k < d.length; k += 4 * 53) { all++; if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 36) n++; } return n / all; })()`;
      const still = await p.eval(INK);
      // (its start looked at in the page itself, two frames on: asked for from here, it could come late)
      const start = await p.eval(
        `(async () => { __office.intro(); for (let k = 0; k < 2; k++) await new Promise(r => requestAnimationFrame(r)); return ${INK}; })()`,
      );
      await sleep(900);
      const mid = await p.eval(INK);
      await sleep(1500);
      const end = await until(
        () => p.eval(INK),
        v => Math.abs(v - still) < still * 0.05,
      );
      const over = await until(
        () => p.eval(`import("/v2/intro.js").then(i => !i.introTick())`),
        is => is,
        5000,
      );
      report(
        "the first moments: the map comes piece by piece and stands whole",
        still > 0.1 &&
          start < still * 0.15 &&
          mid > start &&
          Math.abs(end - still) < still * 0.05 &&
          over &&
          !p.errors.length,
        JSON.stringify({ still, start, mid, end, over }, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v)),
      );
    });
    // A phone's fingers and what is looked at closely (focus.js). A room by its plate, then a tap beside it: let go,
    // its card shut with it (a finger has no hover after the tap to shut it by: it stayed open). A mouse left on the
    // map over someone, then a finger down elsewhere: where the mouse was is not looked at any more (the tip of
    // whoever was under it kept coming up).
    page("a phone's fingers", base, "440,950", async p => {
      await p.ready();
      await p.eval(`__office.setFloor(1); __office.camera.fitView(true); 1`);
      await sleep(1500);
      const tap = async (x, y) => {
        await p.touch("touchStart", [{ x, y }]);
        await sleep(40);
        await p.touch("touchEnd", []);
      };
      const STATE = `(async () => { const f = await import("/v2/focus.js"), { app } = await import("/v2/state.js"); return JSON.stringify({ room: f.focusedRoom(), card: app.plateHover, tip: !app.tip.hidden, at: app.hoverAt }); })()`;
      const state = async () => JSON.parse(await p.eval(STATE)),
        is = async good => good(await until(state, good));
      // (points of the map itself, nothing of the page over them: a plate whole on the screen; a place with no plate,
      // no card, nobody and no vase on it; someone standing still, clear of the plates, no one nearer the eye)
      const FIND = `(async () => { const { app } = await import("/v2/state.js"); const z = app.cam.z, map = (x, y) => document.elementFromPoint(x, y) === app.cv, near = (q, x, y) => q && x >= q.x - 6 && x <= q.x + q.w + 6 && y >= q.y - 6 && y <= q.y + q.h + 6, on = (x, y) => near(app.cardBox, x, y) || app.plates.some(q => near(q, x, y)), at = r => [app.W / 2 + (r.hit.x - app.cam.x) * z, app.H / 2 + (r.hit.y - app.cam.y) * z], all = app.world.robots.filter(r => r.hit); const q = app.plates.find(q => q.x > 10 && q.x + q.w < app.W - 10 && q.y > 100 && q.y + q.h < app.H - app.HUD - 60 && map(q.x + q.w / 2, q.y + q.h / 2)); const v = app.world.vaseHit, taken = (x, y) => { const X = app.cam.x + (x - app.W / 2) / z, Y = app.cam.y + (y - app.H / 2) / z; return (v && Math.hypot(v.x - X, v.y - Y) < v.r + 6) || all.some(r => Math.hypot(r.hit.x - X, r.hit.y - Y) < r.hit.r + 6); }; let free = null; for (let y = 110; y < app.H - app.HUD - 60 && !free; y += 23) for (let x = 20; x < app.W - 20 && !free; x += 17) if (map(x, y) && !on(x, y) && !taken(x, y)) free = [x, y]; const rb = all.find(r => { const [x, y] = at(r); return !r.moving && x > 20 && x < app.W - 20 && y > 110 && y < app.H - app.HUD - 60 && map(x, y) && !on(x, y) && !all.some(o => o !== r && o.d > r.d && Math.hypot(o.hit.x - r.hit.x, o.hit.y - r.hit.y) < o.hit.r + r.hit.r); }); return JSON.stringify({ plate: q ? [q.x + q.w / 2, q.y + q.h / 2, q.key] : null, free, person: rb ? at(rb) : null }); })()`;
      const find = async () => JSON.parse(await p.eval(FIND));
      const r = {};
      await p.still();
      let f = await until(find, f => f.plate);
      if (f.plate) await tap(f.plate[0], f.plate[1]);
      r.opened = !!f.plate && (await is(a => a.room === f.plate[2] && a.card === f.plate[2]));
      await sleep(500);
      await p.still();
      f = await until(find, f => f.free);
      if (f.free) await tap(f.free[0], f.free[1]);
      r.shut = !!f.free && (await is(a => a.room === null && a.card === null));
      await p.eval(`__office.camera.fitView(true); 1`);
      await sleep(500);
      await p.still();
      f = await until(find, f => f.person && f.free);
      if (f.person) await p.mouse("mouseMoved", f.person[0], f.person[1], { button: "none" });
      r.mouse = !!f.person && (await is(a => a.tip && !!a.at));
      if (f.free) await tap(f.free[0], f.free[1]);
      r.finger = !!f.free && (await is(a => !a.tip && a.at === null));
      report(
        "a phone's fingers: a tap beside the room looked at shuts its card, a mouse left on the map is let go",
        r.opened && r.shut && r.mouse && r.finger && !p.errors.length,
        JSON.stringify(r) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // The wardrobe shut by a double press: the second one is not the map's, which is under the finger by then.
    page("a phone's double press", base, "440,950", async p => {
      await p.ready();
      await p.eval(
        `document.querySelector("#settings-btn").click(); document.querySelector("[data-open=me]").click(); 1`,
      );
      await until(
        () => p.eval(`document.querySelector("#wardrobe").open`),
        v => v,
      );
      await sleep(600);
      const [x, y] = await p.eval(
        `(() => { globalThis.__heard = 0; document.addEventListener("click", e => { if (e.isTrusted) __heard++; }); const b = document.querySelector(".wd-shut").getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`,
      );
      const press = async () => {
        await p.touch("touchStart", [{ x, y }]);
        await sleep(25);
        await p.touch("touchEnd", []);
      };
      await press();
      await sleep(60);
      await press();
      await sleep(1000);
      const twice = await p.eval(`__heard`),
        open = await p.eval(`document.querySelector("#wardrobe").open`);
      await press();
      const later = await until(
        () => p.eval(`__heard`),
        n => n > twice,
        5000,
      );
      report(
        "a phone's double press on the wardrobe's cross: the second is not the map's",
        !open && twice === 1 && later === 2 && !p.errors.length,
        JSON.stringify({ open, twice, later }) + p.errors.slice(0, 2).join(" | "),
      );
    });
    // (stopped on the way, Ctrl+C: their Chromes shut, each page then takes its folder away)
    process.once("SIGINT", () => {
      pages.length = 0;
      for (const c of running) c.kill();
    });
    if (!pages.length) report(`a page with "${only}" in its name`, false, "none such");
    const next = async () => {
      for (let run = pages.shift(); run; run = pages.shift()) await run();
    };
    await Promise.all(Array.from({ length: SIDE_BY_SIDE }, next));
    report("all the pages asked for is there", !missing.size, [...missing].slice(0, 5).join(", "));
  } finally {
    server.close();
  }
}

const swept = dir => {
  try {
    rmSync(dir, { recursive: true, force: true });
    return true;
  } catch {
    return false;
  }
};
const running = new Set(); // the Chromes of ours

// One page in a fresh headless Chrome: p.eval(code) (awaits promises), p.shot(file), p.errors (exceptions, console errors).
async function inChrome(url, size, body) {
  const dir = mkdtempSync(join(tmpdir(), "office-check-"));
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      // (a free port, Chrome's own choice, which it writes down in its folder: with one picked here, two runs of the checks
      // at once could come to the same one, and then the second drove the first one's page away)
      "--remote-debugging-port=0",
      `--user-data-dir=${dir}`,
      `--window-size=${size}`,
      "--no-first-run",
      "--no-default-browser-check",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let ws, late;
  const gone = new Promise(r => proc.once("exit", r).once("error", r));
  running.add(proc);
  try {
    let list = [];
    for (let k = 0; k < 75 && !list.length; k++) {
      try {
        const port = readFileSync(join(dir, "DevToolsActivePort"), "utf8").split("\n")[0];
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
      errors = [],
      went = []; // (the addresses the page was at: one that left in the middle of a check says where to)
    // (Chrome gone, or the page taking longer than any does: what is waited for will not come, the checks do not hang)
    let lost = null;
    const lose = why => {
      lost = lost || new Error(why);
      for (const w of wait.values()) w.fail(lost);
      wait.clear();
    };
    ws.onclose = () => lose("Chrome went away");
    late = setTimeout(() => lose(`the page was not done in ${PAGE_MAX / 1000} s`), PAGE_MAX);
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && wait.has(d.id)) {
        wait.get(d.id).done(d);
        wait.delete(d.id);
      }
      if (d.method === "Inspector.targetCrashed") lose("the page crashed");
      if (d.method === "Page.frameNavigated" && !d.params.frame.parentId) went.push(d.params.frame.url);
      if (d.method === "Runtime.exceptionThrown")
        errors.push(d.params.exceptionDetails.exception?.description?.split("\n")[0] || d.params.exceptionDetails.text);
      if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error")
        errors.push(d.params.args.map(a => a.value ?? a.description).join(" "));
    };
    const send = (method, params = {}) =>
      new Promise((done, fail) => {
        if (lost) return fail(lost);
        const i = ++id;
        wait.set(i, { done, fail });
        ws.send(JSON.stringify({ id: i, method, params }));
      });
    await send("Runtime.enable");
    await send("Page.enable");
    await send("Inspector.enable");
    const [w, h] = size.split(",").map(Number);
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url });
    const p = {
      errors,
      async eval(code) {
        const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
        if (r.error) throw new Error([r.error.message, ...went.slice(-2), ...errors.slice(0, 3)].join(" | "));
        if (r.result.exceptionDetails)
          throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
        return r.result.result.value;
      },
      async ready() {
        for (let k = 0; k < 150 && !lost; k++) {
          if (
            await p
              .eval(`!!(globalThis.__office && __office.view && !document.getElementById("boot"))`)
              .catch(() => false)
          )
            return;
          await sleep(200);
        }
        const how = `[location.href, document.readyState, "bar " + document.getElementById("boot-bar")?.style.width, performance.getEntriesByType("resource").length + " files"].join(", ")`;
        throw (
          lost ||
          new Error(
            `the map did not open in 30 s: ${await p.eval(how).catch(String)} ${errors.slice(0, 3).join(" | ")}`,
          )
        );
      },
      // the page loaded anew, and the map up in it (asked for a moment later: the answer would be lost with the page)
      async again() {
        await p.eval(`globalThis.__before = true; setTimeout(() => location.reload(), 50); 1`);
        const anew = await until(
          () => p.eval(`!globalThis.__before`).catch(() => false),
          is => is,
        );
        if (!anew) throw lost || new Error("the page was not loaded anew");
        await p.ready();
      },
      // the camera has come to rest, the floors have parted or come together
      still: () => p.eval(STILL),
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
    if (errors.length) throw new Error(errors.slice(0, 3).join(" | "));
  } finally {
    clearTimeout(late);
    try {
      ws && ws.close();
    } catch {
      /* gone */
    }
    proc.kill();
    await Promise.race([gone, sleep(5000)]);
    // (its other processes let go of the folder a moment after it)
    for (let k = 0; k < 40 && !swept(dir); k++) await sleep(250);
    running.delete(proc);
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
  // (the frames go on: a map standing still throws nothing)
  const z = o.cam.z; document.querySelector("[data-act=in]").click();
  for (let t = 0; t < 100 && !(o.cam.z > z); t++) await sl(100);
  if (!(o.cam.z > z)) errs.push("the map stands still");
  return JSON.stringify(errs);
})()`;
// (the admin panel's editor on both floors: the first item of its list chosen; the three buttons under its fields are
// turn, copy, remove. made: how many times the floor was made anew; items: the list's length before, with the copy, after)
// (some of the chairs drawn from the panel's items, each floor. left: a chair taken away whose place stayed; beside: one
// moved 0.3 m with no place of its own on it, or two; others: other chairs' places gone with it; back: all as it was)
const CHAIRS = `(async () => {
  const { app } = await import("/v2/state.js"), hf = await import("/house-floor.js"), out = { tried: 0, left: [], beside: [], others: [], back: true };
  const sits = w => [...w.L.seats.filter(p => !p.standing), ...w.L.spots.filter(p => p.kind === "desk")];
  for (const w0 of __office.worlds.values()) {
    const items = w0.n === 1 ? hf.defaultItems() : hf.defaultItems2(), make = its => app.buildFloor(w0.n, its.map(i => hf.customObject(i, w0.L)));
    const base = make(items), all = sits(base).length, on = (w, i, o = hf.customObject(i, w0.L)) => sits(w).filter(p => Math.hypot(p.i - o.ci, p.j - o.cj) < 0.2 * app.M).length;
    const own = items.filter(i => i.type === "chair" && on(base, i) === 1 && base.L.objects.some(o => o.custom && o.id === i.id && o.piece === "chair" && !o.noDraw));
    for (const it of own.filter((i, k) => k % 4 === 0)) {
      out.tried++;
      const gone = make(items.filter(i => i !== it)), to = { ...it, x: it.x + 0.3 }, moved = make(items.map(i => (i === it ? to : i)));
      if (on(gone, it)) out.left.push(it.id);
      if (sits(gone).length !== all - 1 || sits(moved).length !== all) out.others.push(it.id);
      if (on(moved, to, moved.L.objects.find(o => o.id === it.id)) !== 1) out.beside.push(it.id);
    }
    if (sits(make(items)).length !== all) out.back = false;
  }
  return JSON.stringify(out);
})()`;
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
        panel.querySelectorAll(".ha-sel .ha-row button")[k].click();
        for (let t = 0; t < 600 && o.world === before; t++) await sl(50);
        await sl(300);
        if (o.world !== before) f.made++;
        f.solids.push(o.world.solids.length);
      };
      panel.querySelector(".ha-item").click(); await sl(400);
      f.items.push(count());
      await press(1); f.items.push(count());   // a copy (it is the one chosen now)
      const size = () => [...panel.querySelectorAll(".ha-sel input[type=number]")].map(i => i.value).join();
      const was = size();
      await press(0); f.turned = size() !== was;  // turned: its length and its width changed about
      await press(2); f.items.push(count());   // removed
      admin.click(); await sl(500);
    }
    out.push(f);
  }
  return JSON.stringify(out);
})()`;
// (the same view for six frames one after another)
const STILL = `(async () => {
  const { bothLift } = await import("/v2/both.js"), c = __office.cam, end = performance.now() + 30000;
  for (let was = "", n = 0, frames = 0; n < 6; frames++) {
    if (performance.now() > end) throw new Error("the camera did not come to rest in 30 s: " + was + ", " + frames + " frames");
    await new Promise(r => requestAnimationFrame(r));
    const now = [c.x, c.y, c.z, c.a, bothLift()].join();
    n = now === was ? n + 1 : 0;
    was = now;
  }
  return 1;
})()`;
// (those who are where a chair of the plan is, each floor: sitting on it, or standing there)
const SEATED = `JSON.stringify([...__office.worlds.values()].map(w => {
  const chairs = w.L.seats.filter(s => !s.standing),
    there = w.robots.filter(r => !r.moving && !r.worker && !r.out && chairs.some(s => Math.hypot(s.i - r.i, s.j - r.j) < 0.3));
  return { floor: w.n, people: w.robots.length, sitting: there.filter(r => r.sitAt).length, standing: there.filter(r => !r.sitAt).length };
}))`;
// (twelve minutes of four lessons, stepped by hand. came: how many are at each after four; left: those of them not there
// any more later; inside: pairs standing or sitting in one place; then the admin panel opened, which makes the floor
// anew. kept: how many people it has; thrown: those of them more than 4 tiles off)
const LESSONS = `(async () => {
  const o = __office, W = [...o.worlds.values()], w = o.worlds.get(1);
  const rooms = w.L.rooms.filter(r => /Classroom/.test(r.caption || r.plan || "")).slice(0, 4).map(r => r.name);
  const at = () => new Map(rooms.map(n => [n, [...(w.crowd.lessons().get(n)?.students || [])]]));
  // (the smallest room with three people more than it has chairs, so some of them stand; the others half empty)
  const here = r => (w.L.byId[r.room] || {}).name, chairs = n => [...w.L.seats.filter(s => !s.standing && !s.teacher), ...w.L.spots.filter(s => s.kind === "desk")].filter(s => here(s) === n).length;
  rooms.sort((a, b) => chairs(a) - chairs(b));
  const SIZES = rooms.map((n, q) => (q ? 5 : chairs(n) + 3));
  // (the other floor's own lessons, at whatever hour this is looked at, call nobody away)
  const two = o.worlds.get(2); two.live = new Map(); two.crowd.setLessons(two.live);
  let was = null, left = 0, inside = 0, away = 0;
  for (let k = 0; k < 7200; k++) {
    if (k % 40 === 0) { w.live = new Map(rooms.map((n, q) => [n, { teacher: "Check Teacher " + q, group: "check " + q, roomName: n, expected: SIZES[q] }])); w.crowd.setLessons(w.live); }
    if (k === 2410) {
      was = at();
      // (more people come up while the lessons are on: nobody's chair at one is given to them)
      const d = w.crowd.door();
      for (const r of two.robots.filter(r => !r.teacher && !r.staff && !r.worker && !r.me && !r.ghost && !r.gone && !r.lesson && !r.moving).slice(0, 12)) { two.crowd.take(r); w.crowd.give(r, d.i, d.j); }
    }
    for (const v of W) v.crowd.step(0.1);
    o.flightSteps(0.1);
    if (k % 100 === 99) for (const v of W) {
      const a = v.robots.filter(r => !r.moving && !r.out);
      for (let x = 0; x < a.length; x++) for (let y = 0; y < x; y++) if (Math.hypot(a[x].i - a[y].i, a[x].j - a[y].j) < 0.3) inside++;
    }
  }
  const end = at();
  for (const [n, people] of end) away += people.filter(r => here(r) !== n).length;
  for (const [n, people] of was) left += people.filter(r => !r.absent && !end.get(n).includes(r)).length;
  const place = () => new Map([...o.worlds.values()].flatMap(v => v.robots.map(r => [r, [v.n, r.i, r.j, !!r.sitAt]])));
  const before = place(), admin = document.querySelector("[data-act=admin]");
  admin.click(); await new Promise(r => setTimeout(r, 700));
  const after = place(), kept = [...after].filter(([r]) => before.has(r));
  const thrown = kept.filter(([r, q]) => before.get(r)[0] === q[0] && Math.hypot(q[1] - before.get(r)[1], q[2] - before.get(r)[2]) > 4).length;
  // (whoever sat sits on, but for those who have got up and gone)
  const stood = kept.filter(([r, q]) => before.get(r)[3] && !q[3] && !r.moving && before.get(r)[0] === q[0]).length;
  admin.click();
  return JSON.stringify({ came: [...was.values()].map(l => l.length), left, away, stood, inside, kept: kept.length, thrown });
})()`;
// (the stairs, stepped by hand: an absent student of the second floor; a second-floor teacher with a lesson on the first)
const STAIRS = `(() => {
  const o = __office, W1 = o.worlds.get(1), W2 = o.worlds.get(2), M = o.M;
  const tick = () => { W1.crowd.step(0.05); W2.crowd.step(0.05); o.flightSteps(0.05); };
  W1.live = new Map(); W2.live = new Map(); W1.crowd.setLessons(W1.live); W2.crowd.setLessons(W2.live);
  // the absent student: where they show (metres, one line through both floors' plans), the biggest step between frames
  const rb = W2.robots.find(r => !r.teacher && !r.staff && !r.worker && !r.me && !r.moving && !r.gone);
  const off = (12.25 - 10.74);
  const where = () => {
    const f = o.flyers.find(f => f.rb === rb || f.rb.ghostOf === rb);
    if (f) return ["flight", f.rb.i / M, f.rb.j / M];
    const g = W1.robots.find(r => r.ghostOf === rb);
    if (g) return ["down", g.i / M, g.j / M];
    // (back up, and off on a walk to the first floor again, as anybody may: there as themselves)
    if (W1.robots.includes(rb)) return ["elsewhere"];
    return rb.gone ? ["away"] : ["up", rb.i / M, rb.j / M + off];
  };
  let state = null, prev = null, jump = 0, hop = 0, seen = [];
  const door = W1.crowd.door(), at = [door.i / M, door.j / M];
  const watch = () => { const w = where(); if (w[0] !== state) { const a = prev || at, b = w.length > 1 ? w.slice(1) : at; if (state && w[0] !== "elsewhere" && state !== "elsewhere") { hop = Math.max(hop, Math.hypot(b[0] - a[0], b[1] - a[1])); } seen.push(w[0]); state = w[0]; prev = null; } if (w.length > 1) { if (prev) jump = Math.max(jump, Math.hypot(w[1] - prev[0], w[2] - prev[1])); prev = [w[1], w[2]]; } };
  rb.absent = true; rb.wait = 0;
  for (let s = 0; s < 6000 && !(state === "away" && seen.length > 3); s++) { tick(); watch(); }
  rb.absent = false;
  let back = false;
  for (let s = 0, k = 0; s < 6000 && k <= 40; s++) {
    tick(); watch();
    if (state === "up") { k++; back = back || (W2.robots.includes(rb) && !rb.coming); } else if (back) break;
  }
  const absent = { seen: seen.join(">"), jump: +jump.toFixed(3), hop: +hop.toFixed(3), back, ghosts: W1.robots.filter(r => r.ghostOf === rb).length };
  // the teacher
  W2.crowd.setTeachers(["Check Teacher"]);
  const tt = W2.robots.find(r => r.realName === "Check Teacher");
  const room = W1.L.rooms.find(r => /Classroom/.test(r.caption || r.plan || "")).name;
  const lesson = new Map([[room, { teacher: "Check Teacher", group: "check", roomName: room }]]);
  const named = () => [...W1.robots, ...W2.robots, ...o.flyers.map(f => f.rb)].filter(r => r.realName === "Check Teacher" || r.person === "Check Teacher").length;
  let taught = false, home = false, most = 0;
  for (let k = 0; k < 8000; k++) {
    if (k % 80 === 0) { W1.live = k < 3000 ? lesson : new Map(); W1.crowd.setLessons(W1.live); }
    tick(); most = Math.max(most, named());
    if (W1.robots.includes(tt) && tt.lessonTeacher) taught = true;
    if (k > 3000 && W2.robots.includes(tt) && !o.flyers.some(f => f.rb === tt)) { home = true; break; }
  }
  W1.live = new Map(); W1.crowd.setLessons(W1.live);
  return JSON.stringify({ absent, teacher: { taught, home, names: named(), most } });
})()`;

if (!chrome) {
  report("map in Chrome", null, "no Chrome found: set CHROME=<path>");
  finish();
} else
  await browserChecks()
    .catch(e => report("map in Chrome", false, String((e && e.stack) || e)))
    .finally(finish);
