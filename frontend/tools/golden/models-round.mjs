// The felt pod, the stairs, the hall's sofa and the reception: the new models against the old vanilla/frontend/v2 files, in node.
//   node tools/golden/models-round.mjs            what differs, face by face; exit code 1 when anything does
//   node tools/golden/models-round.mjs --golden   the OLD ones' counts and hashes, for round.test.ts
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import { OLD_V2 as OLD } from "../lib/oldSite.mjs";

const NEW = new URL("../../src/", import.meta.url).href;
registerHooks({ resolve: (what, context, next) => next(context.parentURL?.endsWith(".ts") && what.startsWith(".") && !what.endsWith(".ts") ? `${what}.ts` : what, context) });
globalThis.Path2D = class { moveTo() {} lineTo() {} closePath() {} quadraticCurveTo() {} bezierCurveTo() {} arc() {} };
const load = (base, names, ext) => Promise.all(names.map(n => import(`${base}${n}.${ext}`)));
const [pod, stairs, sofa, reception] = await load(OLD, ["pod", "stairs", "sofa", "reception"], "js");
const N = Object.assign({}, ...(await load(`${NEW}office/models/`, ["pod", "stairs", "sofa", "reception", "kit"], "ts")));
const { M, STOREY = 3.84 } = { ...(await import(`${NEW}config/types.ts`)), ...(await import(`${NEW}office/storeys.ts`)) };
const golden = process.argv.includes("--golden");
let wrong = 0;
const bad = what => ++wrong < 30 && console.log("DIFFERS", what);
const near = (a, b, by = 1e-6) => a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) < by);

// ---------------------------------------------------------------- faces, written down the same way as in the test
const num = v => (Math.round(v * 1e4) / 1e4 + 0).toFixed(4), tidy = n => n.map(v => (Math.round((v / Math.hypot(...n)) * 1e4) / 1e4 + 0).toFixed(3)).join();
/** A face as a line of text: its corners in any order, its normal, its colour. */
const line = ({ pts, n, c }, colour) => `${[...new Set(pts.map(p => p.map(num).join(" ")))].sort().join("|")}#${tidy(n)}#${colour ? c.map(Math.round).join() : ""}`;
const digest = lines => createHash("sha1").update([...lines].sort().join("\n")).digest("hex").slice(0, 16);
const newFaces = m => m.things.flatMap(t => t.prims).flatMap(p => (p.k === "box" ? stairs.boxFaces(...p.b, "x").map(f => ({ pts: f.pts, n: f.n, c: p.c })) : p.k === "face" ? [p] : []));
// (stairs.js's MATS: the stairs' faces name their colour)
const MAT = { tread: [217, 211, 202], riser: [196, 189, 180], waist: [176, 170, 164], stringer: [62, 60, 62], rail: [30, 30, 33], cap: [242, 241, 237], work: [233, 231, 226], crt: [231, 225, 210], screen: [28, 33, 38], caseDark: [26, 27, 30], steel: [56, 56, 60], marble: [214, 214, 210], glass: [205, 232, 240] };
const oldFaces = pieces => pieces.flatMap(p => p.faces.map(f => ({ pts: f.pts, n: f.n, c: f.rgb ?? MAT[f.mat], mat: f.mat })));
/** meant: faces only the new one has, on purpose. */
function same(name, a, b, colour = true, meant = []) {
  const p = a.map(f => line(f, colour)), q = b.map(f => line(f, colour)), left = new Map();
  if (golden) return console.log(`  ["${name}", ${p.length}, "${digest(p)}"],`);
  for (const l of [...p, ...meant.map(f => line(f, colour))]) left.set(l, (left.get(l) ?? 0) + 1);
  const extra = q.filter(l => (left.get(l) ? (left.set(l, left.get(l) - 1), false) : true)), missing = [...left].filter(([, n]) => n > 0).map(([l]) => l);
  if (extra.length || missing.length) bad(`${name}: ${missing.length} missing, ${extra.length} extra\n  - ${missing[0]}\n  + ${extra[0]}`);
  else console.log("same    ", name, p.length, meant.length ? `(and ${meant.length} meant to be added)` : "");
}
const blocks = (name, old, mine) => old.length === mine.length && old.every((b, k) => near([b.ci - b.L / 2, b.cj - b.D / 2, b.ci + b.L / 2, b.cj + b.D / 2], mine[k])) || bad(`${name}: what keeps people out`);

