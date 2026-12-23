// The new site beside the old one: the same clock, the same people, the same look asked of both (lib/stand.mjs), and judged
// by numbers first, then the bare map, the map as it is seen, and the panels round it. Limits: docs/port/17-checks.md 2.5.
//   node tools/parity.mjs [--new dist|build|old|DIR|URL] [--only WORD[,WORD]] [--out DIR] [--jobs 1] [--list]
// --new: dist (as `npm run build` left it), build (built now, into tools/out/built), old (the old site beside itself: must
// pass whole, else it is this tool that is wrong), a folder, or the address of a page of a running server.
// Pictures and report.txt: tools/out/parity/<scene>-{bare,full,panels}-{old,new,diff}.png.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { build, chrome, DIST, OLD_SITE, OUT, pageOf, serve, sleep } from "./lib/chrome.mjs";
import { adapt } from "./lib/hook-old.mjs";
import { KNOWN, knownWhy } from "./lib/known.mjs";
import * as S from "./lib/stand.mjs";

const arg = (name, none) => {
  const k = process.argv.indexOf(name);
  return k < 0 ? none : (process.argv[k + 1] ?? "");
};
const only = arg("--only", "").split(",").filter(Boolean),
  which = arg("--new", "dist"),
  out = resolve(arg("--out", join(OUT, "parity"))),
  jobs = Number(arg("--jobs", "1")); // (two browsers each: more of them only on a computer that is free)

// ---------------------------------------------------------------- the scenes
const Q = Math.PI / 2,
  click = s => `document.querySelector(${JSON.stringify(s)}).click()`,
  key = k => `document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "${k}", bubbles: true }))`,
  phone = { w: 390, h: 844, dpr: 2, mobile: true },
  /** the pointer over (or pressing) what `find` finds on the old page, at the same point of both */
  at = (find, press) => (p, old) => {
    const { x, y } = find(old);
    return p.mouse(x, y, press);
  },
  kitchen = ({ plates }) => {
    const p = plates.find(q => /kitchen/i.test(q.key + q.text));
    return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
  },
  // somebody nobody else and no plate is near
  alone = ({ people, plates }) =>
    people
      .map(p => p.hit)
      .find(
        (o, k, all) =>
          o && o.x > 250 && o.x < 1200 && o.y > 100 && o.y < 780 &&
          all.every((q, n) => n === k || !q || Math.hypot(q.x - o.x, q.y - o.y) > q.r + o.r + 6) &&
          plates.every(q => o.x < q.x - 20 || o.x > q.x + q.w + 20 || o.y < q.y - 20 || o.y > q.y + q.h + 20),
      ),
  away = p => p.mouse(3, 450);
/**
 * group: the scenes of one page, one after another. look: turn[, i, j, zoom]; without a place the whole floor. least: % of
 * the old picture that must be something. press: js or (page, facts of the old page) before the picture, back: after it.
 * dom: the page round the map is what is looked at, the map not judged anew. page: no map at all.
 */
