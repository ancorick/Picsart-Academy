// What the tools share: the site's files served, a schedule made up for them, a headless Chrome and its pages.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { constants, setPriority, tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";

export const NEW = resolve(import.meta.dirname, "../..");
export { OLD_SITE } from "./oldSite.mjs";
export const DIST = join(NEW, "dist");
export const OUT = join(NEW, "tools/out");
export const sleep = ms => new Promise(r => setTimeout(r, ms));

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

// The moment the pages think it is: a Tuesday, 14:10 in Yerevan, when the made-up lessons below are on.
export const NOW = Date.parse("2026-12-15T10:10:00Z");
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const lesson = (k, roomName, roomType, group, teacher, from, to, studentEmployment = "Fellowship") => ({
  _id: `t${k}`,
  roomName,
  roomType,
  group,
  teacher,
  studentEmployment,
  startDate: `2026-09-01T${from}:00.000Z`,
  endDate: `2027-06-30T${to}:00.000Z`,
  repeatDays: DAYS,
  isOneTime: false,
});
export const SCHEDULE = [
  lesson(1, "Alan Turing", "Classroom", "AI-1", "Ани Саргсян", "09:00", "11:00"),
  lesson(2, "Ada Lovelace", "Classroom", "AI-2", "Давид Акопян", "09:30", "12:00"),
  lesson(3, "Claude Shannon", "Classroom", "Python-3", "Мариам Петросян", "08:00", "10:30"),
  lesson(4, "Grace Hopper", "Classroom", "Design-1", "Тигран Галстян", "11:00", "13:00"),
  lesson(5, "Donald Knuth", "Classroom", "C-2", "Лилит Арутюнян", "12:00", "14:00"),
  lesson(6, "Vardan Grigoryan", "Classroom", "Media-1", "Vardan Grigoryan", "09:00", "10:45"),
];
const OFFICE = {
  groups: { "AI-1": { expected: 12, present: 9 }, "AI-2": { expected: 14, present: 14 } },
  staff: [{ id: "s1", name: "Нарек Манукян", role: "admin", roleLabel: "Администратор", floor: 1 }],
  says: {},
};

/** Whoever has a session with the made-up service: its admin. */
const ADMIN = { account: { id: "a1", login: "admin", name: "Администратор", role: "admin", personId: null, active: true }, teacherName: null };

/** Whoever has an account of the map's with it: each browser one of its own. */
export const MEMBER = { first: "Гость", last: "Проверкин" };

/** What a page runs first to be signed in with the made-up service at that address: the logs and the editor are there, and the wardrobe. */
export const signedIn = service => `try {
  localStorage.setItem(${JSON.stringify(`office-admin-token@${service}`)}, "made-up");
  if (!sessionStorage.member) localStorage.setItem(${JSON.stringify(`office-member@${service}`)}, JSON.stringify({ token: sessionStorage.member = crypto.randomUUID(), id: "m", ...${JSON.stringify(MEMBER)} }));
} catch {}`;

/** What a page runs first to ask its service twenty times as often: it asks after the people and the viewers once a minute, or thrice. */
export const SOON = `{
  const every = window.setInterval, once = window.setTimeout;
  window.setInterval = (f, ms, ...more) => every(f, ms === 60000 ? 3000 : ms, ...more);
  window.setTimeout = (f, ms, ...more) => once(f, ms >= 15000 && ms <= 72000 ? ms / 20 : ms, ...more);
};`;

/** The page of the map, in a build. */
export const pageOf = () => "index.html";

/** The new site built into `dir` from the page that asks for src/app/main, so that `npm run build`'s dist stays as it is. */
export async function build(dir) {
  const { build: vite } = await import("vite"),
    page = join(NEW, "index.html");
  await vite({ root: NEW, logLevel: "error", build: { outDir: dir, emptyOutDir: true, rollupOptions: { input: { index: page } } } });
  return dir;
}

/**
 * The files of `dirs` ({ name: folder }) at /name/..., a made-up service of the schedule at /backend/.
 * isolated: the pages get the finer clock (5 us and not 100): the bench needs it for a step of life.
 */
