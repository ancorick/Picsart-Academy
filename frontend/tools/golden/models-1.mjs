// The models of bay, booths, ceo, darthvader, entrance, fence, hack, hopper, library: the new ones against the old
// vanilla/frontend/v2 files, both run in node.
//   node tools/golden/models-1.mjs            what differs, box by box; exit code 1 when anything does but what is meant to (MEANT)
//   node tools/golden/models-1.mjs --golden   the counts and hashes of the OLD models, for models-1.test.ts
//
// The old files' own helpers that only draw (decal, macbook, pane, plants, the bag) are replaced by ones that write
// down what they are given, so a wall's boxes can be read before they become a picture. Each old file is run twice: as
// it is, its walls cut into five bands of height, and with one band from floor to ceiling, which leaves the boxes whole.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

import { OLD_V2 as OLD } from "../lib/oldSite.mjs";
const MODELS = new URL("../../src/office/models/", import.meta.url).href;
const STUBS = {
  "./decal.js": "export const decal = (list, n) => ({ kind: 'decal', list, n });",
  "./laptop.js": "export const macbook = (B, x, y, z, lid, { lap }) => { lap.spec = [x, y, z, lid]; };",
  "./glass.js": "export const pane = (M, s) => ({ kind: 'pane', s }); export const mark = (M, s) => s;",
  "./plants.js": "export const plantOnStand = (o) => [{ kind: 'stand', o }, { kind: 'leaves', o }];",
  "./proxima.js": "export const beanBag = (x, y, M, print) => ({ kind: 'bag', x, y, print });",
};
registerHooks({
  resolve(what, context, next) {
    if (context.parentURL?.startsWith(OLD) && STUBS[what]) return { url: `stub:${what}`, shortCircuit: true };
    if (context.parentURL?.endsWith(".ts") && what.startsWith(".") && !what.endsWith(".ts")) return next(`${what}.ts`, context);
    return next(what, context);
  },
  load(url, context, next) {
    if (url.startsWith("stub:")) return { format: "module", source: STUBS[url.slice(5)], shortCircuit: true };
    if (!url.endsWith("?whole")) return next(url, context);
    const source = readFileSync(new URL(url), "utf8").replace(/const BANDS = \[[\s\S]*?\n\];/, "const BANDS = [[0, 2.38]];");
    return { format: "module", source, shortCircuit: true };
  },
});
const old = async (name, how = "") => import(`${OLD}${name}.js${how}`), now = async name => import(`${MODELS}${name}.ts`);
const { ModelBuilder } = await now("kit");
const { M, NORMAL } = await import("../../src/config/types.ts");
const T = v => v * M, BANDS = [0, 1.0, 1.35, 1.7, 2.05, 2.38].map(T);
const sideOf = n => Object.keys(NORMAL).find(k => NORMAL[k][0] === n[0] && NORMAL[k][1] === n[1]);