const SCENES = [];
for (const floor of [1, 2]) {
  const group = `floor${floor}`;
  for (const a of [0, 1, 2, 3]) SCENES.push({ name: `floor${floor}-turn${a}`, group, floor, look: [a * Q], panels: !a && floor === 1 });
  SCENES.push({ name: `midway${floor}`, group, floor, look: [0.4] });
  for (const [k, i, j] of floor === 1 ? [["ada", 17, 24], ["hall", 32, 22], ["kitchen", 44, 8], ["ceo", 32, 3]] : [["west", 8, 6], ["turing", 40, 10], ["bay", 32, 14], ["stairs", 28, 19]])
    SCENES.push({ name: `near-${k}`, group, floor, look: [0, i, j, 2.4] }, { name: `near-${k}-turn3`, group, floor, look: [3 * Q, i, j, 2.4] });
}
for (const z of [0.36, 1, 5]) SCENES.push({ name: `zoom-${z}`, group: "floor1", floor: 1, look: [0, 17, 24, z], least: z < 1 ? 3 : 20 });
SCENES.push(
  { name: "room-card", group: "pointer", floor: 1, look: [0], press: at(kitchen), back: away, panels: true },
  { name: "tip", group: "pointer", floor: 1, look: [0], press: at(alone), back: away, panels: true },
  { name: "focus-kitchen", group: "pointer", floor: 1, look: [0], press: at(kitchen, true), back: async p => (await p.eval(`${key("Escape")}; 1`), away(p)) },
  { name: "follow", group: "pointer", floor: 1, look: [0], press: at(alone, true), back: null },
  {
    name: "evening",
    group: "evening",
    floor: 1,
    look: [0],
    press: `${click("#time-btn")}; (() => { const s = document.querySelector("#tb-slider"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(s, "1290"); s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); })(); ${click(".tb-close")}`,
    wait: 3200, // (the old list of lessons is written anew every three seconds)
  },
  { name: "both-from-1", group: "both1", floor: 1, look: [0], press: click("[data-floor=both]") },
  { name: "both-from-2", group: "both2", floor: 2, look: [0], press: click("[data-floor=both]") },
  { name: "ui-time", group: "ui", floor: 1, look: [0], dom: true, press: click("#time-btn"), back: click(".tb-close") },
  { name: "ui-logs", group: "ui", floor: 1, look: [0], dom: true, press: click("#logs-btn"), back: click("#logs-btn") },
  { name: "ui-search", group: "ui", floor: 1, look: [0], dom: true, press: click("[data-act=search]"), back: click("[data-act=search]") },
  { name: "ui-settings", group: "ui", floor: 1, look: [0], dom: true, press: click("#settings-btn"), back: click("#settings-btn") },
  { name: "ui-admin", group: "ui", floor: 1, look: [0], dom: true, press: click("[data-act=admin]"), back: null },
  { name: "ui-wardrobe", group: "wardrobe", floor: 1, look: [0], dom: true, press: `${click("#settings-btn")}; ${click("[data-open=me]")}`, wait: 2000 },
  { name: "phone", group: "phone", floor: 1, look: [0], size: phone, least: 10, panels: true },
  { name: "phone-more", group: "phone", floor: 1, look: [0], size: phone, dom: true, press: click("#more-btn"), back: null },
  { name: "quality", group: "quality", floor: 1, look: [0], quality: true },
  { name: "schedules", group: "schedules", page: "schedules/" },
  { name: "schedules-phone", group: "schedules-phone", page: "schedules/", size: { w: 390, h: 844 } },
  { name: "admin-page", group: "admin", page: "admin/" },
  { name: "admin-page-phone", group: "admin-phone", page: "admin/", size: { w: 390, h: 844 } },
);
if (process.argv.includes("--list")) {
  console.log(SCENES.map(s => s.name).join("\n"));
  process.exit(0);
}
const scenes = SCENES.filter(s => (!only.length || only.some(o => s.name.includes(o))) && !(s.quality && which === "old"));
if (!scenes.length) throw new Error(`no scene is named so: ${only}`);

// ---------------------------------------------------------------- judging
const n2 = v => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2)),
  short = t => (t.length > 70 ? `${t.slice(0, 70)}...` : t);
