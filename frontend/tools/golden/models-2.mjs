// The models of kitchen, knuth, lecture, shannon, the chairs, the laptop, the coolers and the windows: the new ones
// against the old vanilla/frontend/v2 files, both run in node. models-3.mjs does the same for the other rooms with what is here.
//   node tools/golden/models-2.mjs            what differs, box by box; exit code 1 when anything does
//   node tools/golden/models-2.mjs --golden   the counts and hashes of the OLD models, for models-2.test.ts
//
// The old files' helpers that only draw (decal, macbook, pane, plants, cooler, the bag) are replaced by ones that write
// down what they are given. What hung on a wall was cut into bands of height there; the new boxes are cut the same way
// before they are compared, so the boxes, not the way they were drawn, must agree.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { OLD_V2 as OLD } from "../lib/oldSite.mjs";

const MODELS = new URL("../../src/office/models/", import.meta.url).href;
const STUBS = {
  "./decal.js": "export const decal = (list, n) => ({ kind: 'decal', list, n });",
  // (a box of no size: it stays with the thing it stands on)
  "./laptop.js": "export { MACBOOK } from './laptop.js?real'; export const macbook = (B, x, y, z, lid, { lap } = {}) => B(x, x, y, y, z, z, 'laptop ' + lid, { lap });",
  "./glass.js": "export { FROST } from './glass.js?real'; export const pane = (M, s) => ({ kind: 'pane', s }); export const mark = (M, s) => s;",
  "./plants.js":
    "export const plantOnStand = o => [{ kind: 'stand', o }, { kind: 'leaves', o: { x: o.x, y: o.y, z: o.h + o.ph, r: o.p / 2, kind: o.kind, seed: o.seed, size: o.size } }]; export const foliage = (o, M) => ({ b: [o.x * M, o.y * M, o.x * M, o.y * M, o.z * M, o.z * M], rgb: 'leaves', o });",
  "./cooler.js":
    "const side = n => ({ '0,1': 's', '0,-1': 'n', '1,0': 'e', '-1,0': 'w' })[n]; export const makeCooler = (x, y, M, { face = [0, 1], ...o } = {}) => ({ kind: 'cooler', x, y, o: { ...o, face: side(face) } }); export const makeCupHolder = (x, y, M, n, o = {}) => ({ kind: 'cupHolder', x, y, o }); export const makeBin = (x, y, M, o = {}) => ({ kind: 'cupBin', x, y, o });",
  "./chair.js": "export const makeGamingChair = (ci, cj, z, dir) => [{ kind: 'gaming', at: [ci, cj, z, ...dir] }];",
  "./life.js": "export const LIFE = true; export const steamOver = (at, M, seed) => ({ kind: 'steam', at, seed });",
};
registerHooks({
  resolve(what, context, next) {
    if (context.parentURL?.startsWith("stub:")) return { url: OLD + what.slice(2), shortCircuit: true };
    if (context.parentURL?.startsWith(OLD) && STUBS[what] && !context.parentURL.endsWith("?real")) return { url: `stub:${what}`, shortCircuit: true };
    if (context.parentURL?.endsWith(".ts") && what.startsWith(".") && !what.endsWith(".ts")) return next(`${what}.ts`, context);
    return next(what, context);
  },
  load(url, context, next) {
    if (url.startsWith("stub:")) return { format: "module", source: STUBS[url.slice(5)], shortCircuit: true };
    if (!url.startsWith(`${OLD}proxima.js`)) return next(url, context);
    // its own bean bag writes down what it is given too
    const source = readFileSync(new URL(url), "utf8").replace("export function beanBag(", "export const beanBag = (x, y, M, print = label, rot = 0) => ({ kind: 'bag', x, y, print, rot });\nfunction drawnBag(");
    return { format: "module", source, shortCircuit: true };
  },
});
/** An old file; "?real": with nothing in it replaced. */
export const old = (name, how = "") => import(`${OLD}${name}.js${how}`);
export const now = name => import(`${MODELS}${name}.ts`);
const { ModelBuilder } = await now("kit");
const { M, NORMAL } = await import("../../src/config/types.ts");
export { M, NORMAL };
export const T = v => v * M;
const BANDS = [0, 1.0, 1.35, 1.7, 2.05, 2.38].map(T);
const sideOf = n => Object.keys(NORMAL).find(k => NORMAL[k][0] === n[0] && NORMAL[k][1] === n[1]);