export async function serve(dirs, { isolated = false } = {}) {
  const alone = isolated
    ? { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp", "Cache-Control": "no-store" }
    : {};
  const missing = new Set(),
    /** the visitors' characters by their accounts' tokens: all let in at once, as with the approval off */
    characters = new Map();
  let made = 0;
  /** what the made-up service says of /api/character and /api/member: [status, answer] */
  async function characterOf(req, path) {
    if (path === "api/character/mode") return [200, { approval: false }];
    // (the checks count people: each page has its own only; everybody's on every map: tools/checks/guests.mjs)
    if (path === "api/character/all") return [200, { characters: [] }];
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
    if (!token) return [401, { error: "none" }];
    if (!characters.has(token)) characters.set(token, []);
    const mine = characters.get(token),
      k = mine.findIndex(c => c.id === path.split("/")[2]);
    if (path === "api/member") return [200, { member: { id: "m", ...MEMBER }, characters: mine, removed: [] }];
    if (req.method === "POST" || (req.method === "PUT" && k >= 0)) {
      let text = "";
      for await (const part of req) text += part;
      const c = { ...JSON.parse(text), id: mine[k]?.id ?? `made-up-${made++}`, status: "approved" };
      if (k < 0) mine.push(c);
      else mine[k] = c;
      return [200, c];
    }
    if (k < 0) return [404, { error: "none" }];
    return [200, req.method === "DELETE" ? mine.splice(k, 1)[0] : mine[k]];
  }
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname),
      [, name, ...rest] = path.split("/"),
      cors = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
    if (name === "backend" && req.method === "OPTIONS") {
      res.writeHead(204, { ...cors, "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE" });
      res.end();
      return;
    }
    if (name === "backend" && (rest[1] === "character" || rest[1] === "member")) {
      const [status, answer] = await characterOf(req, rest.join("/"));
      res.writeHead(status, { ...cors, "Content-Type": "application/json" });
      res.end(JSON.stringify(answer));
      return;
    }
    if (name === "backend") {
      const answer = { "api/schedules": SCHEDULE, "api/office": OFFICE, "api/auth/me": ADMIN }[rest.join("/")];
      res.writeHead(answer ? 200 : 404, { ...cors, "Content-Type": "application/json" });
      res.end(JSON.stringify(answer ?? { error: "none" }));
      return;
    }
    // (the old site's schedule page asks for its files from the root)
    const root = dirs[name] ?? dirs.old ?? "\0";
    let file = join(root, dirs[name] ? rest.join("/") : path);
    if (path.endsWith("/")) file = join(file, "index.html");
    if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) {
      // (a page given rubbish for the service's address asks the site itself for the characters: no file of the site's)
      if (!path.startsWith("/_vercel/") && !path.endsWith("/api/character/all")) missing.add(path);
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { ...alone, "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, missing, close: () => server.close() };
}

const CHROME =
  process.env.CHROME ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(p => existsSync(p));

// At most this many tools of the machine have browsers open at once; the others wait their turn. A tool stopped from
// outside cannot shut its Chrome: the next one that wants its place does it.
const TOOLS = Number(process.env.OFFICE_TOOLS) || 2,
  PLACES = join(tmpdir(), "office-new-places"),
  open = new Set();
let place = null;
const alive = pid => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};
const killTree = pid => {
  try {
    if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    else process.kill(pid, "SIGKILL");
  } catch {
    /* gone already */
  }
};
const note = flag => writeFileSync(place, JSON.stringify({ tool: process.pid, chromes: [...open] }), { flag });
async function takePlace() {
  mkdirSync(PLACES, { recursive: true });
  for (const end = Date.now() + 100_000; ; await sleep(500)) {
    // (this tool's other browser, asked for at the same time, may have got the place while this one waited)
    if (place) return;
    for (let k = 0; k < TOOLS; k++) {
      const file = join(PLACES, `${k}.json`);
      try {
        const was = JSON.parse(readFileSync(file, "utf8"));
        if (alive(was.tool)) continue;
        was.chromes.forEach(killTree);
        rmSync(file, { force: true });
      } catch {
        /* free, or being written this moment: then the next line fails */
      }
      try {
        place = file;
        note("wx");
        return;
      } catch {
        place = null;
      }
    }
    if (Date.now() > end) throw new Error(`${TOOLS} other tools have their browsers open: waited 100 s in vain`);
  }
}
function leavePlace() {
  if (place) rmSync(place, { force: true });
  place = null;
}
process.once("exit", () => {
  open.forEach(killTree);
  leavePlace();
});