/** What one list of strings has more often than the other. */
function without(a, b) {
  const left = new Map();
  for (const t of b) left.set(t, (left.get(t) ?? 0) + 1);
  return a.filter(t => !left.get(t) || !left.set(t, left.get(t) - 1));
}
function dom(o, n) {
  const say = [];
  for (const [k, a] of Object.entries(o.box)) {
    const b = n.box[k];
    if (!b) say.push(`box ${k}: not there`);
    else {
      if (a.at.some((v, i) => Math.abs(v - b.at[i]) > 0.5)) say.push(`box ${k}: ${a.at} -> ${b.at}`);
      if (a.marks !== b.marks) say.push(`marks ${k}: ${without(a.marks.split(" "), b.marks.split(" ")).join(" ")} -> ${without(b.marks.split(" "), a.marks.split(" ")).join(" ")}`);
    }
  }
  for (const k of Object.keys(n.box)) if (!o.box[k]) say.push(`box ${k}: only in the new`);
  for (const t of without(o.words, n.words)) say.push(`words gone: "${short(t)}"`);
  for (const t of without(n.words, o.words)) say.push(`words new: "${short(t)}"`);
  const k = o.focus.findIndex((t, i) => t !== n.focus[i]);
  if (k >= 0 || o.focus.length !== n.focus.length) say.push(`focus, ${o.focus.length} -> ${n.focus.length}, first at ${k}: "${o.focus[k]}" -> "${n.focus[k]}"`);
  return say;
}
/** exact: the camera was put there by the same formula, else it was fitted or flew. */
function numbers(o, n, exact) {
  const say = [];
  for (const k of Object.keys(o.cam)) if (!(Math.abs(o.cam[k] - n.cam[k]) <= (exact ? 1e-6 : k === "x" || k === "y" ? 0.1 : 1e-4))) say.push(`cam.${k}: ${o.cam[k]} -> ${n.cam[k]}`);
  for (const k of Object.keys(o.state)) if (o.state[k] !== n.state[k]) say.push(`state.${k}: ${o.state[k]} -> ${n.state[k]}`);
  if (!o.boxes !== !n.boxes) say.push(`both floors' boxes: ${!!o.boxes} -> ${!!n.boxes}`);
  else if (o.boxes) for (const k of ["b1", "b2"]) if (o.boxes[k].some((v, i) => Math.abs(v - n.boxes[k][i]) > 1)) say.push(`${k}: ${o.boxes[k].map(n2)} -> ${n.boxes[k].map(n2)}`);
  const pair = (a, b, name, say1) => {
    const by = new Map(b.map(x => [x.key, x]));
    if (a.length !== b.length) say.push(`${name}: ${a.length} -> ${b.length}`);
    for (const x of a) {
      const y = by.get(x.key);
      if (!y) say.push(`${name} ${x.key}: not there`);
      else say1(x, y);
      by.delete(x.key);
    }
    for (const k of by.keys()) say.push(`${name} ${k}: only in the new`);
  };
  pair(o.plates, n.plates, "plate", (a, b) => {
    if (a.text !== b.text) say.push(`plate ${a.key}: "${a.text}" -> "${b.text}"`);
    const middle = q => [q.x + q.w / 2, q.y + q.h / 2, q.h, q.w];
    if (middle(a).some((v, i) => Math.abs(v - middle(b)[i]) > 1)) say.push(`plate ${a.key}, middle, height, width: ${middle(a).map(n2)} -> ${middle(b).map(n2)}`);
  });
  // (the new page does not draw who is outside of the picture, the old one tells of them all)
  const seen = f => f.people.filter(p => p.x > -p.h / 2 && p.x < f.state.W + p.h / 2 && p.y > 0 && p.y < f.state.H + p.h);
  pair(seen(o), seen(n), "person", (a, b) => {
    const at = q => [q.x, q.y, q.h, q.hit?.x ?? 0, q.hit?.y ?? 0, q.hit?.r ?? 0];
    // (the circle: the old one is by the picture with its hat and hair, the new one by the robot)
    const slack = 3 * Math.max(1, a.h / 50);
    if (at(a).some((v, i) => Math.abs(v - at(b)[i]) > (i > 2 ? slack : 0.5))) say.push(`person ${a.key}, feet, height, circle: ${at(a).map(n2)} -> ${at(b).map(n2)}`);
    // (the side of who walks is by where they came from: the old page knows it only of a floor it has shown)
    const pose = f => f.replace(/^.*-(?=walk)/, "");
    if (pose(a.frame) !== pose(b.frame)) say.push(`person ${a.key}: ${a.frame} -> ${b.frame}`);
    if (a.worn.toSorted().join() !== b.worn.toSorted().join()) say.push(`person ${a.key} wears ${a.worn} -> ${b.worn}`);
  });
  return say;
}
/** A measure: what it came to in a few words (the table's), what is wrong, what is only to be looked at. */
const verdict = (brief, bad, warn = []) => ({ brief, bad, warn });
const over = (bad, name, v, most) => void (v > most && bad.push(`${name} ${n2(v)}, at most ${most}`));