// ---------------------------------------------------------------- one way to write things down, the same as in the tests
const num = v => String(Number(v.toFixed(4)) || 0);
export const nums = a => Array.from(a, num).join(" ");
const plain = v => JSON.stringify(v, (_, x) => (typeof x === "number" ? Number(x.toFixed(6)) : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const sha1 = s => createHash("sha1").update(s).digest("hex");
const printLine = print => {
  let s = "";
  for (let j = 0; j < 24; j++) for (let k = 0; k < 56; k++) s += nums(print((k + 0.5) / 56, ((j + 0.5) / 24) * 0.8)) + ";";
  return sha1(s);
};
export const digest = lines => sha1([...lines].sort().join("\n")).slice(0, 16);
const boxLine = (b, c, look) => `${nums(b)} | ${nums(c)} | ${look}`;
/** A box that hangs on a wall as the old files showed it: a piece for each band of height it reaches. */
const banded = (b, line) => BANDS.slice(0, -1).flatMap((z, k) => {
  const lo = Math.max(b[4], z), hi = Math.min(b[5], BANDS[k + 1]);
  return hi > lo + 1e-6 ? [line([b[0], b[1], b[2], b[3], lo, hi])] : [];
});
/** (no height: it ends where its wall ends now, whatever was written) */
const liningLine = (n, b, c) => `lining ${sideOf(n)} ${nums(b.slice(0, 5))} | ${nums(c)}`;
const bagLine = (x, y, print, rot) => `bag ${nums([x, y, rot])} ${printLine(print)}`;
const placeLine = p => `place ${p.kind ?? "desk"} ${nums([p.i, p.j])} ${!!p.flip} ${!!p.back} ${!!p.teacher}`;
const chairLine = (at, dir, c) => `chair ${nums(at)} ${dir ? nums(dir) : "to the table"} ${c.style ?? null} ${plain([c.tint ?? null, c.shell ?? null])} ${!!c.high} ${!!c.black}`;

// ---------------------------------------------------------------- the old models
const css = s => {
  if (Array.isArray(s)) return { c: s, a: 1 };
  if (s[0] === "#") return { c: [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16)), a: 1 };
  const n = s.slice(s.indexOf("(") + 1, -1).split(",").map(Number);
  return { c: n.slice(0, 3), a: n[3] };
};
const lookLine = o => [o.edge ? `edge ${nums(css(o.edge).c)} ${css(o.edge).a}` : "", o.grain ? "grain" : ""].filter(Boolean).join(",");
const GROUND = ["kind", "b", "c", "cut", "wall", "n", "edge", "grain", "boxes", "fp", "onWall", "seatPiece", "noStroke", "rider", "laps"];
const OF_A_BOX = ["b", "rgb", "edge", "grain", "o", "lap", "rider"];
/** The old return values in one form: the things (their boxes), what hangs on walls, the rest as lines. */
export function readOld(r) {
  const things = [], hung = [], rest = [], odd = new Set();
  const boxes = list => list.flatMap(x => {
    for (const k of Object.keys(x)) if (![...GROUND, ...OF_A_BOX].includes(k)) odd.add(`a box's ${k}`);
    if (x.rgb === "leaves") rest.push(`leaves ${plain(x.o)}`);
    else if (typeof x.rgb === "string" && x.rgb.startsWith("laptop")) {
      const lap = x.lap;
      rest.push(`${x.rgb} ${nums([x.b[0], x.b[1], x.b[4]])} ${lap ? nums(lap.user) : "always"}`);
      // (the studio's is a centimetre off)
      if (lap && !(lap.on === false && Math.hypot(lap.at[0] - x.b[0], lap.at[1] - x.b[1]) < T(0.011))) odd.add("a lap that is not where its laptop is");
    } else return [{ b: x.b, c: x.rgb ?? css(x.c).c, look: lookLine(x) }];
    return [];
  });
  for (const s of r.solids) {
    if (s.kind === "decal" || (s.kind === "mesh" && s.onWall)) hung.push(...boxes(s.list ?? s.boxes).map(x => ({ side: sideOf(s.n ?? s.onWall), ...x })));
    else if (s.kind === "mesh") things.push(boxes(s.boxes));
    else if (s.kind === "box" && s.wall) rest.push(liningLine(s.n, s.b, css(s.c).c));
    else if (s.kind === "box") things.push(boxes([s]));
    else if (s.kind === "pane") rest.push(`pane ${plain(s.s)}`);
    else if (s.kind === "stand" || s.kind === "leaves") rest.push(`${s.kind} ${plain(s.o)}`);
    else if (s.kind === "bag") rest.push(bagLine(s.x, s.y, s.print, s.rot));
    else if (["cooler", "cupHolder", "cupBin"].includes(s.kind)) rest.push(`${s.kind} ${nums([s.x, s.y])} ${plain(s.o)}`);
    else if (s.kind === "gaming") rest.push(chairLine([s.at[0], s.at[1], s.at[2], T(0.6)], s.at.slice(3), { style: "gaming" }));
    else if (s.kind === "steam") rest.push(`steam ${nums([s.at.x, s.at.y, s.at.z])} ${s.seed}`);
    else odd.add(`a solid of kind ${s.kind}`);
    if (s.laps && (s.laps.length !== new Set(s.boxes.map(x => x.lap).filter(Boolean)).size || s.laps.some(l => !s.boxes.some(x => x.lap === l)))) odd.add("laps that are not on their thing");
    if (s.kind === "mesh" || s.kind === "box") for (const k of Object.keys(s)) if (!GROUND.includes(k)) odd.add(`${s.kind}.${k}`);
  }
  // (a plant on its own stand: the leaves are its)
  const stands = new Set(r.solids.filter(s => s.kind === "stand").map(s => plain({ x: s.o.x, y: s.o.y })));
  return {
    things, hung, odd: [...odd],
    rest: [
      ...rest.filter(l => !(l.startsWith("leaves ") && stands.has(plain({ x: JSON.parse(l.slice(7)).x, y: JSON.parse(l.slice(7)).y })))),
      ...(r.flats ?? []).map(f => `flat ${nums(f.b)} | ${nums(css(f.c).c)} ${css(f.c).a}`),
      ...(r.marks ?? []).map(s => `mark ${plain(s)}`),
      ...(r.chairs ?? []).map(c => chairLine([c.ci, c.cj, c.z ?? 0, c.L === c.D ? c.L : NaN], c.flip === undefined ? null : c.flip ? [c.back ? -1 : 1, 0] : [0, c.back ? -1 : 1], c)),
      ...(r.blockers ?? []).map(b => `block ${nums([b.ci - b.L / 2, b.cj - b.D / 2, b.ci + b.L / 2, b.cj + b.D / 2])}`),
      ...[...(r.places ?? []), ...(r.desks ?? []), ...(r.stands ?? []), ...(r.spots ?? []).map(p => ({ kind: "spot", ...p })), ...(r.teacherSeat ? [r.teacherSeat] : [])].map(placeLine),
    ],
  };
}

// ---------------------------------------------------------------- the new ones
/** What other files draw (panes, plants, the bag, the coolers) is not looked into: only what they are asked for. */
class Recorder extends ModelBuilder {
  said = [];
  pane(s) { this.said.push(`pane ${plain(s)}`); return this; }
  beanBag(x, y, print, rot = 0) { this.said.push(bagLine(x, y, print, rot)); return this; }
  plant({ onTable, ...o }) { this.said.push(`${onTable ? "leaves" : "stand"} ${plain(o)}`); return this; }
  cooler(x, y, { face = "s", ...o } = {}) { this.said.push(`cooler ${nums([x, y])} ${plain({ ...o, face })}`); return this; }
  cupHolder(x, y, o = {}) { this.said.push(`cupHolder ${nums([x, y])} ${plain(o)}`); return this; }
  cupBin(x, y, o = {}) { this.said.push(`cupBin ${nums([x, y])} ${plain(o)}`); return this; }
}
const newLook = p => [p.edge ? `edge ${nums(p.edge.c)} ${p.edge.a}` : "", p.surface === "grain" ? "grain" : ""].filter(Boolean).join(",");
/** seats: the places a room gives apart from its own (a teacher's), PlaceSpec. */
export function readNew(put, seats = []) {
  const r = new Recorder(), odd = new Set();
  put(r);
  r.end();
  const m = r.model, things = [], hung = [], rest = [];
  for (const t of m.things) {
    const own = [];
    for (const p of t.prims) {
      if (p.k !== "box") odd.add(`a shape of kind ${p.k}`);
      else if (p.rule?.m === "wall") rest.push(liningLine(p.rule.n, p.b, p.c));
      else if (p.rule?.m === "cut") hung.push({ side: sideOf(p.rule.n), b: p.b, c: p.c, look: newLook(p) });
      else own.push({ b: p.b, c: p.c, look: newLook(p) });
    }
    if (own.length) things.push(own);
  }
  return {
    things, hung, odd: [...odd],
    rest: [
      ...rest, ...r.said,
      ...m.laptops.map(l => `laptop ${l.lid} ${nums([l.i, l.j, l.z])} ${l.always ? "always" : nums(l.user)}`),
      ...m.steam.map(s => `steam ${nums(s.at.map(v => v / M))} ${s.seed}`),
      ...m.flats.map(f => `flat ${nums(f.rect)} | ${nums(f.c)} ${f.a}`),
      ...m.marks.map(s => `mark ${plain(s)}`),
      ...m.chairs.map(c => chairLine([c.i, c.j, c.z, c.size], c.dir, c)),
      ...m.blocks.map(b => `block ${nums(b)}`),
      ...[...m.places, ...seats].map(placeLine),
    ],
  };
}

// ---------------------------------------------------------------- beside each other
const lineOf = x => boxLine(x.b, x.c, x.look);
const hungLines = r => r.hung.flatMap(x => banded(x.b, b => `hung ${x.side} ${boxLine(b, x.c, x.look)}`));
export const asLines = r => [...r.things.flat().map(x => `box ${lineOf(x)}`), ...hungLines(r), ...r.rest];
const count = (r, w) => r.rest.filter(l => l.startsWith(`${w} `)).length;
/** hung: in bands, as the old files had it. */
export const counts = r => ({
  things: r.things.length, boxes: r.things.flat().length, hung: hungLines(r).length,
  ...Object.fromEntries(["lining", "flat", "pane", "mark", "stand", "leaves", "bag", "cooler", "cupHolder", "cupBin", "steam", "laptop", "chair", "block", "place"].map(w => [w, count(r, w)]).filter(([, n]) => n)),
});
export let wrong = 0;
export const bad = (name, what) => ++wrong <= 40 && console.log(`${name}: ${what}`);
export const near = (a, b) => a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) < 1e-9);
/** What only one of two heaps of lines has. */
export function sameLines(name, a, b) {
  const left = new Map();
  for (const l of a) left.set(l, (left.get(l) ?? 0) + 1);
  for (const l of b) left.set(l, (left.get(l) ?? 0) - 1);
  for (const [l, n] of left) if (n) bad(name, `${n > 0 ? "only the old one" : "only the new one"} has${Math.abs(n) > 1 ? ` ${Math.abs(n)} times` : ""}\n  ${l}`);
}
function compare(name, a, b) {
  for (const o of [...a.odd, ...b.odd]) bad(name, `not looked at: ${o}`);
  sameLines(name, asLines(a), asLines(b));
  // which box belongs to which thing
  const heaps = r => r.things.map(t => digest(t.map(lineOf)));
  sameLines(`${name}, the things`, heaps(a), heaps(b));
}
export const goldenOf = r => JSON.stringify({ ...counts(r), hash: digest(asLines(r)) }).replace(/"(\w+)":/g, "$1: ").replace(/,(?=\w)/g, ", ");
/**
 * pairs: { name: [the old return value, the new function, { seats, meant }] }; extra: [name, new, old] numbers.
 * meant: { why, old: line, now: line }, a line meant to be another one; it must be there on both sides, exactly so.
 */
