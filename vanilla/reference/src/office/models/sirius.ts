// @ts-nocheck
// Meeting room Sirius (the plan's Meeting room 3 on the second floor) for v2, as in its photos (docs/sirius). Sizes in
// metres; the room is x 12.7..16.85, y 7.7..11.1.
// - the west wall (to Darth Vader) is the room's board: white paint the markers write on, grey wiped smudges over it,
//   the black vent high up by the south corner, a notice and the small black shelf of markers under it, a socket; it
//   runs straight (no column stands out of it on this side: Darth Vader's green column stays in that room);
// - glass round the rest: clear onto the hallway on the north (the door at its west end with its long black handle,
//   "SIRIUS" on it, read from left to right from either side), clear onto the bay on the east (the plan's glass), frosted on the
//   south over the void (to 1.5 m, a smoked band over it, clear above; a black rail at the floor);
// - the long white table on two black square frames, three black cantilever chairs on each long side (chair.js);
// - the floor big dark tiles.
// The papers and the tissues on the table come and go: they are left out. The wall's lining rises and sinks with the
// camera like the outer walls; what is on it shows while it stands up to it (decal.js). Every piece of furniture is one
// whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { boxMesh } from "./stairs";
import { decal } from "./decal";
import { pane, mark } from "./glass";

const X0 = 12.7,
  X1 = 16.85,
  Y0 = 7.7,
  Y1 = 11.1,
  FACE = 0.07,
  L = 0.015;
const WF = X0 + FACE,
  EF = X1 - 0.05,
  NF = Y0 + 0.05,
  G0 = 11.06,
  G1 = 11.12;
const BANDS = [
  [0, 1.0],
  [1.0, 1.35],
  [1.35, 1.7],
  [1.7, 2.05],
  [2.05, 2.38],
];
const GLASS = [WF, X1 - 0.069]; // the south glass (up to the wall by the stairs)
const TABLE = [13.65, 16.05, 8.95, 9.85],
  CHAIR_X = [14.15, 14.85, 15.55],
  CHAIR_Y = [8.61, 10.19];