function map(kind, a, b, facts, least) {
  const bad = [],
    warn = [],
    bare = kind === "bare";
  if (a.w !== b.w || a.h !== b.h) return verdict("size", [`${a.w}x${a.h} -> ${b.w}x${b.h}`]);
  for (const [who, p] of [["old", a], ["new", b]]) if (S.drawn(p) < least) bad.push(`the ${who} picture is empty: ${n2(S.drawn(p))} % of it drawn, at least ${least} wanted`);
  if (bad.length) return verdict("EMPTY", bad);
  const [sa, sb] = [S.sky(a), S.sky(b)],
    c = S.colour(a, b, sa, sb),
    lim = bare ? { p50: 2, p75: 4, p90: 8, room: 4, whole: [1.5, 1, 1] } : { p50: 5, p75: 8, p90: 14, room: 6, whole: [3, 2, 2] };
  for (const q of ["p50", "p75", "p90"]) over(bad, `colour ${q}`, c[q], lim[q]);
  c.whole.forEach((v, k) => over(bad, `the whole picture's ${"Lab"[k]}`, v, lim.whole[k]));
  for (const r of facts?.rooms ?? []) over(bad, `room ${r.name}:`, S.inside(a, b, r.at, facts.state.dpr) ?? 0, lim.room);
  if (!bare) return verdict(`dE ${n2(c.p50)}/${n2(c.p90)}`, bad);
  const o = S.outline(sa, sb, a),
    e = S.edges(a, b);
  // (near by there is no sky, or only corners of it between the walls)
  if (o.share < 0.97) {
    if (o.iou < 0.998) bad.push(`outline: ${o.iou.toFixed(4)} of it common, at least 0.998`);
    over(bad, "outline off, px, p95", o.p95, 1);
    over(bad, "outline off, px, most", o.most, 3);
  }
  const low = Math.min(e.there, e.back),
    lost = `${e.missing.length} of ${e.tiles} tiles miss something: ${where(e, facts).join(", ")}`;
  if (low < 0.9) (low < 0.85 ? bad : warn).push(`edges found: ${e.there.toFixed(3)} there, ${e.back.toFixed(3)} back`);
  if (e.missing.length) (e.missing.length > 0.03 * e.tiles ? bad : warn).push(lost);
  return { ...verdict(`dE ${n2(c.p50)}/${n2(c.p90)} IoU ${o.iou.toFixed(4)} edges ${low.toFixed(2)} miss ${e.missing.length}`, bad, warn), tiles: e.missing };
}
/** The tiles by the rooms they are in. */
function where({ missing, size }, facts) {
  const by = Map.groupBy(missing, ([x, y]) => {
    const p = [x + size / 2, y + size / 2].map(v => v / (facts?.state.dpr ?? 1));
    const has = ({ at }) => {
      const s = at.map(([ax, ay], k) => Math.sign((at[(k + 1) % 4][0] - ax) * (p[1] - ay) - (at[(k + 1) % 4][1] - ay) * (p[0] - ax)));
      return s.every(v => v >= 0) || s.every(v => v <= 0);
    };
    return facts?.rooms.find(has)?.name ?? "outside of rooms";
  });
  return [...by].map(([name, list]) => `${name} ${list.map(t => `(${t})`).slice(0, 4).join("")}`);
}
function panels(a, b) {
  if (a.w !== b.w || a.h !== b.h) return verdict("size", [`${a.w}x${a.h} -> ${b.w}x${b.h}`]);
  for (const [who, p] of [["old", a], ["new", b]]) if (S.drawn(p) < 0.5) return verdict("EMPTY", [`the ${who} picture is empty: ${n2(S.drawn(p))} % of it drawn`]);
  const { share, box } = S.pixels(a, b);
  return verdict(`${share.toFixed(3)} %`, share > 0.05 ? [`${share.toFixed(3)} % of the pixels differ, at most 0.05, in ${box}`] : []);
}

