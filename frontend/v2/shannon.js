// Аудитория Claude Shannon (the plan's Classroom 2 on the second floor, with the open end of the hallway south of it)
// for v2, as in its photos (docs/claude-shannon). Sizes in metres; the room is x 24.9..30.7, y 0..8.93: its west wall
// (to Donald Knuth, since that room's renovation) and the glass partition go on in one line; the way in is the glass
// door at the partition's south end.
// - the class looks south (as the user turned it): six rows of three desks for two, the chairs on the north side;
//   the desks of the middle column on black Z frames, the others folding training tables (white legs on castors, the
//   white panel on the side away from the class); grey-mesh nesting chairs (chair.js), some of them black; a laptop in
//   front of each chair while someone sits there; the teacher's table in the south-east corner (the green box of
//   tissues), the black office chair behind it;
// - the south wall: the whiteboard of four panels (the end ones narrower), the pilaster in the corner by the glass door
//   with the notice and the green sanitiser;
// - the east wall: the portrait of Claude Shannon painted on it, as in its photo (grey hair, the face turned a little,
//   a dark navy suit, a white shirt and a blue tie, an open red book held in both hands, the watch, a mauve wash round
//   his right side), his name in thin letters beside him ("C", "LAUDE" stepping down his shoulder, "SHANNON" straight
//   down);
// - the north wall: the column near the west corner standing out of it, the narrow recess ("the pit") between it and
//   the west wall (the first desk of the west column in front of both, its chairs between), the windows behind three
//   dark grey roller blinds from the column on, the dome camera; the black duct along the top of the west wall;
// - the glass partition on the west, south of the wall: the door frosted all over with its long black handle,
//   "CLAUDE SHANNON" etched on it (read from left to right from either side), the fixed glass frosted in a band with a
//   darker stripe, clear by the door's post;
// - the floor big dark tiles, a little mottled; a dark grey skirting.
// The walls' linings rise and sink with the camera like the outer walls; what is on them shows while they stand up to it
// (decal.js). Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";
import { windowParts } from "./windows.js";
import { pane, FROST } from "./glass.js";

const WHITE = [240, 240, 238],
  LEG = [232, 232, 230],
  CASTER = [40, 40, 44],
  KNOB = [92, 94, 100],
  PANEL = [234, 234, 232];
const FRAME = [26, 26, 29],
  SKIRT = [104, 98, 94],
  PLASTER = [238, 236, 230];
// (the wall stands on x 24.9 north of y 6.13, the glass south of it)
const X0 = 24.9,
  X1 = 30.7,
  Y1 = 8.93,
  YC = 6.13,
  GX = X0,
  FACE = 0.07,
  L = 0.015;
const WF = X0 + FACE,
  EF = X1 - FACE,
  NF = FACE,
  SF = Y1 - FACE,
  G0 = GX - 0.03,
  G1 = GX + 0.03;
const BANDS = [
  [0, 1.0],
  [1.0, 1.35],
  [1.35, 1.7],
  [1.7, 2.05],
  [2.05, 2.38],
];
// the column near the west corner of the north wall (wide, as in its photo), the recess between it and the west wall;
// it stands out no further than the first row's chairs leave room for
const COL = [25.42, 26.3],
  COL_D = 0.45;
const BLINDS = [
  [26.5, 27.6],
  [27.64, 28.74],
  [28.78, 29.88],
];
// the glass partition (y along it): the post by the door, the door to the corner, the pilaster east of it
const POST = [7.68, 7.74],
  CLEAR = 7.25,
  PIL = [G1 + 0.07, 25.32],
  PIL_D = 0.15;
// the desks (the plan's, as the user turned them), the teacher's table, the portrait's box on the east wall
const ROWS = [1.0, 2.15, 3.3, 4.45, 5.6, 6.75],
  COLS = [25.9, 27.8, 29.7];
