// Аудитория Ada Lovelace (the Lecture hall) for v2's first floor, as in its photos (docs/ada-lovelace). Sizes in metres,
// read from the photos; the room is x 5.1..16.4 (the back wall in the west, the board on the east wall), y 10.1..19.6
// (the aisle along the north side, the outer wall in the south). The class looks east, at the board.
// - a raked floor: the two front rows stand on the dark grey tiles, the four behind them each one step (0.2 m) higher
//   on beige tiles; in the aisle along the north side the same steps are dark grey;
// - six rows of long white tables (four tops each) on black square frames, ten grey mesh chairs at every row; the
//   teacher's desk along the south wall at the front row's end, the black office chair between it and the wall, a
//   white cabinet with the computer in the corner;
//   behind the front row every table has a black wire mesh low in front, the raised ones a white panel over it;
// - on the east wall the big sliding chalkboard: three columns of two dark panels in a black steel frame on posts from
//   the floor, a chalk ledge, "PICSART ACADEMY" chalked on the middle top panel; south of it a dark grey pillar;
// - along the north side the water cooler (by the last pillar) with a cup holder and a bin full of cups; a white
//   lectern at the board's north end;
// - the back wall all vertical wooden slats on a dark ground; the south wall dark grey with a band of black acoustic
//   foam and two speakers, horizontal slats over it and the back wall's slats round the corner; the north side cream
//   with four dark pillars at its back half, the water cooler by the last one.
// The back and front walls are inner walls (1 m high here); lined with the slats and the board they rise and sink with
// the camera like the outer walls (standing tall while they are at the back of the view), and the board and the
// slats on them show while they stand.
// Every piece of furniture is one whole object (boxMesh, stairs.js).
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { makeCooler, makeCupHolder, makeBin } from "./cooler.js";

const BLACK = [28, 28, 31],
  WHITE = [240, 240, 236],
  SEAM = [208, 208, 204],
  STEEL = [70, 72, 76],
  MESH = [44, 44, 47];
const BOARD = [44, 50, 48],
  CHALK = [236, 214, 224],
  CHALK_DIM = [92, 98, 96],
  OAK = [196, 132, 74],
  OAK_DARK = [58, 40, 26];
const FOAM = [24, 24, 27],
  FOAM_LINE = [50, 50, 54],
  CREAM = [236, 230, 214],
  DARK = [76, 76, 80];

// the room
const X0 = 5.1,
  X1 = 16.4,
  Y0 = 10.1,
  Y1 = 19.6,
  FACE = 0.07; // FACE: half a wall's thickness
const PITCH = 1.3,
  STEP = 0.2,
  ROWS = 6,
  AISLE = 11.6; // rows front (1) to back (6); seats from y AISLE
const rowX = k => X0 + (ROWS - k) * PITCH; // the back edge of row k's floor
const rowZ = k => Math.max(0, k - 2) * STEP; // rows 1 and 2 on the floor
const SEATS = [...Array(10).keys()].map(k => 19.1 - k * 0.79); // the chairs along a row, south to north
const TABLE_H = 0.7;
// the dark pillars along the north side (their west edges), from the back corner every 1.9 m; the water cooler stands
// by the last one, on its front side
// the slim dark column standing out of the south wall among the raised rows (x span), and its depth
const SOUTH_PILLAR = [7.66, 7.92],
  SOUTH_PILLAR_OUT = 0.3;
const NORTH_PILLARS = [5.28, 7.2, 9.08, 10.98],
  PILLAR_W = 0.45,
  PILLAR_OUT = 0.7;
const PILLAR_FRONT = Y0 + FACE + 0.015 + PILLAR_OUT; // where the pillars' faces stand
// the linings: the back wall's slats stand out to x WEST_FACE, the south wall's foam to y SOUTH_FACE, the north wall's
// pillars to y NORTH_FACE; what stands in the room keeps off them (a table reaching into the foam's layer was drawn
// under it while the camera turned)
const WEST_FACE = X0 + FACE + 0.05,
  SOUTH_FACE = Y1 - FACE - 0.07,
  NORTH_FACE = Y0 + FACE + 0.17,
  SOUTH_END = SOUTH_FACE - 0.1;