// ---------------------------------------------------------------- the pages
mkdirSync(out, { recursive: true });
const isUrl = /^https?:/.test(which),
  dir = which === "old" ? OLD_SITE : which === "dist" ? DIST : which === "build" ? await build(join(OUT, "built")) : isUrl ? null : resolve(which),
  site = await serve({ old: OLD_SITE, ...(dir && { new: dir }) }),
  back = `backend=${site.base}/backend`,
  address = (k, s) => {
    const root = k && isUrl ? `${new URL(which).origin}/` : `${site.base}/${k ? "new" : "old"}/`;
    if (s.page) return `${root}${s.page}?${back}`;
    return `${k && isUrl ? which : k ? root + pageOf(dir) : root}?test&snow=0&${back}`;
  },
  results = [],
  report = [];
const both = (pages, f) => Promise.all(pages.map(f)),
  read = async (p, js) => JSON.parse(await p.eval(js));

/** The page's picture, taken until two in a row are the same (the card rounds a hundred of its bytes this way or that). */
async function shot(p, who) {
  for (let k = 0, was = ""; k < 10; k++) {
    const now = await p.shot();
    if (now === was || (was && !S.pixels(S.png(was), S.png(now), 3).share)) return now;
    if (k > 1) await sleep(300);
    was = now;
  }
  throw new Error(`the ${who} page does not stand still`);
}
async function hold(pages) {
  const t = await both(pages, p => p.eval("__hold(null)"));
  const T = 1000 * (Math.ceil(Math.max(...t) / 1000) + 1);
  await both(pages, p => p.eval(S.TICK(T)));
}
async function open(browser, k, s) {
  const p = await browser.page(address(k, s), { ...s.size, before: S.BEFORE });
  try {
    if (s.page) {
      await p.until(`document.readyState === "complete" && document.body.innerText.trim().length > 20`, 10000);
      await sleep(1200);
      return p;
    }
    if (!k || which === "old") await adapt(p);
    else await p.until("!!window.__office", 90000);
    if ((await p.eval("__office.v")) !== 3) throw new Error("window.__office is not the third version: an old build?");
    // (life stands from the start, else who has left by now is by how fast the page has opened; then the same few seconds)
    await p.eval("__office.still(true)");
    await p.ready();
    await p.until(`!/загружается/.test(document.querySelector("#now-list")?.textContent ?? "")`, 10000);
    await p.eval(`${S.REST}.then(() => __office.step(5))`);
    return p;
  } catch (e) {
    throw new Error(`the ${k ? "new" : "old"} page: ${e.message}${p.errors.length ? `; it said: ${p.errors[0].slice(0, 200)}` : ""}`);
  }
}
/**
 * The new page's people where the old page's are: each floor's are known whole only once it has been shown. The old page
 * is given its own too: which of two sides one between them shows is by what they showed before.
 */
async function samePeople([a, b]) {
  const give = `__office.give(${await a.eval(S.TAKE)})`;
  await both([a, b], p => p.eval(give));
  // (who stands between two sides shows the one they have come from: all of them turned away and back, from one side)
  await both([a, b], p => p.eval(`(async () => { const o = __office, a = o.cam.a, wait = () => new Promise(r => setTimeout(r, 700)); o.camera.stop(); o.cam.a = o.cam.aTo = a + 2.5; await wait(); o.cam.a = o.cam.aTo = a; await wait(); })()`));
  const count = `JSON.stringify([1, 2].map(n => __office.worlds.get(n).robots.filter(r => !r.out).length))`,
    [x, y] = await both([a, b], p => p.eval(count));
  if (x === y) return;
  const keys = `JSON.stringify([...__office.worlds.values()].flatMap(w => w.robots.filter(r => !r.out).map(r => String(r.key))))`,
    [k, l] = await both([a, b], p => read(p, keys));
  throw new Error(`people on the floors: ${x} -> ${y}; gone: ${without(k, l)}; new: ${without(l, k)}`);
}
const save = (name, kind, a, b, v) => {
  const file = who => join(out, `${name}-${kind}-${who}.png`);
  writeFileSync(file("old"), a, "base64");
  writeFileSync(file("new"), b, "base64");
  if ((v.bad.length || v.warn.length) && v.brief !== "size") writeFileSync(file("diff"), S.toPng(S.difference(S.png(a), S.png(b), v.tiles)));
};
function tell(name, measures) {
  const row = { name };
  for (const [what, v] of Object.entries(measures)) {
    const lines = v.bad.map(t => [t, knownWhy(name, `${what}: ${t}`)]),
      bad = lines.filter(([, why]) => !why).map(([t]) => t),
      state = bad.length ? "FAIL" : lines.length ? "known" : v.warn.length ? "warn" : "ok";
    row[what] = { state, brief: v.brief };
    const more = [...bad, ...v.warn.map(t => `(look) ${t}`), ...lines.filter(([, why]) => why).map(([t]) => `(known) ${t}`)],
      head = `${state.padEnd(5)} ${name.padEnd(18)} ${what.padEnd(8)} ${v.brief}`;
    report.push(head, ...more.map(t => `        ${t}`));
    console.log([head, ...more.slice(0, 5).map(t => `        ${t.length > 170 ? `${t.slice(0, 170)}...` : t}`), ...(more.length > 5 ? [`        and ${more.length - 5} more`] : [])].join("\n"));
  }
  results.push(row);
}

