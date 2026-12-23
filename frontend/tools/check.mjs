// Does the site work: real clicks, keys and fingers on it in a headless Chrome (docs/port/17-checks.md 3.3).
//   node tools/check.mjs [--site new|old] [--only WORD[,WORD]] [--page FILE] [--dist DIR | --url URL] [--backend URL] [--jobs N] [--list]
// new (as it is without --site): the types, the service's own checks, the site built into tools/out/check/dist and opened;
//   --page: the map's page when it is not index.html (a page of your own); --dist: a build that
//   is there already; --url: a page a server gives already
// old: ../vanilla/frontend, its page given the new one's hook. What fails there is the check's fault, not the site's.
// --only: the pages with the word in their names, and nothing else. The checks themselves: tools/checks/*.mjs, each file a list of
//   { name, url: more of the address, size: { w, h }, sites: ["new"], service: true: the real ../backend under it, before: script, prepare(p): before it is opened, run(p, report) }
// --jobs: how many pages at once, each a Chrome of its own; 2 as it is, the owner works at this computer.
// Pictures: tools/out/check/<site>/. Exit code 1 when anything failed. CHROME=path: another Chrome.
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { availableParallelism, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";
import { chrome, NEW, OLD_SITE, OUT, serve, signedIn, sleep } from "./lib/chrome.mjs";
import { hand, waitFor } from "./lib/input.mjs";

const arg = (name, none) => {
  const k = process.argv.indexOf(name);
  return k < 0 ? none : (process.argv[k + 1] ?? "");
};
const site = arg("--site", "new"),
  only = arg("--only", null)?.split(",").filter(Boolean) ?? null,
  url = arg("--url", null),
  main = arg("--page", ""),
  jobs = Number(arg("--jobs", 0)) || Math.min(2, availableParallelism()),
  PAGE_MAX = 300000,
  out = join(OUT, "check", site);
if (site !== "new" && site !== "old") throw new Error(`--site ${site}: new or old`);

const results = [];
/** ok: null, not checked */
function report(name, ok, note = "") {
  results.push(ok);
  const text = typeof note === "string" ? note : JSON.stringify(note, (_, v) => (typeof v === "number" ? +v.toFixed(3) : v));
  console.log(`${ok === null ? "-  skip" : ok ? "+  ok  " : "X  FAIL"}  ${name}${text ? `  (${text.slice(0, 900)})` : ""}`);
}

// ---------------------------------------------------------------- what needs no page
function run(name, command, args, cwd = NEW) {
  const r = spawnSync(process.execPath, [command, ...args], { cwd, encoding: "utf8", timeout: 240000 });
  report(name, r.status === 0, r.status === 0 ? "" : `${r.stdout}${r.stderr}${r.error ?? ""}`.trim().split("\n").slice(-3).join(" | "));
  return r.status === 0;
}
function withoutPages() {
  if (site === "new") run("the types are right", "node_modules/typescript/bin/tsc", ["--noEmit", "-p", "."]);
  const backend = resolve(NEW, "../backend");
  if (existsSync(join(backend, "node_modules"))) run("the service's own checks", "check.ts", [], backend);
  else report("the service's own checks", null, "no ../backend/node_modules: npm install in ../backend");
}

/** The office's real service, with a folder of data of its own; its schedule comes from the made-up one, nothing from the network. */
async function realService(source) {
  // (a port the system gives: two pages at once, or two runs, have a service each)
  const free = createServer().listen(0, "127.0.0.1");
  await once(free, "listening");
  const { port } = free.address();
  await new Promise(done => free.close(done));
  const cwd = resolve(NEW, "../backend"),
    dir = mkdtempSync(join(tmpdir(), "office-check-")),
    address = `http://127.0.0.1:${port}`,
    env = { ...process.env, PORT: String(port), DATA_DIR: dir, SOURCE_URL: source, ADMIN_PASSWORD: "only-for-this-check" },
    it = spawn(process.execPath, ["server.ts"], { cwd, env, stdio: "ignore" }),
    stop = () => it.kill();
  process.once("exit", stop);
  const close = async () => {
    const gone = new Promise(r => (it.exitCode === null ? it.once("exit", r) : r()));
    stop();
    await gone;
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  if (await waitFor(() => fetch(`${address}/api/health`).then(r => r.ok, () => false), Boolean, 20000)) return { address, close };
  await close();
  throw new Error("../backend/server.ts did not answer in 20 s");
}

// ---------------------------------------------------------------- pages
const lists = [];
for (const f of readdirSync(join(import.meta.dirname, "checks")).sort()) if (f.endsWith(".mjs")) lists.push((await import(`./checks/${f}`)).default);
const pages = lists.flat().filter(c => (c.sites ?? ["new", "old"]).includes(site) && (!only || only.some(w => c.name.includes(w))));
if (process.argv.includes("--list")) {
  for (const c of pages) console.log(c.name);
  process.exit(0);
}

const open = new Set(); // our Chromes

/** One page in a Chrome of its own: what a visitor's browser keeps is nobody else's. */
async function onePage(check, backend) {
  let browser, p, late, service;
  try {
    if (check.service && existsSync(resolve(NEW, "../backend/node_modules"))) service = await realService(`${files.base}/backend/api/schedules`);
    // (a busy computer: a Chrome that did not come up in its 20 s says nothing of the site, one more is asked for)
    browser = await chrome().catch(e => (console.log(`...     ${check.name}: ${e.message.trim()}, once more`), chrome()));
    open.add(browser);
    // (the map is signed in as the made-up service's admin; with &guest nobody is, nor on the other pages)
    const signed = service || check.path || /\bguest\b/.test(check.url ?? "") ? "" : `${signedIn(backend)};`;
    const page = await browser.page("about:blank", { ...check.size, before: `performance.setResourceTimingBufferSize(9000);${signed}${check.before ?? ""}` }),
      address = new URL(check.path ? root + check.path : base);
    address.search = `?test&backend=${encodeURIComponent(service?.address ?? backend)}${check.url ?? ""}`;
    p = hand(page, { url: address.href, old: site === "old" });
    p.out = name => join(out, name);
    // (without it two of the browser's pages would not both have the keys)
    await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await check.prepare?.(p);
    await p.open();
    const tooLong = new Promise((_, no) => (late = setTimeout(() => no(new Error(`the page was not done in ${PAGE_MAX / 1000} s`)), PAGE_MAX)));
    await Promise.race([
      (async () => {
        await check.run(p, report);
        await p.noteLost();
      })(),
      tooLong,
    ]);
    report(`${check.name}: no errors`, !p.errors.length, p.errors.slice(0, 3).join(" | "));
    if (p.lost.size) report(`${check.name}: every file asked for is there`, false, [...p.lost].slice(0, 5).join(", "));
  } catch (e) {
    report(`the page of "${check.name}"`, false, [String(e?.stack ?? e).split("\n").slice(0, 3).join(" "), ...(p?.errors.slice(0, 2) ?? [])].join(" | "));
  } finally {
    clearTimeout(late);
    await browser?.close();
    open.delete(browser);
    await service?.close();
  }
}

process.once("SIGINT", async () => {
  await Promise.all([...open].map(b => b.close()));
  process.exit(130);
});

if (!only) withoutPages();
let dist = resolve(arg("--dist", join(OUT, "check/dist")));
if (site === "new" && !url && process.argv.indexOf("--dist") < 0) {
  const input = main ? { main: join(NEW, main) } : {},
    wrong = await build({ root: NEW, logLevel: "error", build: { outDir: dist, emptyOutDir: true, rollupOptions: { input } } }).then(
      () => "",
      e => e,
    );
  report("the site is built", !wrong, String(wrong).split("\n").slice(0, 3).join(" | "));
  if (wrong) pages.length = 0;
}
mkdirSync(out, { recursive: true });

const files = await serve(site === "old" ? { old: OLD_SITE } : { new: dist }),
  root = url ? new URL("/", url).href : `${files.base}/${site}/`,
  base = url ?? root + (site === "new" ? main : ""),
  backend = arg("--backend", `${files.base}/backend`);
if (only && !pages.length) report(`a page with "${only.join()}" in its name`, false, "none such");
const queue = [...pages],
  next = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) await onePage(c, backend);
  };
await Promise.all(
  Array.from({ length: jobs }, async (_, k) => {
    await sleep(k * 400);
    await next();
  }),
);
if (!url) report("all the files asked for are there", !files.missing.size, [...files.missing].slice(0, 5).join(", "));
files.close();

const failed = results.filter(ok => ok === false).length,
  skipped = results.filter(ok => ok === null).length;
console.log(`\n${site}: ${failed ? `${failed} failed` : "all good"} of ${results.length}${skipped ? `, ${skipped} skipped` : ""}. Pictures: tools/out/check/${site}/`);
process.exit(failed ? 1 : 0);