const TEACHER = [29.75, 7.85];
const PY = 2.2,
  PZ = 0.92,
  PW = 1.24,
  PH = 1.3,
  PCELL = 0.014;

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const GLYPH = {
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
};
const inEll = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
const inPoly = (u, v, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ui, vi] = pts[i],
      [uj, vj] = pts[j];
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) c = !c;
  }
  return c;
};
// distance from (u, v) to the segment a-b
const toSeg = /** @param {any} u @param {any} v @param {any[]} p2 @param {any[]} p3 */ (u, v, [au, av], [bu, bv]) => {
  const du = bu - au,
    dv = bv - av,
    t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)));
  return Math.hypot(u - au - t * du, v - av - t * dv);
};

// --- the portrait, its outlines read off the photo of the wall: u to the right as seen from the room, v up, metres
// (1.24 x 1.3); null where the wall shows
const SKIN = [204, 138, 60],
  SKIN_D = [172, 106, 44],
  SKIN_L = [226, 168, 90],
  SKIN_S = [140, 82, 34];
const HAIR = [128, 128, 132],
  HAIR_D = [70, 70, 76],
  HAIR_L = [190, 190, 194];
const NAVY = [
  [24, 30, 60],
  [34, 42, 80],
  [16, 20, 44],
  [20, 25, 52],
];
const PAGE = [
    [244, 228, 228],
    [230, 206, 210],
    [212, 182, 188],
  ],
  RED = [
    [204, 34, 28],
    [226, 58, 42],
    [160, 22, 20],
  ];
const WASHC = [
  [218, 194, 198],
  [206, 178, 186],
];
const HEAD = [
  [0.508, 1.1],
  [0.515, 1.19],
  [0.565, 1.255],
  [0.645, 1.295],
  [0.73, 1.285],
  [0.795, 1.24],
  [0.825, 1.17],
  [0.83, 1.09],
  [0.8, 1.02],
  [0.55, 0.96],
];
const FACE_P = [
  [0.535, 1.15],
  [0.6, 1.178],
  [0.66, 1.192],
  [0.74, 1.18],
  [0.79, 1.15],
  [0.805, 1.09],
  [0.815, 1.02],
  [0.845, 0.975],
  [0.852, 0.925],
  [0.812, 0.865],
  [0.775, 0.82],
  [0.73, 0.8],
  [0.67, 0.83],
  [0.615, 0.885],
  [0.57, 0.945],
  [0.545, 1.0],
  [0.532, 1.08],
];
const NECK = [
  [0.73, 0.8],
  [0.81, 0.86],
  [0.855, 0.92],
  [0.885, 0.87],
  [0.86, 0.83],
  [0.8, 0.78],
  [0.74, 0.77],
];
const SHIRT = [
  [0.715, 0.79],
  [0.8, 0.84],
  [0.855, 0.92],
  [0.885, 0.85],
  [0.775, 0.67],
  [0.7, 0.51],
  [0.688, 0.6],
  [0.7, 0.74],
];
const TIE = [
  [0.745, 0.757],
  [0.776, 0.752],
  [0.77, 0.69],
  [0.745, 0.59],
  [0.727, 0.578],
  [0.738, 0.69],
];
const BODY = [
  [0.61, 0.7],
  [0.72, 0.79],
  [0.88, 0.88],
  [0.98, 0.87],
  [1.11, 0.835],
  [1.165, 0.78],
  [1.185, 0.68],
  [1.185, 0.35],
  [1.165, 0.07],
  [1.13, 0.04],
  [0.76, 0.005],
  [0.75, 0.12],
  [0.62, 0.2],
  [0.4, 0.255],
  [0.39, 0.325],
  [0.55, 0.36],
  [0.565, 0.45],
  [0.575, 0.6],
];
const PAGES = [
  [0.006, 0.285],
  [0.2, 0.3],
  [0.4, 0.272],
  [0.6, 0.258],
  [0.93, 0.215],
  [0.77, 0.19],
  [0.55, 0.172],
  [0.3, 0.142],
  [0.2, 0.18],
  [0.05, 0.25],
];
const COVER = [
  [-0.004, 0.29],
  [0.2, 0.3],
  [0.4, 0.272],
  [0.6, 0.258],
  [0.94, 0.215],
  [0.9, 0.185],
  [0.76, 0.155],
  [0.44, 0.08],
  [0.27, 0.055],
  [0.05, 0.205],
];
const HAND_UP = [
  [0.233, 0.301],
  [0.273, 0.321],
  [0.341, 0.326],
  [0.38, 0.322],
  [0.387, 0.27],
  [0.319, 0.256],
  [0.25, 0.285],
];
const HAND_LOW = [
  [0.284, 0.114],
  [0.398, 0.142],
  [0.546, 0.125],
  [0.694, 0.105],
  [0.7, 0.034],
  [0.637, 0.014],
  [0.489, 0.02],
  [0.375, 0.065],
  [0.296, 0.085],
];
const WASH = [
  [0.54, 0.62],
  [0.55, 0.8],
  [0.6, 0.86],
  [0.68, 0.84],
  [0.76, 0.87],
  [0.81, 0.92],
  [0.84, 1.06],
  [0.9, 1.06],
  [0.93, 0.97],
  [1.0, 0.915],
  [1.12, 0.885],
  [1.205, 0.845],
  [1.228, 0.74],
  [1.232, 0.4],
  [1.218, 0.08],
  [1.17, 0.012],
  [1.05, -0.005],
  [0.95, 0.04],
  [0.8, 0.1],
  [0.6, 0.38],
];
/** @type {[number[], number[]]} */
const LAPEL_R = [
    [0.92, 0.845],
    [0.72, 0.51],
  ],
  /** @type {[number[], number[]]} */
  LAPEL_L = [
    [0.655, 0.75],
    [0.69, 0.51],
  ],
  /** @type {[number[], number[]]} */
  ARM = [
    [0.62, 0.69],
    [0.6, 0.36],
  ];
