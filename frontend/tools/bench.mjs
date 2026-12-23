// How fast the two sites are, the old one and the new one built, by the same clock and through the same window.__office:
// a table before / after in markdown. What is measured how, and the limits: docs/port/17-checks.md 3.6.
//   node tools/bench.mjs [--site old|new] [--dist dist|build|DIR] [--only WORD[,WORD]] [--runs 1] [--all] [--json FILE]
//                        [--light] [--list]
// --dist: the new site: dist (as `npm run build` left it), build (built now, into tools/out/built) or a folder.
// --runs: each scene so many times, the median run is taken. --all: 2560x1440, a phone and a slow network too.
// --json: a report of an earlier run: what became worse by more than 15 % is named. Reports: tools/out/bench/.
// --light: to try this tool while the computer is at work: the screen's rate, short scenes, no crowds, nothing judged.
// The old site's 2D canvases are not in the card's time: between the sites compare the frames, all the page's work.
// A whole run is about four minutes; start one with --only WORD where a minute is all there is (--list: the names).
// Without --light shut every other program that draws first: the frames are not held to the screen's rate, the card works in full.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build, chrome, DIST, NOW, OLD_SITE, OUT, pageOf, serve, sleep } from "./lib/chrome.mjs";
import { adapt } from "./lib/hook-old.mjs";

const arg = (name, none) => {
    const k = process.argv.indexOf(name);
    return k < 0 ? none : (process.argv[k + 1] ?? "");
  },
  has = name => process.argv.includes(name),
  only = arg("--only", "").split(",").filter(Boolean),
  light = has("--light"),
  runs = light ? 1 : Number(arg("--runs", "1")),
  before = arg("--json", ""),
  SETTLE = light ? 700 : 2000,
  MEASURE = light ? 1000 : 3000;

// ---------------------------------------------------------------- in the page, before its own scripts
// Every frame's callbacks timed together, the card's work by a query round them, the draw calls counted when asked to.
const PROBE = `(() => {
  const B = window.__bench = { js: [], gap: [], gpu: [], calls: [], tris: [], frames: 0, count: false, ready: 0, clear() { for (const k of ["js", "gap", "gpu", "calls", "tris"]) this[k] = []; } };
  const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), D = Date, begun = D.now();
  performance.setResourceTimingBufferSize(5000);
  let s = 20261215;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // (a working Tuesday, whenever it is measured; the time goes on)
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() - begun + ${NOW}); } static now() { return D.now() - begun + ${NOW}; } };

  let list = [], asked = false, id = 0, last = 0, calls = 0, tris = 0, gl = null, ext = null, open = [];
  const dead = new Set();
  window.requestAnimationFrame = f => { list.push([++id, f]); if (!asked) { asked = true; raf(run); } return id; };
  window.cancelAnimationFrame = k => { if (list.some(e => e[0] === k)) dead.add(k); };
  function run(at) {
    asked = false;
    const t0 = now(), todo = list;
    list = []; calls = tris = 0;
    const q = ext && !B.count && open.length < 8 ? gl.createQuery() : null;
    if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    for (const [k, f] of todo) if (!dead.delete(k)) try { f(at); } catch (e) { reportError(e); }
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push(q); }
    B.js.push(now() - t0); if (last) B.gap.push(t0 - last); last = t0; B.frames++;
    if (B.count) { B.calls.push(calls); B.tris.push(tris); }
    while (open.length && gl.getQueryParameter(open[0], gl.QUERY_RESULT_AVAILABLE)) {
      const o = open.shift();
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) B.gpu.push(gl.getQueryParameter(o, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(o);
    }
  }
  // One such query may be open in a context: the page's own meter is told there is no such thing, and stays out of the way.
  const P = WebGL2RenderingContext.prototype, real = P.getExtension, C = HTMLCanvasElement.prototype, make = C.getContext, T = "EXT_disjoint_timer_query_webgl2";
  C.getContext = function (kind, ...a) { const g = make.call(this, kind, ...a); if (kind === "webgl2" && g && g !== gl) { gl = g; ext = real.call(g, T); open = []; } return g; };
  P.getExtension = function (n) { return n === T ? null : real.call(this, n); };
  const tri = (m, n) => (m === 4 ? n / 3 : m === 5 || m === 6 ? n - 2 : 0);
  for (const [n, of] of [["drawArrays", a => tri(a[0], a[2])], ["drawElements", a => tri(a[0], a[1])], ["drawArraysInstanced", a => tri(a[0], a[2]) * a[3]], ["drawElementsInstanced", a => tri(a[0], a[1]) * a[4]]]) {
    const d = P[n];
    P[n] = function (...a) { if (B.count) { calls++; tris += of(a); } return d.apply(this, a); };
  }
  // The first scene: its card on the way out, and the frame after it.
  new MutationObserver((_, o) => {
    if (!document.querySelector("#boot.done") && (document.querySelector("#boot") || !document.querySelector("canvas"))) return;
    o.disconnect();
    raf(() => (B.ready = now()));
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
})()`;