const DOOR_HANDLE = 13.05,
  FRAME = [26, 26, 29],
  SKIRT = [108, 102, 96],
  BOARD = [244, 244, 241];

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function makeSirius(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) =>
    boxes.push({
      b: [
        T(Math.min(x0, x1)),
        T(Math.min(y0, y1)),
        T(Math.max(x0, x1)),
        T(Math.max(y0, y1)),
        T(Math.min(z0, z1)),
        T(Math.max(z0, z1)),
      ],
      rgb,
      ...extra,
    });
  const whole = (extra = {}) => {
    const p = { ...boxMesh(boxes), ...extra };
    boxes = [];
    return p;
  };
  const box = (x0, x1, y0, y1, z0, z1, c, extra = {}) => ({
    kind: "box",
    b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)],
    c,
    cut: 0,
    ...extra,
  });
  const solids = [],
    walls = [],
    blockers = [],
    flats = [],
    chairs = [],
    places = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });
  const onWall = n => {
    const all = boxes;
    boxes = [];
    for (const [z0, z1] of BANDS) {
      for (const bx of all) {
        const lo = Math.max(bx.b[4], T(z0)),
          hi = Math.min(bx.b[5], T(z1));
        if (hi > lo + 1e-6) boxes.push({ ...bx, b: [bx.b[0], bx.b[1], bx.b[2], bx.b[3], lo, hi] });
      }
      if (boxes.length) {
        solids.push(decal(boxes, n, T(0.01)));
        boxes = [];
      }
    }
  };

  // --- the floor: big dark tiles, mottled a little
  flats.push({ b: [T(WF), T(NF), T(EF), T(G0)], c: "#55504c" });
  const fr = seeded(404);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < G0 - 0.05; y += 0.6) {
      if (fr() < 0.45)
        flats.push({
          b: [
            T(x + 0.1 + fr() * 0.2),
            T(y + 0.08 + fr() * 0.2),
            T(Math.min(EF, x + 0.35 + fr() * 0.2)),
            T(Math.min(G0, y + 0.3 + fr() * 0.2)),
          ],
          c: fr() < 0.5 ? "#5b5550" : "#4f4a46",
        });
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(G0)], c: "#46413e" });
  for (let y = NF + 0.6; y < G0; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#46413e" });

  // --- the lining: the board wall on the west (the glass on the south line is a pane, below)
  walls.push(box(WF, WF + L, NF, G0, 0, 1, "#f3f3f0", { wall: true, n: [-1, 0] }));

  // --- the board wall: the white skin, the skirting, the wiped smudges, the vent, the notice, the marker shelf, a socket
  {
    const f = WF + L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, G0, 0, 2.38, 0, 0.001, BOARD);
    at(NF, G0, 0, 0.07, 0.001, 0.008, SKIRT);
    // smudges: soft grey patches where the board was wiped, more of them low and in the middle
    const r = seeded(77),
      marks = [];
    for (let k = 0; k < 26; k++) {
      const y0 = NF + 0.2 + r() * (G0 - NF - 0.6),
        z0 = 0.7 + r() * 1.25,
        w = 0.08 + r() * 0.35,
        h = 0.03 + r() * 0.09;
      const m = [y0, y0 + w, z0, z0 + h];
      if (marks.some(q => q[0] < m[1] && m[0] < q[1] && q[2] < m[3] && m[2] < q[3])) continue;
      marks.push(m);
      at(m[0], m[1], m[2], m[3], 0.001, 0.0015, r() < 0.6 ? [237, 237, 234] : [230, 230, 226]);
    }
    // by the south corner: the vent high up (its slats), the notice, the shelf of markers under it
    at(10.5, 10.74, 1.96, 2.16, 0.001, 0.012, [24, 24, 27]);
    for (let z = 1.985; z < 2.14; z += 0.03) at(10.52, 10.72, z, z + 0.008, 0.012, 0.014, [52, 52, 56]);
    at(10.74, 10.92, 1.42, 1.66, 0.001, 0.003, [250, 250, 248]);
    for (let z = 1.46; z < 1.62; z += 0.025) at(10.76, 10.9, z, z + 0.007, 0.003, 0.004, [110, 110, 116]);
    at(10.72, 10.94, 1.18, 1.21, 0.001, 0.08, [26, 26, 29]); // the shelf
    for (const [y, c] of /** @type {[number, number[]][]} */ ([
      [10.75, [30, 60, 160]],
      [10.79, [30, 30, 34]],
      [10.83, [190, 40, 40]],
      [10.87, [40, 130, 70]],
    ]))
      at(y, y + 0.022, 1.21, 1.33, 0.02, 0.042, c);
    at(9.38, 9.5, 0.32, 0.4, 0.001, 0.012, [246, 246, 244]); // the socket
    onWall([-1, 0]);
  }
  // --- the south glass (glass.js, the same from both sides): the black rail at the floor, frosted to 1.5 m, the smoked
  // band over it, clear above, the joints
  {
    const [a, b] = GLASS,
      joints = [];
    for (let x = a + 1.35; x < b - 0.2; x += 1.35) joints.push([x - 0.005, x + 0.005, [120, 132, 130]]);
    solids.push(
      pane(M, {
        ax: 1,
        c: (G0 + G1) / 2,
        lo: a,
        hi: b,
        t: G1 - G0,
        n: [0, 1],
        tint: "#cdd9d6",
        bands: [
          { z0: 0.05, z1: 1.5, c: [192, 208, 204] },
          { z0: 1.5, z1: 1.62, c: [148, 160, 158], a: 0.7 },
        ],
        bottom: 0.05,
        posts: joints,
      }),
    );
  }
  // on the hallway's glass (the plan's): the door's long handle (on both faces), "SIRIUS" on the door, read from left to
  // right from either side
  const marks = [
    mark(M, {
      ax: 1,
      c: Y0,
      u: DOOR_HANDLE,
      handles: [{ u: DOOR_HANDLE, z0: 0.7, z1: 1.2 }],
      texts: [{ text: "SIRIUS", u0: 13.25, u1: 14.05, top: 1.2, q: 0.022, c: [236, 240, 240] }],
    }),
  ];

  // --- the table: a white top on two black frames of square tube (the uprights, a bar on the floor and one under the
  // top, set in from the ends), a bar along under the middle
  {
    const [x0, x1, y0, y1] = TABLE,
      h = 0.74,
      t = 0.04;
    B(x0, x1, y0, y1, h - 0.03, h, [245, 244, 240], { edge: "rgba(172,170,164,.9)" });
    for (const fx of [x0 + 0.25, x1 - 0.25 - t]) {
      B(fx, fx + t, y0 + 0.06, y1 - 0.06, 0, t, FRAME); // on the floor
      B(fx, fx + t, y0 + 0.06, y1 - 0.06, h - 0.03 - t, h - 0.03, FRAME); // under the top
      for (const fy of [y0 + 0.06, y1 - 0.06 - t]) B(fx, fx + t, fy, fy + t, t, h - 0.03 - t, FRAME); // the uprights
    }
    const ym = (y0 + y1) / 2;
    B(x0 + 0.25 + t, x1 - 0.25 - t, ym - 0.02, ym + 0.02, h - 0.03 - t, h - 0.03, FRAME);
    solids.push(whole());
    block(x0, x1, y0, y1);
    for (const x of CHAIR_X)
      for (const [cy, north] of /** @type {[number, boolean][]} */ ([
        [CHAIR_Y[0], true],
        [CHAIR_Y[1], false],
      ])) {
        chairs.push({ ci: T(x), cj: T(cy), L: T(0.42), D: T(0.42), style: "cantilever", black: true });
        // the place: the sitter looks at the table (north of it: south, +j; south of it: north, -j)
        places.push({ kind: "desk", i: T(x), j: T(cy + (north ? 0.15 : -0.04)), flip: false, back: !north });
      }
  }

  return {
    solids: [...solids, ...walls],
    flats,
    blockers,
    chairs,
    places,
    marks,
    area: [T(X0), T(Y0), T(X1), T(Y1)],
    // the south line's stretch that is glass, not wall (x from, to, y); the wall's face on Darth Vader's side (that
    // room's column stops there)
    glassLine: [T(GLASS[0]), T(GLASS[1]), T(Y1)],
    wallFace: T(X0 - 0.069),
  };
}