// ---------------------------------------------------------------- the pod: felt has no colour of its own to compare (its grooves shade it)
const P = pod.makePod({}, M), bin = pod.makeBin(P.bin, M), screen = pod.makeScreen({ x0: 17.9, x1: 19, y0: 7.72, y1: 8.1, board: "n" }, M);
// (the bin's top once more, a hair over it: lit as a face, as the old one was; a box's own top is darker now)
const [x0, y0, x1, y1] = [P.bin].map(b => ({ ci: 33.2, cj: 14.55, L: 0.75, D: 0.45, ...b })).flatMap(({ ci, cj, L, D }) => [ci - (L * M) / 2, cj - (D * M) / 2, ci + (L * M) / 2, cj + (D * M) / 2]), z = 0.801 * M;
const LID = { pts: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], n: [0, 0, 1] };
for (const [name, pieces, blockers, build] of [["the pod", P.pieces, P.blockers, N.pod], ["the bin", [bin.piece], bin.blockers, N.podBin], ["the felt screen", [screen.piece], screen.blockers, N.feltScreen]]) {
  const m = N.makeRoom(build);
  same(name, oldFaces(pieces), newFaces(m), false, build === N.podBin ? [LID] : []);
  blocks(name, blockers, m.blocks);
}
if (!near(P.column, N.POD_COLUMN.rect.map(v => v * M))) bad("the pod's column");

// ---------------------------------------------------------------- the stairs (pictures.js:388-448: three flights)
const FL = { x0: 16.85, x1: 17.86, top: 12.25 + (18.09 - 19.6), run: (14 * 5.3) / 18, rise: 2.4, steps: 14 };
const flight = (x0, x1, top) => stairs.makeStairs({ wall: x0 * M, top: top * M, run: FL.run, width: x1 - x0, rise: FL.rise, steps: FL.steps, fit: FL.run / 5.3, section: FL.rise + 1.2 }, M);
/** What of a face is on one side of a height (sign -1: under it). */
function cut(pts, z, sign) {
  const out = [];
  pts.forEach((p, k) => {
    const q = pts[(k + 1) % pts.length], a = sign * (p[2] - z), b = sign * (q[2] - z);
    if (a >= -1e-9) out.push(p);
    if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) out.push([...[0, 1].map(i => p[i] + ((q[i] - p[i]) * a) / (a - b)), z]);
  });
  return out;
}
const area = p => {
  const s = [0, 0, 0];
  for (let k = 1; k + 1 < p.length; k++) {
    const u = p[k].map((v, i) => v - p[0][i]), v = p[k + 1].map((q, i) => q - p[0][i]);
    s[0] += u[1] * v[2] - u[2] * v[1];
    s[1] += u[2] * v[0] - u[0] * v[2];
    s[2] += u[0] * v[1] - u[1] * v[0];
  }
  return Math.hypot(...s);
};
const seen = faces => faces.filter(f => f.pts.length > 2 && area(f.pts) > 1e-9);
const own = flight(16.475, 17.575, 12.25), ownNew = N.makeRoom(m => (N.flight(m), N.counter(m)));
same("floor 1's own flight", oldFaces(own.pieces), newFaces(ownNew));
blocks("floor 1's own flight", own.blockers, ownNew.blocks);
// (the steel column stands .005 m under floor 2 now, not in one plane with it: left out here)
const low = flight(16.475, 16.475 + (1.01 * (24.99 - 16.475)) / (24.9 + 0.65 - 17.5), 12.25), notSteel = f => f.c[0] !== 56;
same("the flight up to floor 2", seen(oldFaces(low.pieces).filter(f => !f.pts.every(p => p[2] >= STOREY - 0.0016)).map(f => ({ ...f, pts: cut(f.pts, STOREY, -1) }))).filter(notSteel), newFaces(N.makeRoom(N.flightUp)).filter(notSteel));
const top = flight(FL.x0, FL.x1, FL.top), topNew = N.makeRoom(N.flightTop);
same("its top on floor 2", seen(oldFaces(top.pieces.slice(0, top.flight)).map(f => ({ ...f, pts: cut(f.pts.map(([x, y, z]) => [x, y, z - STOREY]), 0, 1) }))), newFaces(topNew));
blocks("its top on floor 2", top.blockers, topNew.blocks);