/** A headless Chrome with the computer's own graphics card. free: the frames not held to the screen's rate. */
export async function chrome({ free = false } = {}) {
  await takePlace();
  const dir = mkdtempSync(join(tmpdir(), "office-new-"));
  const proc = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${dir}`,
      "--no-first-run",
      "--hide-scrollbars",
      "--force-color-profile=srgb",
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      ...(process.platform === "win32" ? ["--use-angle=d3d11"] : []),
      ...(free ? ["--disable-gpu-vsync", "--disable-frame-rate-limit", "--enable-precise-memory-info"] : []),
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  open.add(proc.pid);
  note("w");
  // (the owner works at this computer meanwhile; when speed itself is measured nothing is held back)
  if (!free) setPriority(proc.pid, constants.priority.PRIORITY_BELOW_NORMAL);
  const address = await new Promise((ok, no) => {
    let said = "";
    proc.stderr.on("data", d => {
      said += d;
      const m = said.match(/ws:\/\/(127\.0\.0\.1:\d+)\//);
      if (m) ok(m[1]);
    });
    setTimeout(() => no(new Error(`Chrome did not start: ${said.slice(0, 300)}`)), 20000);
  });
  return {
    /** A new page. before: a script run in it before its own. */
    async page(url, { w = 1600, h = 900, dpr = 1, mobile = false, before = "" } = {}) {
      const t = await (await fetch(`http://${address}/json/new?about:blank`, { method: "PUT" })).json(),
        ws = new WebSocket(t.webSocketDebuggerUrl),
        waits = new Map(),
        errors = [];
      await new Promise(r => (ws.onopen = r));
      let id = 0;
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.id) {
          waits.get(m.id)?.(m);
          waits.delete(m.id);
        } else if (m.method === "Runtime.exceptionThrown") {
          const x = m.params.exceptionDetails;
          errors.push((x.exception?.description ?? x.text).slice(0, 600));
        } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
          errors.push(m.params.args.map(a => a.value ?? a.description ?? "").join(" ").slice(0, 600));
      };
      // (a line cut off answers nobody: who waits is told, or they would wait for ever)
      let cut = "";
      ws.onclose = e => {
        cut = `the line to Chrome is cut: ${e.code} ${e.reason}`;
        for (const r of waits.values()) r({ error: { message: cut } });
        waits.clear();
      };
      const send = (method, params = {}) =>
        new Promise(r => {
          if (cut) return r({ error: { message: cut } });
          waits.set(++id, r);
          ws.send(JSON.stringify({ id, method, params }));
        });
      const page = {
        errors,
        send,
        async eval(expression) {
          const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
          if (r.error) throw new Error(r.error.message);
          const x = r.result.exceptionDetails;
          if (x) throw new Error((x.exception?.description ?? x.text).slice(0, 600));
          return r.result.result.value;
        },
        async until(expression, ms = 30000) {
          for (const end = Date.now() + ms; ; await sleep(80)) {
            const v = await page.eval(expression).catch(() => false);
            if (v) return v;
            if (Date.now() > end) throw new Error(`waited ${ms} ms in vain for: ${expression.slice(0, 160)}`);
          }
        },
        /** The map stands: its card gone. */
        ready: () =>
          page.until(
            `!!(window.__office && window.__office.view) && !document.querySelector("#boot:not(.done)")`,
            90000,
          ),
        /** a picture of the page, base64 PNG */
        shot: async () => {
          for (let k = 0; ; k++) {
            const r = await send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true });
            if (r.result) return r.result.data;
            if (k > 4) throw new Error(`no picture: ${r.error?.message}`);
            await sleep(500);
          }
        },
        /** The mouse left at a point of the page; click: and pressed there. */
        async mouse(x, y, click = false) {
          const at = (type, more = {}) => send("Input.dispatchMouseEvent", { type, x, y, ...more });
          await at("mouseMoved");
          for (const type of click ? ["mousePressed", "mouseReleased"] : [])
            await at(type, { button: "left", clickCount: 1 });
        },
        close: () => {
          ws.close();
          return fetch(`http://${address}/json/close/${t.id}`).catch(() => {});
        },
      };
      await send("Runtime.enable");
      await send("Page.enable");
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile });
      if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      // (with the made-up service one is signed in as its admin. ?guest: nobody is)
      const service = URL.canParse(url) ? new URL(url).searchParams.get("backend") : null;
      if (service?.endsWith("/backend") && !new URL(url).searchParams.has("guest") && !new URL(url).pathname.endsWith("/admin/"))
        await send("Page.addScriptToEvaluateOnNewDocument", { source: signedIn(service) });
      // (the checks know the site's words in Russian; ?english: as a newcomer has it)
      await send("Page.addScriptToEvaluateOnNewDocument", {
        source: `try { if (!/[?&]english\\b/.test(location.search)) localStorage.getItem("office-lang") ?? localStorage.setItem("office-lang", "ru"); } catch {}`,
      });
      if (before) await send("Page.addScriptToEvaluateOnNewDocument", { source: before });
      await send("Page.navigate", { url });
      return page;
    },
    async close() {
      killTree(proc.pid);
      open.delete(proc.pid);
      if (open.size) note("w");
      else leavePlace();
      await sleep(300);
      try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch {
        /* a file of it still held: the system's own folder for such things */
      }
    },
  };
}