// 3 x 5 letters for the chalk
const GLYPH = {
  P: ["111", "101", "111", "100", "100"],
  I: ["111", "010", "010", "010", "111"],
  C: ["111", "100", "100", "100", "111"],
  S: ["111", "100", "111", "001", "111"],
  A: ["010", "101", "111", "101", "101"],
  R: ["110", "101", "110", "101", "101"],
  T: ["111", "010", "010", "010", "010"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  Y: ["101", "101", "010", "010", "010"],
};

export function makeLecture(M) {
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
    blockers = [],
    chairs = [],
    desks = [],
    flats = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });

  // --- the floor: dark grey tiles (60 cm, their seams a shade lighter) under the front rows, the front and the aisle
  const fx0 = X0 + FACE,
    fx1 = X1 - FACE,
    fy0 = Y0 + FACE,
    fy1 = Y1 - FACE;
  flats.push({ b: [T(fx0), T(fy0), T(fx1), T(fy1)], c: "#45464a" });
  // (and through the doorway at the north end of the east wall, y 10.1..11.3 m, to the wall's outer face: the plan's
  // boards showed there, a brown strip across the way in)
  flats.push({ b: [T(fx1), T(fy0), T(X1 + FACE), T(11.3)], c: "#45464a" });
  for (let x = fx0 + 0.6; x < fx1; x += 0.6) flats.push({ b: [T(x), T(fy0), T(x + 0.012), T(fy1)], c: "#55565b" });
  for (let y = fy0 + 0.6; y < fy1; y += 0.6) flats.push({ b: [T(fx0), T(y), T(fx1), T(y + 0.012)], c: "#55565b" });

  // --- the steps: each raised row a block of beige tiles (its edge a line of grey), dark grey where it crosses the aisle
  for (let k = 3; k <= ROWS; k++) {
    const x0 = Math.max(rowX(k), WEST_FACE),
      x1 = rowX(k) + PITCH,
      z = rowZ(k);
    // (the step goes round the south column: only up to its face where it stands)
    const [p0, p1] = SOUTH_PILLAR,
      pf = Y1 - FACE - SOUTH_PILLAR_OUT;
    const cuts = [
      [x0, Math.min(x1, p0), SOUTH_FACE],
      [Math.max(x0, p0), Math.min(x1, p1), pf],
      [Math.max(x0, p1), x1, SOUTH_FACE],
    ];
    for (const [a, b, y1] of cuts) if (b > a + 0.01) solids.push(box(a, b, AISLE - 0.2, y1, 0, z, "#d4cbbb"));
    // (the aisle's step goes round the pillars: only in front of them where one stands)
    let a = x0;
    for (const p of [...NORTH_PILLARS, Infinity]) {
      const b = Math.min(x1, p);
      if (b > a + 0.01) solids.push(box(a, b, NORTH_FACE, AISLE - 0.2, 0, z, "#505155"));
      if (p === Infinity || p >= x1) break;
      const e = Math.min(x1, p + PILLAR_W);
      if (e > Math.max(a, p) + 0.01) solids.push(box(Math.max(a, p), e, PILLAR_FRONT, AISLE - 0.2, 0, z, "#505155"));
      a = Math.max(a, e);
    }
  }

  // --- the tables
  for (let k = 1; k <= ROWS; k++) {
    const xs = rowX(k),
      z = rowZ(k),
      tx0 = xs + 0.75,
      tx1 = xs + 1.22,
      top = z + TABLE_H; // (close to the chairs: the laptop under the sitter's hands)
    const ty0 = AISLE,
      ty1 = k === 1 ? 18.9 : SOUTH_END; // the front row ends at the teacher's desk
    const parts = 4,
      len = (ty1 - ty0) / parts;
    for (let p = 0; p < parts; p++) {
      const a = ty0 + p * len,
        b = a + len;
      B(tx0, tx1, a + 0.004, b - 0.004, top - 0.03, top, WHITE, { edge: "rgba(170,170,166,.9)" });
      // a black square frame at each end of a top (posts at the front and the back, a bar on the floor, one under the top)
      for (const y of p === 0 ? [a + 0.02, b - 0.06] : [b - 0.06]) {
        B(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, z, z + 0.035, BLACK);
        B(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, top - 0.065, top - 0.03, BLACK);
        B(tx0 + 0.02, tx0 + 0.06, y, y + 0.04, z + 0.035, top - 0.065, BLACK);
        B(tx1 - 0.06, tx1 - 0.02, y, y + 0.04, z + 0.035, top - 0.065, BLACK);
      }
    }
    // the front: black wire mesh low down (behind the front row), the raised rows a white panel over it
    if (k >= 2) {
      const ya = ty0 + 0.06,
        yb = ty1 - 0.06;
      // (in front of the frames' posts, which end 2 cm short of the top's edge: a box of one piece cutting into another
      // has no order, and the order of the whole row went round in rings, the top coming over some laptops)
      B(tx1 - 0.019, tx1 - 0.013, ya, yb, z + 0.04, z + 0.3, MESH);
      for (let y = ya + 0.12; y < yb; y += 0.12)
        B(tx1 - 0.013, tx1 - 0.01, y, y + 0.01, z + 0.04, z + 0.3, [70, 70, 74]);
      if (k >= 3) B(tx1 - 0.017, tx1 - 0.004, ya, yb, z + 0.3, top - 0.03, WHITE, { edge: "rgba(186,186,180,.9)" });
    }
    // the chairs: a grey mesh chair at every place, the sitter a little forward of it, looking east; in front of each
    // on the table a laptop, shown while someone sits there (base, keyboard, the lid up on the far side)
    const ys = k === 1 ? SEATS.filter(y => y < 18.6) : SEATS,
      laps = [];
    for (const y of ys) {
      chairs.push({ ci: T(xs + 0.45), cj: T(y), L: T(0.38), D: T(0.38), z: T(z), flip: true });
      desks.push({ i: T(xs + 0.6), j: T(y), flip: true, back: false });
      // (at the table's near edge, right under the sitter's hands, the lid up on the far side)
      const lx = tx0 + 0.005,
        lap = { at: [T(lx + 0.12), T(y)], user: [T(lx + 0.12) - 0.6, T(y)], on: false };
      macbook(B, lx + 0.12, y, top, "e", { lap }); // a MacBook (laptop.js)
      laps.push(lap);
    }
    solids.push(whole({ laps }));
    block(tx0, tx1, ty0, ty1);
  }
  // --- the teacher's desk: a desk of its own along the south wall, at the front row's end (towards the board), on two
  // black legs with feet; the black office chair between it and the wall, looking north; a white cabinet in the
  // corner with the computer in it and things on it
  const dx0 = rowX(1) + 1.28,
    dx1 = dx0 + 1.4,
    dy0 = 18.3,
    dy1 = 18.9;
  {
    B(dx0, dx1, dy0, dy1, TABLE_H - 0.03, TABLE_H, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [dx0 + 0.08, dx1 - 0.14]) {
      B(x - 0.02, x + 0.08, dy0 + 0.03, dy1 - 0.03, 0, 0.04, BLACK); // the foot
      B(x, x + 0.06, (dy0 + dy1) / 2 - 0.04, (dy0 + dy1) / 2 + 0.04, 0.04, TABLE_H - 0.06, BLACK); // the leg
      B(x - 0.01, x + 0.07, dy0 + 0.06, dy1 - 0.06, TABLE_H - 0.06, TABLE_H - 0.03, BLACK); // the bracket
    }
    B(dx0 + 0.14, dx1 - 0.2, (dy0 + dy1) / 2 - 0.02, (dy0 + dy1) / 2 + 0.02, TABLE_H - 0.09, TABLE_H - 0.06, BLACK);
    B(dx0 + 0.12, dx0 + 0.34, dy0 + 0.1, dy0 + 0.3, TABLE_H, TABLE_H + 0.1, [236, 226, 200]); // tissues
    B(dx0 + 0.2, dx0 + 0.27, dy0 + 0.16, dy0 + 0.23, TABLE_H + 0.1, TABLE_H + 0.13, [252, 252, 252]);
    B(dx0 + 0.5, dx0 + 0.84, dy0 + 0.14, dy0 + 0.2, TABLE_H, TABLE_H + 0.012, [238, 238, 238]); // a power strip on it
    B(dx0 + 0.9, dx0 + 1.06, dy0 + 0.1, dy0 + 0.16, TABLE_H, TABLE_H + 0.02, [30, 30, 33]); // remotes
    B(dx0 + 1.0, dx0 + 1.16, dy0 + 0.24, dy0 + 0.3, TABLE_H, TABLE_H + 0.02, [236, 236, 236]);
    B(dx0 + 0.3, dx0 + 0.5, dy1 - 0.12, dy1 - 0.08, 0, 0.02, [236, 236, 236]); // a power strip below
    B(dx0 + 0.36, dx0 + 0.38, dy1 - 0.1, dy1 - 0.04, 0.02, TABLE_H - 0.03, [200, 200, 200]); // its cable
    solids.push(whole());
    block(dx0, dx1, dy0, dy1);
  }
  {
    const x1 = X1 - FACE - 0.09,
      x0 = x1 - 0.42,
      y0 = SOUTH_END - 0.5,
      y1 = SOUTH_END; // in the corner
    B(x0, x1, y0, y1, 0, 0.04, [40, 40, 44]);
    B(x0, x0 + 0.02, y0, y1, 0.04, 0.58, WHITE);
    B(x1 - 0.02, x1, y0, y1, 0.04, 0.58, WHITE);
    B(x0 + 0.02, x1 - 0.02, y1 - 0.02, y1, 0.04, 0.58, WHITE);
    B(x0, x1, y0, y1, 0.58, 0.61, WHITE, { edge: "rgba(186,186,180,.9)" });
    B(x0 + 0.05, x1 - 0.05, y0 + 0.06, y1 - 0.06, 0.04, 0.48, [24, 24, 27]); // the computer in it
    B(x0 + 0.04, x0 + 0.26, y0 + 0.08, y0 + 0.24, 0.61, 0.72, [96, 186, 90]); // a green box
    B(x0 + 0.2, x1 - 0.04, y0 + 0.28, y1 - 0.06, 0.61, 0.66, [120, 70, 40]); // a brown pouch
    solids.push(whole());
    block(x0, x1, y0, y1);
  }
  // the black office chair: five-star base on castors, a gas lift, the seat, a mesh back on the wall side, arms
  {
    const cx = (dx0 + dx1) / 2,
      cy = 19.18,
      OB = [30, 30, 33];
    // (the base's four spokes and its hub kept apart: the boxes of one piece must not cut into one another)
    B(cx - 0.27, cx - 0.03, cy - 0.02, cy + 0.02, 0.04, 0.07, OB);
    B(cx + 0.03, cx + 0.27, cy - 0.02, cy + 0.02, 0.04, 0.07, OB);
    B(cx - 0.02, cx + 0.02, cy - 0.27, cy - 0.03, 0.04, 0.07, OB);
    B(cx - 0.02, cx + 0.02, cy + 0.03, cy + 0.25, 0.04, 0.07, OB);
    B(cx - 0.03, cx + 0.03, cy - 0.03, cy + 0.03, 0.04, 0.07, OB);
    for (const [u, v] of [
      [-0.25, 0],
      [0.25, 0],
      [0, -0.25],
      [0, 0.23],
    ])
      B(cx + u - 0.022, cx + u + 0.022, cy + v - 0.022, cy + v + 0.022, 0, 0.04, [20, 20, 22]);
    B(cx - 0.025, cx + 0.025, cy - 0.025, cy + 0.025, 0.07, 0.4, [90, 92, 96]); // the gas lift
    B(cx - 0.24, cx + 0.24, cy - 0.24, cy + 0.2, 0.4, 0.48, OB); // the seat
    B(cx - 0.22, cx + 0.22, cy + 0.2, cy + 0.25, 0.5, 1.0, [40, 40, 44]); // the mesh back
    B(cx - 0.24, cx + 0.24, cy + 0.2, cy + 0.26, 1.0, 1.04, OB);
    for (const u of [-0.27, 0.23]) {
      B(cx + u, cx + u + 0.04, cy - 0.02, cy + 0.02, 0.48, 0.66, OB); // the arms
      B(cx + u, cx + u + 0.04, cy - 0.2, cy + 0.12, 0.66, 0.69, OB);
    }
    solids.push(whole());
  }
  const teacherSeat = { i: T((dx0 + dx1) / 2), j: T(19.14), flip: false, back: true, teacher: true };

  // --- the east wall: the chalkboard and its lining; the dark pillar south of it
  const EF = X1 - FACE; // the wall's face
  const by0 = 12.75,
    by1 = 17.25,
    col = (by1 - by0) / 3,
    bf = EF - 0.06; // bf: the boards' face
  // (the posts and the ledge, low enough to show with the wall as low as it gets)
  for (const y of [by0 - 0.05, by0 + col - 0.02, by0 + 2 * col - 0.02, by1 + 0.01])
    B(bf - 0.02, EF - 0.005, y, y + 0.04, 0, 0.98, STEEL);
  B(bf - 0.07, bf - 0.02, by0, by1, 0.8, 0.83, [150, 152, 156]); // the chalk ledge
  B(bf - 0.06, bf - 0.03, by0 + 0.5, by0 + 0.62, 0.83, 0.85, [250, 250, 250]); // a piece of chalk
  B(bf - 0.06, bf - 0.02, by0 + 2.3, by0 + 2.5, 0.83, 0.88, [120, 84, 52]); // a sponge
  solids.push(whole({ onWall: [1, 0] }));
  for (const y of [by0 - 0.05, by0 + col - 0.02, by0 + 2 * col - 0.02, by1 + 0.01])
    for (const [z0, z1] of [
      [0.98, 1.555],
      [1.585, 2.3],
    ])
      B(bf - 0.02, EF - 0.005, y, y + 0.04, z0, z1, STEEL);
  B(bf - 0.02, EF - 0.005, by0 - 0.05, by1 + 0.05, 2.3, 2.38, STEEL); // the top rail
  B(bf - 0.02, EF - 0.005, by0 - 0.05, by1 + 0.05, 1.555, 1.585, STEEL); // between the two tiers
  for (let c = 0; c < 3; c++)
    for (const [z0, z1] of [
      [0.85, 1.55],
      [1.59, 2.29],
    ]) {
      const a = by0 + c * col + 0.02,
        b = by0 + (c + 1) * col - 0.02;
      B(bf, EF - 0.01, a, b, z0, z1, BOARD);
      // old chalk, rubbed out: a few faint smears
      if (!(c === 1 && z0 > 1.5))
        for (const [u, v, w, h] of [
          [0.2, 0.25, 0.5, 0.03],
          [0.7, 0.45, 0.35, 0.02],
          [0.35, 0.55, 0.6, 0.025],
        ])
          B(bf - 0.002, bf, a + u, a + u + w, z0 + v * (z1 - z0), z0 + v * (z1 - z0) + h, CHALK_DIM);
    }
  solids.push(whole({ onWall: [1, 0] }));
  // "PICSART ACADEMY" on the middle top panel, read from the class (north on the left): a piece of its own, a hair in
  // front of the boards (as one piece with them the boards came over some of the letters)
  {
    const p = 0.042,
      a = by0 + col,
      mid = a + col / 2;
    ["PICSART", "ACADEMY"].forEach((word, line) => {
      const w = (word.length * 4 - 1) * p,
        ya = mid - w / 2,
        zt = 2.17 - line * 0.3;
      [...word].forEach((ch, n) =>
        GLYPH[ch].forEach((row, r) =>
          [...row].forEach((on, c) => {
            if (on === "1")
              B(
                bf - 0.005,
                bf - 0.002,
                ya + (n * 4 + c) * p,
                ya + (n * 4 + c + 1) * p - 0.006,
                zt - (r + 1) * p + 0.006,
                zt - r * p,
                CHALK,
              );
          }),
        ),
      );
    });
  }
  solids.push(whole({ onWall: [1, 0] }));
  const walls = [
    // the east wall's lining: cream from the door to the pillar, the pillar dark grey
    box(EF - 0.02, EF, 11.32, 17.45, 0, 1, "#ece6d6", { wall: true, n: [1, 0] }),
    box(EF - 0.02, EF, 17.45, Y1 - FACE, 0, 1, "#4c4c50", { wall: true, n: [1, 0] }),
    // the back wall's: dark, the slats on it
    box(X0 + FACE, X0 + FACE + 0.02, Y0 + FACE, Y1 - FACE, 0, 1, "#3a291c", { wall: true, n: [-1, 0] }),
    // the south wall's: dark grey
    box(X0 + FACE + 0.02, EF - 0.02, Y1 - FACE - 0.02, Y1 - FACE, 0, 1, "#4c4c50", { wall: true, n: [0, 1] }),
    // the slim dark column among the raised rows, and the big one at the front row's end (between it and the second
    // row), standing out of the south wall
    box(SOUTH_PILLAR[0], SOUTH_PILLAR[1], Y1 - FACE - SOUTH_PILLAR_OUT, Y1 - FACE, 0, 1, "#47474b", {
      wall: true,
      n: [0, 1],
    }),
    box(11.6, 11.95, Y1 - FACE - 0.32, Y1 - FACE, 0, 1, "#47474b", { wall: true, n: [0, 1] }),
  ];
  block(SOUTH_PILLAR[0], SOUTH_PILLAR[1], Y1 - FACE - SOUTH_PILLAR_OUT, Y1 - FACE);
  block(11.6, 11.95, Y1 - FACE - 0.32, Y1 - FACE);
  // (a lining is as high as its wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)

  // --- the back wall's slats, in bands of height (a band shows while the wall stands up to its top)
  const BANDS = [
    [0, 1.0],
    [1.0, 1.35],
    [1.35, 1.7],
    [1.7, 2.05],
    [2.05, 2.38],
  ];
  const WF = X0 + FACE + 0.02;
  for (const [z0, z1] of BANDS) {
    for (let y = Y0 + FACE + 0.03; y + 0.05 < Y1 - FACE; y += 0.09) B(WF, WF + 0.03, y, y + 0.05, z0, z1, OAK);
    solids.push(whole({ onWall: [-1, 0] }));
  }
  // --- the south wall, back to front: the back wall's slats round the corner; a dark stretch; a slim dark column;
  // a cream stretch; the big dark column (a solid of its own, standing out 0.3 m); the front stretch, dark with
  // horizontal slats at the top, the teacher's desk before it. A band of black acoustic foam runs along it all at
  // 1.2..1.9 m (between the columns), two speakers over it in the cream stretch.
  const SF = Y1 - FACE - 0.02;
  const PIL = SOUTH_PILLAR,
    COL = [11.6, 11.95];
  const runs = [
    [6.7, PIL[0]],
    [PIL[1], COL[0]],
    [COL[1], EF - 0.6],
  ];
  for (const [z0, z1] of BANDS) {
    for (let x = WF + 0.06; x < 6.6; x += 0.09) B(x, x + 0.05, SF - 0.03, SF, z0, z1, OAK);
    // the cream stretch, under the foam and over it
    for (const [a, b] of [
      [0, 1.2],
      [1.9, 2.38],
    ]) {
      const lo = Math.max(z0, a),
        hi = Math.min(z1, b);
      if (hi > lo) B(PIL[1], COL[0], SF - 0.004, SF, lo, hi, CREAM);
    }
    const lo = Math.max(z0, 1.2),
      hi = Math.min(z1, 1.9);
    if (hi > lo)
      for (const [a, b] of runs) {
        // the foam: black squares, their seams a lighter line
        B(a, b, SF - 0.05, SF, lo, hi, FOAM);
        for (let x = a + 0.12; x < b - 0.02; x += 0.12) B(x, x + 0.012, SF - 0.052, SF - 0.05, lo, hi, FOAM_LINE);
        for (let z = 1.32; z < 1.9; z += 0.12)
          if (z > lo && z + 0.012 < hi) B(a, b, SF - 0.054, SF - 0.052, z, z + 0.012, FOAM_LINE);
      }
    if (z0 >= 1.7 && z0 < 2.05)
      for (const x of [8.5, 9.6]) B(x, x + 0.16, SF - 0.09, SF - 0.05, 1.92, 2.04, [236, 236, 232]); // speakers
    if (z0 >= 2.05)
      for (let z = 2.08; z + 0.04 < z1; z += 0.07) B(COL[1] + 0.02, EF - 0.02, SF - 0.03, SF, z, z + 0.045, OAK);
    solids.push(whole({ onWall: [0, 1] }));
  }
  // --- the front of the east wall south of the board: the foam band and the horizontal slats round the corner
  for (const [z0, z1] of BANDS) {
    const lo = Math.max(z0, 1.2),
      hi = Math.min(z1, 1.9);
    if (hi > lo) {
      B(EF - 0.07, EF - 0.02, 17.6, SF - 0.05, lo, hi, FOAM);
      for (let y = 17.72; y < SF - 0.07; y += 0.12) B(EF - 0.072, EF - 0.07, y, y + 0.012, lo, hi, FOAM_LINE);
    }
    if (z0 >= 2.05)
      for (let z = 2.08; z + 0.04 < z1; z += 0.07) B(EF - 0.05, EF - 0.02, 17.6, SF - 0.05, z, z + 0.045, OAK);
    if (boxes.length) solids.push(whole({ onWall: [1, 0] }));
  }
  // --- the north side (a low inner wall here): dark pillars on the cream
  {
    const NF = Y0 + FACE;
    B(X0 + FACE + 0.05, NORTH_PILLARS[0], NF, NF + 0.015, 0, 1.0, CREAM);
    // (to the wall's end at the doorway: the wall's last bit stood bare, a white pier at the end of the cream)
    B(NORTH_PILLARS[0] + PILLAR_W, X1 + FACE - 0.002, NF, NF + 0.015, 0, 1.0, CREAM);
    solids.push(whole({ onWall: [0, -1] }));
  }

  // --- the dark pillars along the north side: standing out of the wall from the floor, as tall as the wall stands
  // (rising with it while it is at the back of the view, like the outer walls), a panel of black acoustic foam on
  // the face of each at 1.2..1.9 m (in bands, shown while the pillar stands up to them)
  for (const x of NORTH_PILLARS) {
    // (the first one has the hall's shelf set into it from the north, the wall's other side: it starts behind it)
    walls.push(
      box(x, x + PILLAR_W, x === NORTH_PILLARS[0] ? 10.45 : Y0 + FACE + 0.015, PILLAR_FRONT, 0, 1, "#4d4844", {
        wall: true,
        n: [0, -1],
      }),
    );
    block(x, x + PILLAR_W, Y0 + FACE, PILLAR_FRONT);
  }
  for (const [z0, z1] of BANDS) {
    const lo = Math.max(z0, 1.2),
      hi = Math.min(z1, 1.9);
    if (hi <= lo) continue;
    for (const x of NORTH_PILLARS) {
      B(x + 0.03, x + PILLAR_W - 0.03, PILLAR_FRONT, PILLAR_FRONT + 0.04, lo, hi, FOAM);
      for (let u = x + 0.12; u < x + PILLAR_W - 0.05; u += 0.1)
        B(u, u + 0.012, PILLAR_FRONT + 0.04, PILLAR_FRONT + 0.042, lo, hi, FOAM_LINE);
      for (let z = 1.3; z < 1.9; z += 0.1)
        if (z > lo && z + 0.012 < hi)
          B(x + 0.03, x + PILLAR_W - 0.03, PILLAR_FRONT + 0.042, PILLAR_FRONT + 0.044, z, z + 0.012, FOAM_LINE);
      solids.push(whole({ onWall: [0, -1] }));
    }
  }

  // --- the lectern by the board's north end
  {
    const x0 = 15.45,
      x1 = 15.85,
      y0 = 11.95,
      y1 = 12.45;
    B(x0 - 0.04, x1 + 0.02, y0 - 0.03, y1 + 0.03, 0, 0.04, WHITE);
    B(x0, x1, y0, y1, 0.04, 1.02, WHITE, { edge: "rgba(186,186,180,.9)" });
    B(x0 - 0.08, x1 + 0.02, y0 - 0.04, y1 + 0.04, 1.02, 1.08, [250, 250, 248], { edge: "rgba(186,186,180,.9)" });
    B(x0 - 0.08, x0 - 0.05, y0 - 0.04, y1 + 0.04, 1.08, 1.1, [210, 210, 206]); // the lip
    solids.push(whole());
    block(x0 - 0.08, x1 + 0.02, y0 - 0.04, y1 + 0.04);
  }
  // --- the water corner (cooler.js, drawn in code): the cooler tucked between the last north pillar and the wall,
  // its back to the pillar, its front looking east at the way out,
  // the cup dispenser on the pillar's side beside it, the bin of used cups under the dispenser
  {
    const side = NORTH_PILLARS[3] + PILLAR_W,
      NF = Y0 + FACE + 0.015;
    const cooler = makeCooler(side + 0.02, NF + 0.01, M, { face: [1, 0] }),
      holder = makeCupHolder(NF + 0.01 + 0.31, side + 0.185, M, null, { dir: 1, lift: -0.44, axis: "y" }),
      bin = makeBin(side + 0.17, NF + 0.62, M);
    solids.push(cooler, holder, bin);
    block(side, side + 0.35, NF, NF + 0.36);
    block(side, side + 0.32, NF + 0.47, NF + 0.77);
  }

  // the height of the floor under a point (tiles)
  const steps = [];
  for (let k = 3; k <= ROWS; k++) steps.push([T(rowX(k)), T(rowX(k) + PITCH), T(rowZ(k))]);
  const heightAt = (i, j) => {
    if (j < T(Y0) || j > T(Y1)) return 0;
    for (const [a, b, z] of steps) if (i >= a && i < b) return z;
    return 0;
  };
  return {
    solids: [...solids, ...walls],
    flats,
    chairs,
    desks,
    teacherSeat,
    blockers,
    heightAt,
    // where the teacher stands at a lesson: before the board's middle
    front: { i: T(15.2), j: T((by0 + by1) / 2) },
    stands: [
      [14.2, 13.2],
      [14.2, 16.9],
      [15.0, 11.6],
      [13.6, 10.9],
    ].map(([x, y]) => ({ kind: "stand", i: T(x), j: T(y) })),
    // the old furniture of the room goes
    area: [T(X0), T(Y0), T(X1), T(Y1)],
  };
}