export function run(pairs, extra) {
  if (process.argv.includes("--golden")) {
    for (const [name, [r]] of Object.entries(pairs)) console.log(`  ${name}: ${goldenOf(readOld(r))},`);
    return;
  }
  for (const [name, [r, put, o = {}]] of Object.entries(pairs)) {
    const a = readOld(r), b = readNew(put, o.seats), before = wrong;
    for (const { old: was, now: is } of o.meant ?? []) {
      const k = a.rest.indexOf(was);
      if (k < 0 || !b.rest.includes(is)) bad(name, `meant to differ, and does not so:\n  old ${was}\n  new ${is}`);
      else a.rest[k] = is;
    }
    compare(name, a, b);
    console.log(`${wrong === before ? "same" : "DIFFERS"}  ${name.padEnd(12)}${Object.entries(counts(b)).map(([k, n]) => `${n} ${k}`).join(", ")}${(o.meant ?? []).map(m => `; meant to differ: ${m.why}`).join("")}`);
  }
  for (const [name, mine, theirs] of extra) if (!near(mine, theirs)) bad(name, `old ${nums(theirs)}, new ${nums(mine)}`);
  console.log(wrong ? `${wrong} differences` : `everything is the same, ${extra.length} lines and areas too`);
  process.exitCode = wrong ? 1 : 0;
}