async function mapScene(pages, s) {
  const [a, b] = pages;
  await both(pages, p => p.eval(S.REST));
  if ((await a.eval("__office.world.n")) !== s.floor || (await b.eval("__office.world.n")) !== s.floor) await both(pages, p => p.eval(`__office.setFloor(${s.floor}); ${S.REST}`));
  if (pages.floor !== s.floor) {
    await both(pages, p => p.eval(S.REST));
    await samePeople(pages);
    pages.floor = s.floor;
  }
  const [turn, i, j, z] = s.look,
    place = i === undefined ? `await (async () => { const o = __office, frame = () => new Promise(r => requestAnimationFrame(r)); o.camera.stop(); o.cam.a = o.cam.aTo = ${turn}; await frame(); await frame(); o.camera.fitView(true); })()` : `__office.look(${turn}, ${i}, ${j}, ${z})`;
  await both(pages, p => p.eval(`(async () => { ${place}; return ${S.REST}; })()`)); // (the old page fits by the turn of its last frame)
  if (s.press) {
    const old = typeof s.press === "string" ? null : await read(a, S.FACTS);
    await both(pages, p => (old ? s.press(p, old) : p.eval(`${s.press}; 1`)));
    await sleep(s.wait ?? 150);
    await both(pages, p => p.eval(S.REST));
  }
  await hold(pages);
  const full = await both(pages, (p, k) => shot(p, k ? "new" : "old")),
    [fo, fn] = await both(pages, p => read(p, S.FACTS)),
    [po, pn] = await both(pages, p => read(p, S.DOM)),
    said = [...numbers(fo, fn, i !== undefined && !s.press), ...dom(po, pn)],
    measures = { numbers: verdict(`${fo.people.length} people, ${fo.plates.length} plates, ${Object.keys(po.box).length} boxes`, said) },
    least = s.least ?? 20;
  if (!s.dom) {
    const bare = await both(pages, p => p.eval(S.MAP_SHOT(true)));
    measures.bare = map("bare", ...bare.map(S.png), fo, least);
    save(s.name, "bare", ...bare, measures.bare);
    measures.full = map("full", ...full.map(S.png), fo, least);
    save(s.name, "full", ...full, measures.full);
  }
  if (s.dom || s.panels) {
    const only1 = await both(pages, async p => {
      await p.eval(`document.documentElement.classList.add("no-map")`);
      const pic = await p.shot();
      await p.eval(`document.documentElement.classList.remove("no-map")`);
      return pic;
    });
    measures.panels = panels(...only1.map(S.png));
    save(s.name, "panels", ...only1, measures.panels);
  }
  tell(s.name, measures);
  if (s.back) await both(pages, p => (typeof s.back === "string" ? p.eval(`__hold(null); ${s.back}; 1`) : s.back(p)));
}
async function pageScene(pages, s) {
  const pics = await both(pages, (p, k) => shot(p, k ? "new" : "old")),
    [o, n] = await both(pages, p => read(p, S.DOM)),
    v = panels(...pics.map(S.png));
  save(s.name, "panels", ...pics, v);
  tell(s.name, { numbers: verdict(`${Object.keys(o.box).length} boxes, ${o.words.length} lines`, dom(o, n)), panels: v });
}
/** The new site's lower qualities beside its own High: the same building in the same colours. */
async function qualityScene([, p], s) {
  await p.eval(`__office.look(0, 24, 16, 0.8); ${S.REST}`);
  const take = async q => {
    await p.eval(`__office.quality("${q}")`);
    await sleep(300);
    await p.eval(S.REST);
    const pic = await p.eval(S.MAP_SHOT(true));
    writeFileSync(join(out, `quality-${q}.png`), pic, "base64");
    return S.png(pic);
  };
  const high = await take("high");
  for (const q of ["medium", "low"]) {
    const low = await take(q),
      same = low.w === high.w ? low : S.sized(low, high.w, high.h),
      c = S.colour(high, same, S.sky(high), S.sky(same)),
      bad = S.drawn(low) < 20 ? ["the picture is empty"] : [];
    over(bad, "colour p50", c.p50, 1);
    tell(`${s.name}-${q}`, { bare: verdict(`dE ${n2(c.p50)}/${n2(c.p90)}`, bad) });
  }
}

