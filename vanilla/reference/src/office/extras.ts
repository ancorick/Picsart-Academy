// @ts-nocheck
// The rooms' own furniture, drawn in code (models/): made once per floor and kept.
import { makeSofa } from "./models/sofa";
import { makeBooths, coatRack } from "./models/booths";
import { makeStairs } from "./models/stairs";
import * as Reception from "./models/reception";
import { makePod, makeBin, makeScreen } from "./models/pod";
import { makeTechSupport } from "./models/techsupport";
import { makeLecture } from "./models/lecture";
import { makeStudio } from "./models/studio";
import { makeLibrary } from "./models/library";
import { makeHopper } from "./models/hopper";
import { makeKnuth } from "./models/knuth";
import { makeShockley } from "./models/shockley";
import { makeTuring } from "./models/turing";
import { makeProxima } from "./models/proxima";
import { makeDarthVader } from "./models/darthvader";
import { makeKitchen } from "./models/kitchen";
import { makeShannon } from "./models/shannon";
import { makeBay } from "./models/bay";
import { makeSirius } from "./models/sirius";
import { pane } from "./models/glass";
import { makeEntrance } from "./models/entrance";
import { makeCeoDesk } from "./models/ceo";
import { makeWindows, WINDOWS2 } from "./models/windows";
import { makeWorkspace2 } from "./models/workspace2";
import { makeWorkspace2East } from "./models/workspace2e";
import { makeWorkspace2West } from "./models/workspace2w";
import { makeHack } from "./models/hack";
import { COLUMN2, FLIGHT, LANDING, M, UNDER, fitX } from "./storeys";

// the flight as the first floor's own (stairs.js makeStairs): the stringer against the wall, the glass and the handrail on
// its open side, the sloped underside, the column at its top, the marble counter with the old computers under its high
// end; on the second floor (z a storey down) only its top part, the rest drawn with the first floor's part
export const flightOf = (x0, x1, top) => {
  const s = makeStairs(
    {
      wall: x0 * M,
      top: top * M,
      run: FLIGHT.run,
      width: x1 - x0,
      rise: FLIGHT.rise,
      steps: FLIGHT.steps,
      fit: FLIGHT.run / 5.3,
      section: FLIGHT.rise + 1.2,
    },
    M,
  );
  // (the counter is under the flight: rel)
  const key = {};
  s.pieces.forEach((p, k) => {
    if (k < s.flight) p.flight = key;
    else if (!p.column) p.under = key;
  });
  return s;
};