// ---------------------------------------------------------------- this file's own rooms
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const NAMES = ["kitchen", "knuth", "lecture", "shannon"], O = {}, N = {};
  for (const n of [...NAMES, "windows", "chair", "cooler", "laptop"]) [O[n], N[n]] = [await old(n), await now(n)];
  const K = O.kitchen.makeKitchen(M), KN = O.knuth.makeKnuth(M), L = O.lecture.makeLecture(M), S = O.shannon.makeShannon(M);
  const { kitchenRoom, knuthRoom, lectureRoom, shannonRoom } = { ...N.kitchen, ...N.knuth, ...N.lecture, ...N.shannon };
  // the floor's height in the lecture room, every 7 cm
  for (let x = 4; x < 17; x += 0.07) for (let y = 9.5; y < 20; y += 0.07) if (L.heightAt(T(x), T(y)) !== lectureRoom.extra.heightAt(T(x), T(y))) bad("lecture's heightAt", nums([x, y]));

  // what is drawn many times: in its own frame here, where it stands there
  const flat = list => list.map(p => `box ${lineOf({ b: p.b, c: p.c ?? p.rgb, look: p.k ? newLook(p) : lookLine(p) })}`);
  const { chairPrims, turnPrims } = N.chair, real = await old("chair", "?real"), macbook = (await old("laptop", "?real")).macbook;
  const look = o => ({ style: null, tint: null, shell: null, high: false, black: false, ...o }), GREEN = [124, 156, 40];
  const CHAIRS = [
    [look(), (...a) => real.makeChair(...a, M)],
    [look({ tint: GREEN }), (...a) => real.makeChair(...a, M, GREEN)],
    [look({ style: "gaming" }), (...a) => real.makeGamingChair(...a, M)],
    [look({ style: "nest" }), (...a) => real.makeNestChair(...a, M)],
    [look({ style: "nest", black: true }), (...a) => real.makeNestChair(...a, M, true)],
    [look({ style: "cantilever" }), (...a) => real.makeCantileverChair(...a, M)],
    [look({ style: "cantilever", black: true }), (...a) => real.makeCantileverChair(...a, M, true)],
    [look({ style: "shell" }), (...a) => real.makeShellChair(...a, M)],
    [look({ style: "shell", shell: GREEN, high: true }), (...a) => real.makeShellChair(...a, M, GREEN, true)],
    [look({ style: "aframe" }), (...a) => real.makeAFrameChair(...a, M)],
  ];
  if (process.argv.includes("--golden")) {
    console.log("in their own frame, for models-3.test.ts");
    for (const [spec, make] of CHAIRS) console.log(`  ${plain(spec)}: ${digest(flat(make(0, 0, 0, [1, 0]).flatMap(s => s.boxes)))}`);
  }
  for (const [side, dir] of Object.entries(NORMAL)) {
    for (const [spec, make] of CHAIRS) sameLines(`chair ${plain(spec)} to ${side}`, flat(make(7, 9, 0.5, dir).flatMap(s => s.boxes)), flat(turnPrims(chairPrims(spec), 7, 9, 0.5, dir)));
    const boxes = [];
    macbook((x0, x1, y0, y1, z0, z1, rgb) => boxes.push({ b: [x0, y0, x1, y1, z0, z1].map(T), rgb }), 3, 4, 0.75, side);
    sameLines(`laptop to ${side}`, flat(boxes), flat(turnPrims(N.laptop.laptopPrims(), T(3), T(4), T(0.75), dir)));
  }
  // the coolers were painted, not built: only where they stand and how high they are can be told by numbers
  const C = await old("cooler", "?real"), { boxOf } = await now("kit");
  const inside = (name, { fp }, put) => {
    const m = new ModelBuilder();
    put(m);
    const b = boxOf(m.model.things.flatMap(t => t.prims)), off = [b[0] - fp[0], b[1] - fp[2], fp[1] - b[2], fp[3] - b[3], b[4] - fp[4], fp[5] - b[5]];
    if (!process.argv.includes("--golden")) console.log(`      ${name}: from the old box to the new one, mm: ${off.map(v => Math.round((v / M) * 1000)).join(" ")}`);
    if (off.some(v => Math.abs(v) > T(0.07))) bad(name, "stands or ends elsewhere");
  };
  inside("cooler", C.makeCooler(2, 3, M, { face: [1, 0] }), m => N.cooler.cooler(m, 2, 3, { face: "e" }));
  inside("white cooler", C.makeCooler(2, 3, M, { white: true, face: [-1, 0], scale: 0.7 }), m => N.cooler.cooler(m, 2, 3, { white: true, face: "w", scale: 0.7 }));
  inside("flat cooler", C.makeCooler(2, 3, M, { white: true, bottle: false }), m => N.cooler.cooler(m, 2, 3, { white: true, bottle: false }));
  inside("cup holder", C.makeCupHolder(2, 3, M, null, { dir: 1, lift: -0.44, axis: "y" }), m => N.cooler.cupHolder(m, 2, 3, { dir: 1, lift: -0.44, axis: "y" }));
  inside("cup holder -x", C.makeCupHolder(2, 3, M, null, { dir: -1 }), m => N.cooler.cupHolder(m, 2, 3, { dir: -1 }));
  inside("bin", C.makeBin(2, 3, M, { scale: 0.78 }), m => N.cooler.cupBin(m, 2, 3, { scale: 0.78 }));
  inside("white bin", C.makeBin(2, 3, M, { white: true, scale: 0.6 }), m => N.cooler.cupBin(m, 2, 3, { white: true, scale: 0.6 }));

  const line = g => [g.lo, g.hi, g.c];
  run(
    {
      kitchen: [K, N.kitchen.kitchen],
      knuth: [KN, N.knuth.knuth],
      lecture: [L, N.lecture.lecture, { seats: [lectureRoom.extra.teacherSeat, ...lectureRoom.extra.stands] }],
      shannon: [S, N.shannon.shannon, { seats: [shannonRoom.extra.teacherSeat] }],
      windows1: [{ solids: O.windows.makeWindows(M) }, m => N.windows.windows(m, N.windows.WINDOWS1)],
      windows2: [{ solids: O.windows.makeWindows(M, O.windows.WINDOWS2) }, m => N.windows.windows(m, N.windows.WINDOWS2)],
    },
    [
      ["kitchen's area", kitchenRoom.extra.area, K.area],
      ["knuth's area", knuthRoom.extra.area, KN.area],
      ["knuth's glassLine", line(knuthRoom.extra.glassLine), KN.glassLine],
      ["lecture's area", lectureRoom.extra.area, L.area],
      ["lecture's front", lectureRoom.extra.front, [L.front.i, L.front.j]],
      ...S.rects.map((r, k) => [`shannon's area ${k}`, shannonRoom.extra.areas[k], r]),
      ["shannon's glassLine", [shannonRoom.extra.glassLine.c, shannonRoom.extra.glassLine.lo, shannonRoom.extra.glassLine.hi], S.glassLine],
    ],
  );
}