// ---------------------------------------------------------------- what is measured
const click = s => `document.querySelector(${JSON.stringify(s)}).click()`,
  whole = n => `__office.setFloor(${n}); __office.cam.aTo = 0; __office.camera.fitView(true)`,
  near = `${whole(1)}; __office.look(0, 17, 24, 2.4)`;
/** do: js that puts the scene up. rest: do not wait for it to come to rest. back: js after it. q: the new site's quality. */
const SCENES = [
  { name: "floor 1", do: whole(1), heap: true },
  { name: "floor 2", do: whole(2) },
  { name: "near", do: near, heap: true },
  { name: "both floors", do: `${whole(1)}; ${click("[data-floor=both]")}`, back: click("[data-floor=both]") },
  { name: "turning", do: `${whole(1)}; __turn = setInterval(() => ${click("[data-act=right]")}, 350)`, rest: false, back: "clearInterval(__turn), (__office.cam.a = __office.cam.aTo = 0)" },
  {
    name: "zooming",
    do: `${whole(1)}; __zoom = true; (function next(t) { if (!__zoom) return; __office.look(0, 17, 24, 0.4 * 12.5 ** (0.5 - 0.5 * Math.cos(t / 500))); requestAnimationFrame(next); })(0)`,
    rest: false,
    back: "__zoom = false",
  },
  { name: "logs open", do: `${whole(1)}; ${click("#logs-btn")}`, back: click("#logs-btn") },
  { name: "medium", do: whole(1), q: "medium" },
  { name: "low", do: whole(1), q: "low" },
];
const CROWDS = [5, 10].flatMap(times => [
  { name: `x${times} floor 1`, times, do: whole(1), heap: times === 10 },
  { name: `x${times} near`, times, do: near },
  ...(times === 10 ? ["medium", "low"].map(q => ({ name: `x10 ${q}`, times, do: whole(1), q })) : []),
]);
/** The longest frame within 1.5 s of a press. */
const PRESSES = [
  { name: "another floor", from: whole(1), do: "__office.setFloor(2)" },
  { name: "both floors", from: whole(1), do: click("[data-floor=both]"), back: click("[data-floor=both]") },
  { name: "a lesson begins", from: whole(1), do: `__office.moment(new Date("2026-12-15T12:00:30Z"))`, back: "__office.moment(null)" },
  { name: "the wardrobe opens", from: whole(1), do: `${click("#settings-btn")}; ${click("[data-open=me]")}` },
];
const SIZES = [
  { name: "1920x1080", w: 1920, h: 1080 },
  ...(has("--all") ? [{ name: "2560x1440", w: 2560, h: 1440 }, { name: "phone 390x844, CPU 4 times slower", w: 390, h: 844, dpr: 3, mobile: true, slower: 4 }] : []),
];
const wanted = name => !only.length || only.some(o => name.includes(o));
if (has("--list")) {
  console.log([...SCENES, ...CROWDS].map(s => s.name).concat(PRESSES.map(p => `press: ${p.name}`), "start", "step").join("\n"));
  process.exit(0);
}

/** The new site's limits; a scene of a crowd has 16.7 ms for the page's work and the card's together. */
const LIMITS = { calls: 150, tris: 300_000, heapKB: 60, work: 16.7, press: 50, jsKB: 600, ready: 3000 },
  STEP = { usual: [0.3, 4], crowd: [2, 8] };