// the face's own frame (it leans: the eye on the left lower): from between the eyes, s along the eyes, t up the face
const FO = [0.6485, 1.0285],
  FE1 = [0.923, 0.385],
  FE2 = [-0.385, 0.923];
function portrait(u, v) {
  const n = Math.sin(u * 41 + v * 15) * Math.sin(u * 17 - v * 33) + Math.sin((u + v) * 59) * 0.5;
  // the lower hand under the book (its fingers over the red cover), the watch and the cuff at its wrist
  if (u > 0.688 && u < 0.734 && v < 0.105) return Math.abs(v - 0.05) < 0.012 ? [168, 170, 176] : [84, 86, 92];
  if (u >= 0.734 && u < 0.752 && v < 0.115) return [244, 244, 240];
  if (inPoly(u, v, HAND_LOW))
    return toSeg(u, v, [0.3, 0.1], [0.5, 0.09]) < 0.008 || toSeg(u, v, [0.4, 0.13], [0.55, 0.11]) < 0.007
      ? SKIN_D
      : n > 0.35
        ? SKIN_L
        : SKIN;
  // the upper hand on the pages, its white cuff, the navy sleeve behind
  if (inPoly(u, v, HAND_UP)) return toSeg(u, v, [0.26, 0.3], [0.37, 0.3]) < 0.006 ? SKIN_D : n > 0.2 ? SKIN_L : SKIN;
  if (u > 0.38 && u < 0.41 && v > 0.258 && v < 0.33) return [244, 244, 240];
  // the book: the pages (their edges in lines) over the red cover
  if (inPoly(u, v, PAGES)) {
    const e = Math.abs(((v - 0.142 - (u - 0.3) * 0.11) * 160) % 2);
    return u > 0.3 && e < 0.25 ? PAGE[2] : n > 0.3 ? PAGE[0] : PAGE[1];
  }
  if (inPoly(u, v, COVER))
    return toSeg(u, v, [0.0, 0.285], [0.28, 0.068]) < 0.012 ? RED[2] : n > 0.35 ? RED[1] : RED[0];
  // the head: the ear, the face (the brows, the eyes, the nose, the mouth, its shadows), the grey hair round it
  if (inEll(u, v, 0.838, 1.035, 0.022, 0.045)) return inEll(u, v, 0.84, 1.035, 0.01, 0.03) ? SKIN_S : SKIN_D;
  if (inPoly(u, v, FACE_P)) {
    const pu = u - FO[0],
      pv = v - FO[1],
      s = pu * FE1[0] + pv * FE1[1],
      t = pu * FE2[0] + pv * FE2[1];
    for (const es of [-0.056, 0.056]) {
      const ds = s - es;
      if (t > 0.028 && t < 0.046 - Math.abs(ds) * 0.25 && Math.abs(ds) < 0.036) return [72, 46, 30]; // the brows
      if (Math.abs(ds) < 0.026 && t > 0.008 && t < 0.016) return [70, 44, 30]; // the lids
      if (Math.abs(ds - 0.003) < 0.009 && Math.abs(t) < 0.009)
        return Math.abs(ds - 0.003) < 0.004 ? [30, 30, 36] : [82, 104, 134]; // the eyes
      if (Math.abs(ds) < 0.024 && Math.abs(t) < 0.008) return [236, 226, 214];
      if (Math.abs(ds) < 0.026 && t > -0.022 && t < -0.01) return SKIN_D; // under the eyes
    }
    if (t < -0.105 && t > -0.122 && Math.abs(s - 0.004) < 0.022) return SKIN_S; // the nostrils
    if (t < -0.01 && t > -0.105 && s > -0.016 && s < -0.002) return SKIN_D; // the nose's side
    if (Math.abs(t + 0.153) < 0.007 && Math.abs(s) < 0.036) return [126, 62, 46]; // the mouth
    if (Math.abs(t + 0.176) < 0.006 && Math.abs(s) < 0.02) return SKIN_D; // under the lip
    if (s > 0.1 || t < -0.205 || (s > 0.07 && t < -0.05)) return n > 0.4 ? SKIN : SKIN_D; // the shaded side, the jaw
    if (s < -0.1 && t > -0.12) return n > -0.3 ? SKIN_L : SKIN; // the lit cheek
    return n > 0.55 ? SKIN_L : n < -0.6 ? SKIN_D : SKIN;
  }
  if (inPoly(u, v, HEAD)) {
    const streak = Math.sin(u * 140 + v * 60 + Math.sin(v * 31) * 2);
    if (
      inPoly(
        u,
        v,
        FACE_P.map(([a, b]) => [a + (a - 0.67) * 0.08, b + (b - 1.0) * 0.08]),
      )
    )
      return HAIR_D; // its shade round the face
    return streak > 0.7 ? HAIR_L : streak < -0.75 || u > 0.8 ? HAIR_D : HAIR;
  }
  // the neck in its shadow, the white collar and the shirt, the blue tie
  if (inPoly(u, v, TIE)) return v > 0.72 ? [26, 58, 140] : n > 0.3 ? [56, 100, 196] : [36, 78, 170];
  if (inPoly(u, v, SHIRT)) return toSeg(u, v, [0.72, 0.79], [0.775, 0.72]) < 0.006 ? [196, 196, 196] : [246, 246, 242];
  if (inPoly(u, v, NECK)) return SKIN_S;
  // the suit: its folds, the lapels' edges, the pocket, the sleeve against the body
  if (inPoly(u, v, BODY)) {
    if (toSeg(u, v, ...LAPEL_R) < 0.006 || toSeg(u, v, ...LAPEL_L) < 0.005 || toSeg(u, v, ...ARM) < 0.005)
      return NAVY[2];
    if (u > 0.79 && u < 0.93 && Math.abs(v - 0.478 + (u - 0.79) * 0.05) < 0.008) return NAVY[1];
    if (u > 1.15 || toSeg(u, v, [0.62, 0.36], [0.75, 0.12]) < 0.02) return NAVY[2]; // the shaded edges
    const fold = Math.sin(u * 26 - v * 17 + Math.sin(v * 9) * 1.5);
    return fold > 0.9 ? NAVY[1] : fold < -0.92 ? NAVY[3] : NAVY[0];
  }
  // the signature in the corner of the wash, the wash with its ragged edge
  if (u > 1.07 && u < 1.12 && Math.abs(v - 0.085 - (u - 1.07) * 0.3) < 0.006) return [120, 110, 120];
  if (inPoly(u + 0.012 * Math.sin(v * 53 + u * 7), v + 0.012 * Math.sin(u * 47), WASH))
    return n > 0 ? WASHC[0] : WASHC[1];
  return null;
}
// the name beside him: "C" over his shoulder, "LAUDE" stepping down it, "SHANNON" straight down (u, v of each letter's
// top left), the strokes thin
/** @type {[string, number, number][]} */
const NAME = [
  ["C", 0.876, 1.052],
  ["L", 0.91, 0.961],
  ["A", 0.946, 0.916],
  ["U", 1.0, 0.887],
  ["D", 1.062, 0.876],
  ["E", 1.135, 0.842],
  ..."SHANNON".split("").map((c, k) => /** @type {[string, number, number]} */ ([c, 1.186, 0.751 - k * 0.074])),
];
const NQ = [0.007, 0.0075];