// ---------------------------------------------------------------- one way to write things down, the same as in the test
const num = v => String(Number(v.toFixed(4)) || 0), nums = a => Array.from(a, num).join(" ");
const boxLine = (kind, b, c, look) => `${kind} ${nums(b)} | ${nums(c)} | ${look}`;
const plain = v => JSON.stringify(v, (_, x) => (typeof x === "number" ? Number(x.toFixed(6)) : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const printLine = print => {
  let s = "";
  for (let j = 0; j < 24; j++) for (let k = 0; k < 56; k++) s += nums(print((k + 0.5) / 56, ((j + 0.5) / 24) * 0.8)) + ";";
  return createHash("sha1").update(s).digest("hex");
};
const digest = lines => createHash("sha1").update([...lines].sort().join("\n")).digest("hex").slice(0, 16);

// ---------------------------------------------------------------- the old models
const css = s => {
  if (Array.isArray(s)) return { c: s, a: 1 };
  if (s[0] === "#") return { c: [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16)), a: 1 };
  const n = s.slice(s.indexOf("(") + 1, -1).split(",").map(Number);
  return { c: n.slice(0, 3), a: n[3] };
};
const lookLine = o => [o.edge ? `edge ${nums(css(o.edge).c)} ${css(o.edge).a}` : "", o.grain ? "grain" : "", o.fold ? `${o.fold} ${nums(o.facing)}` : ""].filter(Boolean).join(",");
const oldBox = x => ({ b: x.b, c: x.rgb ?? css(x.c).c, look: lookLine(x) });
/** One call of the old onWall made a decal for each band of height that has something in it. */
function wallsOf(solids) {
  const groups = [];
  let last = 9;
  for (const s of solids) {
    if (s.kind !== "decal") continue;
    const lo = Math.min(...s.list.map(x => x.b[4])), band = BANDS.findLastIndex(z => z <= lo + 1e-9);
    if (band <= last || groups.at(-1).side !== sideOf(s.n)) groups.push({ side: sideOf(s.n), bands: [], whole: [] });
    groups.at(-1).bands[band] = s.list.map(x => ({ b: x.b, c: x.rgb, look: "" }));
    groups.at(-1).whole.push(...groups.at(-1).bands[band]);
    last = band;
  }
  return groups;
}
/** The old return values in one form. solids may be one piece or many. */
function readOld(r) {
  const solids = r.solids, laps = solids.flatMap(s => s.laps ?? []);
  const loose = solids.filter(s => s.kind === "box" && !s.wall).map(oldBox);
  return {
    wholes: [...(loose.length ? [loose] : []), ...solids.filter(s => s.kind === "mesh").map(s => s.boxes.map(oldBox))],
    walls: wallsOf(solids),
    rest: [
      ...solids.filter(s => s.kind === "box" && s.wall).map(s => boxLine(`lining ${sideOf(s.n)}`, s.b, css(s.c).c, "")),
      ...(r.flats ?? []).map(f => `flat ${nums(f.b)} | ${nums(css(f.c).c)}`),
      ...solids.filter(s => s.kind === "pane").map(s => `pane ${plain(s.s)}`),
      ...(r.marks ?? []).map(s => `mark ${plain(s)}`),
      ...solids.filter(s => s.kind === "stand").map(s => `plant ${plain(s.o)}`),
      // (leaves without their stand: the pot is a box of its own, its soil at h + ph)
      ...solids.filter((s, k) => s.kind === "leaves" && solids[k - 1]?.o !== s.o).map(({ o }) => `leaves ${plain({ x: o.x, y: o.y, z: o.h + o.ph, r: o.p / 2, kind: o.kind, seed: o.seed, size: o.size })}`),
      ...solids.filter(s => s.kind === "bag").map(s => `bag ${nums([s.x, s.y])} ${printLine(s.print)}`),
      ...laps.map(l => `laptop ${nums([T(l.spec[0]), T(l.spec[1]), T(l.spec[2])])} ${l.spec[3]} ${nums(l.user)}`),
      ...(r.chairs ?? []).map(c => `chair ${nums([c.ci, c.cj, c.L === c.D ? c.L : NaN])} ${c.style ?? null}`),
      ...(r.blockers ?? []).map(b => `block ${nums([b.ci - b.L / 2, b.cj - b.D / 2, b.ci + b.L / 2, b.cj + b.D / 2])}`),
      ...(r.places ?? r.seats ?? r.desks ?? (r.teacherSeat ? [r.teacherSeat] : [])).map(p => `place desk ${nums([p.i, p.j])} ${!!p.flip} ${!!p.back} ${!!p.teacher}`),
    ],
  };
}

// ---------------------------------------------------------------- the new ones
/** Panes, plants and the bag are other files' work: only what they are asked for is looked at. */
class Recorder extends ModelBuilder {
  said = [];
  pane(s) { this.said.push(`pane ${plain(s)}`); return this; }
  beanBag(x, y, print) { this.said.push(`bag ${nums([x, y])} ${printLine(print)}`); return this; }
  plant({ onTable, ...o }) { this.said.push(`${onTable ? "leaves" : "plant"} ${plain(o)}`); return this; }
}
const newLook = p => [p.edge ? `edge ${nums(p.edge.c)} ${p.edge.a}` : "", p.surface === "grain" ? "grain" : "", p.rule?.facing ? `${p.rule.m === "fold" ? "tall" : p.rule.m} ${nums(p.rule.facing)}` : ""].filter(Boolean).join(",");
function readNew(put) {
  const r = new Recorder();
  put(r);
  r.end();
  const m = r.model, boxes = t => t.prims.map(p => ({ b: p.b, c: p.c, look: newLook(p) })), lead = t => t.prims[0].rule;
  return {
    wholes: m.things.filter(t => !["wall", "cut"].includes(lead(t)?.m)).map(boxes),
    walls: m.things.filter(t => lead(t)?.m === "cut").map(t => ({ side: sideOf(lead(t).n), whole: boxes(t) })),
    rest: [
      ...m.things.filter(t => lead(t)?.m === "wall").flatMap(t => t.prims.map(p => boxLine(`lining ${sideOf(p.rule.n)}`, p.b, p.c, ""))),
      ...m.flats.map(f => `flat ${nums(f.rect)} | ${nums(f.c)}`),
      ...m.marks.map(s => `mark ${plain(s)}`),
      ...r.said,
      ...m.laptops.map(l => `laptop ${nums([l.i, l.j, l.z])} ${l.lid} ${nums(l.user)}`),
      ...m.chairs.map(c => `chair ${nums([c.i, c.j, c.size])} ${c.style}`),
      ...m.blocks.map(b => `block ${nums(b)}`),
      ...m.places.map(p => `place ${p.kind} ${nums([p.i, p.j])} ${p.flip} ${p.back} ${p.teacher}`),
    ],
  };
}

// ---------------------------------------------------------------- beside each other
const asLines = r => [...r.wholes.flat().map(x => boxLine("box", x.b, x.c, x.look)), ...r.walls.flatMap(g => g.whole.map(x => boxLine(`hung ${g.side}`, x.b, x.c, x.look))), ...r.rest];
const count = (r, w) => r.rest.filter(l => l.startsWith(`${w} `)).length;
const thin = g => g.whole.filter(({ b }) => (g.side === "e" || g.side === "w" ? b[2] - b[0] : b[3] - b[1]) < T(0.01)).length;
const counts = r => ({
  boxes: r.wholes.flat().length + r.walls.flatMap(g => g.whole).length,
  thin: r.walls.reduce((n, g) => n + thin(g), 0),
  wholes: r.wholes.length,
  walls: r.walls.length,
  linings: count(r, "lining"),
  flats: count(r, "flat"),
  panes: count(r, "pane"),
  plants: count(r, "plant") + count(r, "leaves"),
  chairs: count(r, "chair"),
  laptops: count(r, "laptop"),
  blocks: count(r, "block"),
  places: count(r, "place"),
});
let wrong = 0;
const bad = (name, what) => ++wrong < 40 && console.log(`${name}: ${what}`);
const near = (a, b) => a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) < 1e-9);
/** Box by box, in the order they are put: footprint, heights, colour. */
function sameBoxes(name, a, b) {
  if (a.length !== b.length) return bad(name, `${a.length} old boxes, ${b.length} new`);
  a.forEach((x, k) => {
    if (!near(x.b, b[k].b) || !near(x.c, b[k].c) || x.look !== b[k].look) bad(name, `box ${k}\n  old ${boxLine("", x.b, x.c, x.look)}\n  new ${boxLine("", b[k].b, b[k].c, b[k].look)}`);
  });
}
/** What the old onWall made of the new boxes: the bands themselves must come out, in their order. */
const inBand = (boxes, k) => boxes.flatMap(x => {
  const lo = Math.max(x.b[4], BANDS[k]), hi = Math.min(x.b[5], BANDS[k + 1]);
  return hi > lo + 1e-6 ? [{ ...x, b: [...x.b.slice(0, 4), lo, hi] }] : [];
});
/** a: the old one, cut: the same with its walls in bands, b: the new one. */
function compare(name, a, cut, b) {
  if (a.wholes.length !== b.wholes.length) bad(name, `${a.wholes.length} old whole things, ${b.wholes.length} new`);
  a.wholes.forEach((w, k) => b.wholes[k] && sameBoxes(`${name}, thing ${k}`, w, b.wholes[k]));
  if (a.walls.map(g => g.side).join() !== b.walls.map(g => g.side).join()) bad(name, `walls ${a.walls.map(g => g.side)} old, ${b.walls.map(g => g.side)} new`);
  a.walls.forEach((g, k) => {
    const mine = b.walls[k]?.whole ?? [];
    sameBoxes(`${name}, wall ${k} ${g.side}`, g.whole, mine);
    for (let z = 0; z < 5; z++) sameBoxes(`${name}, wall ${k} ${g.side}, band ${z}`, cut.walls[k]?.bands[z] ?? [], inBand(mine, z));
  });
  for (const w of ["lining", "flat", "pane", "mark", "plant", "leaves", "bag", "laptop", "chair", "block", "place"]) {
    const p = a.rest.filter(l => l.startsWith(`${w} `)), q = b.rest.filter(l => l.startsWith(`${w} `));
    if (p.length !== q.length) bad(name, `${w}: ${p.length} old, ${q.length} new`);
    p.forEach((l, k) => l !== q[k] && bad(name, `${w} ${k}\n  old ${l}\n  new ${q[k]}`));
  }
  if (digest(asLines(a)) !== digest(asLines(b))) bad(name, "the hashes differ");
}