const part = (list, q) => (list.length ? list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))] : null),
  median = list => part(list, 0.5),
  js = async (p, text) => JSON.parse(await p.eval(`JSON.stringify(${text})`));

/** What is asked for has come and nothing is on its way; a page that never rests is measured as it is, and named. */
async function rest(p, what, notes) {
  const calm = await p.eval(`Promise.race([__office.settled().then(() => 1), new Promise(r => setTimeout(r, 12000, 0))])`);
  if (!calm) notes.push(`${what}: did not come to rest in 12 s`);
}

async function measure(p, s, notes) {
  await p.eval(`${s.do}; 1`);
  if (s.rest !== false) await rest(p, s.name, notes);
  await sleep(SETTLE);
  const all = [];
  for (let k = 0; k < runs; k++) {
    const work = async () => Object.fromEntries((await p.send("Performance.getMetrics")).result.metrics.map(m => [m.name, m.value])).TaskDuration,
      w0 = await work(),
      f0 = await p.eval("__bench.clear(), __bench.frames");
    await sleep(MEASURE);
    const b = await js(p, "{ js: __bench.js, gap: __bench.gap, gpu: __bench.gpu, frames: __bench.frames }"),
      w1 = await work();
    if (b.gap.length < 5) throw new Error(`${b.gap.length} frames in ${MEASURE} ms`);
    all.push({
      p50: part(b.gap, 0.5), p95: part(b.gap, 0.95), max: part(b.gap, 1),
      js50: part(b.js, 0.5), js95: part(b.js, 0.95), jsMax: part(b.js, 1),
      gpu: median(b.gpu), task: (1000 * (w1 - w0)) / (b.frames - f0),
    });
  }
  const row = all.toSorted((a, b) => a.p50 - b.p50)[Math.floor(all.length / 2)];
  // (counted apart: the counting itself takes time)
  await p.eval("__bench.clear(), (__bench.count = true), 1");
  await sleep(light ? 300 : 800);
  const c = await js(p, "(__bench.count = false, { calls: __bench.calls, tris: __bench.tris })");
  Object.assign(row, { calls: median(c.calls), tris: median(c.tris), trisMax: part(c.tris, 1) });
  if (s.heap) Object.assign(row, await heap(p));
  if (s.back) await p.eval(`${s.back}; 1`);
  return row;
}

/** Memory taken a frame, KB, and by whom. */
async function heap(p) {
  const f0 = await p.eval("__bench.frames");
  // (at 4096 the old site's profile is so large that the line to Chrome is cut; the sum is the same within 5 %)
  await p.send("HeapProfiler.startSampling", { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  await sleep(MEASURE);
  const said = await p.send("HeapProfiler.stopSampling");
  if (said.error) throw new Error(`the memory's profile: ${said.error.message}`);
  const { profile } = said.result,
    frames = (await p.eval("__bench.frames")) - f0,
    by = new Map();
  (function walk(n) {
    const { functionName, url, lineNumber } = n.callFrame,
      name = `${functionName || "(no name)"} ${url.split("/").pop()}:${lineNumber + 1}`;
    if (!url.startsWith("pptr") && n.selfSize) by.set(name, (by.get(name) ?? 0) + n.selfSize);
    n.children.forEach(walk);
  })(profile.head);
  const kb = v => v / 1024 / frames;
  return {
    heapKB: kb([...by.values()].reduce((a, b) => a + b, 0)),
    heapBy: [...by].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, v]) => `${kb(v).toFixed(2)} ${name}`),
  };
}

/** One step of life of the whole building, a tenth of a second of it: the average and the worst of 200. */
const STEPS = `(() => { const t = []; for (let k = 0; k < 220; k++) { const a = performance.now(); __office.step(0.1); t.push(performance.now() - a); } t.splice(0, 20); return { mean: t.reduce((a, b) => a + b) / t.length, worst: Math.max(...t) }; })()`;