// The furniture drawn in code (the hall sofa, the booths, the pod, the staircase, Аудитория 7, the vase) is made once
// per floor: the admin panel rebuilds the floor at every step of a drag, and these do not change with it.
const extrasMade = new Map();
function stairsDown() {
  const l = LANDING,
    T = v => v * M,
    down = T(FLIGHT.rise),
    rail = {
      t: 0.02,
      z1: 1.03,
      tint: "#b9bcc2",
      alpha: 0.3,
      bands: [{ z0: 0.05, z1: 0.98, c: [185, 188, 194], a: 0.55, grain: true }],
      bottom: 0.05,
      topRail: 0.05,
      topFrom: 0.5,
      topW: 0.015,
    };
  // (the second floor draws only what of the flight stands over its floor, the glass and the handrail at the top: the
  // rest is drawn with the first floor's part, in among what is down there; drawn again up here it lay over that)
  const f = flightOf(FLIGHT.x0, FLIGHT.x1, FLIGHT.top),
    s = { pieces: [], blockers: f.blockers };
  const above = pts => {
    // the polygon cut to z >= 0 (a storey down: the second floor's floor)
    const out = [];
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k],
        q = pts[(k + 1) % pts.length];
      if (p[2] >= 0) out.push(p);
      if (p[2] >= 0 !== q[2] >= 0) {
        const t = p[2] / (p[2] - q[2]);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0]);
      }
    }
    return out;
  };
  for (const p of f.pieces.slice(0, f.flight)) {
    const faces = [];
    for (const fc of p.faces) {
      const pts = above(fc.pts.map(([x, y, z]) => [x, y, z - down]));
      if (pts.length >= 3) faces.push({ ...fc, pts });
    }
    if (!faces.length) continue;
    s.pieces.push({ ...p, faces, fp: [p.fp[0], p.fp[1], p.fp[2], p.fp[3], 0, Math.max(0.01, p.fp[5] - down)] });
  }
  // (the landing's west side south of Sirius only where the landing reaches past it)
  if (l.y1 > l.y0 + 0.05) {
    s.pieces.push(pane(M, { ax: 0, c: l.x1 - 0.01, lo: l.y0, hi: l.y1, ...rail })); // the landing's east side
    s.blockers.push({ ci: T(l.x1 - 0.03), cj: T((l.y0 + l.y1) / 2), L: T(0.06), D: T(l.y1 - l.y0) });
  }
  if (l.y1 > l.sirius + 0.05) {
    s.pieces.push(pane(M, { ax: 0, c: l.x0 + 0.01, lo: l.sirius, hi: l.y1, ...rail })); // its west side, south of Sirius
    s.blockers.push({ ci: T(l.x0 + 0.03), cj: T((l.sirius + l.y1) / 2), L: T(0.06), D: T(l.y1 - l.sirius) });
  }
  return s;
}
export function flightUp() {
  const f = FLIGHT;
  // (in the first floor's plan: UNDER back, and the spread there (STRETCH) undone, so that drawn it comes to its place)
  const back = x => fitX(x - UNDER[0], 1, 0);
  const s = flightOf(back(f.x0), back(f.x1), f.top - UNDER[1]);
  for (const p of s.pieces) p.lowerOnly = true;
  return s.pieces;
}
export function extrasOf(n, L) {
  if (n === 2) {
    let x = extrasMade.get(n);
    if (!x) {
      const c = COLUMN2;
      x = {
        KNUTH: makeKnuth(M),
        SHOCK: makeShockley(M),
        TURING: makeTuring(M),
        PROX: makeProxima(M),
        DV: makeDarthVader(M),
        SHANNON: makeShannon(M),
        BAY: makeBay(M),
        SIRIUS: makeSirius(M),
        WS2: makeWorkspace2(M),
        WS2E: makeWorkspace2East(M),
        WS2W: makeWorkspace2West(M),
        WINDOWS: makeWindows(M, WINDOWS2),
        STAIRS2: stairsDown(),
        SCREEN: makeScreen({ x0: c.x1 - 1.1, x1: c.x1, y0: c.y0 - 0.38, y1: c.y0, board: "n" }, M),
        RACK: coatRack(
          { base: c.x0 - 0.02, dir: -1, y0: c.y0, y1: c.y1, color: "#b8662f", bags: null, t: 0.03 },
          M,
        ),
      };
      extrasMade.set(n, x);
    }
    return x;
  }
  if (n !== 1) return {};
  let x = extrasMade.get(n);
  if (!x) {
    const POD = makePod({}, M);
    x = {
      BOOTHS: makeBooths({}, M),
      REC: L.byId.reception ? Reception.reception(L.byId.reception) : null,
      ENTRANCE: makeEntrance(M),
      CEO: makeCeoDesk(M),
      WINDOWS: makeWindows(M),
      POD,
      BIN: makeBin(POD.bin, M),
      STAIRS: makeStairs({}, M),
      TECH: makeTechSupport(M),
      LEC: makeLecture(M),
      STUDIO: makeStudio(M),
      LIB: makeLibrary(M),
      HOP: makeHopper(M),
      KIT: makeKitchen(M),
      HACK: makeHack(M),
      SOFA: makeSofa(31.6, 25.0, M, 0.35),
    };
    extrasMade.set(n, x);
  }
  return x;
}