export function makeShannon(M) {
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
    chairs = [];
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
  const paint = (cols, rows, p, colour, put) => {
    for (let r = 0; r < rows; r++) {
      let start = 0,
        cur = null;
      for (let c = 0; c <= cols; c++) {
        const col = c < cols ? colour((c + 0.5) * p, (r + 0.5) * p) : null;
        const same = col && cur && col[0] === cur[0] && col[1] === cur[1] && col[2] === cur[2];
        if (!same) {
          if (cur) put(start * p, c * p, r * p, (r + 1) * p, cur);
          start = c;
          cur = col;
        }
      }
    }
  };

  // --- the floor: big dark tiles, mottled a little, their seams darker (the room and the hallway's end alike); the
  // recess in its shade
  const fr = seeded(212);
  for (const [x0, y0, x1, y1] of [[G1, NF, EF, SF]]) {
    flats.push({ b: [T(x0), T(y0), T(x1), T(y1)], c: "#57514d" });
    for (let x = x0; x < x1 - 0.05; x += 0.6)
      for (let y = y0; y < y1 - 0.05; y += 0.6) {
        if (fr() < 0.45)
          flats.push({
            b: [
              T(x + 0.1 + fr() * 0.2),
              T(y + 0.08 + fr() * 0.2),
              T(Math.min(x1, x + 0.35 + fr() * 0.2)),
              T(Math.min(y1, y + 0.3 + fr() * 0.2)),
            ],
            c: fr() < 0.5 ? "#5d5752" : "#514b47",
          });
      }
  }
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(SF)], c: "#48433f" });
  for (let y = NF + 0.6; y < SF; y += 0.6)
    flats.push({ b: [T(y < YC ? WF : G1), T(y), T(EF), T(y + 0.012)], c: "#48433f" });
  // the pit between the column and the west wall in its shade, darker to the back
  flats.push(
    { b: [T(WF), T(NF), T(COL[0]), T(COL_D)], c: "#45403c" },
    { b: [T(WF), T(NF), T(COL[0]), T(NF + 0.22)], c: "#3c3734" },
  );

  // --- the walls' linings, the column (the glass partition is a pane, below)
  const N = { wall: true, n: [0, -1] };
  walls.push(
    box(WF + L, COL[0], NF, NF + L, 0, 1, "#d6d4ce", N), // the recess's back
    box(COL[0], COL[1], NF, COL_D, 0, 1, "#eeece6", N), // the column
    box(COL[1], EF - L, NF, NF + L, 0, 1, "#ecebe6", N), // the north wall
    box(WF, WF + L, NF, YC, 0, 1, "#ebe9e3", { wall: true, n: [-1, 0] }), // the west wall
    box(EF - L, EF, NF, SF, 0, 1, "#ecebe6", { wall: true, n: [1, 0] }), // the east wall
    box(PIL[0], EF - L, SF - L, SF, 0, 1, "#ecebe6", { wall: true, n: [0, 1] }), // the south wall
  );
  block(WF, COL[1], NF, COL_D);

  // --- the north wall: the recess (its skirting, a socket), the column; the blinds from the column on, the dome camera
  {
    const f = NF + L,
      at = (u0, u1, z0, z1, d0, d1, c, y = f) => B(u0, u1, y + d0, y + d1, z0, z1, c);
    at(WF + L, COL[0], 0, 2.38, 0, 0.001, [214, 212, 206]);
    at(WF + L, COL[0], 0, 0.07, 0.001, 0.008, SKIRT);
    at(COL[0] - 0.2, COL[0] - 0.06, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // a socket by the column
    onWall([0, -1]);
    at(COL[0], COL[1], 0, 2.38, 0, 0.001, [238, 236, 230], COL_D);
    at(COL[0], COL[1], 0, 0.07, 0.001, 0.008, SKIRT, COL_D);
    onWall([0, -1]);
    at(COL[1], EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(COL[1], EF - L, 0, 0.07, 0.001, 0.008, SKIRT);
    windowParts(at, BLINDS[0][0], BLINDS[BLINDS.length - 1][1], 0.001); // the windows, floor to ceiling, the grey blinds down (windows.js)
    at(30.1, 30.22, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]);
    at(30.13, 30.19, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    onWall([0, -1]);
  }
  // --- the west wall: plaster, the skirting, the black duct along its top into the recess, a socket
  {
    const f = WF + L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, COL_D, 0, 2.38, 0, 0.001, [214, 212, 206]); // (in the pit, shaded)
    at(COL_D, YC, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, YC, 0, 0.07, 0.001, 0.008, SKIRT);
    at(NF + L, YC - 0.05, 2.12, 2.36, 0.001, 0.25, [30, 30, 33]); // the duct
    at(2.4, 2.56, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    onWall([-1, 0]);
  }
  // --- the east wall: the portrait, the name beside it, sockets
  {
    const f = EF - L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, SF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, SF - L, 0, 0.07, 0.001, 0.008, SKIRT);
    // (seen from the room the east wall runs to the right as y grows: u -> y = PY + u)
    paint(Math.round(PW / PCELL), Math.round(PH / PCELL), PCELL, portrait, (u0, u1, z0, z1, c) =>
      at(PY + u0, PY + u1, PZ + z0, PZ + z1, 0.001, 0.0025, c),
    );
    for (const [ch, u0, top] of NAME)
      GLYPH[ch].forEach((row, r) =>
        [...row].forEach((v, c) => {
          if (v === "1")
            at(
              PY + u0 + c * NQ[0],
              PY + u0 + (c + 1) * NQ[0],
              PZ + top - (r + 1) * NQ[1],
              PZ + top - r * NQ[1],
              0.0025,
              0.004,
              [58, 54, 54],
            );
        }),
      );
    for (const y of [5.3, 7.6]) {
      at(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    }
    onWall([1, 0]);
  }
  // --- the south wall: the whiteboard of four panels (aluminium edges, a shine, grey smudges), the pilaster in the
  // corner by the door with the notice and the green sanitiser on its bracket, a socket
  {
    const f = SF - L,
      at = (x0, x1, z0, z1, d0, d1, c) => B(x0, x1, f - d1, f - d0, z0, z1, c);
    at(PIL[0], EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(PIL[1], EF - L, 0, 0.07, 0.001, 0.008, SKIRT);
    const panels = [
        [26.0, 26.8],
        [26.81, 27.8],
        [27.81, 28.8],
        [28.81, 29.5],
      ],
      sr = seeded(404);
    for (const [x0, x1] of panels) {
      at(x0, x1, 1.0, 2.12, 0.001, 0.012, [196, 198, 202]);
      at(x0 + 0.015, x1 - 0.015, 1.015, 2.105, 0.012, 0.014, [248, 248, 247]);
      at(x0 + 0.12, x0 + 0.4, 1.86, 1.875, 0.014, 0.015, [232, 235, 239]); // a shine
      for (let k = 0; k < 3; k++) {
        // smudges
        const sx = x0 + 0.05 + sr() * (x1 - x0 - 0.25),
          sz = 1.08 + sr() * 0.65;
        at(sx, sx + 0.06 + sr() * 0.14, sz, sz + 0.03 + sr() * 0.06, 0.014, 0.015, [222, 222, 220]);
      }
    }
    at(25.95, 26.0, 1.2, 1.9, 0.001, 0.002, [214, 212, 206]); // grey along its end
    at(PIL[0], PIL[1], 0, 2.38, 0.001, PIL_D, [240, 238, 232]); // the pilaster
    at(PIL[0], PIL[1], 0, 0.07, PIL_D, PIL_D + 0.007, SKIRT);
    at(PIL[0] + 0.06, PIL[0] + 0.24, 1.42, 1.68, PIL_D, PIL_D + 0.002, [250, 250, 248]); // the notice
    at(PIL[0] + 0.08, PIL[0] + 0.22, 1.63, 1.66, PIL_D + 0.002, PIL_D + 0.003, [40, 60, 120]);
    for (let z = 1.46; z < 1.6; z += 0.028)
      at(PIL[0] + 0.08, PIL[0] + 0.21, z, z + 0.008, PIL_D + 0.002, PIL_D + 0.003, [110, 110, 114]);
    at(PIL[0] + 0.1, PIL[0] + 0.22, 1.02, 1.05, PIL_D, PIL_D + 0.1, [40, 40, 44]); // the sanitiser's bracket
    at(PIL[0] + 0.115, PIL[0] + 0.205, 1.05, 1.24, PIL_D + 0.01, PIL_D + 0.09, [88, 170, 92]);
    at(PIL[0] + 0.14, PIL[0] + 0.18, 1.24, 1.29, PIL_D + 0.03, PIL_D + 0.07, [236, 236, 234]);
    at(30.0, 30.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    onWall([0, 1]);
  }
  // --- the glass partition (glass.js, the same from both sides): the black rails, the post by the door; the door
  // frosted all over, its long handle near the corner, "CLAUDE SHANNON" etched on it (read from left to right from
  // either side); the fixed glass frosted in a band with a darker stripe and a band over it, clear by the post
  solids.push(
    pane(M, {
      ax: 0,
      c: GX,
      lo: YC,
      hi: SF,
      t: G1 - G0,
      n: [-1, 0],
      bands: [
        { u0: YC, u1: CLEAR, z0: 0.3, z1: 1.28, c: FROST },
        { u0: YC, u1: CLEAR, z0: 1.28, z1: 1.42, c: [214, 222, 222] },
        { u0: YC, u1: CLEAR, z0: 1.42, z1: 1.72, c: FROST },
        { u0: POST[1], u1: SF, z0: 0.05, z1: 2.32, c: FROST },
      ],
      bottom: 0.05,
      topRail: 0.06,
      posts: [POST],
      handles: [{ u: 8.6325, z0: 0.42, z1: 1.22 }],
      texts: [
        { text: "SHANNON", u0: 7.8, u1: 8.62, align: "left", top: 1.548, q: 0.02, qz: 0.024, c: [196, 206, 206] },
        { text: "CLAUDE", u0: 7.8, u1: 8.62, align: "left", top: 1.64, q: 0.008, qz: 0.0075, c: [196, 206, 206] },
      ],
    }),
  );

  // --- the desks: a folding training table (white legs on castors, the panel on the south side) or, in the middle column,
  // a white top on black Z frames; a laptop in front of each chair (the sitter north of it)
  const folding = (tx, ty, w, d, h = 0.73) => {
    const x0 = tx - w / 2,
      x1 = tx + w / 2,
      y0 = ty - d / 2,
      y1 = ty + d / 2;
    B(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.06, x1 - 0.1]) {
      B(x, x + 0.04, y0 + 0.02, y1 - 0.02, 0.05, 0.085, LEG);
      for (const y of [y0 + 0.03, y1 - 0.07]) B(x + 0.005, x + 0.035, y, y + 0.04, 0, 0.05, CASTER);
      B(x + 0.005, x + 0.035, ty - 0.02, ty + 0.02, 0.085, h - 0.06, LEG);
      B(x - 0.005, x + 0.045, y0 + 0.04, y1 - 0.04, h - 0.06, h - 0.03, LEG);
      const out = x < tx ? x - 0.017 : x + 0.045;
      B(out, out + 0.012, ty - 0.04, ty + 0.04, h - 0.13, h - 0.05, KNOB);
    }
    B(x0 + 0.13, x1 - 0.13, y1 - 0.04, y1 - 0.025, 0.26, h - 0.06, PANEL);
  };
  const framed = (tx, ty, w, d, h = 0.74) => {
    const x0 = tx - w / 2,
      x1 = tx + w / 2,
      y0 = ty - d / 2,
      y1 = ty + d / 2,
      n = 8;
    B(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(60,60,64,.9)" });
    for (const x of [x0 + 0.05, x1 - 0.08]) {
      B(x, x + 0.03, y0 + 0.02, y1 - 0.02, 0, 0.03, FRAME); // the foot
      B(x, x + 0.03, y0 + 0.02, y1 - 0.02, h - 0.06, h - 0.03, FRAME); // the arm under the top
      B(x, x + 0.03, y1 - 0.05, y1 - 0.02, 0.03, h - 0.06, FRAME); // the upright at the back
      for (let k = 0; k < n; k++) {
        // the slanted one
        const yy = ty - (ty - y0 - 0.02) * ((k + 0.5) / n);
        B(x, x + 0.03, yy - 0.015, yy + 0.015, 0.03 + ((h - 0.09) * k) / n, 0.03 + ((h - 0.09) * (k + 1)) / n, FRAME);
      }
    }
    B(x0 + 0.08, x1 - 0.08, y1 - 0.05, y1 - 0.02, 0.1, 0.13, FRAME); // the bar along the back
  };
  const laptop = (lx, ly, face, h) => {
    // face -1: the sitter north of it (the lid on its south side), +1 south
    const lap = { at: [T(lx), T(ly)], user: [T(lx), T(ly) + face * 0.6], on: false },
      s = -face;
    macbook(B, lx, ly, h, s > 0 ? "s" : "n", { lap }); // a MacBook (laptop.js)
    return lap;
  };
  const rnd = seeded(1948);
  for (const ty of ROWS)
    for (const tx of COLS) {
      const mid = tx === COLS[1],
        h = mid ? 0.74 : 0.73;
      (mid ? framed : folding)(tx, ty, 1.4, 0.4);
      solids.push(whole({ laps: [laptop(tx - 0.35, ty - 0.05, -1, h), laptop(tx + 0.35, ty - 0.05, -1, h)] }));
      block(tx - 0.7, tx + 0.7, ty - 0.2, ty + 0.2);
      for (const dx of [-0.35, 0.35])
        chairs.push({ ci: T(tx + dx), cj: T(ty - 0.34), L: T(0.38), D: T(0.38), style: "nest", black: rnd() < 0.2 });
    }
  // the teacher's table in the south-east corner: the green box of tissues, a marker, the laptop looking south at the
  // teacher; the black office chair behind it
  {
    const [tx, ty] = TEACHER,
      h = 0.73;
    folding(tx, ty, 1.0, 0.5);
    B(tx + 0.18, tx + 0.42, ty - 0.2, ty - 0.06, h, h + 0.1, [110, 170, 120]);
    B(tx + 0.26, tx + 0.34, ty - 0.16, ty - 0.1, h + 0.1, h + 0.13, [250, 250, 250]);
    B(tx - 0.42, tx - 0.28, ty - 0.18, ty - 0.165, h, h + 0.015, [40, 70, 170]);
    solids.push(whole({ laps: [laptop(tx - 0.05, ty + 0.08, 1, h)] }));
    block(tx - 0.5, tx + 0.5, ty - 0.25, ty + 0.25);
    chairs.push({ ci: T(tx - 0.05), cj: T(ty + 0.5), L: T(0.38), D: T(0.38), tint: [40, 40, 44] });
  }

  return {
    solids: [...solids, ...walls],
    flats,
    blockers,
    chairs,
    teacherSeat: { i: T(TEACHER[0] - 0.05), j: T(TEACHER[1] + 0.46), flip: false, back: true, teacher: true },
    // the room and the hallway's end east of the glass (x0, y0, x1, y1 each), the glass partition's line (x, y0, y1:
    // the plan's glass and door there are drawn here)
    rects: [
      [T(X0), T(0), T(X1), T(YC)],
      [T(GX), T(YC), T(X1), T(Y1)],
    ],
    glassLine: [T(GX), T(YC), T(Y1)],
  };
}