// ---------------------------------------------------------------- the pages
const which = arg("--dist", "dist"),
  names = ["old", "new"].filter(s => arg("--site", s) === s),
  dirs = { old: OLD_SITE, ...(names.includes("new") && { new: which === "dist" ? DIST : which === "build" ? await build(join(OUT, "built")) : resolve(which) }) },
  site = await serve(dirs, { isolated: true }),
  address = (name, query) => `${site.base}/${name}/${name === "new" ? pageOf(dirs.new) : ""}?${query}backend=${encodeURIComponent(`${site.base}/backend`)}`;

async function open(browser, name, size, query = "") {
  const p = await browser.page(address(name, `test&snow=0&${query}`), { ...size, before: PROBE });
  try {
    if (name === "old") await adapt(p);
    else await p.until(`!!window.__office`);
    if ((await p.eval("__office.v")) !== 3) throw new Error("window.__office is not the third version: an old build?");
    await p.ready();
    await p.send("Performance.enable");
    if (size.slower) await p.send("Emulation.setCPUThrottlingRate", { rate: size.slower });
    return p;
  } catch (e) {
    await p.close();
    throw new Error(`${e.message}${p.errors.length ? `; the page said: ${p.errors[0].slice(0, 200)}` : ""}`);
  }
}

/** The page as a visitor opens it, nothing kept: when its first scene is there, what has been sent for it by then. */
async function start(browser, name, size, slow) {
  // (the address is opened after the network is slowed)
  const p = await browser.page("about:blank", { ...size, before: PROBE });
  try {
    await p.send("Network.enable");
    await p.send("Network.setCacheDisabled", { cacheDisabled: true });
    if (slow) await p.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: 1.25e6, uploadThroughput: 1.25e6 });
    await p.send("Page.navigate", { url: address(name, "") });
    const ready = await p.until("location.href !== 'about:blank' && window.__bench && __bench.ready", 90000),
      files = (await js(p, `performance.getEntriesByType("resource").filter(e => e.startTime < __bench.ready).map(e => new URL(e.name).pathname)`)).filter(f => /^\/(old|new)\//.test(f)),
      bytes = f => readFileSync(join(dirs[f.split("/")[1]], decodeURIComponent(f.split("/").slice(2).join("/")))),
      sum = (end, size1) => [...new Set(files)].filter(f => f.endsWith(end)).reduce((n, f) => n + size1(bytes(f)), 0) / 1024;
    return { ready, jsKB: sum(".js", b => gzipSync(b, { level: 9 }).length), pictures: sum(".webp", b => b.length), files: files.length };
  } finally {
    await p.close();
  }
}

