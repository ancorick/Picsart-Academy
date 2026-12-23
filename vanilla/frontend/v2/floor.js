// A floor made: its plan (house-floor.js) with the walls, the glass, the furniture and the rooms' own things as solids
// to draw, the marks, the laptops, the people (crowd.js). app.js gives what it has of its own to make them with
// (createFloorBuilder) and draws what comes back.
import { PIECES } from "../house-pieces.js";
import { customObject, STUDENT_FRONT, STUDENT_BACK } from "../house-floor.js";
import * as Reception from "./reception.js";
import { createCrowd } from "./crowd.js";
import { makeAFrameChair, makeCantileverChair, makeChair, makeNestChair, makeShellChair } from "./chair.js";
import { makeCooler, makeBin as makeCupBin, makeCupHolder } from "./cooler.js";
import { makeFence } from "./fence.js";
import { pane } from "./glass.js";
import { ROOFS, LID } from "./roof.js";
import { WORKERS, WORKER_COLOR } from "./paint.js";
import { MASTER, POSES } from "./masterwalk.js";
import { dressAll } from "./wear.js";
import { CROWD, FEATURES } from "./features.js";

export function createFloorBuilder({
  M,
  WALL_H,
  WALL_T,
  FLOORS,
  CHAIR_GREY,
  SHOW_PEOPLE,
  SKIP_ON_WALL,
  COLUMN2,
  LANDING,
  EXITS,
  SEATED_BACKS,
  extrasOf,
  flightOf,
  flightUp,
  glassEnds,
  linkWalls,
  load,
  logEvent,
  padlock,
  savedItems,
  shapesOf,
  stairsOf,
  tablePieces,
  wallPieces,
}) {
  // custom: the admin panel's items, already made into objects (else the saved ones)
  function buildFloor(n, custom = null) {
    const f = FLOORS[n],
      L = f.layout();
    if (!custom) custom = savedItems(f).map(i => customObject(i, L));
    // (a bench: a low box on legs; the tables are the taller ones)
    const bench = o => o.piece === "box" && o.legs && (o.H || 20) < 18,
      sits = o => o.piece === "chair" || bench(o);
    // (where the plan has them, and those the admin panel has moved from there: their seats, below)
    const stood = f
        .defaults()
        .map(i => customObject(i, L))
        .filter(sits),
      moved = new Set(
        custom
          .filter(o => sits(o) && stood.some(q => q.id === o.id && Math.hypot(q.ci - o.ci, q.cj - o.cj) > 0.05))
          .map(o => o.id),
      );
    const X = extrasOf(n, L);
    if (n === 2)
      for (const o of custom) {
        const c = COLUMN2;
        if (
          o.piece === "box" &&
          o.wallLike &&
          Math.abs(o.ci - ((c.x0 + c.x1) / 2) * M) < 0.2 &&
          Math.abs(o.cj - 8.7 * M) < 0.3 &&
          Math.abs(o.D - 1.2 * M) < 0.05
        ) {
          o.cj = ((c.y0 + c.y1) / 2) * M;
          o.D = (c.y1 - c.y0) * M;
        }
      }
    L.objects = L.objects.concat(custom);
    // every chair black-grey (v1's grey chairs: the plan's own chairs, the Reception's and any painted in the admin
    // panel came in the picture's cream)
    for (const o of L.objects) if (o.piece === "chair") o.filter = CHAIR_GREY;
    // floor 1: the hall's serpentine sofa (sofa.js) stands where the two yellow sofas and the beige armchair were
    // (at 31.6, 25.0: 1 m west of where it stood against the Reception's benches, so the hall west of it stays free to walk)
    if (n === 1)
      L.objects = L.objects.filter(
        o =>
          !((o.piece === "sofa" || o.piece === "armchair") && o.ci > 31 && o.ci < 34.6 && o.cj > 19.5 && o.cj < 29.5),
      );
    // floor 1: the upholstered booths and the coat rack (booths.js) stand where the green alcoves (low walls, armchairs)
    // and the coffee table were, along the Lecture hall's north wall
    const BOOTHS = X.BOOTHS || null;
    // floor 1: a glass partition running into the low wooden partition along the Work Space (fence.js) stops at its
    // face (under the walnut top's overhang): its end stood inside the partition, the two had no order, and the glass came
    // out over the partition's hall side
    if (n === 1) {
      const fences = L.objects.filter(o => o.piece === "box" && o.top === "#e08a3c" && !o.legs && o.L > o.D * 4);
      for (const g of L.objects.filter(o => o.alpha && o.D > o.L))
        for (const f of fences) {
          const fy0 = f.cj - f.D / 2 - 0.03 * M,
            fy1 = f.cj + f.D / 2 + 0.03 * M,
            gy0 = g.cj - g.D / 2,
            gy1 = g.cj + g.D / 2;
          if (g.ci < f.ci - f.L / 2 || g.ci > f.ci + f.L / 2) continue;
          if (gy1 > fy0 && gy1 <= fy1 + 0.01 && gy0 < fy0) {
            g.D = fy0 - gy0;
            g.cj = gy0 + g.D / 2;
          } else if (gy0 < fy1 && gy0 >= fy0 - 0.01 && gy1 > fy1) {
            g.D = gy1 - fy1;
            g.cj = fy1 + g.D / 2;
          }
        }
    }
    // floor 2: the Work Space's water cooler behind the wall column, the long table along the north wall a little
    // shorter for it (its laptops keep their places) (workspace2.js)
    if (X.WS2) {
      const S2 = X.WS2,
        tb = S2.table;
      for (const o of L.objects) {
        // (the plan's cooler picture goes: the cooler is drawn in code behind the column, workspace2.js)
        if (/cooler/.test(o.piece || "") && o.ci < 6.4 * M && o.cj < 0.8 * M) o.gone = true;
        if (
          o.piece === "box" &&
          o.legs &&
          Math.abs(o.ci - tb.at[0] * M) < 0.05 * M &&
          Math.abs(o.cj - tb.at[1] * M) < 0.05 * M
        ) {
          const x1 = o.ci + o.L / 2,
            x0 = tb.from * M;
          o.ci = (x0 + x1) / 2;
          o.L = x1 - x0;
        }
      }
      L.objects = L.objects.filter(o => !o.gone);
    }
    // floor 1: Аудитория 7 dressed as in its photos (reception.js)
    const REC = X.REC || null;
    if (REC) {
      Reception.restyle(L.objects);
      // (the benches and tables placed against the east wall reach into it: they stand at the cladding's face instead,
      // so no part of them is behind the cladding while the rest is in front)
      const face = REC.cladding[0] - 0.01;
      for (const o of L.objects)
        if (o.room === "reception" && !o.wallLike && !o.alpha && !o.noDraw && o.ci + o.L / 2 > face && o.ci < face)
          o.ci = face - o.L / 2;
      // (and against the south wall's cladding at the room's end)
      const end = REC.endCladding[1] - 0.01;
      for (const o of L.objects)
        if (o.room === "reception" && !o.wallLike && !o.alpha && !o.noDraw && o.cj + o.D / 2 > end && o.cj < end)
          o.cj = end - o.D / 2;
    }
    // floor 1: the felt pod with white boards and the recycling bin (pod.js), where a grey cabinet and two boards stood
    // by the water cooler
    // (the pod wraps the column there; the bin stands against the column's open east side)
    const POD = X.POD || null,
      BIN = X.BIN || null;
    if (POD)
      L.objects = L.objects.filter(
        o =>
          !(
            (o.piece === "whiteboard" || (o.piece === "box" && o.wallLike)) &&
            o.ci > 29 &&
            o.ci < 33.4 &&
            o.cj > 13 &&
            o.cj < 16.6
          ),
      );
    // floor 1: the staircase with the reception counter under it (stairs.js) along the Lecture hall's east wall, where
    // the stairwell was marked by a table in low walls
    const STAIRS = X.STAIRS || null;
    if (X.TECH) {
      const [a, b, c, d] = X.TECH.area;
      L.objects = L.objects.filter(
        o => !(!o.wallLike && !o.alpha && !o.noDraw && o.ci > a && o.ci < c && o.cj > b && o.cj < d),
      );
    }
    if (STAIRS)
      L.objects = L.objects.filter(
        o => !(o.piece === "box" && (o.wallLike || o.legs) && o.ci > 26.5 && o.ci < 29.8 && o.cj > 19 && o.cj < 23.2),
      );
    if (BOOTHS) {
      const [a, b, c, d] = BOOTHS.area;
      L.objects = L.objects.filter(
        o =>
          !(
            (o.piece === "armchair" || o.piece === "coffee-table" || (o.piece === "box" && o.wallLike)) &&
            o.ci > a &&
            o.ci < c + 1 &&
            o.cj > b &&
            o.cj < d
          ),
      );
    }
    // floor 1: Аудитория Ada Lovelace as in its photos (lecture.js): its own rows on a raked floor, the board, the walls'
    // linings; the room's people sit on its chairs (spread over the rows) and its teacher stands at the board
    const LEC = X.LEC || null;
    if (LEC) {
      const [a, b, c, d] = LEC.area;
      L.objects = L.objects.filter(
        o => !(!o.wallLike && !o.alpha && !o.noDraw && o.ci > a && o.ci < c && o.cj > b && o.cj < d),
      );
      for (const ch of LEC.chairs)
        L.objects.push({ piece: "chair", room: "lecture", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of LEC.blockers) L.objects.push({ piece: "lecture", room: "lecture", ...bl, noDraw: true });
      const order = LEC.desks.map((p, k) => k).sort((p, q) => ((p * 7919) % 101) - ((q * 7919) % 101)),
        used = new Set();
      let k = 0;
      for (const s of L.seats) {
        if (s.room !== "lecture") continue;
        if (s.teacher) {
          Object.assign(s, { i: LEC.front.i, j: LEC.front.j, standing: true, flip: false, back: false });
          continue;
        }
        const p = LEC.desks[order[k++ % order.length]];
        used.add(p);
        Object.assign(s, { i: p.i, j: p.j, standing: false, flip: true, back: false });
      }
      L.spots = L.spots
        .filter(sp => sp.room !== "lecture")
        .concat(
          LEC.desks.filter(p => !used.has(p)).map(p => ({ kind: "desk", room: "lecture", ...p })),
          [{ kind: "desk", room: "lecture", ...LEC.teacherSeat }],
          LEC.stands.map(p => ({ room: "lecture", ...p })),
        );
    }
    // floor 1: Аудитория Vardan Grigoryan as in its photos (studio.js): the graffiti wall, the foam and the padded
    // walls, the two desks, the gaming chair; its people sit at the desk (the gaming chair, the mesh chair) or stand
    const STU = X.STUDIO || null;
    if (STU) {
      const [a, b, c, d] = STU.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of STU.chairs)
        L.objects.push({ piece: "chair", room: "studio", seat: true, filter: CHAIR_GREY, ...ch });
      L.objects.push({ piece: "chair", room: "studio", seat: true, code: true, ...STU.gamingChair });
      for (const bl of STU.blockers) L.objects.push({ piece: "studio", room: "studio", ...bl, noDraw: true });
      L.seats = L.seats.filter(p => !inside(p.i, p.j));
      L.spots = L.spots
        .filter(sp => !inside(sp.i, sp.j))
        .concat(
          STU.desks.map(p => ({ kind: "desk", room: "studio", ...p })),
          STU.stands.map(p => ({ room: "studio", ...p })),
        );
    }
    // floor 1: Аудитория David Blackwell as in its photos (library.js): the brick walls, the whiteboard, the window's
    // blinds, the training tables and their chairs where the plan's stood (its seats stay), the teacher's table
    const LIB = X.LIB || null;
    if (LIB) {
      const [a, b, c, d] = LIB.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of LIB.chairs)
        L.objects.push({ piece: "chair", room: "library", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of LIB.blockers) L.objects.push({ piece: "library", room: "library", ...bl, noDraw: true });
      L.spots.push({ kind: "desk", room: "library", ...LIB.teacherSeat });
    }
    // floor 1: Аудитория Grace Hopper as in its photos (hopper.js): the glass front and the TV on its stand, the cream
    // wall with the whiteboard, the concrete wall with the yellow column, the whiteboard wall, the cherry tables on black
    // frames and their chairs where the plan's stood (its seats stay)
    const HOP = X.HOP || null;
    if (HOP) {
      const [a, b, c, d] = HOP.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      // (the glass partition that stood in the hall along the outside of its south wall is gone, from saved furniture too)
      L.objects = L.objects.filter(
        o =>
          !(
            o.piece === "box" &&
            o.alpha &&
            !o.passable &&
            o.ci > a &&
            o.ci < c &&
            o.cj > d &&
            o.cj < d + 0.6 * M &&
            o.L > 2 * M
          ),
      );
      for (const ch of HOP.chairs)
        L.objects.push({ piece: "chair", room: "meeting", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of HOP.blockers) L.objects.push({ piece: "hopper", room: "meeting", ...bl, noDraw: true });
    }
    // floor 2: Аудитория Donald Knuth as in its photos (knuth.js): the portrait painted on the west wall, the blinds,
    // the column and the recess by it, the whiteboard wall, the glass with its frosted bands, the training tables and
    // the nesting chairs where the plan's stood (its seats stay)
    const KN = X.KNUTH || null;
    if (KN) {
      const [a, b, c, d] = KN.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of KN.chairs) L.objects.push({ piece: "chair", room: "c3", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of KN.blockers) L.objects.push({ piece: "knuth", room: "c3", ...bl, noDraw: true });
      // the plan's glass on the south line is drawn by knuth.js (the items still keep people out, the door lets them in)
      const [g0, g1, gy] = KN.glassLine;
      for (const o of L.objects)
        if (o.piece === "box" && o.alpha && Math.abs(o.cj - gy) < 0.15 * M && o.ci > g0 && o.ci < g1) o.noDraw = true;
    }
    // floor 2: Аудитория Claude Shannon as in its photos (shannon.js), the open end of the hallway south of it with it:
    // his portrait painted on the east wall, the blinds, the column and the recess by it, the whiteboard of four panels,
    // the glass with "SHANNON" on it in line with the wall to Donald Knuth, the desks and the nesting chairs where the
    // plan's stood (its seats stay), the teacher's table moved to the south-east corner (the teacher's seat goes with it)
    const CS = X.SHANNON || null;
    if (CS) {
      const inside = (i, j) => CS.rects.some(([a, b, c, d]) => i > a && i < c && j > b && j < d),
        ym = CS.rects[1][1];
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of CS.chairs)
        L.objects.push({ piece: "chair", room: ch.cj < ym ? "c2" : "hall2-ee", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of CS.blockers)
        L.objects.push({ piece: "shannon", room: bl.cj < ym ? "c2" : "hall2-ee", ...bl, noDraw: true });
      // the plan's glass and door on the west line are drawn by shannon.js (they still keep people out, the door lets them in)
      const [gx, g0, g1] = CS.glassLine;
      for (const o of L.objects)
        if (o.piece === "box" && o.alpha && Math.abs(o.ci - gx) < 0.15 * M && o.cj > g0 && o.cj < g1) o.noDraw = true;
      for (const s of L.seats) if (s.teacher && inside(s.i, s.j)) Object.assign(s, CS.teacherSeat);
      for (const s of L.spots) if (s.teacher && inside(s.i, s.j)) Object.assign(s, CS.teacherSeat);
    }
    // floor 2: the east hallway's bay along the void as in its photos (bay.js): the pine tables and their A-frame chairs
    // (two a side, not the plan's three), the bookshelf by Shannon's door, the glass railing; the people sitting there
    // move to its places (those left over stand), the places left free to sit at
    // floor 2: the flight down (stairsDown): the plan's steps give way to it, the opening's floor is not drawn (the void)
    if (X.STAIRS2) {
      L.objects = L.objects.filter(o => !(o.room === "hall2-st" && o.piece === "box"));
      // the plan's opening: the landing down to the flight's top, open south of it
      const st = L.byId["hall2-st"];
      if (st) {
        st.j0 = LANDING.y0 * M;
        st.d = (LANDING.y1 - LANDING.y0) * M;
      }
      for (const bl of X.STAIRS2.blockers) L.objects.push({ piece: "stairs2", room: "hall2-st", ...bl, noDraw: true });
    }
    const BAY = X.BAY || null;
    if (BAY) {
      const [a, b, c, d] = BAY.area,
        inside = (i, j) => i > a && i < c && j > b && j < d,
        ys = 8.93 * M;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of BAY.chairs)
        L.objects.push({
          piece: "chair",
          room: ch.cj < ys ? "hall2-e" : "hall2-s",
          seat: true,
          filter: CHAIR_GREY,
          ...ch,
        });
      for (const bl of BAY.blockers)
        L.objects.push({ piece: "bay", room: bl.cj < ys ? "hall2-e" : "hall2-s", ...bl, noDraw: true });
      const free = BAY.places.slice();
      for (const s of L.seats) {
        if (!inside(s.i, s.j) || s.standing) continue;
        const p = free.shift();
        if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back });
        else Object.assign(s, { standing: true });
      }
      L.spots = L.spots
        .filter(sp => !inside(sp.i, sp.j))
        .concat(free.map(p => ({ room: p.j < ys ? "hall2-e" : "hall2-s", ...p })));
    }
    // floor 1: the Kitchen as in its photos (kitchen.js), laid out from its door: the booths along the west wall, the
    // walnut bar under the windows, the fridge and the counter along the east wall, the high white table; the room's
    // people move to its places, the coffee places line the counter
    const KI = X.KIT || null;
    if (KI) {
      const [a, b, c, d] = KI.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of KI.chairs)
        L.objects.push({ piece: "chair", room: "kitchen", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of KI.blockers) L.objects.push({ piece: "kitchen-v2", room: "kitchen", ...bl, noDraw: true });
      const free = KI.places.filter(p => p.kind === "desk");
      for (const s of L.seats) {
        if (!inside(s.i, s.j)) continue;
        const p = free.shift();
        if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
      }
      L.spots = L.spots
        .filter(sp => !inside(sp.i, sp.j))
        .concat(
          free.map(p => ({ room: "kitchen", ...p })),
          KI.places.filter(p => p.kind !== "desk").map(p => ({ room: "kitchen", ...p })),
        );
      const kr = L.byId.kitchen;
      if (kr) kr.wall = (kr.wall || []).filter(w => w.piece !== "window");
    }
    // floor 2: Аудитория Darth Vader as in its photos (darthvader.js): the white board on the west wall, the green east
    // wall, the TV, the long white table and its ten cantilever chairs where the plan's stood (its seats stay), the bean
    // bag, the frosted glass on the south; the column on its east wall green, rising and sinking with that wall
    const DVR = X.DV || null;
    if (DVR) {
      const [a, b, c, d] = DVR.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of DVR.chairs)
        L.objects.push({ piece: "chair", room: "m2", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of DVR.blockers) L.objects.push({ piece: "darthvader", room: "m2", ...bl, noDraw: true });
      const [cx0, cy0, cy1] = DVR.column;
      for (const o of L.objects)
        if (
          o.wallLike &&
          !o.noDraw &&
          Math.abs(o.ci - o.L / 2 - cx0) < 0.1 * M &&
          Math.abs(o.cj - (cy0 + cy1) / 2) < 0.2 * M
        )
          Object.assign(o, { tint: "#1e4e38", n: [1, 0] });
    }
    // floor 2: Meeting room Sirius as in its photos (sirius.js): the board wall on the west, glass round the rest (the
    // frosted south glass instead of the wall), the long white table and its six black chairs; Darth Vader's column stops
    // at the wall (it stood half a metre out into Sirius); the room's people move to its places (those left over stand)
    const SIR = X.SIRIUS || null;
    if (SIR) {
      const [a, b, c, d] = SIR.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      for (const o of L.objects)
        if (
          o.wallLike &&
          !o.noDraw &&
          o.ci - o.L / 2 < SIR.wallFace &&
          o.ci + o.L / 2 > a + 0.1 * M &&
          o.cj > b &&
          o.cj < d
        ) {
          const x0 = o.ci - o.L / 2;
          Object.assign(o, { ci: (x0 + SIR.wallFace) / 2, L: SIR.wallFace - x0 });
        }
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of SIR.chairs)
        L.objects.push({ piece: "chair", room: "m3", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of SIR.blockers) L.objects.push({ piece: "sirius", room: "m3", ...bl, noDraw: true });
      const free = SIR.places.slice();
      for (const s of L.seats) {
        if (!inside(s.i, s.j) || s.standing) continue;
        const p = free.shift();
        if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back });
        else Object.assign(s, { standing: true });
      }
      L.spots = L.spots.filter(sp => !inside(sp.i, sp.j)).concat(free.map(p => ({ room: "m3", ...p })));
    }
    // floor 2: Аудитория Proxima as in its photos (proxima.js): the green walls, the column in the middle, the window down
    // into Ada Lovelace, the table by the east wall and its two chairs, the bean bag in the corner; the room's people
    // move to its places (the bean bag is one of them)
    const PX = X.PROX || null;
    if (PX) {
      const [a, b, c, d] = PX.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of PX.chairs) L.objects.push({ piece: "chair", room: "m1", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of PX.blockers) L.objects.push({ piece: "proxima", room: "m1", ...bl, noDraw: true });
      const free = PX.desks.slice();
      for (const s of L.seats) {
        if (!inside(s.i, s.j)) continue;
        const p = free.shift();
        if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
        else Object.assign(s, { standing: true });
      }
      L.spots = L.spots.filter(sp => !inside(sp.i, sp.j)).concat(free.map(p => ({ kind: "desk", room: "m1", ...p })));
    }
    // floor 2: Аудитория Alan Turing as in its photos (turing.js): his portrait and his machine painted on the west wall,
    // the blinds, the smudged whiteboard wall, the training tables and the mesh chairs in their colours where the plan's
    // stood (its seats stay)
    const TU = X.TURING || null;
    if (TU) {
      const [a, b, c, d] = TU.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of TU.chairs) L.objects.push({ piece: "chair", room: "c4", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of TU.blockers) L.objects.push({ piece: "turing", room: "c4", ...bl, noDraw: true });
    }
    // floor 2: Аудитория William Shockley as in its photos (shockley.js): the painting of the three men on the north
    // wall, the tables across the room in two columns (the plan had them along it), the teacher's table at the front;
    // the room's people move to its places (nobody is left out or added), the places left over are free to sit at
    const SH = X.SHOCK || null;
    if (SH) {
      const [a, b, c, d] = SH.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of SH.chairs) L.objects.push({ piece: "chair", room: "c5", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of SH.blockers) L.objects.push({ piece: "shockley", room: "c5", ...bl, noDraw: true });
      const free = SH.desks.slice();
      let teacherTaken = false;
      for (const s of L.seats) {
        if (!inside(s.i, s.j)) continue;
        if (s.teacher && !teacherTaken) {
          Object.assign(s, { ...SH.teacherSeat, standing: false });
          teacherTaken = true;
          continue;
        }
        const p = free.splice(((free.length * 0.618 * (s.i + s.j)) % free.length) | 0, 1)[0];
        if (p) Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
      }
      L.spots = L.spots
        .filter(sp => !inside(sp.i, sp.j))
        .concat(
          free.map(p => ({ kind: "desk", room: "c5", ...p })),
          teacherTaken ? [] : [{ kind: "desk", room: "c5", ...SH.teacherSeat }],
        );
    }
    // floor 1: the "Hack the limits" corner of the passage north of Ada Lovelace (hack.js): the shelf by the Staff Only
    // door, the long desk along the wall with its chairs, the mural over it
    const HACK = X.HACK || null;
    if (HACK) {
      const [a, b, c, d] = HACK.area,
        inside = (i, j) => i > a && i < c && j > b && j < d;
      L.objects = L.objects.filter(o => !(!o.wallLike && !o.alpha && !o.noDraw && inside(o.ci, o.cj)));
      for (const ch of HACK.chairs)
        L.objects.push({ piece: "chair", room: "general-ln", seat: true, filter: CHAIR_GREY, ...ch });
      for (const bl of HACK.blockers) L.objects.push({ piece: "hack", room: "general-ln", ...bl, noDraw: true });
      L.spots = L.spots
        .filter(sp => !inside(sp.i, sp.j))
        .concat(HACK.desks.map(p => ({ kind: "desk", room: "general-ln", ...p })));
    }
    // floor 2: the Work Space's east part as in its photos (workspace2e.js): the two rows of work tables with their
    // monitors, the lounge by the windows, the bookshelves and cabinets along the east wall, in place of the plan's
    // tables, the head's desk and the bookshelves there. The plan's chairs stay, and the people on them; the east row
    // stands a little west of the plan's (its chairs and its people with it); whoever sat on a chair that is gone (the
    // head's, the one by the printer, one of the east row's west side: its first place has three monitors) takes a free
    // place at the rows
    // (workspace2w.js: the two west rows the same way - the plan's tables go, their chairs and the people on them stay)
    for (const WE of [X.WS2E, X.WS2W])
      if (WE) {
        const [a, b, c, d] = WE.area.map(v => v * M),
          inside = (i, j) => i > a && i < c && j > b && j < d;
        const goneChair = (i, j) => (WE.noChair || []).some(([x, y]) => Math.hypot(i - x * M, j - y * M) < 0.45 * M);
        L.objects = L.objects.filter(
          o =>
            !(
              inside(o.ci, o.cj) &&
              !o.wallLike &&
              !o.alpha &&
              !o.noDraw &&
              (o.piece !== "chair" || goneChair(o.ci, o.cj))
            ),
        );
        const [f0, f1, f2, f3] = (WE.shift ? WE.shift.from : [0, 0, 0, 0]).map(v => v * M),
          dx = WE.shift ? WE.shift.dx * M : 0,
          inRow = (i, j) => i > f0 && i < f2 && j > f1 && j < f3;
        const freeOnes = () => L.spots.filter(sp => sp.kind === "desk" && inside(sp.i, sp.j) && !goneChair(sp.i, sp.j));
        for (const s of L.seats) {
          if (!inside(s.i, s.j) || !goneChair(s.i, s.j)) continue;
          const free = freeOnes().sort((p, q) => Math.hypot(p.i - s.i, p.j - s.j) - Math.hypot(q.i - s.i, q.j - s.j)),
            p = free[0];
          if (!p) continue;
          Object.assign(s, { i: p.i, j: p.j, flip: p.flip, back: p.back, standing: false });
          L.spots.splice(L.spots.indexOf(p), 1);
        }
        L.spots = L.spots.filter(sp => !(inside(sp.i, sp.j) && goneChair(sp.i, sp.j)));
        // (a chair that moves along its row, whoever sits there with it)
        for (const mv of WE.moved || []) {
          const at = (i, j) => Math.hypot(i - mv.at[0] * M, j - mv.at[1] * M) < 0.45 * M;
          for (const o of L.objects) if (o.piece === "chair" && at(o.ci, o.cj)) o.cj += mv.dy * M;
          for (const p of [...L.seats, ...L.spots]) if (at(p.i, p.j)) p.j += mv.dy * M;
        }
        for (const o of L.objects) if (o.piece === "chair" && inRow(o.ci, o.cj)) o.ci += dx;
        for (const p of [...L.seats, ...L.spots]) if (inRow(p.i, p.j)) p.i += dx;
        for (const bl of WE.blockers) L.objects.push({ piece: "workspace2e", room: "staff", ...bl, noDraw: true });
        L.spots.push(...(WE.spots || []).map(p => ({ kind: "desk", room: "staff", ...p })));
      }
    // the Staff Only rooms: closed. Nothing inside (no furniture, no places to sit or stand), nobody walks in (the whole
    // room blocks the way), and they are drawn as a block as high as the walls with a padlock on it (its top a seamed
    // roof: roof.js; plain grey without FEATURES.roofs); their names stay
    const locked = L.rooms.filter(
      r => /staff only/i.test(r.caption || r.plan || "") || /staff only/i.test(r.name || ""),
    );
    if (locked.length) {
      const inLocked = (i, j) => locked.some(r => i > r.i0 && i < r.i0 + r.w && j > r.j0 && j < r.j0 + r.d);
      L.objects = L.objects.filter(o => o.wallLike || o.alpha || !inLocked(o.ci, o.cj));
      L.seats = L.seats.filter(p => !inLocked(p.i, p.j));
      L.spots = L.spots.filter(p => !inLocked(p.i, p.j));
      for (const r of locked)
        L.objects.push({
          piece: "locked",
          room: r.id,
          ci: r.i0 + r.w / 2,
          cj: r.j0 + r.d / 2,
          L: r.w,
          D: r.d,
          noDraw: true,
        });
    }
    // a laptop on the table in front of every chair that has none (the classrooms', the hall's, …), shown while someone
    // sits there (as at the work places); Ada Lovelace's rows carry their own (lecture.js)
    {
      const roomAt = (i, j) => {
        let b = null;
        for (const r of L.rooms)
          if (i >= r.i0 && i <= r.i0 + r.w && j >= r.j0 && j <= r.j0 + r.d && (!b || r.w * r.d < b.w * b.d)) b = r;
        return b ? b.id : "";
      };
      const tables = L.objects.filter(
        o => o.piece === "box" && o.legs && !o.noDraw && roomAt(o.ci, o.cj) !== "lecture",
      );
      const places = [
        ...L.seats.filter(p => !p.standing && !p.teacher),
        ...L.spots.filter(p => p.kind === "desk" && !p.teacher),
      ].filter(p => p.room !== "lecture");
      for (const p of places) {
        const d = p.flip ? [p.back ? -1 : 1, 0] : [0, p.back ? -1 : 1];
        // the table just in front (a desk for two is only 0.4 m deep)
        let t = null;
        for (const ahead of [0.3, 0.45, 0.6]) {
          const tx = p.i + d[0] * ahead * M,
            ty = p.j + d[1] * ahead * M;
          t = tables.find(o => Math.abs(tx - o.ci) <= o.L / 2 && Math.abs(ty - o.cj) <= o.D / 2);
          if (t) break;
        }
        if (!t) continue;
        // on the table near its edge on the sitter's side, not over the edge of the top
        const e = 0.2 * M,
          x = Math.max(
            t.ci - t.L / 2 + e,
            Math.min(
              t.ci + t.L / 2 - e,
              d[0] ? (d[0] > 0 ? t.ci - t.L / 2 + 0.28 * M : t.ci + t.L / 2 - 0.28 * M) : p.i,
            ),
          );
        const y = Math.max(
          t.cj - t.D / 2 + e,
          Math.min(t.cj + t.D / 2 - e, d[1] ? (d[1] > 0 ? t.cj - t.D / 2 + 0.28 * M : t.cj + t.D / 2 - 0.28 * M) : p.j),
        );
        const face = d[0] > 0 ? "w" : d[0] < 0 ? "e" : d[1] > 0 ? "n" : "s";
        const list = t.laptops || (t.laptops = []);
        if (!list.some(l => Math.hypot(l.x - x, l.y - y) < 0.35 * M)) list.push({ x, y, face });
      }
    }
    const solids = [],
      flats = [];
    const box = (x0, y0, x1, y1, z0, z1, c, o = {}) => {
      // cut along the long side into pieces of at most 1.2 tiles, so the painter's sort (by the depth of the centre)
      // stays right next to people; the faces where two pieces meet are not drawn
      const alongX = x1 - x0 >= y1 - y0,
        len = alongX ? x1 - x0 : y1 - y0,
        k = Math.max(1, Math.ceil(len / 1.2));
      for (let s = 0; s < k; s++) {
        const a = alongX
          ? [x0 + ((x1 - x0) * s) / k, y0, x0 + ((x1 - x0) * (s + 1)) / k, y1]
          : [x0, y0 + ((y1 - y0) * s) / k, x1, y0 + ((y1 - y0) * (s + 1)) / k];
        // faces: 0 the y0 side, 1 the x1 side, 2 the y1 side, 3 the x0 side
        let cut = 0;
        if (s > 0) cut |= alongX ? 8 : 1;
        if (s < k - 1) cut |= alongX ? 2 : 4;
        // (o.cut: faces of the whole box that another box of the same height goes on from: 1 y0, 2 x1, 4 y1, 8 x0)
        if (o.cut)
          cut |=
            o.cut & ((a[1] === y0 ? 1 : 0) | (a[2] === x1 ? 2 : 0) | (a[3] === y1 ? 4 : 0) | (a[0] === x0 ? 8 : 0));
        solids.push({ kind: "box", b: [...a, z0, z1], c, ...o, cut });
      }
    };
    const wallRects = [];
    // walls: strips of the wall thickness centred on the room lines, joined where they meet. Every meeting (a corner, a
    // T, a line going on as a wall of another height) is a square of its own, and the walls stop at its sides: the
    // strips along x stopped on the line and those along y ran half a thickness past it, so an outer corner had a notch
    // and at a T one strip cut into the other (they had no order between them). The square rises with the outer walls
    // that meet in it (with either of two, at a corner of the building); where it is as high as a wall going on from
    // it, the faces between them are not drawn (a wall's end never shows: the square is at least as high as any wall
    // meeting in it). A free end (a door's side) stops on the door's line. (wallRects: all of them, for the
    // admin panel's walls and glass below)
    {
      const t = WALL_T / 2,
        eq = (p, q) => Math.abs(p - q) < 0.02;
      const gl = X.HOP && X.HOP.glassLine;
      // (Grace Hopper's south wall is its glass partition, hopper.js; the wall itself is not built, people still keep out;
      // Darth Vader's south side is glass too, darthvader.js: that stretch is cut out of the long wall it is part of)
      // (the bay's south side along the void is a glass railing, bay.js: its wall is not built either)
      const cuts = [
        X.DV && X.DV.glassLine,
        X.PROX && X.PROX.glassLine,
        X.BAY && X.BAY.railLine,
        X.SIRIUS && X.SIRIUS.glassLine,
        X.ENTRANCE && X.ENTRANCE.doorLine,
      ].filter(Boolean);
      // the admin panel's columns standing across a wall (not the north wall's, built below): the wall is not built under
      // them, the column fills its place (the two cut into each other, and the wall's top showed on the column's)
      const cols = L.objects
        .filter(
          o =>
            o.piece === "box" &&
            o.wallLike &&
            !o.noDraw &&
            o.cj - o.D / 2 > 0.05 * M &&
            Math.max(o.L, o.D) < 2.5 * Math.min(o.L, o.D),
        )
        .map(o => [o.ci - o.L / 2, o.cj - o.D / 2, o.ci + o.L / 2, o.cj + o.D / 2]);
      const ws = wallPieces(L)
        .map(w => {
          const h = w.A[1] === w.B[1],
            a = Math.min(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]),
            b = Math.max(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]);
          return { h, at: h ? w.A[1] : w.A[0], a, b, n: w.outside ? w.n : null };
        })
        .filter(w => !(gl && w.h && eq(w.at, gl[2]) && w.a >= gl[0] - 0.2 && w.b <= gl[1] + 0.2));
      const on = (w, x, y) =>
        w.h ? eq(y, w.at) && x > w.a - 0.02 && x < w.b + 0.02 : eq(x, w.at) && y > w.a - 0.02 && y < w.b + 0.02;
      const squares = [];
      for (const w of ws)
        for (const e of [w.a, w.b]) {
          const [x, y] = w.h ? [e, w.at] : [w.at, e];
          if (squares.some(q => eq(q.x, x) && eq(q.y, y))) continue;
          const meet = ws.filter(o => on(o, x, y));
          if (meet.length < 2) continue;
          const ns = [];
          for (const o of meet) if (o.n && !ns.some(m => String(m) === String(o.n))) ns.push(o.n);
          squares.push({ x, y, n: ns[0] || null, n2: ns[1] || null });
        }
      // a wall: from half a thickness before its start to half a thickness past its end, minus the squares on it
      for (const w of ws) {
        // (a free end, a door's side, stops on the door's line)
        // (but an end at a room's corner with no other wall there — the next side begins with a door — goes on to the
        // corner's outer face as at a meeting: it stopped on the room's line, half a thickness short of the corner)
        const meets = e => squares.some(q => on(w, q.x, q.y) && eq(w.h ? q.x : q.y, e));
        const corner = e => {
          const [x, y] = w.h ? [e, w.at] : [w.at, e];
          return L.rooms.some(
            r => r.walls !== false && (eq(x, r.i0) || eq(x, r.i0 + r.w)) && (eq(y, r.j0) || eq(y, r.j0 + r.d)),
          );
        };
        let runs = [[meets(w.a) || corner(w.a) ? w.a - t : w.a, meets(w.b) || corner(w.b) ? w.b + t : w.b, 0, 0]]; // [from, to, cut at from, cut at to]
        const cutOut = (s0, s1, cs, ce) => {
          runs = runs.flatMap(([p, q, c0, c1]) =>
            s1 <= p + 1e-6 || s0 >= q - 1e-6
              ? [[p, q, c0, c1]]
              : [...(s0 > p ? [[p, s0, c0, cs]] : []), ...(s1 < q ? [[s1, q, ce, c1]] : [])],
          );
        };
        for (const q of squares)
          if (on(w, q.x, q.y)) {
            const c = w.h ? q.x : q.y;
            cutOut(c - t, c + t, 1, 1);
          }
        // (a niche through it: the hall's shelf by the Staff Only door stands in the wall and the column behind it)
        const nic = X.HACK && w.h && eq(w.at, X.HACK.niche[2]) ? X.HACK.niche : null;
        if (nic) cutOut(nic[0], nic[1], 0, 0);
        for (const c of cuts) if (w.h && eq(w.at, c[2])) cutOut(c[0], c[1], 0, 0);
        for (const r of cols) {
          if (w.h && r[1] <= w.at - t + 1e-6 && r[3] >= w.at + t - 1e-6) cutOut(r[0], r[2], 0, 0);
          if (!w.h && r[0] <= w.at - t + 1e-6 && r[2] >= w.at + t - 1e-6) cutOut(r[1], r[3], 0, 0);
        }
        for (const [p, q, c0, c1] of runs) {
          // (a stub shorter than the wall is thick, left between a meeting and a door that starts just past it, is not
          // built: it stood as a little pillar)
          if (q - p < (c0 && c1 ? 0.01 : WALL_T * 0.8)) continue;
          const b = w.h ? [p, w.at - t, q, w.at + t] : [w.at - t, p, w.at + t, q];
          const cut = w.h ? (c0 ? 8 : 0) | (c1 ? 2 : 0) : (c0 ? 1 : 0) | (c1 ? 4 : 0);
          box(b[0], b[1], b[2], b[3], 0, WALL_H, "#e9edf3", { wall: true, n: w.n, cut });
          wallRects.push(b);
        }
      }
      // a square's side towards a wall is not drawn while the wall stands as high as the square (joins: [side, its n])
      // A wall between two rooms whose fronts are glass on one line (Darth Vader and Sirius, Proxima and Darth Vader) ends
      // on that line with glass going on to both sides of it: in place of the wall's white square (wider than the glass,
      // it stood out of the glass's line as a pier of its own, the glass's black rail broken at it) the glass's own
      // black post stands there, as thick as the glass and rising with it, the wall's end behind it.
      const fronts = Object.values(X)
        .flatMap(x => (x && x.solids) || [])
        .filter(s => s.kind === "pane" && s.ax === 1 && s.n);
      for (const q of squares) {
        const gl = fronts.filter(g => Math.abs(g.c - q.y) < t),
          left = gl.find(g => Math.abs(g.hi - (q.x - t)) < 0.06),
          right = gl.find(g => Math.abs(g.lo - (q.x + t)) < 0.06);
        const across = ws.filter(w => !w.h && on(w, q.x, q.y));
        if (left && right && across.length) {
          const g0 = Math.min(left.c - left.t / 2, right.c - right.t / 2),
            g1 = Math.max(left.c + left.t / 2, right.c + right.t / 2),
            wn = across[0].n;
          if (across.some(w => w.a < q.y - 0.02) && g0 > q.y - t + 0.005)
            solids.push({
              kind: "box",
              b: [q.x - t, q.y - t, q.x + t, g0, 0, WALL_H],
              c: "#e9edf3",
              cut: 0,
              wall: true,
              n: wn,
            });
          if (across.some(w => w.b > q.y + 0.02) && g1 < q.y + t - 0.005)
            solids.push({
              kind: "box",
              b: [q.x - t, g1, q.x + t, q.y + t, 0, WALL_H],
              c: "#e9edf3",
              cut: 0,
              wall: true,
              n: wn,
            });
          solids.push({
            kind: "box",
            b: [left.hi, g0, right.lo, g1, 0, WALL_H],
            c: "#1b1b1e",
            cut: 0,
            wall: true,
            n: left.n,
          });
          wallRects.push([q.x - t, q.y - t, q.x + t, q.y + t]);
          continue;
        }
        const joins = [];
        for (const w of ws) {
          if (!on(w, q.x, q.y)) continue;
          const c = w.h ? q.x : q.y;
          if (w.h) {
            if (w.a < c - 0.02) joins.push([8, w.n]);
            if (w.b > c + 0.02) joins.push([2, w.n]);
          } else {
            if (w.a < c - 0.02) joins.push([1, w.n]);
            if (w.b > c + 0.02) joins.push([4, w.n]);
          }
        }
        const b = [q.x - t, q.y - t, q.x + t, q.y + t];
        solids.push({ kind: "box", b: [...b, 0, WALL_H], c: "#e9edf3", cut: 0, joins, wall: true, n: q.n, n2: q.n2 });
        wallRects.push(b);
      }
    }
    // the bays and columns standing out of the north outer wall (white wall items of the plan, 0.18 m and 0.74 m deep):
    // from the wall's face, not into it; cut where an inner wall runs through them (a column on the line between two
    // rooms stands out on both sides of it) and where a column stands in a bay, so that no two boxes cut into each other
    // (they did, and the order round them went wrong); as tall as the north wall, rising and sinking with it
    {
      const face = WALL_T / 2,
        t = WALL_T / 2;
      const items = L.objects.filter(
        o => o.piece === "box" && o.wallLike && !o.noDraw && o.cj - o.D / 2 < 0.02 && o.D <= 0.8 * M && o.L <= 3.5 * M,
      );
      const cols = items.filter(o => o.D > 0.3 * M);
      const inner = wallPieces(L)
        .filter(w => w.A[0] === w.B[0] && !w.outside)
        .map(w => ({ x: w.A[0], y0: Math.min(w.A[1], w.B[1]), y1: Math.max(w.A[1], w.B[1]) }));
      for (const o of items) {
        const y0 = face,
          y1 = o.cj + o.D / 2;
        let parts = [[o.ci - o.L / 2, o.ci + o.L / 2]];
        const cut = (s, e) => {
          parts = parts.flatMap(([p, q]) =>
            e <= p || s >= q ? [[p, q]] : [...(s > p ? [[p, s]] : []), ...(e < q ? [[e, q]] : [])],
          );
        };
        if (o.D <= 0.3 * M) for (const c of cols) cut(c.ci - c.L / 2, c.ci + c.L / 2);
        for (const w of inner)
          if (w.y0 < y1 && w.y1 > y0 && w.x > o.ci - o.L / 2 && w.x < o.ci + o.L / 2) {
            cut(w.x - t, w.x + t);
            // over the inner wall (1 m high) the column goes on up: a box from the wall's top, as high as the column stands
            if (o.D > 0.3 * M)
              solids.push({
                kind: "box",
                b: [w.x - t, y0, w.x + t, y1, WALL_H, WALL_H],
                c: o.tint || "#e9edf3",
                cut: 0,
                wall: true,
                n: [0, -1],
              });
          }
        // a column standing in a bay: its back as deep as the bay goes on from the bay's pieces (the faces between them not
        // drawn), its front stands out of the bay's face (its side began at the wall, behind the bay, and the column's
        // foot showed above the floor's line: it seemed to float); a bay's pieces meet the columns in it the same way
        const x0 = o.ci - o.L / 2,
          x1 = o.ci + o.L / 2,
          e = 0.02;
        const bays =
          o.D > 0.3 * M ? items.filter(b => b.D <= 0.3 * M && b.ci - b.L / 2 < x1 - e && b.ci + b.L / 2 > x0 + e) : [];
        const bayAt = side => bays.some(b => (side < 0 ? b.ci - b.L / 2 < x0 - e : b.ci + b.L / 2 > x1 + e));
        const front = bays.length ? Math.max(...bays.map(b => b.cj + b.D / 2)) : y0;
        for (const [p, q] of parts) {
          if (q - p <= 0.01) continue;
          const c = o.tint || "#e9edf3";
          if (front > y0 + 0.01) {
            const sides = (p <= x0 + e && bayAt(-1) ? 8 : 0) | (q >= x1 - e && bayAt(1) ? 2 : 0);
            solids.push({ kind: "box", b: [p, y0, q, front, 0, WALL_H], c, cut: sides | 4, wall: true, n: [0, -1] });
            solids.push({ kind: "box", b: [p, front, q, y1, 0, WALL_H], c, cut: 1, wall: true, n: [0, -1] });
            continue;
          }
          let k = 0;
          if (o.D <= 0.3 * M)
            for (const col of cols) {
              if (Math.abs(q - (col.ci - col.L / 2)) < e) k |= 2;
              if (Math.abs(p - (col.ci + col.L / 2)) < e) k |= 8;
            }
          solids.push({ kind: "box", b: [p, y0, q, y1, 0, WALL_H], c, cut: k, wall: true, n: [0, -1] });
        }
        o.noDraw = true; // (it still keeps people out)
      }
    }
    // the chairs, drawn in code (chair.js): each turned the way the person sitting on it looks (the place to sit next
    // to it), else towards the nearest table, else south
    // every chair is somewhere to sit: one with no place of its own yet (one the user put in the admin panel, or a
    // chair the plan had none for) gets a free place, turned to the nearest table (else south), set as the plan sets them
    {
      // (the plan's seats on a chair or a bench taken away in the admin panel go with it; one moved gets its places anew,
      // here below: the seats nearest to it are the old ones)
      const past = (o, p) => Math.max(0, Math.abs(p.i - o.ci) - o.L / 2, Math.abs(p.j - o.cj) - o.D / 2),
        far = (o, p) => Math.hypot(p.i - o.ci, p.j - o.cj),
        left = p => {
          if (p.standing || p.kind === "stand" || p.kind === "coffee") return true;
          let own = null;
          for (const o of L.objects)
            if (sits(o) && past(o, p) < 0.3 && (!own || (past(o, p) - past(own, p) || far(o, p) - far(own, p)) < 0))
              own = o;
          return own ? !(own.custom && moved.has(own.id)) : !stood.some(o => past(o, p) < 0.3);
        };
      L.seats = L.seats.filter(left);
      L.spots = L.spots.filter(left);
      const places = [...L.seats, ...L.spots],
        tables = L.objects.filter(
          o => ((o.piece === "box" && o.legs && !bench(o)) || /desk|table/.test(o.piece || "")) && !o.noDraw,
        );
      const gap = (t, x, y) => Math.max(0, Math.abs(x - t.ci) - t.L / 2) + Math.max(0, Math.abs(y - t.cj) - t.D / 2);
      // a bench by a table: a place every 0.6 m along it, looking at the table (where it has none yet)
      const lapped = new Set(); // (the tables given laptops here: a table between two benches gets both sides')
      // (the benches themselves, and which way one sits on each: a person moving along a bench to a place on it, or
      // away from one, moves along it sitting, see scootOn)
      L.benches = [];
      for (const o of L.objects) {
        if (!bench(o) || o.noDraw) continue;
        const long = o.L >= o.D,
          len = long ? o.L : o.D,
          n = Math.max(1, Math.floor(len / (0.6 * M)));
        let t = null;
        for (const q of tables)
          if (gap(q, o.ci, o.cj) < 0.6 * M && (!t || gap(q, o.ci, o.cj) < gap(t, o.ci, o.cj))) t = q;
        L.benches.push({
          b: [o.ci - o.L / 2, o.cj - o.D / 2, o.ci + o.L / 2, o.cj + o.D / 2],
          flip: !long,
          back: !!t && (!long ? t.ci < o.ci : t.cj < o.cj),
        });
        if (!t) continue;
        const flip = !long,
          back = flip ? t.ci < o.ci : t.cj < o.cj,
          k = (back ? -0.04 : 0.15) * M;
        // a laptop on the table in front of every place (it shows while someone sits there), where it has none
        const side = flip ? Math.sign(o.ci - t.ci) : Math.sign(o.cj - t.cj),
          face = flip ? (side > 0 ? "e" : "w") : side > 0 ? "s" : "n";
        const laps =
          t.laptops && t.laptops.length && !lapped.has(t) ? null : (lapped.add(t), t.laptops || (t.laptops = []));
        for (let a = 0; a < n; a++) {
          const u = ((a + 0.5) * len) / n - len / 2,
            x = long ? o.ci + u : o.ci,
            y = long ? o.cj : o.cj + u;
          if (laps)
            laps.push(
              flip ? { x: t.ci + side * (t.L / 2 - 0.3), y, face } : { x, y: t.cj + side * (t.D / 2 - 0.3), face },
            );
          if (places.some(p => Math.hypot(p.i - x, p.j - y) < 0.35 * M)) continue;
          const spot = { kind: "desk", room: o.room, flip, back, i: flip ? x + k : x, j: flip ? y : y + k };
          L.spots.push(spot);
          places.push(spot);
        }
      }
      for (const o of L.objects) {
        if (o.piece !== "chair" || places.some(p => Math.hypot(p.i - o.ci, p.j - o.cj) < 0.45 * M)) continue;
        let t = null;
        for (const q of tables)
          if (gap(q, o.ci, o.cj) < 1.0 * M && (!t || gap(q, o.ci, o.cj) < gap(t, o.ci, o.cj))) t = q;
        const dx = t ? Math.abs(o.ci - t.ci) - t.L / 2 : 0,
          dy = t ? Math.abs(o.cj - t.cj) - t.D / 2 : 1;
        const flip = !!t && dx > dy,
          back = t ? (flip ? t.ci < o.ci : t.cj < o.cj) : false,
          k = (back ? -0.04 : 0.15) * M;
        const spot = { kind: "desk", room: o.room, flip, back, i: flip ? o.ci + k : o.ci, j: flip ? o.cj : o.cj + k };
        L.spots.push(spot);
        places.push(spot);
      }
    }
    const sitPlaces = [...L.seats.filter(p => !p.standing), ...L.spots.filter(p => p.kind === "desk")];
    const tablesNear = L.objects.filter(o => (o.piece === "box" && o.legs) || /desk|table/.test(o.piece || ""));
    const chairDir = o => {
      let best = null,
        bd = 0.4 * M;
      for (const p of sitPlaces) {
        const d = Math.hypot(p.i - o.ci, p.j - o.cj);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      if (best) return best.flip ? [best.back ? -1 : 1, 0] : [0, best.back ? -1 : 1];
      let t = null,
        td = 1.2 * M;
      for (const q of tablesNear) {
        const d = Math.hypot(q.ci - o.ci, q.cj - o.cj);
        if (d < td) {
          td = d;
          t = q;
        }
      }
      if (t) {
        const dx = t.ci - o.ci,
          dy = t.cj - o.cj;
        return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy) || 1];
      }
      return [0, 1];
    };
    // a box along its long side, minus where it runs into the plan's walls
    const offWalls = (x0, y0, x1, y1) => {
      const alongX = x1 - x0 >= y1 - y0;
      // (a column, not a strip of wall, stays whole: it stands in the wall on purpose)
      if (Math.max(x1 - x0, y1 - y0) < 2.5 * Math.min(x1 - x0, y1 - y0)) return [[x0, y0, x1, y1]];
      let runs = [alongX ? [x0, x1] : [y0, y1]];
      for (const r of wallRects) {
        if (!(r[0] < x1 - 1e-6 && r[2] > x0 + 1e-6 && r[1] < y1 - 1e-6 && r[3] > y0 + 1e-6)) continue;
        const [s0, s1] = alongX ? [r[0], r[2]] : [r[1], r[3]];
        runs = runs.flatMap(([p, q]) =>
          s1 <= p || s0 >= q ? [[p, q]] : [...(s0 > p ? [[p, s0]] : []), ...(s1 < q ? [[s1, q]] : [])],
        );
      }
      return runs.filter(([p, q]) => q - p > 0.02).map(([p, q]) => (alongX ? [p, y0, q, y1] : [x0, p, x1, q]));
    };
    // A column (a box about as wide as deep) standing against an outer wall is part of it: it rises and sinks with that
    // wall (its outward normal n), and its side against the wall is not drawn (cut: 1 y0, 2 x1, 4 y1, 8 x0). Null if it
    // stands against none.
    const outer = wallPieces(L).filter(w => w.outside && w.n);
    // (to: the wall's face, where the column's back is put: one drawn a few centimetres off the wall stood apart from it,
    // a dark slit between them)
    const onWall = (r, cw) =>
      !cw || cw.to === undefined
        ? r
        : cw.cut === 4
          ? [r[0], r[1], r[2], cw.to]
          : cw.cut === 1
            ? [r[0], cw.to, r[2], r[3]]
            : cw.cut === 2
              ? [r[0], r[1], cw.to, r[3]]
              : [cw.to, r[1], r[2], r[3]];
    const columnWall = (x0, y0, x1, y1) => {
      if (Math.max(x1 - x0, y1 - y0) >= 2.5 * Math.min(x1 - x0, y1 - y0)) return null;
      const t = WALL_T / 2,
        e = 0.06 * M;
      for (const w of outer) {
        const h = w.A[1] === w.B[1],
          at = h ? w.A[1] : w.A[0],
          a = Math.min(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]),
          b = Math.max(h ? w.A[0] : w.A[1], h ? w.B[0] : w.B[1]);
        const [p, q] = h ? [x0, x1] : [y0, y1];
        if (q <= a + 1e-6 || p >= b - 1e-6) continue;
        // its back on the wall's inner face, the room being on the side away from the wall's outward normal
        if (h) {
          if (w.n[1] > 0 && Math.abs(y1 - (at - t)) < e) return { n: w.n, cut: 4, to: at - t };
          if (w.n[1] < 0 && Math.abs(y0 - (at + t)) < e) return { n: w.n, cut: 1, to: at + t };
        } else {
          if (w.n[0] > 0 && Math.abs(x1 - (at - t)) < e) return { n: w.n, cut: 2, to: at - t };
          if (w.n[0] < 0 && Math.abs(x0 - (at + t)) < e) return { n: w.n, cut: 8, to: at + t };
        }
      }
      return null;
    };
    const glassMarks = Object.values(X).flatMap(x => (x && x.marks) || []);
    const chairOf = o =>
      o.style === "aframe"
        ? makeAFrameChair(o.ci, o.cj, o.z || 0, chairDir(o), M)
        : o.style === "shell"
          ? makeShellChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.shell, o.high)
          : o.style === "cantilever"
            ? makeCantileverChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.black)
            : o.style === "nest"
              ? makeNestChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.black)
              : makeChair(o.ci, o.cj, o.z || 0, chairDir(o), M, o.tint || null);
    for (const o of L.objects) {
      if (o.code || o.noDraw || o.piece === "week-board") continue;
      if (o.piece === "chair") {
        solids.push(...chairOf(o));
        continue;
      }
      // the hall's water cooler: Ada Lovelace's, drawn in code, in white; its back against the west end of the low wall
      // by the Study Place (x 21.80, y 9.0..9.4), its front looking west at the felt pod's boards
      if (
        o.piece === "water-cooler" &&
        n === 1 &&
        L.rooms.some(
          r => r.id.startsWith("general") && o.ci >= r.i0 && o.ci <= r.i0 + r.w && o.cj >= r.j0 && o.cj <= r.j0 + r.d,
        )
      ) {
        // (smaller than Ada's; a small white bin by it on its left, seen from the front; the two side by side fit the
        // wall's end, y 9.0..9.4, standing out of it no more than their depth)
        const x1 = 21.795,
          k = 0.7,
          d = 0.33 * k,
          w = 0.31 * k,
          kb = 0.6,
          rb = 0.145 * kb;
        const y0 = 9.4 - 0.005 - w; // the cooler's left side
        solids.push(makeCooler(x1 - d, y0, M, { white: true, face: [-1, 0], scale: k }));
        Object.assign(o, { ci: (x1 - d / 2) * M, cj: (y0 + w / 2) * M, L: d * M, D: w * M }); // (where people walk round it)
        const bx = x1 - rb - 0.01,
          by = y0 - rb - 0.01;
        solids.push(makeCupBin(bx, by, M, { white: true, scale: kb }));
        // the cup dispenser on the cooler's left side (the bin's side), over the bin
        solids.push(makeCupHolder(y0, x1 - d / 2, M, null, { dir: -1, lift: -0.55, axis: "y" }));
        L.objects.push({
          piece: "bin",
          room: "general-s",
          ci: bx * M,
          cj: by * M,
          L: 2 * rb * M,
          D: 2 * rb * M,
          noDraw: true,
        });
        continue;
      }
      const x0 = o.ci - o.L / 2,
        y0 = o.cj - o.D / 2,
        x1 = o.ci + o.L / 2,
        y1 = o.cj + o.D / 2;
      // the wooden wall of the plan along the Work Space's hall side: the graphite partition with the walnut top,
      // uprights and shelves of its photo (fence.js), its shelves on the hall's side (south)
      if (n === 1 && o.piece === "box" && o.top === "#e08a3c" && !o.legs && o.L > o.D * 4) {
        solids.push(makeFence(x0, y0, x1, y1, M, 1));
        continue;
      }
      if (o.flat) {
        if (o.wall || SKIP_ON_WALL.has(o.piece)) continue;
        if (PIECES[o.piece]) {
          load(o.piece);
          flats.push({ sprite: o });
          continue;
        }
        flats.push({
          b: [x0, y0, x1, y1],
          c: o.piece === "rug-round" ? "#c9b8e8" : "#d7dde8",
          round: o.piece === "rug-round",
        });
        continue;
      }
      if (o.piece !== "box" && PIECES[o.piece]) {
        // v1's model of this piece of furniture (shapes stand in while it loads)
        load(o.piece);
        solids.push({ kind: "sprite", o, at: [o.ci, o.cj] });
        continue;
      }
      if (o.piece === "box") {
        const h = (o.H || 20) * 0.03 * M;
        // (the admin panel's walls and glass stop where a wall of the plan stands: one box cutting into another had no
        // order between them, and their meeting showed as a step)
        // (glass: a pane, glass.js, the same from both sides; a door's handle where its room puts none; what the rooms put on
        // the plan's glass, their marks: their names, their doors' handles)
        if (o.alpha) {
          for (const r of offWalls(x0, y0, x1, y1)) {
            const ax = r[2] - r[0] >= r[3] - r[1] ? 1 : 0,
              c = ax === 1 ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2,
              lo = ax === 1 ? r[0] : r[1],
              hi = ax === 1 ? r[2] : r[3];
            const p = pane(M, { ax, c: c / M, lo: lo / M, hi: hi / M, z1: h / M, ends: 0.03 });
            const mine = glassMarks.filter(
              m => m.ax === ax && Math.abs(m.c - c) < 0.15 * M && m.u >= lo - 1e-6 && m.u <= hi + 1e-6,
            );
            for (const m of mine) {
              p.handles.push(...m.handles);
              p.texts.push(...m.texts);
            }
            if (o.passable && !mine.some(m => m.handles.length))
              p.handles.push({ u: lo + 0.12 * M, z0: 0.75 * M, z1: Math.min(1.45 * M, h - 0.06 * M) });
            solids.push(p);
          }
          continue;
        }
        // (o.n: one that rises and sinks with a wall, as the walls do)
        if (o.wallLike) {
          // (a column against an outer wall goes with it, columnWall)
          const cw = !o.n && columnWall(x0, y0, x1, y1),
            R = onWall([x0, y0, x1, y1], cw);
          for (const r of offWalls(R[0], R[1], R[2], R[3]))
            box(r[0], r[1], r[2], r[3], 0, o.n || cw ? WALL_H : h, o.tint || "#e9edf3", {
              wall: true,
              n: o.n || (cw && cw.n) || null,
              ...(cw ? { cut: cw.cut } : {}),
            });
          continue;
        }
        const top = o.top || "#d8b682";
        if (o.legs) {
          // a table: one whole object, its legs, its top, the laptops and the divider on it
          const th = 0.08 * M,
            legW = 0.06 * M;
          const legs = [
            [x0, y0],
            [x1 - legW, y0],
            [x0, y1 - legW],
            [x1 - legW, y1 - legW],
          ].map(([lx, ly]) => ({ b: [lx, ly, lx + legW, ly + legW, 0, h - th], c: o.legColor || "#8d95a3", cut: 0 }));
          // (a bench, a low one, is a seat: the people sitting on it are drawn after it, as on a chair)
          const pieces = tablePieces(o, x0, y0, x1, y1, h - th, h, top, legs);
          if ((o.H || 20) < 18) for (const p of pieces) p.seatPiece = true;
          solids.push(...pieces);
        } else box(x0, y0, x1, y1, 0, h, top, o.grain ? { grain: true } : {});
        continue;
      }
      solids.push(...shapesOf(o, x0, y0, x1, y1));
    }
    // people: v1's seats and walking. Half the students, every other seated one in the plan's order (the chairs of the
    // others stay, free for anyone); their pictures dealt anew in turn, so every kind is still among them
    let st = 0,
      fs = 0,
      bs = 0;
    const robots = !SHOW_PEOPLE
      ? []
      : L.seats
          .filter(s => s.teacher || s.standing || s.patrol || st++ % 2 === 0)
          .map(s => {
            const sprite =
              s.teacher || s.standing || s.patrol
                ? s.sprite
                : s.back
                  ? STUDENT_BACK[bs++ % STUDENT_BACK.length]
                  : STUDENT_FRONT[fs++ % STUDENT_FRONT.length];
            return {
              ...s,
              seat: s,
              desk: sprite === s.sprite ? s.desk : { ...s.desk, gear: sprite },
              sprite,
              backSprite: s.backSprite ? sprite : null,
              look: "idle",
              room: s.room,
              i: s.i,
              j: s.j,
              rest: 2 + Math.random() * 20,
            };
          });
    // the floor's workers: nobody's chair theirs, never at a lesson, about the floor from room to room (crowd.js)
    if (robots.length)
      // (seven in the building: on the first floor, the larger, a second cleaner)
      (n === 1 ? [...WORKERS, WORKERS[0]] : WORKERS).forEach(([sprite, label], k) => {
        const s = L.seats[0],
          id = `worker-${k + 1}`;
        robots.push({
          desk: { id, role: "worker", label, short: label, state: "idle", gear: sprite },
          id,
          room: s.room,
          i: s.i,
          j: s.j,
          flip: false,
          back: false,
          sprite,
          backSprite: null,
          color: WORKER_COLOR,
          tag: "",
          platform: "floor",
          person: label,
          teacher: false,
          worker: true,
          seat: null,
          look: "idle",
          rest: 0,
        });
      });
    // (?stress: the same people many times over, features.js; a copy stands where the one it is of sits, holds no place)
    const once = robots.length;
    for (let c = 1; c < CROWD; c++)
      for (const rb of robots.slice(0, once))
        robots.push({ ...rb, id: `${rb.id}.${c}`, desk: { ...rb.desk, id: `${rb.desk.id}.${c}` }, seat: null });
    // (every pose ahead of need: asked once the card of the first moments goes, pictures.js; those drawn under it, now)
    // (their things: once the floor is shown, pictures.js: loadWorn)
    dressAll(robots, n);
    for (const k of robots.length ? [...MASTER, ...POSES] : []) load(k, true);
    if (!FEATURES.whiteRobots) {
      for (const rb of robots)
        for (const k of ["idle", "typing", "walk1", "walk2", "coffee", "sofa", "back"])
          if (PIECES[`${rb.sprite}-${k}`]) load(`${rb.sprite}-${k}`, true);
      for (const k of SEATED_BACKS) load(`${k}-back`, true);
      load("master-back-right", true); // (anyone without a back of their own, walking away: paint.js)
    }
    // floor 1: a vase of flowers drawn in code (vase.js) at the end of the lounge by the green armchairs; people walk
    // round it like round any furniture
    if (REC) {
      // the anthracite cladding rises and sinks with the wall it lines; the sign and lights hang on it
      const [a, b, c, d] = REC.cladding;
      box(a, b, c, d, 0, WALL_H, "#3a3b3f", { wall: true, n: [1, 0], grain: true });
      solids.push({ kind: "recwall", R: REC });
      // the south wall at the room's end clad the same, its lights and LED strips on it
      const [e0, e1, e2, e3] = REC.endCladding;
      box(e0, e1, e2, e3, 0, WALL_H, "#3a3b3f", { wall: true, n: [0, 1], grain: true });
      solids.push({ kind: "recend", R: REC });
    }
    // floor 1: the hall's south wall by Study Place (entrance.js): the main entrance's door, the white column beside it,
    // the glass board on its black stands in place of the white board on wheels
    // floor 2: the Work Space's west side as in its photos (workspace2.js): the whiteboard wall, the white cabinet and coat
    // stand, the green corner with the counter, the snake plant, in place of the bookshelves along the wall and the
    // sideboard in the corner
    if (X.WS2) {
      const S2 = X.WS2,
        inR = /** @param {any} o @param {any[]} p1 */ (o, [a, b, c, d]) =>
          o.ci > a * M && o.ci < c * M && o.cj > b * M && o.cj < d * M;
      const gone = o =>
        o && ((o.piece === "bookshelf" && inR(o, S2.area)) || (o.piece === "sideboard" && inR(o, S2.corner)));
      L.objects = L.objects.filter(o => !gone(o));
      for (let k = solids.length - 1; k >= 0; k--) if (gone(solids[k].o)) solids.splice(k, 1);
      solids.push(...S2.solids);
      // (the bay's side wall: green as the bay, as high as the north wall it stands against, rising and sinking with it)
      const [p0, p1, p2, p3] = S2.pier;
      box(p0 * M, p1 * M, p2 * M, p3 * M, 0, WALL_H, S2.pierColour, { wall: true, n: [0, -1], cut: 1 | 8 });
      // (behind it, to the west wall, the wall goes on solid in the walls' colour: no gap between the two)
      box(5.63 * M, p1 * M, p0 * M, p3 * M, 0, WALL_H, "#e9edf3", { wall: true, n: [0, -1], cut: 1 | 2 });
      S2.blockers.push({ ci: ((p0 + p2) / 2) * M, cj: ((p1 + p3) / 2) * M, L: (p2 - p0) * M, D: (p3 - p1) * M });
      for (const o of S2.blockers) L.objects.push({ piece: "workspace2", ...o, noDraw: true });
      L.spots = L.spots.filter(
        sp =>
          sp.kind === "desk" ||
          !S2.blockers.some(o => Math.abs(sp.i - o.ci) < o.L / 2 + 0.3 && Math.abs(sp.j - o.cj) < o.D / 2 + 0.3),
      );
    }
    if (X.WS2E) solids.push(...X.WS2E.solids);
    if (X.WS2W) solids.push(...X.WS2W.solids);
    // the windows of the north wall where the user marked them, grey blinds down over them (windows.js)
    if (X.WINDOWS) solids.push(...X.WINDOWS);
    // floor 1: the CEO's desk as in its photos (ceo.js), in place of the plan's desk picture and the plants round it
    if (X.CEO) {
      const C = X.CEO,
        [ax0, ay0, ax1, ay1] = C.area;
      const gone = o =>
        o &&
        (o.piece === "ceo-desk" || /^plant-/.test(o.piece || "")) &&
        o.ci > ax0 * M &&
        o.ci < ax1 * M &&
        o.cj > ay0 * M &&
        o.cj < ay1 * M;
      L.objects = L.objects.filter(o => !gone(o));
      for (let k = solids.length - 1; k >= 0; k--) if (gone(solids[k].o)) solids.splice(k, 1);
      solids.push(...C.solids);
      for (const o of C.blockers)
        L.objects.push({ piece: "ceo", room: L.byId["general"] ? "general" : undefined, ...o, noDraw: true });
      // (a place to stand under them is gone; the chair's place behind the desk stays, the CEO sits there)
      L.spots = L.spots.filter(
        sp =>
          sp.kind === "desk" ||
          !C.blockers.some(o => Math.abs(sp.i - o.ci) < o.L / 2 + 0.3 && Math.abs(sp.j - o.cj) < o.D / 2 + 0.3),
      );
    }
    if (X.ENTRANCE) {
      const E = X.ENTRANCE,
        [c0, c1, c2, c3] = E.column;
      const oldBoard = o =>
        o && o.piece === "whiteboard" && Math.abs(o.ci - 20.7 * M) < 0.8 * M && Math.abs(o.cj - 18.85 * M) < 0.8 * M;
      L.objects = L.objects.filter(o => !oldBoard(o));
      for (let k = solids.length - 1; k >= 0; k--) if (oldBoard(solids[k].o)) solids.splice(k, 1);
      // (part of the wall: its colour, rising and sinking with it, its back against it not drawn)
      const cw = columnWall(c0 * M, c2 * M, c1 * M, c3 * M) || { n: [0, 1], cut: 4 };
      const cr = onWall([c0 * M, c2 * M, c1 * M, c3 * M], cw);
      box(cr[0], cr[1], cr[2], cr[3], 0, WALL_H, "#e9edf3", { wall: true, n: cw.n, cut: cw.cut });
      solids.push(...E.solids);
      // the wall over the door, from its top up, while the wall stands higher than that
      const [l0, l1, lz] = E.lintel,
        t = WALL_T / 2;
      box(l0 * M, 19.6 * M - t, l1 * M, 19.6 * M + t, lz * M, WALL_H, "#e9edf3", { wall: true, n: [0, 1], cut: 10 });
      const bl = [
        ...E.blockers,
        { ci: ((c0 + c1) / 2) * M, cj: ((c2 + c3) / 2) * M, L: (c1 - c0) * M, D: (c3 - c2) * M },
      ];
      for (const o of bl) L.objects.push({ piece: "entrance", room: "general-s", ...o, noDraw: true });
      L.spots = L.spots.filter(
        sp => !bl.some(o => Math.abs(sp.i - o.ci) < o.L / 2 + 0.3 && Math.abs(sp.j - o.cj) < o.D / 2 + 0.3),
      );
    }
    if (POD) {
      // the column: white, painted blue at the top
      const [a, b, c, d] = POD.column;
      box(a, b, c, d, 0, 1.95 * M, "#f3f0e9", { wall: true });
      box(a, b, c, d, 1.95 * M, 2.4 * M, "#5aa8ea", { wall: true });
      solids.push(...POD.pieces, BIN.piece);
      for (const b of [...POD.blockers, ...BIN.blockers])
        L.objects.push({ piece: "pod", room: "general-s", ...b, noDraw: true });
      const under = (i, j) =>
        [...POD.blockers, ...BIN.blockers].some(
          b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3,
        );
      L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
    }
    if (STAIRS) {
      // the flight on the first floor seen by itself: as the one between the floors (flightOf), at the first floor's
      // own place (against Ada Lovelace's east wall, x 16.475..17.575 m, its top at y 12.25 m), its counter under it
      const ownFlight = flightOf(16.475, 17.575, 12.25),
        own = ownFlight.pieces;
      for (const p of own) p.mainOnly = true;
      solids.push(...own, ...flightUp());
      // (the way is shut where the flight drawn stands: people walk up to its foot and on to it, flightSteps)
      for (const b of ownFlight.blockers) L.objects.push({ piece: "stairs", room: "general-s", ...b, noDraw: true });
      const under = (i, j) =>
        STAIRS.blockers.some(b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3);
      L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
      // The walls round the void go on up to the second floor, seen from there (lowerMode): Ada Lovelace's west wall
      // (under Shockley's east wall) and its north wall (under the meeting rooms' south side), Study Place's north wall
      // (under the bay's edge). The plan's own wall pieces on these lines stand up then as the outer walls do (to the
      // storey's height while at the back: raise, their outward side).
      // (and the stretch of the outer wall north of Study Place's north-east corner, under the end of the bay, up to the
      // second floor however the camera stands: it closes the corner there)
      for (const [
        x0,
        y0,
        x1,
        y1,
        nn,
        always,
      ] of /** @type {[number, number, number, number, number[], undefined | boolean][]} */ ([
        [5.1, 10.1, 5.1, 19.6, [-1, 0]],
        [5.1, 10.1, 16.4, 10.1, [0, -1]],
        [21.75, 9.39, 24.99, 9.39, [0, -1]],
        [24.99, 8.68, 24.99, 9.39, [1, 0], true],
      ])) {
        const tol = 0.05 * M;
        for (const w of solids) {
          if (w.kind !== "box" || !w.wall || w.b[4] > 0.01) continue;
          const [a, b, c, d] = w.b,
            on =
              x0 === x1
                ? a <= x0 * M + tol && c >= x0 * M - tol && c - a < 0.5 * M && b >= y0 * M - tol && d <= y1 * M + tol
                : b <= y0 * M + tol && d >= y0 * M - tol && d - b < 0.5 * M && a >= x0 * M - tol && c <= x1 * M + tol;
          if (on) {
            w.raise = nn;
            w.raiseAlways = !!always;
          }
        }
      }
      // Ada Lovelace's east wall, with the flight against it on the Hall's side: as tall as the outer walls while at the
      // back (seen from inside Ada Lovelace it hides the flight; the plan's inner walls are low)
      for (const w of solids) {
        if (w.kind !== "box" || !w.wall || w.n || w.b[4] > 0.01) continue;
        const [a, b, c, d] = w.b,
          tol = 0.05 * M;
        if (a <= 16.4 * M + tol && c >= 16.4 * M - tol && c - a < 0.5 * M && b >= 10.1 * M - tol && d <= 19.6 * M + tol)
          w.n = [1, 0];
      }
      // (the corner it ends in, on the south outer wall, rises with it as with that wall: the wall's end stood a
      // thickness short of the building's corner, the corner low under it)
      for (const w of solids) {
        if (w.kind !== "box" || !w.wall || !w.joins || !w.n || w.n2 || w.b[4] > 0.01) continue;
        const [a, b, c, d] = w.b,
          tol = 0.05 * M;
        if (a <= 16.4 * M + tol && c >= 16.4 * M - tol && b >= 19.6 * M - 0.3 && d <= 19.6 * M + 0.3) w.n2 = [1, 0];
      }
      // and where the flight stands against it (its top, y 12.2 m, to its foot) as high as the storey however the camera
      // stands: the flight goes up to 2.4 m, over a low wall it stood out over Ada Lovelace's floor
      const [fy0, fy1] = [12.2 * M, 16.4 * M];
      for (const w of [...solids]) {
        if (w.kind !== "box" || !w.wall || !w.n || w.n[0] !== 1 || w.b[4] > 0.01) continue;
        const [a, b, c, d, z0, z1] = w.b;
        if (!(a <= 16.4 * M + 0.05 * M && c >= 16.4 * M - 0.05 * M) || d <= fy0 || b >= fy1) continue;
        const parts = [
          [b, Math.max(b, fy0), false],
          [Math.max(b, fy0), Math.min(d, fy1), true],
          [Math.min(d, fy1), d, false],
        ].filter(([p, q]) => q - p > 0.001);
        solids.splice(
          solids.indexOf(w),
          1,
          ...parts.map(([p, q, tall]) => ({
            ...w,
            b: [a, p, c, q, z0, z1],
            ...(tall ? { tall: true, joins: null } : {}),
          })),
        );
      }
    }
    if (BOOTHS) {
      solids.push(...BOOTHS.solids);
      for (const b of BOOTHS.blockers) L.objects.push({ piece: "booths", room: "general-ln", ...b, noDraw: true });
      // two people can sit on each booth's seat
      for (const p of BOOTHS.seats) L.spots.push({ kind: "desk", room: "general-ln", ...p });
    }
    if (n === 1) {
      const sofa = X.SOFA;
      solids.push(...sofa.pieces);
      // (a place kept for one of the residents: standing by the middle of the S, in front of its seat on the side looking
      // at the camera as it opens)
      L.bySofa = sofa.seat(0.55, -1, 1.3);
      for (const b of sofa.blockers) L.objects.push({ piece: "hall-sofa", room: "general-s", ...b, noDraw: true });
      // a place to stand that is now under the sofa is gone
      const under = (i, j) =>
        sofa.blockers.some(b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3);
      L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
      // places to sit on it, along both sides, a body's width apart (sitting there, the sofa's own pose: paint.js),
      // facing out from the back; none just behind the resident standing by its middle
      for (const side of [-1, 1])
        for (let f = 0.08; f < 0.95; f += 0.105) {
          if (side === -1 && Math.abs(f - 0.55) < 0.06) continue;
          const s = sofa.seat(f, side, 0.5),
            [fi, fj] = s.face,
            flip = Math.abs(fi) > Math.abs(fj);
          if (L.spots.some(q => q.sofa && Math.hypot(q.i - s.i, q.j - s.j) < 0.55)) continue;
          L.spots.push({
            kind: "desk",
            room: "general-s",
            i: s.i,
            j: s.j,
            flip,
            back: (flip ? fi : fj) < 0,
            sofa: true,
          });
        }
    }
    if (X.SCREEN) {
      solids.push(X.SCREEN.piece, X.RACK.piece);
      const bl = [...X.SCREEN.blockers, ...X.RACK.blockers];
      for (const b of bl)
        L.objects.push({ piece: "screen", room: b.cj < COLUMN2.y0 * M ? "hall2-e" : "hall2-s", ...b, noDraw: true });
      const under = (i, j) => bl.some(b => Math.abs(i - b.ci) < b.L / 2 + 0.3 && Math.abs(j - b.cj) < b.D / 2 + 0.3);
      L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
    }
    if (X.TECH) {
      // floor 1: the technical support corner (techsupport.js) where a desk with a lamp, a desk with a monitor, two
      // bookshelves and a chair stood, by the Kitchen's west wall
      const T = X.TECH,
        chair = { piece: "chair", ...T.chair, room: "general", flip: false, filter: CHAIR_GREY };
      for (const bl of T.blockers) L.objects.push({ piece: "tech", room: "general", ...bl, noDraw: true });
      const under = (i, j) =>
        T.blockers.some(q => Math.abs(i - q.ci) < q.L / 2 + 0.3 && Math.abs(j - q.cj) < q.D / 2 + 0.3);
      L.spots = L.spots.filter(sp => !under(sp.i, sp.j));
      // its chair is somewhere to sit too: looking north, at the window desk
      const spot = { kind: "desk", room: "general", flip: false, back: true, i: chair.ci, j: chair.cj - 0.04 * M };
      L.spots.push(spot);
      sitPlaces.push(spot);
      solids.push(...T.pieces, ...T.boxes, ...chairOf(chair));
      L.objects.push(chair);
    }
    if (LEC) {
      solids.push(...LEC.solids);
      flats.push(...LEC.flats);
    }
    if (STU) {
      solids.push(...STU.solids);
      flats.push(...STU.flats);
    }
    if (LIB) {
      solids.push(...LIB.solids);
      flats.push(...LIB.flats);
    }
    if (HOP) {
      solids.push(...HOP.solids);
      flats.push(...HOP.flats);
    }
    if (KN) {
      solids.push(...KN.solids);
      flats.push(...KN.flats);
    }
    if (CS) {
      solids.push(...CS.solids);
      flats.push(...CS.flats);
    }
    if (BAY) {
      solids.push(...BAY.solids);
      flats.push(...BAY.flats);
    }
    if (X.STAIRS2) solids.push(...X.STAIRS2.pieces);
    if (SIR) {
      solids.push(...SIR.solids);
      flats.push(...SIR.flats);
    }
    if (SH) {
      solids.push(...SH.solids);
      flats.push(...SH.flats);
    }
    if (TU) {
      solids.push(...TU.solids);
      flats.push(...TU.flats);
    }
    if (PX) {
      solids.push(...PX.solids);
      flats.push(...PX.flats);
    }
    if (DVR) {
      solids.push(...DVR.solids);
      flats.push(...DVR.flats);
    }
    if (KI) {
      solids.push(...KI.solids);
      flats.push(...KI.flats);
    }
    if (HACK) solids.push(...HACK.solids);
    for (const r of locked) {
      const t = WALL_T / 2,
        b = [r.i0 + t, r.j0 + t, r.i0 + r.w - t, r.j0 + r.d - t];
      solids.push({ kind: "box", b: [...b, 0, WALL_H], c: LID, cut: 0, roof: ROOFS, block: true });
      solids.push(padlock((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, WALL_H, Math.min(r.w, r.d)));
    }
    const xs = L.rooms.flatMap(r => [r.i0, r.i0 + r.w]),
      ys = L.rooms.flatMap(r => [r.j0, r.j0 + r.d]);
    const centre = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    // the laptops, found by the tile the person using one sits on (0.4 to 0.75 tiles from it, on its face side)
    const laptops = new Map();
    const addLap = l => {
      const key = `${Math.floor(l.user[0])}|${Math.floor(l.user[1])}`;
      if (!laptops.has(key)) laptops.set(key, []);
      laptops.get(key).push(l);
    };
    for (const t of solids) if (t.kind === "table") for (const { l } of t.laps) addLap(l);
    for (const t of solids) if (t.kind === "mesh" && t.laps) t.laps.forEach(addLap);
    // name plates for places that are not rooms of their own (metres; z: how high over the floor the plate hangs)
    const marks =
      n === 1
        ? [
            { x: 20.4, y: 1.1, z: 1.5, name: "CEO" },
            { x: 24.0, y: 0.45, z: 1.5, name: "Technical Specialist" },
          ]
        : [];
    // (where people leave the floor and come in: the main door on the first, the stairs on the second)
    const crowd = createCrowd(L, robots, Math.random, EXITS[n], e => logEvent(n, e), stairsOf(n));
    for (const rb of robots.slice(once)) rb.wait = Math.random() * 12; // (?stress: the copies come apart soon)
    glassEnds(solids);
    linkWalls(solids);
    return {
      n,
      L,
      marks,
      solids,
      flats,
      robots,
      crowd,
      laptops,
      centre,
      views: new Map(),
      heightAt: LEC ? LEC.heightAt : () => 0,
    };
  }
  return buildFloor;
}
