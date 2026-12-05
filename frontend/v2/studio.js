// @ts-nocheck  (not typed yet: 9 places the type checker cannot follow. To take it on: remove this line, npm run types)
// Аудитория Vardan Grigoryan (the plan's Studio) for v2's first floor, as in its photos (docs/vardan-grigoryan). Sizes
// in metres; the room is x 0..3.37, y 6.65..10.1, the door at the north end of the east wall.
// - the south wall white, the Academy's graffiti on it: the red play button, "PICSART ACADEMY" on a black band, and
//   "ANYTHING TECH / EVERYTHING / EDUCATION" in fat orange letters on a black ground with white dots;
// - the north wall all black egg-crate acoustic foam; the west wall (the window's) and the east wall (the door's)
//   padded in black tufted leather, a square of the foam set into each;
// - a long white desk on a black frame along the north wall: a tangle of cables, a closed laptop, papers, a little
//   yellow game console, a green spray bottle, a notebook, a remote;
// - the white standing desk in the middle on two black T legs, a monitor on an arm at its far end, tissues, a glass
//   bottle, a tablet; behind it, by the graffiti, the green gaming chair with a jacket over it and a black mesh office
//   chair, a backpack on the floor between them;
// - a small white-topped black shelf by the west wall with things on it and a red paper bag; a black bin by the door;
// - the floor light grey tiles.
// The inner walls are 1 m high here; their linings rise and sink with the camera like the outer walls (standing tall
// while they are at the back of the view), and what is on them shows while they stand up to it (bands of height).
// Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { makeBin } from "./cooler.js";
import { makeGamingChair } from "./chair.js";
import { decal } from "./decal.js";

const BLACK = [28, 28, 31],
  WHITE = [242, 242, 238],
  PAD = [34, 33, 35],
  PAD_SEAM = [58, 56, 58],
  FOAM = [22, 22, 25],
  BUMP = [44, 44, 48];
const WALL_WHITE = [236, 233, 226],
  ORANGE = [247, 160, 36],
  ORANGE_LIT = [255, 196, 92],
  ORANGE_DARK = [222, 118, 18],
  INK = [22, 20, 20];

// the room (the inner faces of its walls)
const X0 = 0,
  X1 = 3.37,
  Y0 = 6.65,
  Y1 = 10.1,
  FACE = 0.07,
  DOOR = [6.65, 7.58];
const WF = X0 + FACE,
  EF = X1 - FACE,
  NF = Y0 + FACE,
  SF = Y1 - FACE;
const BANDS = [
  [0, 1.0],
  [1.0, 1.35],
  [1.35, 1.7],
  [1.7, 2.05],
  [2.05, 2.38],
];
const TOP = 2.38;