// ---------------------------------------------------------------- the run
const report = { when: new Date().toISOString(), light, card: "", sizes: {}, notes: [] };
/** f's answer; what it could not do is named and the run goes on. */
async function attempt(what, f) {
  try {
    const r = await f();
    console.error(`  ${what}`);
    return r;
  } catch (e) {
    report.notes.push(`${what}: FAILED: ${e.message.slice(0, 300)}`);
    console.error(`  ${what}: ${e.message.slice(0, 200)}`);
    return null;
  }
}
async function benchSite(name, size) {
  const r = { scenes: {}, presses: {}, once: {} },
    first = size === SIZES[0],
    say = what => `${name}, ${size.name}: ${what}`,
    browser = await chrome({ free: !light });
  try {
    if (first && wanted("start")) {
      const loads = [];
      for (let k = 0; k < (light ? 1 : 3); k++) loads.push(await attempt(say("start"), () => start(browser, name, size)));
      const good = loads.filter(Boolean);
      if (good.length) r.once = { ...good[0], ready: median(good.map(l => l.ready)), readyFirst: good[0].ready };
      if (has("--all")) r.once.readySlow = (await attempt(say("start, 10 Mbit/s"), () => start(browser, name, size, true)))?.ready;
    }
    for (const times of name === "new" && !light ? [1, 5, 10] : [1]) {
      const scenes = (times > 1 ? CROWDS.filter(s => s.times === times) : SCENES).filter(s => wanted(s.name) && !(s.q && (name === "old" || !first))),
        presses = times > 1 || !first ? [] : PRESSES.filter(q => wanted(`press: ${q.name}`)),
        steps = first && wanted("step");
      if (!scenes.length && !presses.length && !steps) continue;
      const p = await attempt(say(times > 1 ? `opened, x${times}` : "opened"), () => open(browser, name, size, times > 1 ? `stress=${times}&` : ""));
      if (!p) continue;
      report.card ||= await p.eval(`(() => { const g = document.createElement("canvas").getContext("webgl"), x = g.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?"; })()`);
      for (const s of scenes) {
        if (s.q) await p.eval(`__office.quality("${s.q}"); 1`);
        r.scenes[s.name] = await attempt(say(s.name), () => measure(p, s, report.notes));
        if (s.q) await p.eval(`__office.quality("high"); 1`);
      }
      for (const q of presses)
        r.presses[q.name] = await attempt(say(`press: ${q.name}`), async () => {
          await p.eval(`${q.from}; 1`);
          await rest(p, q.name, report.notes);
          await sleep(300);
          await p.eval(`__bench.clear(); ${q.do}; 1`);
          await sleep(1500);
          const longest = await p.eval("Math.max(...__bench.gap)");
          if (q.back) await p.eval(`${q.back}; 1`);
          return longest;
        });
      if (steps) r.once[times > 1 ? `step${times}` : "step"] = await attempt(say(`a step of life, x${times}`), () => js(p, STEPS));
      const errors = p.errors.filter(e => !/_vercel|Failed to load resource/.test(e));
      if (errors.length) report.notes.push(`${say("the page's errors")}: ${errors.length}, the first: ${errors[0].slice(0, 200)}`);
      await p.close();
    }
  } finally {
    await browser.close();
  }
  return r;
}
const began = Date.now(),
  folder = join(OUT, "bench"),
  file = join(folder, `${names.join("-")}-${report.when.slice(0, 19).replace(/\D/g, "-")}${light ? "-light" : ""}`);
mkdirSync(folder, { recursive: true });
try {
  for (const size of SIZES)
    for (const name of names) {
      (report.sizes[size.name] ??= {})[name] = await benchSite(name, size);
      writeFileSync(`${file}.json`, JSON.stringify(report, null, 1)); // (a run cut off leaves what it has)
    }
} finally {
  site.close();
}