// ---------------------------------------------------------------- the sofa: cell by cell, the nearest of the same colour
const S = sofa.makeSofa(31.6, 25, M, 0.35), view = { px: (x, y, z) => [x, y - z], depth: (x, y) => x + y, VC: 1, VS: 0, PX: 30, ZPX: 24, ctx: { createLinearGradient: () => ({ addColorStop() {} }) }, exact: false };
for (const p of S.pieces) sofa.sofaShape(p, view);
const STUFF = { plinth: [70, 44, 14], lip: [28, 30, 33], soil: [46, 36, 30], seam: [120, 72, 14] }, VELVET = [221, 145, 38];
const middle = pts => [0, 1, 2].map(i => pts.reduce((s, p) => s + p[i], 0) / 4);
const oldCells = S.pieces.flatMap(p => p.geo.quads.map(q => ({ at: middle(q.ids.map(i => [0, 1, 2].map(k => p.geo.P[3 * i + k]))), c: (STUFF[q.mat] ?? VELVET).join(), puff: ["lip", "soil", "plinth"].includes(q.mat) ? 1 : q.puff })));
const H = N.makeRoom(N.hallSofa), newCells = [];
for (const { cols, rows, pos, cells } of H.things.flatMap(t => t.prims)) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
  const o = 4 * (y * cols + x), at = (a, b) => pos.subarray(3 * (b * (cols + 1) + a), 3 * (b * (cols + 1) + a) + 3);
  if (cells[o + 3]) newCells.push({ at: middle([at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]), c: cells.subarray(o, o + 3).join(), puff: cells[o + 3] / 255 });
}
/** By colour: how many cells, where they are and how dark on the average. */
const summary = list => Object.entries(Object.groupBy(list, q => q.c)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([c, l]) => [c, l.length, ...[0, 1, 2].map(i => +(l.reduce((s, q) => s + q.at[i], 0) / l.length).toFixed(3)), +(l.reduce((s, q) => s + q.puff, 0) / l.length).toFixed(2)]);
// (moss is a ball in the old one: its middle is half way up the new leaf)
const leaves = S.pieces.flatMap(p => p.geo.plants.flatMap(pl => pl.leaves.map(l => ({ kind: pl.kind, tip: l.tip }))));
const tips = list => digest(list.map(p => Array.from(p, v => String(Number(v.toFixed(4)) || 0)).join(" ")));
const tipOf = (l, k) => (leaves[k]?.kind === "moss" ? l.tip.map((v, i) => (v + l.base[i]) / 2) : l.tip);
if (golden) {
  console.log("  cells", JSON.stringify(summary(oldCells)));
  const spiky = leaves.map((l, k) => [l, k]).filter(([l]) => l.kind !== "moss");
  console.log("  leaves", leaves.length, spiky.length, `"${tips(spiky.map(([l]) => l.tip))}"`);
} else {
  const grid = new Map(), cell = p => p.map(v => Math.round(v * 20)), before = wrong;
  for (const q of newCells) for (let k = 0; k < 27; k++) {
    const key = cell(q.at).map((v, i) => v + [k % 3, Math.floor(k / 3) % 3, Math.floor(k / 9)][i] - 1).join();
    grid.set(key, [...(grid.get(key) ?? []), q]);
  }
  if (oldCells.length !== newCells.length) bad(`the sofa: ${oldCells.length} old cells, ${newCells.length} new`);
  for (const q of oldCells) if (!(grid.get(cell(q.at).join()) ?? []).some(w => w.c === q.c && near(w.at, q.at, 1e-5) && Math.abs(w.puff - q.puff) < 0.003)) bad(`the sofa's cell at ${q.at.map(num)} of ${q.c}`);
  if (leaves.length !== H.leaves.length) bad(`the sofa: ${leaves.length} old leaves, ${H.leaves.length} new`);
  leaves.forEach((l, k) => near(tipOf(H.leaves[k], k), l.tip) || bad(`the sofa's leaf ${k}`));
  blocks("the sofa", S.blockers, H.blocks);
  const seat = S.seat(0.55, -1, 1.3);
  if (!near([seat.i, seat.j, ...seat.face], [N.SOFA_RESIDENT.i, N.SOFA_RESIDENT.j, ...N.SOFA_RESIDENT.face])) bad("the sofa's resident");
  if (wrong === before) console.log("same     the sofa", oldCells.length, "cells,", leaves.length, "leaves");
}

// ---------------------------------------------------------------- the reception
const R = reception.reception(N.STUDY_PLACE), Q = N.makeRoom(N.reception), sizes = [R.cladding, R.endCladding, R.platform, R.strip, R.sign];
if (golden) console.log("  reception", JSON.stringify(sizes, (_, v) => (typeof v === "number" ? +v.toFixed(4) : v)));
else {
  const boxes = Q.things.map(t => t.box.slice(0, 4));
  for (const [name, r] of [["cladding", R.cladding], ["end", R.endCladding]]) if (!boxes.some(b => near(b, r.slice(0, 4)))) bad(`the reception's ${name}`);
  console.log("reception:", Q.things.length, "things,", Q.signs.length, "sign");
  console.log(wrong ? `${wrong} differences` : "everything is the same");
}
process.exitCode = wrong ? 1 : 0;