// fat 3 x 5 letters for the graffiti, and a thin 3 x 5 for "PICSART ACADEMY"
const FAT = {
  A: ["010", "101", "111", "101", "101"],
  N: ["1001", "1101", "1011", "1001", "1001"],
  Y: ["101", "101", "010", "010", "010"],
  T: ["111", "010", "010", "010", "010"],
  H: ["101", "101", "111", "101", "101"],
  I: ["1", "1", "1", "1", "1"],
  G: ["0111", "1000", "1011", "1001", "0111"],
  E: ["111", "100", "111", "100", "111"],
  C: ["011", "100", "100", "100", "011"],
  V: ["101", "101", "101", "101", "010"],
  R: ["110", "101", "110", "101", "101"],
  U: ["101", "101", "101", "101", "111"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  S: ["011", "100", "010", "001", "110"],
  D: ["110", "101", "101", "101", "110"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  " ": ["0", "0", "0", "0", "0"],
};

export function makeStudio(M) {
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
    flats = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });
  // what was put on a wall (the boxes so far), cut into the bands of height: one piece a band, each shown while the
  // wall stands up to its top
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
  // a field of egg-crate foam on a wall face: its bumps in staggered rows, `out` m in front of the face (along -n);
  // put(u0, u1, z0, z1, d0, d1) makes a box at u along the wall, d out of it
  const eggs = (put, u0, u1, z0, z1) => {
    // (big and sparse enough to keep the boxes few: some hundreds are drawn afresh while the camera turns)
    for (let z = z0 + 0.04, r = 0; z + 0.08 < z1; z += 0.16, r++) {
      for (let u = u0 + 0.04 + (r % 2) * 0.1; u + 0.1 < u1; u += 0.2) put(u, u + 0.1, z, z + 0.08, 0, 0.018, BUMP);
    }
  };

  // --- the floor: light grey tiles (60 cm), their seams a shade darker
  flats.push({ b: [T(WF), T(NF), T(EF), T(SF)], c: "#c9c6c0" });
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(SF)], c: "#b4b1ab" });
  for (let y = NF + 0.6; y < SF; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#b4b1ab" });

  // --- the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  walls.push(
    box(WF, EF, NF, NF + 0.02, 0, 1, "#18181b", { wall: true, n: [0, -1] }), // the foam of the north wall
    box(WF + 0.02, EF - 0.02, SF - 0.02, SF, 0, 1, "#ece9e2", { wall: true, n: [0, 1] }), // the white south wall
    box(WF, WF + 0.02, NF + 0.02, SF, 0, 1, "#222124", { wall: true, n: [-1, 0] }), // the padded west wall
    box(EF - 0.02, EF, DOOR[1] + 0.03, SF, 0, 1, "#222124", { wall: true, n: [1, 0] }), // the padded east wall
  );

  // --- the north wall: the foam's bumps all over it
  {
    const f = NF + 0.02;
    eggs((u0, u1, z0, z1, d0, d1, c) => B(u0, u1, f + d0, f + d1, z0, z1, c), WF + 0.02, EF - 0.02, 0, TOP);
    onWall([0, -1]);
  }
  // --- a padded wall: the leather in panels (seams across and up, the buttons where they meet) round a square of foam
  // set into it; along(u0, u1, z0, z1, d0, d1, c) makes a box at u along the wall, d out of its face
  const padded = (along, u0, u1, hole, n) => {
    const [h0, h1, hz0, hz1] = hole;
    // the foam square, sunk in the leather's frame: its ground, its bumps
    along(h0, h1, hz0, hz1, 0, 0.004, FOAM);
    eggs((a, b, z0, z1, d0, d1, c) => along(a, b, z0, z1, 0.004 + d0, 0.004 + d1, c), h0, h1, hz0, hz1);
    // the frame round it: a raised roll of leather
    along(h0 - 0.06, h1 + 0.06, hz1, hz1 + 0.06, 0, 0.03, PAD);
    along(h0 - 0.06, h1 + 0.06, hz0 - 0.06, hz0, 0, 0.03, PAD);
    along(h0 - 0.06, h0, hz0, hz1, 0, 0.03, PAD);
    along(h1, h1 + 0.06, hz0, hz1, 0, 0.03, PAD);
    // the seams: up (outside the frame), across (outside the frame, a hair further out so they never cut the ups)
    const outside = (a, b, z0, z1) => !(b > h0 - 0.06 && a < h1 + 0.06 && z1 > hz0 - 0.06 && z0 < hz1 + 0.06);
    for (let u = u0 + 0.4; u < u1 - 0.1; u += 0.4)
      for (let z = 0.1; z < TOP; z += 0.42) {
        const z1 = Math.min(TOP, z + 0.42);
        if (outside(u, u + 0.012, z, z1)) along(u, u + 0.012, z, z1, 0, 0.004, PAD_SEAM);
      }
    for (let z = 0.52; z < TOP - 0.05; z += 0.42)
      for (let u = u0; u < u1; u += 0.4) {
        const a = u + 0.012,
          b = Math.min(u1, u + 0.4);
        if (b > a && outside(a, b, z, z + 0.012)) along(a, b, z, z + 0.012, 0.004, 0.008, PAD_SEAM);
      }
    onWall(n);
  };
  // the west wall (round the window, under the foam): its middle
  padded(
    (u0, u1, z0, z1, d0, d1, c) => B(WF + 0.02 + d0, WF + 0.02 + d1, u0, u1, z0, z1, c),
    NF + 0.02,
    SF,
    [7.55, 9.25, 0.95, 2.05],
    [-1, 0],
  );
  // the east wall (the door's): the foam square south of the door
  padded(
    (u0, u1, z0, z1, d0, d1, c) => B(EF - 0.02 - d1, EF - 0.02 - d0, u0, u1, z0, z1, c),
    DOOR[1] + 0.03,
    SF,
    [8.25, 9.65, 0.7, 2.05],
    [1, 0],
  );
  // the sockets low by the door
  B(EF - 0.03, EF - 0.02, 7.7, 7.84, 0.22, 0.3, [240, 240, 238]);
  B(EF - 0.03, EF - 0.02, 7.86, 7.98, 0.22, 0.3, [240, 240, 238]);
  solids.push(whole({ onWall: [1, 0] }));

  // --- the south wall: the grey tile skirting; the graffiti (the play button, the band with the Academy's name, the
  // three lines on their black ground, white dots in its gaps). Read from the room (facing south, east on the left),
  // so the lines run west from their start.
  {
    const f = SF - 0.02,
      at = (x0, x1, z0, z1, d0, d1, c) => B(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + 0.02, EF - 0.02, 0, 0.08, 0, 0.008, [196, 194, 190]);
    const p = 0.031,
      start = 2.98; // a letter's square, where the lines start (x)
    const lines = [
      ["ANYTHING TECH", 0, 1.94],
      ["EVERYTHING", 3, 1.72],
      ["EDUCATION", 1, 1.5],
    ]; // [text, indent, top z]
    const bump = [0, 0.012, -0.006, 0.01, -0.01, 0.006, 0.014, -0.004, 0.008, -0.012, 0.004, 0.01, -0.008];
    const dots = [],
      grounds = [];
    lines.forEach(([text, indent, top], li) => {
      // the letters: each one bounced a little up or down; its top row lighter, its bottom row darker
      let g = indent,
        lo = Infinity,
        hi = -Infinity,
        west = start;
      [...text].forEach((ch, n) => {
        const rows = FAT[ch],
          w = rows[0].length,
          dz = bump[n % bump.length];
        rows.forEach((row, r) => {
          let c = 0;
          while (c < w) {
            if (row[c] !== "1") {
              c++;
              continue;
            }
            let e = c;
            while (e < w && row[e] === "1") e++; // a run of squares: one box
            const xa = start - (g + e) * p,
              xb = start - (g + c) * p,
              zt = top + dz - r * p;
            at(xa, xb, zt - p, zt, 0.004, 0.012, r === 0 ? ORANGE_LIT : r === 4 ? ORANGE_DARK : ORANGE);
            lo = Math.min(lo, zt - p);
            hi = Math.max(hi, zt);
            west = Math.min(west, xa);
            c = e;
          }
        });
        if (ch === " ") dots.push([start - (g + 0.5) * p, top - 2.5 * p]);
        g += w + 1;
      });
      // its black ground, one square wider all round (the lines' grounds meet without overlapping)
      // (each line's ground from just under its letters up to the ground of the line over it)
      const z1 = li === 0 ? hi + p : grounds[li - 1],
        z0 = lo - p * 0.6;
      grounds.push(z0);
      at(west - p, start + p - indent * p, z0, z1, 0, 0.004, INK);
      dots.push([west - 0.6 * p, (z0 + z1) / 2], [start + 0.4 * p - indent * p, z0 + 0.3 * p]);
    });
    // the white dots, on the ground where no letter is (they stick out less than the letters)
    for (const [x, z] of dots) at(x - 0.008, x + 0.008, z - 0.008, z + 0.008, 0.004, 0.007, [250, 250, 250]);
    // the band with "PICSART ACADEMY" over the first line's end, the red play button over its start
    const bandZ = lines[0][2] + 0.06,
      q = 0.011,
      word = "PICSART ACADEMY";
    const offs = [],
      bw =
        [...word].reduce((g, ch) => {
          offs.push(g);
          return g + FAT[ch][0].length + 1;
        }, 0) *
          q -
        q;
    const bx1 = start - 0.24,
      bx0 = bx1 - bw - 0.04;
    at(bx0, bx1, bandZ, bandZ + 5 * q + 0.03, 0, 0.004, INK);
    [...word].forEach((ch, n) =>
      FAT[ch].forEach((row, r) =>
        [...row].forEach((on, c) => {
          if (on === "1") {
            const xb = bx1 - 0.02 - (offs[n] + c) * q,
              zt = bandZ + 0.015 + 5 * q - r * q;
            at(xb - q, xb, zt - q, zt, 0.004, 0.007, [248, 248, 248]);
          }
        }),
      ),
    );
    const lx1 = start + 0.02,
      lx0 = lx1 - 0.24,
      lz0 = bandZ - 0.01,
      lz1 = lz0 + 0.17;
    at(lx0, lx1, lz0, lz1, 0, 0.006, [214, 32, 36]);
    at(lx0 + 0.015, lx1 - 0.015, lz1 - 0.02, lz1 - 0.012, 0.006, 0.008, [236, 70, 70]); // its shine
    for (let k = 0; k < 5; k++) {
      // the white triangle, pointing to the right as seen from the room (west)
      const h = 0.07 * (1 - k / 5),
        xb = lx1 - 0.09 - k * 0.012;
      at(xb - 0.012, xb, (lz0 + lz1) / 2 - h / 2, (lz0 + lz1) / 2 + h / 2, 0.006, 0.009, [250, 250, 250]);
    }
    onWall([0, 1]);
  }

  // --- the long desk along the north wall: a white top on a black frame (four square legs, a rail under the top)
  {
    const x0 = 0.32,
      x1 = 2.32,
      y0 = NF + 0.06,
      y1 = y0 + 0.7,
      h = 0.74;
    B(x0, x1, y0, y1, h - 0.025, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.02, x1 - 0.06])
      for (const y of [y0 + 0.02, y1 - 0.06]) B(x, x + 0.04, y, y + 0.04, 0, h - 0.06, BLACK);
    B(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, h - 0.06, h - 0.025, BLACK);
    // on it: a tangle of black cables and chargers at the west end, a closed laptop, a folder of papers, the console
    // (a heap of chargers and coiled black cables, in layers each a little smaller, cables running out of it)
    for (const [a, b, c, d, z0, z1, k] of [
      [0.42, 0.86, 0.12, 0.52, 0, 0.03, 22],
      [0.48, 0.8, 0.16, 0.46, 0.03, 0.06, 30],
      [0.52, 0.64, 0.2, 0.3, 0.06, 0.1, 18],
      [0.66, 0.76, 0.3, 0.42, 0.06, 0.085, 40],
    ])
      B(a, b, y0 + c, y0 + d, h + z0, h + z1, [k, k, k + 3]);
    for (const [a, b, c, d] of [
      [0.36, 0.42, 0.3, 0.312],
      [0.86, 0.96, 0.22, 0.232],
      [0.6, 0.612, 0.52, 0.66],
      [0.7, 0.712, 0.04, 0.12],
    ])
      B(a, b, y0 + c, y0 + d, h, h + 0.01, [26, 26, 29]);
    B(0.5, 0.56, y0 + 0.04, y0 + 0.1, h, h + 0.035, [36, 36, 40]); // a charger
    B(0.98, 1.3, y0 + 0.16, y0 + 0.4, h, h + 0.02, [40, 41, 45]); // the laptop
    B(1.0, 1.3, y0 + 0.44, y0 + 0.68, h, h + 0.012, [238, 206, 88]); // the folder
    B(1.03, 1.27, y0 + 0.46, y0 + 0.66, h + 0.012, h + 0.016, [250, 250, 246]); // papers on it
    B(1.36, 1.44, y0 + 0.5, y0 + 0.62, h, h + 0.022, [246, 200, 40]); // the console
    B(1.375, 1.425, y0 + 0.52, y0 + 0.56, h + 0.022, h + 0.024, [40, 40, 44]); // its screen
    B(1.36, 1.42, y0 + 0.06, y0 + 0.12, h, h + 0.2, [118, 196, 92]); // the spray bottle
    B(1.375, 1.405, y0 + 0.075, y0 + 0.105, h + 0.2, h + 0.26, [236, 236, 236]); // its trigger
    B(1.6, 1.86, y0 + 0.34, y0 + 0.6, h, h + 0.012, [36, 44, 74]); // the notebook
    B(1.95, 2.0, y0 + 0.42, y0 + 0.47, h, h + 0.03, [232, 72, 36]); // a plug
    B(2.1, 2.15, y0 + 0.4, y0 + 0.58, h, h + 0.02, [244, 244, 240]); // the remote
    solids.push(whole());
    block(x0, x1, y0, y1);
  }

  // --- the standing desk: the white top on two black T legs (a foot across, a column in two parts, an arm under the
  // top), a beam between them; the monitor on its arm at the west end; tissues, a glass bottle, a tablet, papers
  const dx0 = 0.78,
    dx1 = 2.38,
    dy0 = 8.15,
    dy1 = 8.9,
    dh = 0.74;
  const laps = [];
  {
    B(dx0, dx1, dy0, dy1, dh - 0.025, dh, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [dx0 + 0.2, dx1 - 0.26]) {
      B(x - 0.01, x + 0.07, dy0 + 0.02, dy1 - 0.02, 0, 0.04, BLACK); // the foot
      B(x, x + 0.06, (dy0 + dy1) / 2 - 0.045, (dy0 + dy1) / 2 + 0.045, 0.04, 0.4, [40, 40, 44]); // the column
      B(x + 0.008, x + 0.052, (dy0 + dy1) / 2 - 0.035, (dy0 + dy1) / 2 + 0.035, 0.4, dh - 0.06, [30, 30, 33]);
      B(x - 0.005, x + 0.065, dy0 + 0.06, dy1 - 0.06, dh - 0.06, dh - 0.025, BLACK); // the arm
    }
    B(dx0 + 0.27, dx1 - 0.26, (dy0 + dy1) / 2 - 0.02, (dy0 + dy1) / 2 + 0.02, dh - 0.09, dh - 0.06, BLACK); // the beam
    // the monitor arm clamped at the back edge, the screen looking south-east at the chairs
    const mx = 1.28;
    B(mx - 0.03, mx + 0.03, dy0 + 0.02, dy0 + 0.08, dh, dh + 0.03, [36, 36, 40]);
    B(mx - 0.015, mx + 0.015, dy0 + 0.035, dy0 + 0.065, dh + 0.03, dh + 0.32, [44, 44, 48]);
    B(mx - 0.015, mx + 0.015, dy0 + 0.065, dy0 + 0.2, dh + 0.29, dh + 0.32, [44, 44, 48]);
    B(mx - 0.3, mx + 0.3, dy0 + 0.2, dy0 + 0.23, dh + 0.17, dh + 0.53, [26, 26, 29]); // the screen's back
    B(mx - 0.285, mx + 0.285, dy0 + 0.23, dy0 + 0.234, dh + 0.185, dh + 0.515, [34, 46, 66]); // its glass
    // on the top
    B(2.02, 2.27, dy1 - 0.26, dy1 - 0.08, dh, dh + 0.11, [236, 226, 204]); // tissues
    B(2.1, 2.19, dy1 - 0.2, dy1 - 0.14, dh + 0.11, dh + 0.15, [252, 252, 252]);
    B(1.94, 2.0, dy0 + 0.18, dy0 + 0.24, dh, dh + 0.22, [206, 222, 226]); // the glass bottle
    B(1.95, 1.99, dy0 + 0.19, dy0 + 0.23, dh + 0.22, dh + 0.25, [170, 180, 184]);
    B(1.58, 1.84, dy0 + 0.24, dy0 + 0.42, dh, dh + 0.012, [22, 22, 24]); // the tablet
    B(2.05, 2.3, dy0 + 0.06, dy0 + 0.3, dh, dh + 0.004, [248, 248, 244]); // papers
    B(1.86, 1.92, dy1 - 0.12, dy1 - 0.06, dh, dh + 0.015, [190, 192, 196]); // a little dish
    // the paper bag by the monitor
    B(0.84, 1.04, dy0 + 0.04, dy0 + 0.16, dh, dh + 0.3, [214, 198, 168]);
    // a laptop in front of the mesh chair, open while someone sits there (the lid up on the far side)
    const lx = 1.0,
      lap = { at: [T(lx), T(dy1 - 0.14)], user: [T(lx), T(dy1 - 0.14) + 0.6], on: false };
    macbook(B, lx, dy1 - 0.15, dh, "n", { lap }); // a MacBook (laptop.js)
    laps.push(lap);
    solids.push(whole({ laps }));
    block(dx0, dx1, dy0, dy1);
  }

  // --- the little shelf by the west wall: a white top on a black frame, two shelves with boxes and folders on them,
  // a pen pot and a clock on top; the red paper bag on the floor by it
  {
    const x0 = WF + 0.1,
      x1 = x0 + 0.46,
      y0 = 7.72,
      y1 = 8.16,
      h = 0.74;
    B(x0, x1, y0, y1, h - 0.03, h, [238, 232, 214], { edge: "rgba(170,166,150,.9)" });
    for (const x of [x0, x1 - 0.03]) for (const y of [y0, y1 - 0.03]) B(x, x + 0.03, y, y + 0.03, 0, h - 0.03, BLACK);
    for (const z of [0.06, 0.36]) B(x0 + 0.03, x1 - 0.03, y0 + 0.01, y1 - 0.01, z, z + 0.02, [236, 236, 232]);
    B(x0 + 0.06, x0 + 0.22, y0 + 0.06, y0 + 0.36, 0.08, 0.24, [222, 214, 196]); // boxes and folders
    B(x0 + 0.26, x0 + 0.4, y0 + 0.08, y0 + 0.3, 0.08, 0.3, [70, 96, 150]);
    B(x0 + 0.06, x0 + 0.36, y0 + 0.05, y0 + 0.35, 0.38, 0.46, [214, 204, 176]);
    B(x0 + 0.05, x0 + 0.17, y0 + 0.05, y0 + 0.17, h, h + 0.07, [30, 30, 33]); // the clock
    B(x0 + 0.17, x0 + 0.171, y0 + 0.07, y0 + 0.15, h + 0.02, h + 0.05, [220, 40, 40]);
    B(x0 + 0.3, x0 + 0.36, y0 + 0.28, y0 + 0.34, h, h + 0.1, [60, 60, 64]); // the pen pot
    B(x0 + 0.2, x0 + 0.42, y0 + 0.06, y0 + 0.22, h, h + 0.015, [176, 106, 58]); // a leather folder
    B(x0 + 0.12, x0 + 0.3, y1 - 0.12, y1 - 0.02, h, h + 0.006, [180, 222, 90]); // sticky notes
    solids.push(whole());
    block(x0, x1, y0, y1);
    B(x1 + 0.02, x1 + 0.14, y1 + 0.02, y1 + 0.13, 0, 0.36, [196, 30, 40]); // the red bag
    B(x1 + 0.04, x1 + 0.12, y1 + 0.06, y1 + 0.09, 0.36, 0.42, [140, 20, 28]); // its handles
    solids.push(whole());
  }

  // --- the chairs: the gaming chair behind the desk's middle, the black mesh one at its west end (app.js draws it as
  // every office chair), both looking north at the desk; the backpack between them
  const gx = 1.82,
    gy = 9.42,
    mx = 1.0,
    my = 9.38;
  solids.push(...makeGamingChair(T(gx), T(gy), 0, [0, -1], M));
  B(1.28, 1.47, 9.55, 9.8, 0, 0.42, [24, 24, 27]); // the backpack
  B(1.3, 1.45, 9.8, 9.86, 0.06, 0.3, [34, 34, 38]); // its pocket
  B(1.34, 1.41, 9.6, 9.75, 0.42, 0.46, [40, 40, 44]); // its handle
  solids.push(whole());
  block(1.28, 1.47, 9.55, 9.86);

  // --- the black bin in the corner by the door
  solids.push(makeBin(EF - 0.16, SF - 0.16, M, { scale: 0.78 }));
  block(EF - 0.3, EF - 0.02, SF - 0.3, SF - 0.02);

  return {
    solids: [...solids, ...walls],
    flats,
    blockers,
    // where people sit: at the gaming chair (it is drawn here) and the mesh chair (a chair of the plan's kind)
    chairs: [{ ci: T(mx), cj: T(my), L: T(0.46), D: T(0.46) }],
    gamingChair: { ci: T(gx), cj: T(gy), L: T(0.6), D: T(0.6) },
    desks: [
      { i: T(gx), j: T(gy - 0.15), flip: false, back: true },
      { i: T(mx), j: T(my - 0.15), flip: false, back: true },
    ],
    stands: [
      [2.85, 7.9],
      [1.6, 7.85],
      [2.8, 9.35],
      [0.5, 9.0],
    ].map(([x, y]) => ({ kind: "stand", i: T(x), j: T(y) })),
    area: [T(X0), T(Y0), T(X1), T(Y1)],
  };
}