// ---------------------------------------------------------------- the report
const soft = /swiftshader|software|basic render/i.test(report.card),
  n2 = v => (v === null || v === undefined ? "-" : v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)),
  whole0 = v => (v === null || v === undefined ? "-" : Math.round(v).toLocaleString("en").replaceAll(",", " ")),
  change = (a, b) => (a && b ? (b <= a ? `${n2(a / b)} times less` : `${n2(b / a)} times more`) : ""),
  over = [],
  judge = (what, v, most) => void (v > most && over.push(`${what}: ${n2(v)}, at most ${most}`)),
  lines = [`# Bench, ${report.when.slice(0, 16)}`, "", `Card: ${report.card}${soft ? ": no graphics card, its numbers say nothing" : ""}. ${light ? "A LIGHT RUN: at the screen's rate, short: only to see that the tool works." : `Frames not held to the screen's rate; ${MEASURE / 1000} s a scene, the median of ${runs}.`}`];
for (const [size, sites] of Object.entries(report.sizes)) {
  const has1 = k => [...new Set(names.flatMap(n => Object.keys(sites[n]?.[k] ?? {})))],
    scenes = has1("scenes"),
    order = [...SCENES, ...CROWDS].map(s => s.name).filter(s => scenes.includes(s));
  if (order.length)
    lines.push("", `## ${size}`, "", "| scene | site | frame, ms: p50 | p95 | max | its scripts, ms: p50 | p95 | max | card, ms | all the page's work, ms | draw calls | triangles | KB taken a frame |", "|---|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|");
  for (const s of order)
    for (const n of names) {
      const r = sites[n].scenes[s];
      if (r === undefined) continue;
      if (!r) lines.push(`| ${s} | ${n} | failed |${" |".repeat(10)}`);
      else lines.push(`| ${s} | ${n} | ${[r.p50, r.p95, r.max, r.js50, r.js95, r.jsMax, r.gpu, r.task].map(n2).join(" | ")} | ${whole0(r.calls)} | ${whole0(r.tris)}${r.trisMax > r.tris * 1.02 ? ` (${whole0(r.trisMax)} at most)` : ""} | ${n2(r.heapKB)} |`);
      if (!r || n === "old") continue;
      judge(`${size}, ${s}, draw calls`, r.calls, LIMITS.calls);
      judge(`${size}, ${s}, triangles`, r.tris, LIMITS.tris);
      judge(`${size}, ${s}, KB a frame`, r.heapKB, LIMITS.heapKB);
      if (/^x/.test(s)) judge(`${size}, ${s}, scripts and card, ms`, r.js50 + (soft ? 0 : (r.gpu ?? 0)), LIMITS.work);
    }
  const once = [
      ["time to the first scene, ms", o => o.once.ready, LIMITS.ready],
      ["the same, a browser just opened, ms", o => o.once.readyFirst],
      ["the same, 10 Mbit/s and 40 ms, ms", o => o.once.readySlow],
      ["JS before it, KB gzip", o => o.once.jsKB, LIMITS.jsKB],
      ["pictures before it, KB", o => o.once.pictures],
      ["files before it", o => o.once.files],
      ["a step of life, ms, average", o => o.once.step?.mean, STEP.usual[0]],
      ["a step of life, ms, worst", o => o.once.step?.worst, STEP.usual[1]],
      ...[5, 10].flatMap(k => [
        [`x${k}: a step, ms, average`, o => o.once[`step${k}`]?.mean, STEP.crowd[0]],
        [`x${k}: a step, ms, worst`, o => o.once[`step${k}`]?.worst, STEP.crowd[1]],
      ]),
      ...has1("presses").map(q => [`the longest frame, ${q}, ms`, o => o.presses[q], LIMITS.press]),
    ]
      .map(([what, of, most]) => ({ what, most, v: ["old", "new"].map(n => (sites[n] ? of(sites[n]) : null)) }))
      .filter(({ v }) => v.some(x => x !== null && x !== undefined));
  if (once.length) lines.push("", `### Once, ${size}`, "", "| | old | new | |", "|---|--:|--:|---|");
  for (const { what, most, v } of once) {
    lines.push(`| ${what} | ${n2(v[0])} | ${n2(v[1])} | ${change(...v)} |`);
    if (most) judge(`${size}, ${what}`, v[1], most);
  }
}
/** Every number of a report by its path: { "1920x1080.new.scenes.near.p50": 1.2 }; where they are left out, too small to tell. */
const flat = (o, path = "") => Object.entries(o ?? {}).flatMap(([k, v]) => (typeof v === "number" ? (v > 0.2 ? [[`${path}${k}`, v]] : []) : v && typeof v === "object" && !Array.isArray(v) ? flat(v, `${path}${k}.`) : []));
if (before) {
  const was = new Map(flat(JSON.parse(readFileSync(before, "utf8")).sizes)),
    worse = flat(report.sizes).filter(([k, v]) => was.has(k) && v > was.get(k) * 1.15);
  lines.push("", `Worse than in ${before} by more than 15 %: ${worse.length ? "" : "nothing"}`, ...worse.map(([k, v]) => `- ${k}: ${n2(was.get(k))} -> ${n2(v)}`));
}
const takers = Object.entries(report.sizes[SIZES[0].name].new?.scenes ?? {}).filter(([, r]) => r?.heapBy);
for (const [s, r] of takers) lines.push("", `Memory taken a frame in the new, ${s}, KB: ${r.heapBy.slice(0, 5).join("; ")}`);
if (!light && names.includes("new")) lines.push("", over.length ? "**Over the limits:**" : "All within the limits.", ...over.map(t => `- ${t}`));
if (report.notes.length) lines.push("", "Not as it should be:", ...report.notes.map(t => `- ${t}`));
writeFileSync(`${file}.md`, lines.join("\n") + "\n");
console.log([...lines, "", `${Math.round((Date.now() - began) / 1000)} s. ${file}.md, .json`].join("\n"));
process.exit((over.length && !light) || report.notes.some(t => t.includes("FAILED")) ? 1 : 0);
