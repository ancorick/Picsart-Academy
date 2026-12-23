// Plants, the bean bag and glass: the new models against the old vanilla/frontend/v2 files, both run in node.
//   node tools/golden/models-plants.mjs            what differs; exit code 1 when anything does
//   node tools/golden/models-plants.mjs --golden   the OLD ones' hashes and colours, for plants.test.ts and glass.test.ts
//
// Leaves, stands and the bag's points are compared number by number. A pane is another set of faces than the old one (one
// blended colour a cell, drawn on the far side), so what is compared is its picture: colours at points of the screen.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { OLD_V2 as OLD } from "../lib/oldSite.mjs";

const NEW = new URL("../../src/", import.meta.url).href;
/** what the old files keep to themselves */
const SHOWN = { "plants.js": "leavesOf", "proxima.js": "bagPoint" };
registerHooks({
  resolve: (what, context, next) => next(context.parentURL?.endsWith(".ts") && what.startsWith(".") && !what.endsWith(".ts") ? `${what}.ts` : what, context),
  load(url, context, next) {
    const name = url.startsWith(OLD) && SHOWN[url.slice(OLD.length)];
    return name ? { format: "module", source: `${readFileSync(new URL(url), "utf8")}\nexport { ${name} };`, shortCircuit: true } : next(url, context);
  },
});
/** A path that keeps its corners. */
class Corners {
  s = [];
  moveTo(x, y) { this.s.push([[x, y]]); }
  lineTo(x, y) { this.s.at(-1).push([x, y]); }
  closePath() {}
  rect() {}
}
globalThis.Path2D = Corners;
const old = name => import(`${OLD}${name}.js`), now = name => import(`${NEW}office/models/${name}.ts`);
const [{ leavesOf: oldLeaves, plantOnStand }, { bagPoint: oldBag }, glass, { createShapes }, { px, setTurn }] = await Promise.all(["plants", "proxima", "glass", "shapes", "projection"].map(old));
const { ModelBuilder } = await now("kit"), { leavesOf } = await now("plants"), { bagPoint, beanBagPrims } = await now("bag"), { FONT } = await now("glass");
const { M } = await import(`${NEW}config/types.ts`);
const sha = lines => createHash("sha1").update(lines.join("\n")).digest("hex").slice(0, 16);
const num = v => String(Number(v.toFixed(4)) || 0), nums = a => Array.from(a, num).join(" ");
let wrong = 0;
const bad = what => ++wrong < 30 && console.log("DIFFERS", what);
const golden = process.argv.includes("--golden");
const same = (name, a, b) => {
  const k = a.findIndex((l, i) => l !== b[i]);
  if (golden) console.log(`  "${name}": [${a.length}, "${sha(a)}"],`);
  else if (a.length !== b.length || k >= 0) bad(`${name}: ${a.length} old, ${b.length} new, at ${k}\n  old ${a[k]}\n  new ${b[k]}`);
  else console.log("same    ", name, a.length);
};

// ---------------------------------------------------------------- plants
const SHAPE = { leaf: "oval" };
const leafLine = l => [SHAPE[l.kind] ?? l.kind ?? l.shape, nums(l.base), l.mid ? nums(l.mid) : "-", nums(l.tip), num(l.w), l.c, l.stripe ?? l.vein ?? l.edge ?? l.line ?? "-", !!l.gloss].join(" ");
for (const kind of ["zz", "pothos", "spider", "syngonium", "snake", "lily", "yucca", "dracaena"]) {
  const o = { x: 3.2, y: 1.7, z: 0.86, r: 0.13, seed: 19, size: 0.9 };
  same(kind, oldLeaves({ ...o, kind }).map(leafLine), leavesOf(kind, o).map(leafLine));
}
const boxLine = (b, c) => `${nums(b)} | ${nums(c)}`;
for (const [name, o] of Object.entries({ "a stand": { x: 2, y: 1, h: 0.7, w: 0.3, kind: "zz", seed: 3 }, "a pot on the floor": { x: 5.85, y: 5.72, p: 0.34, ph: 0.62, pot: [225, 222, 214], kind: "snake", seed: 41 } })) {
  const m = new ModelBuilder();
  m.plant(o);
  m.end();
  same(name, plantOnStand(o, M)[0].boxes.map(b => boxLine(b.b, b.rgb)).sort(), m.model.things.flatMap(t => t.prims).map(p => boxLine(p.b, p.c)).sort());
}

// ---------------------------------------------------------------- the bag
for (const rot of [0, 2.1]) {
  const a = [], b = [], pos = beanBagPrims(3, 2, () => [90, 90, 90], rot)[0].pos;
  for (let j = 0; j <= 24; j++) for (let k = 0; k < 56; k++) {
    const p = oldBag(3, 2, (k / 56) * Math.PI * 2, j / 24, rot), q = bagPoint((k / 56) * Math.PI * 2, j / 24, rot), at = (j * 57 + 56 - k) * 3;
    a.push(nums(p));
    b.push(nums([3 + q[0], 2 + q[1], q[2]]));
    if (p.some((v, i) => Math.abs(v * M - pos[at + i]) > 1e-5)) bad(`the bag's sheet at ${k} ${j}`);
  }
  same(`the bag, turned ${rot}`, a, b);
}

// ---------------------------------------------------------------- glass
same("the letters", Object.entries(glass.FONT).map(([k, r]) => `${k} ${r.join(" ")}`), Object.entries(FONT).map(([k, r]) => `${k} ${r.join(" ")}`));
const ROOMS = ["bay", "darthvader", "hopper", "knuth", "shannon", "sirius"], FLOOR = [206, 170, 128];
const shapes = createShapes({ M, WALL_H: 1.6, BACK_H: 3.84, GRAIN: null, cam: { a: 0 }, ctx: null, img: () => null, tableShape: null, lowerMode: () => false, exactTurn: () => true });
const css = s => (s[0] === "#" ? [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16)) : s.match(/[\d.]+/g).map(Number));
const inside = (q, x, y) => {
  let c = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c;
  return c;
};
/** The pane's colours at points along it (twelfths of its length) and up it, at a quarter turn, over the wooden floor. */
function looks(o, turn) {
  setTurn((turn * Math.PI) / 2, [0, 0]);
  const parts = shapes.solidShape(o).parts;
  let row = "";
  for (const k of ALONG) for (const z of HIGH) {
    const u = o.lo + ((o.hi - o.lo) * k) / 12, [x, y] = px(o.ax ? u : o.c, o.ax ? o.c : u, z * M);
    let c = FLOOR;
    for (const p of parts) if (p.path.s.some(q => inside(q, x, y))) c = c.map((v, i) => v + (css(p.fill)[i] - v) * (p.alpha ?? 1));
    row += String.fromCharCode(...c.map(v => 35 + Math.round(v / 3)));
  }
  return row;
}
const ALONG = [1, 3.2, 5.5, 8, 11], HIGH = [0.03, 0.2, 0.5, 0.8, 0.97, 1.2, 1.45, 1.6, 2, 2.3];
if (golden) for (const name of ROOMS) {
  const make = await old(name), o = Object.values(make).map(f => (typeof f === "function" && /^make/.test(f.name) ? f(M) : null)).find(r => r?.solids).solids.find(s => s.kind === "pane");
  console.log(`  ${name}: [${[0, 1, 2, 3].map(t => JSON.stringify(looks(o, t))).join(", ")}],`);
}
if (!golden) console.log(wrong ? `${wrong} differences` : "everything is the same (the glass's pictures: glass.test.ts)");
process.exitCode = wrong ? 1 : 0;