const FILES = ["bay", "booths", "ceo", "darthvader", "entrance", "fence", "hack", "hopper", "library"];
const all = async load => Object.fromEntries(await Promise.all(FILES.map(async n => [n, await load(n)])));
const O = await all(n => old(n, "?whole")), CUT = await all(n => old(n)), N = await all(now);
const rack = o => { const r = O.booths.coatRack(o, M); return { solids: [r.piece], blockers: r.blockers }; };
const PACK = { base: 3, dir: 1, y0: 1, y1: 2.2, bags: "backpack", t: 0.02 };
const FENCES = [[16.7, 7.2, 21.45, 7.3, 1], [2, 1, 4.1, 1.2, -1], [0, 5, 11.3, 5.1, 1]];
const PAIRS = {
  bay: [O.bay.makeBay(M), N.bay.bay],
  booths: [O.booths.makeBooths({}, M), m => { N.booths.booths(m); N.booths.coatRack(m, N.booths.RACK1); }],
  rack2: [rack({ base: 18.3 - 0.02, dir: -1, y0: 8.1, y1: 9.15, color: "#b8662f", bags: null, t: 0.03 }), m => N.booths.coatRack(m, N.booths.RACK2)], // pictures.js:453, 469
  backpack: [rack(PACK), m => N.booths.coatRack(m, PACK)],
  ceo: [O.ceo.makeCeoDesk(M), N.ceo.ceo],
  darthvader: [O.darthvader.makeDarthVader(M), N.darthvader.darthvader],
  entrance: [O.entrance.makeEntrance(M), N.entrance.entrance],
  fence: [{ solids: FENCES.map(([a, b, c, d, face]) => O.fence.makeFence(T(a), T(b), T(c), T(d), M, face)) }, m => FENCES.forEach(f => N.fence.fence(m, ...f))],
  hack: [O.hack.makeHack(M), N.hack.hack],
  hopper: [O.hopper.makeHopper(M), N.hopper.hopper],
  library: [O.library.makeLibrary(M), N.library.library],
};
if (process.argv.includes("--golden")) {
  for (const [name, [r]] of Object.entries(PAIRS)) console.log(`  ${name}: ${JSON.stringify({ ...counts(readOld(r)), hash: digest(asLines(readOld(r))) }).replace(/"(\w+)":/g, "$1: ").replace(/,(?=\w)/g, ", ")},`);
  process.exit(0);
}
// Meant to differ, and left out of what is compared (their own numbers are in models-1.test.ts): the duct along the top of the
// west wall lies where the old picture showed it, behind the pilasters (ductBehind() in kit.ts); hopper's light bars, never
// seen under it, are gone. By their colours, which nothing else on that wall has; how many boxes: the old one's, the new one's.
const MEANT = {
  hopper: { what: "the duct on the west wall", colours: ["34 34 37", "56 56 60", "42 42 46", "22 22 25"], boxes: [10, 7] },
  library: { what: "the duct on the west wall", colours: ["30 30 33", "52 52 56"], boxes: [4, 5] },
};
/** The same model without what is meant to differ, and how many boxes that was. */
function without(meant, r) {
  if (!meant) return [r, 0];
  const other = x => !meant.colours.includes(nums(x.c)), west = r.walls[0];
  const rest = { ...west, whole: west.whole.filter(other), bands: west.bands?.map(b => b.filter(other)) };
  return [{ ...r, walls: [rest, ...r.walls.slice(1)] }, west.whole.length - rest.whole.length];
}
const BANDED = { darthvader: CUT.darthvader.makeDarthVader, hack: CUT.hack.makeHack, hopper: CUT.hopper.makeHopper, library: CUT.library.makeLibrary };
for (const [name, [r, put]] of Object.entries(PAIRS)) {
  const now = readNew(put), before = wrong, meant = MEANT[name];
  const [a, was] = without(meant, readOld(r)), [b, is] = without(meant, now), [cut] = without(meant, readOld(BANDED[name]?.(M) ?? r));
  compare(name, a, cut, b);
  if (meant && `${[was, is]}` !== `${meant.boxes}`) bad(name, `${meant.what}: ${was} old boxes, ${is} new, and not ${meant.boxes}`);
  console.log(`${wrong === before ? "same" : "DIFFERS"}  ${name.padEnd(11)}${Object.entries(counts(now)).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(", ")}${meant ? `; meant to differ: ${meant.what}` : ""}`);
}
// the lines and areas the floor needs, in tiles (the old CEO's and entrance's were metres)
const r = name => PAIRS[name][0], [c0, c1, c2, c3] = r("entrance").column.map(T);
const EXTRA = [
  ["BAY.area", N.bay.BAY.area, r("bay").area],
  ["BAY.railLine", N.bay.BAY.railLine, r("bay").railLine],
  ["BOOTHS.area", N.booths.BOOTHS.area, r("booths").area],
  ["CEO.area", N.ceo.CEO.area, r("ceo").area.map(T)],
  ["DARTHVADER.area", N.darthvader.DARTHVADER.area, r("darthvader").area],
  ["DARTHVADER.glassLine", N.darthvader.DARTHVADER.glassLine, r("darthvader").glassLine],
  ["DARTHVADER.column", N.darthvader.DARTHVADER.column, r("darthvader").column],
  ["ENTRANCE.column", N.entrance.ENTRANCE.column, [c0, c2, c1, c3]],
  ["ENTRANCE.doorLine", N.entrance.ENTRANCE.doorLine, r("entrance").doorLine],
  ["ENTRANCE.lintel", N.entrance.ENTRANCE.lintel, r("entrance").lintel.map(T)],
  ["HACK.area", N.hack.HACK.area, r("hack").area],
  ["HACK.niche", N.hack.HACK.niche, r("hack").niche],
  ["HOPPER.area", N.hopper.HOPPER.area, r("hopper").area],
  ["HOPPER.glassLine", N.hopper.HOPPER.glassLine, r("hopper").glassLine],
  ["LIBRARY.area", N.library.LIBRARY.area, r("library").area],
];
for (const [name, mine, theirs] of EXTRA) if (!near(mine, theirs)) bad(name, `old ${nums(theirs)}, new ${nums(mine)}`);
console.log(wrong ? `${wrong} differences` : `everything is the same, ${EXTRA.length} lines and areas too`);
process.exitCode = wrong ? 1 : 0;
