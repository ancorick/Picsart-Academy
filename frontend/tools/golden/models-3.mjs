// The models of turing, shockley, proxima, sirius, studio, techsupport and the Work Space (workspace2, 2w, 2e, workrow):
// the new ones against the old vanilla/frontend/v2 files, both run in node. How: models-2.mjs.
//   node tools/golden/models-3.mjs            what differs, box by box; exit code 1 when anything does
//   node tools/golden/models-3.mjs --golden   the counts and hashes of the OLD models, for models-2.test.ts (it has all of them)
import { M, T, bad, now, old, run } from "./models-2.mjs";

const O = {}, N = {};
for (const n of ["turing", "shockley", "proxima", "sirius", "studio", "techsupport", "workspace2", "workspace2w", "workspace2e"]) [O[n], N[n]] = [await old(n), await now(n)];
const { TURING } = N.turing, { SHOCKLEY } = N.shockley, { PROXIMA } = N.proxima, { SIRIUS } = N.sirius, { STUDIO } = N.studio, { TECHSUPPORT } = N.techsupport;
const { WORKSPACE2 } = N.workspace2, { WORKSPACE2W } = N.workspace2w, { WORKSPACE2E } = N.workspace2e;
const A = {
  turing: O.turing.makeTuring(M), shockley: O.shockley.makeShockley(M), proxima: O.proxima.makeProxima(M), sirius: O.sirius.makeSirius(M), studio: O.studio.makeStudio(M),
  tech: O.techsupport.makeTechSupport(M), ws2: O.workspace2.makeWorkspace2(M), ws2w: O.workspace2w.makeWorkspace2West(M), ws2e: O.workspace2e.makeWorkspace2East(M),
};
// it gives its things under other names than the rooms do
const { tech } = A, techs = { ...tech, solids: [...tech.pieces, ...tech.boxes], chairs: [tech.chair], places: [{ i: tech.chair.ci, j: tech.chair.cj - 0.04 * M, flip: false, back: true }] };
if (WORKSPACE2.pierColour !== A.ws2.pierColour) bad("WORKSPACE2.pierColour", WORKSPACE2.pierColour);
if (WORKSPACE2E.moved.length !== A.ws2e.moved.length || WORKSPACE2E.noChair.length !== A.ws2e.noChair.length) bad("WORKSPACE2E", "chairs");
// (a centimetre: the old picture was that much off the place its own sitter was counted from)
const LAPTOP = { why: "the laptop is where its sitter's place is counted from", old: "laptop n 1.6 14 1.184 1.6 14.616", now: "laptop n 1.6 14.016 1.184 1.6 14.616" };
run(
  {
    turing: [A.turing, N.turing.turing],
    shockley: [A.shockley, N.shockley.shockley, { seats: [SHOCKLEY.teacherSeat] }],
    proxima: [A.proxima, N.proxima.proxima],
    sirius: [A.sirius, N.sirius.sirius],
    studio: [A.studio, N.studio.studio, { meant: [LAPTOP] }],
    techsupport: [techs, N.techsupport.techsupport, { seats: [TECHSUPPORT.seat] }],
    workspace2: [A.ws2, N.workspace2.workspace2],
    workspace2w: [A.ws2w, N.workspace2w.workspace2w],
    workspace2e: [A.ws2e, N.workspace2e.workspace2e],
  },
  [
    ["TURING.area", TURING.area, A.turing.area],
    ["SHOCKLEY.area", SHOCKLEY.area, A.shockley.area],
    ["PROXIMA.area", PROXIMA.area, A.proxima.area],
    ["PROXIMA.glassLine", PROXIMA.glassLine, A.proxima.glassLine],
    ["SIRIUS.area", SIRIUS.area, A.sirius.area],
    ["SIRIUS.glassLine", SIRIUS.glassLine, A.sirius.glassLine],
    ["SIRIUS.wallFace", [SIRIUS.wallFace], [A.sirius.wallFace]],
    ["STUDIO.area", STUDIO.area, A.studio.area],
    ["TECHSUPPORT.area", TECHSUPPORT.area, tech.area],
    // (the Work Space's three gave metres)
    ["WORKSPACE2.shelves", WORKSPACE2.shelves, A.ws2.area.map(T)],
    ["WORKSPACE2.corner", WORKSPACE2.corner, A.ws2.corner.map(T)],
    ["WORKSPACE2.pier", WORKSPACE2.pier, A.ws2.pier.map(T)],
    ["WORKSPACE2.cooler", WORKSPACE2.cooler, A.ws2.cooler.map(T)],
    ["WORKSPACE2.table", [...WORKSPACE2.table.at, WORKSPACE2.table.from], [...A.ws2.table.at, A.ws2.table.from].map(T)],
    ["WORKSPACE2W.area", WORKSPACE2W.area, A.ws2w.area.map(T)],
    ["WORKSPACE2E.area", WORKSPACE2E.area, A.ws2e.area.map(T)],
    ["WORKSPACE2E.noChair", WORKSPACE2E.noChair.flat(), A.ws2e.noChair.flat().map(T)],
    ["WORKSPACE2E.moved", WORKSPACE2E.moved.flatMap(m => [...m.at, m.dy]), A.ws2e.moved.flatMap(m => [...m.at, m.dy]).map(T)],
    ["WORKSPACE2E.shift", [...WORKSPACE2E.shift.from, WORKSPACE2E.shift.dx], [...A.ws2e.shift.from, A.ws2e.shift.dx].map(T)],
  ],
);