async function run(browsers, list) {
  const pages = [];
  try {
    const opened = await Promise.allSettled([0, 1].map(k => open(browsers[k], k, list[0])));
    for (const o of opened) if (o.status === "fulfilled") pages.push(o.value);
    for (const o of opened) if (o.status === "rejected") throw o.reason;
    for (const s of list) await (s.page ? pageScene : s.quality ? qualityScene : mapScene)(pages, s);
    const errors = pages[1].errors.filter(e => !/_vercel|Failed to load resource/.test(e));
    if (errors.length) tell(`${list[0].group}'s page`, { errors: verdict(`${errors.length}`, errors) });
  } catch (e) {
    // (what is left of the group is not looked at: said so for each)
    for (const s of list.filter(q => !results.some(r => r.name === q.name))) tell(s.name, { opening: verdict("", [e.message]) });
  } finally {
    await Promise.all(pages.map(p => p.close()));
  }
}
const began = Date.now(),
  groups = [...Map.groupBy(scenes, s => s.group).values()].sort((a, b) => b.length - a.length);
try {
  await Promise.all(
    Array.from({ length: Math.min(jobs, groups.length) }, async () => {
      const browsers = await Promise.all([chrome(), chrome()]);
      try {
        for (let g; (g = groups.shift()); ) await run(browsers, g);
      } finally {
        await Promise.all(browsers.map(c => c.close()));
      }
    }),
  );
} finally {
  site.close();
}
const missing = [...site.missing].filter(p => p.startsWith("/new/"));
if (missing.length) tell("files", { missing: verdict(`${missing.length}`, missing) });

// ---------------------------------------------------------------- the end: scene x measure
const order = new Map(SCENES.map((s, k) => [s.name, k])),
  say = v => (v ? `${v.state === "ok" ? "" : `${v.state} `}${v.brief}` : "-"),
  kinds = ["numbers", "bare", "full", "panels"],
  table = [
    "",
    `| scene | ${kinds.join(" | ")} |`,
    `|---|${kinds.map(() => "---|").join("")}`,
    ...results.toSorted((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99)).map(r => {
      const other = Object.entries(r).filter(([k, v]) => v.state && !kinds.includes(k)).map(([k, v]) => `${v.state} ${k} ${v.brief}`);
      return `| ${r.name} | ${other.length ? other.join(", ") : kinds.map(k => say(r[k])).join(" | ")} |`;
    }),
  ],
  all = results.flatMap(r => Object.values(r).filter(v => v.state)),
  bad = all.filter(v => v.state === "FAIL").length,
  end = [
    "",
    ...KNOWN.map(k => `known: ${k.scene.source}, ${k.what.source}: ${k.why}`),
    `${bad ? `${bad} of ${all.length} measures FAIL` : `all ${all.length} measures hold`}, ${all.filter(v => v.state === "warn").length} to look at, ${Math.round((Date.now() - began) / 1000)} s. Pictures and report.txt: ${out}`,
  ];
console.log([...table, ...end].join("\n"));
writeFileSync(join(out, "report.txt"), [...report, ...table, ...end].join("\n"));
process.exit(bad ? 1 : 0);
