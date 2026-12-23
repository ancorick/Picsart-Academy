// @ts-nocheck
// The Work Space of the second floor, its east part (from the second wall column, x 13.03, to the east wall) as in its
// photos (docs/workspace2, docs/workspace3), for v2. Sizes in metres; the east wall's face at x 17.65, the north wall's
// (the windows) at y 0.11.
// - two rows of work tables running north-south (white tops on black steel loop frames, two tables long, people on
//   both sides): the middle row with a tall grey felt screen down its middle, the east row with a low black one, the
//   stickers on it. On them what the photos show at each place: monitors on their stands, lying (landscape) and
//   standing on end (portrait), some lit (a red wallpaper, a blue one, a skull; three in a row at one person's place),
//   keyboards black and white, desk mats,
//   MacBooks closed and open (on stands), headphones, cups; a laser printer at the east row's south end; computer
//   towers and bins under the tops. (The east row stands 0.3 m west of the plan's: an aisle along the shelves.)
// - at the east row's north end two white pedestals of drawers: a peace lily on one, the big office printer on the other;
// - by the windows a beige two-seat sofa (a yellow cushion, a plush chick), a dark coffee table with sweets in front of
//   it, two bean bags (a pop-art print, the vintage labels) and a peace lily in a tall black pot in the corner; a tall
//   yucca in a white pot by the wall column;
// - along the east wall from the corner: a tall oak bookcase, a long low bookshelf (oak boards in a black steel frame,
//   full of books, plants and stacks of books on its top), a tall white cabinet, a white unit of open shelves over doors
//   (paper, boxes, a stack of laptops; rolled posters on top).
// Every piece is one whole object (its boxes never cut into one another); the plants grow from pots that are part of
// what they stand on.
import { plantOnStand } from "./plants";
import { MACBOOK } from "./laptop";
import { beanBag, label } from "./proxima";
import { rowKit, seeded, TOP, ROW_Y, SEAT_Y, WHITE, STEEL, FELT, FELT_D, CAB } from "./workrow";

const EF = 17.65,
  NF = 0.11;
const ROW_A = 15.87,
  ROW_B = 13.13,
  PLAN_A = 16.17,
  TRIPLE = 2.87;
const OAK = [190, 150, 100],
  OAK_D = [164, 126, 82];

// --- the pop-art bean bag's print: rounded patches of pink, yellow, teal and orange on charcoal, a dark sign in each
const CHAR = [78, 70, 64],
  POP = [
    [238, 150, 190],
    [240, 222, 62],
    [112, 208, 198],
    [240, 160, 52],
    [236, 232, 220],
  ],
  INK = [26, 24, 24];
function popArt(a, h) {
  const U = a * 2.7,
    V = h,
    row = Math.floor(V / 0.2),
    sh = (row % 2) * 0.13,
    col = Math.floor((U + sh) / 0.26);
  const lu = (U + sh) / 0.26 - col - 0.5,
    lv = V / 0.2 - row - 0.5,
    kind = (((col * 5 + row * 3) % 5) + 5) % 5;
  // a rounded square patch, the charcoal between the patches
  const r = Math.pow(Math.abs(lu) / 0.4, 4) + Math.pow(Math.abs(lv) / 0.4, 4);
  if (r > 1) return CHAR;
  if (r > 0.72) return INK; // its dark outline
  const d = Math.hypot(lu, lv);
  if (kind === 4) return (Math.floor((lu + 1) * 9) + Math.floor((lv + 1) * 9)) % 2 ? POP[4] : INK; // a chequered one
  if (kind === 0) return d < 0.2 && d > 0.11 ? INK : POP[0]; // a ring
  if (kind === 1) return Math.abs(lu) + Math.abs(lv) < 0.2 ? INK : POP[1]; // a burst
  if (kind === 2)
    return (Math.abs(lu) < 0.04 && Math.abs(lv) < 0.24) || (lv > 0.1 && Math.abs(lu - 0.07) < 0.09 && lv < 0.24)
      ? INK
      : POP[2]; // a note
  return d < 0.15 ? INK : POP[3]; // a dot
}

export function makeWorkspace2East(M) {
  // (the tables and what stands on them: workrow.js)
  const {
    T,
    B,
    whole,
    solids,
    blockers,
    block,
    put,
    monitor,
    mat,
    keys,
    shut,
    open,
    phones,
    thing,
    tower,
    bin,
    rowOf,
    pedestal,
  } = rowKit(M);

  // ---------------------------------------------------------------------------------------------------- the rows
  // the east row (the photos' monitors): its west side from the north - three in a row for one person, then one
  // standing on end; the skull; the big one with a laptop (three places there) - and its east side
  const RED = [
    [0.3, 0.42, 0.1, 0.8, [62, 10, 14]],
    [0.58, 0.7, 0.1, 0.8, [62, 10, 14]],
    [0.42, 0.58, 0.1, 0.8, [212, 44, 40]],
    [0.4, 0.6, 0.86, 0.94, [240, 240, 236]],
  ];
  const SKULL = [
    [0.4, 0.6, 0.3, 0.62, [206, 196, 128]],
    [0.44, 0.56, 0.2, 0.3, [176, 166, 104]],
    [0.42, 0.58, 0.82, 0.9, [236, 236, 232]],
    [0.44, 0.56, 0.08, 0.14, [60, 96, 150]],
  ];
  rowOf(
    ROW_A,
    { h: 0.28, rgb: FELT_D },
    [
      // (one person's place, the first from the north: three monitors in a row - a dark one, the red wallpaper, the
      // blue one - over the red and black mat; south of them by the tables' join the monitor standing on end and a
      // shut laptop in front of it)
      {
        k: 0,
        s: -1,
        y: TRIPLE,
        put(cx, s, y) {
          monitor(cx, s, y - 0.48, { w: 0.47 });
          monitor(cx, s, y, { w: 0.47, screen: [120, 18, 24], art: RED });
          monitor(cx, s, y + 0.48, { w: 0.47, screen: [22, 44, 108], art: [[0.02, 0.04, 0.5, 0.52, [220, 226, 240]]] });
          mat(cx, s, y, 0.4, [34, 24, 27]);
          put(cx, s, 0.3, 0.36, y + 0.08, y + 0.34, TOP + 0.003, TOP + 0.0036, [176, 36, 44]);
          put(cx, s, 0.495, 0.525, y - 0.34, y + 0.34, TOP + 0.003, TOP + 0.0036, [176, 36, 44]);
          keys(cx, s, y, { on: true });
          phones(cx, s, y - 0.3, 0.28, [34, 34, 38], TOP + 0.003);
          monitor(cx, s, 3.82, { v: true });
          shut(cx, s, 3.75);
          thing(cx, s, 0.3, 0.34, 3.36, 3.48, 0.006, [240, 220, 70]); // sticky notes
          tower(cx, s, 2.6, { trooper: true });
          bin(cx, s, 3.15);
          tower(cx, s, 3.6, { glow: true });
        },
      },
      {
        k: 2,
        s: -1,
        put(cx, s, y) {
          monitor(cx, s, y - 0.1, { w: 0.54, screen: [12, 13, 17], art: SKULL });
          mat(cx, s, y, 0.3);
          keys(cx, s, y, { on: true, white: true });
          thing(cx, s, 0.3, 0.38, y + 0.33, y + 0.43, 0.13, [240, 240, 238]); // the phone's white stand
          thing(cx, s, 0.08, 0.15, y + 0.3, y + 0.37, 0.14, [40, 60, 124]); // a box of pens
          tower(cx, s, y - 0.1);
        },
      },
      {
        k: 3,
        s: -1,
        put(cx, s, y) {
          monitor(cx, s, y - 0.05, { w: 0.6 });
          shut(cx, s, y - 0.24);
          keys(cx, s, y + 0.16, { mouse: false });
          phones(cx, s, y + 0.4, 0.28);
          thing(cx, s, 0.06, 0.12, y + 0.36, y + 0.42, 0.2, [150, 202, 232]);
          thing(cx, s, 0.075, 0.105, y + 0.375, y + 0.405, 0.04, [244, 244, 244], TOP + 0.2); // the spray
          thing(cx, s, 0.14, 0.21, y + 0.3, y + 0.37, 0.09, [246, 246, 244]); // a cup
          tower(cx, s, y + 0.12);
          bin(cx, s, y - 0.3);
        },
      },
      {
        k: 0,
        s: 1,
        put(cx, s, y) {
          monitor(cx, s, y, { w: 0.54 });
          mat(cx, s, y, 0.3);
          keys(cx, s, y, { on: true });
          bin(cx, s, y + 0.2);
        },
      },
      {
        k: 1,
        s: 1,
        put(cx, s, y) {
          monitor(cx, s, y - 0.2, { w: 0.5 });
          open(cx, s, y + 0.26, 0.09);
          thing(cx, s, 0.3, 0.37, y - 0.3, y - 0.23, 0.09, [30, 30, 33]);
          tower(cx, s, y);
        },
      },
      {
        k: 2,
        s: 1,
        put(cx, s, y) {
          monitor(cx, s, y - 0.05, { w: 0.6, lift: 0.08 });
          mat(cx, s, y - 0.03, 0.3);
          keys(cx, s, y - 0.03, { on: true, mouse: false });
          phones(cx, s, y + 0.38, 0.3);
          thing(cx, s, 0.07, 0.2, y + 0.3, y + 0.43, 0.11, [198, 162, 130]);
          thing(cx, s, 0.09, 0.18, y + 0.32, y + 0.41, 0.004, [120, 92, 70], TOP + 0.11); // the clay pot
        },
      },
      {
        k: 3,
        s: 1,
        put(cx, s, y) {
          // the laser printer at the row's end, its dark top and the slot of its tray; cups and the sanitiser beside it
          put(cx, s, 0.12, 0.5, y - 0.1, y + 0.32, TOP, TOP + 0.24, [236, 236, 233]);
          put(cx, s, 0.14, 0.48, y - 0.08, y + 0.3, TOP + 0.24, TOP + 0.25, [74, 76, 82]);
          put(cx, s, 0.5, 0.502, y - 0.04, y + 0.26, TOP + 0.05, TOP + 0.09, [52, 54, 60]);
          thing(cx, s, 0.3, 0.37, y - 0.3, y - 0.23, 0.09, [246, 246, 244]);
          thing(cx, s, 0.2, 0.25, y - 0.42, y - 0.37, 0.18, [170, 214, 236]);
          tower(cx, s, y + 0.1);
          bin(cx, s, y - 0.3);
        },
      },
    ],
    (cx, north) => {
      // the stickers on the low screen's east face, at the north half
      if (!north) return;
      const r = seeded(77),
        cols = [
          [236, 236, 232],
          [70, 130, 200],
          [214, 60, 56],
          [240, 200, 70],
          [120, 190, 140],
          [200, 204, 212],
        ];
      for (let k = 0; k < 14; k++) {
        const y = 2.25 + k * 0.125 + r() * 0.03,
          z = TOP + 0.05 + (k % 3) * 0.065 + r() * 0.02,
          q = 0.04 + r() * 0.025;
        B(cx + 0.015, cx + 0.017, y, y + q, z, z + q, cols[Math.floor(r() * cols.length)]);
      }
    },
  );

  // the middle row: the tall grey felt screen in its black frame; monitors, laptops shut and open, what lies about
  rowOf(ROW_B, { h: 0.36, rgb: FELT, cap: true }, [
    {
      k: 0,
      s: -1,
      put(cx, s, y) {
        monitor(cx, s, y - 0.16, { w: 0.52 });
        open(cx, s, y + 0.3);
        tower(cx, s, y - 0.1);
      },
    },
    {
      k: 1,
      s: -1,
      put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        bin(cx, s, y + 0.25);
      },
    },
    {
      k: 2,
      s: -1,
      put(cx, s, y) {
        monitor(cx, s, y - 0.18, { w: 0.5 });
        shut(cx, s, y + 0.25);
        phones(cx, s, y - 0.3, 0.32);
      },
    },
    {
      k: 3,
      s: -1,
      put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        tower(cx, s, y + 0.05);
      },
    },
    {
      k: 0,
      s: 1,
      put(cx, s, y) {
        monitor(cx, s, y - 0.24, { w: 0.46 });
        monitor(cx, s, y + 0.24, { w: 0.46 });
        keys(cx, s, y);
        phones(cx, s, y + 0.36, 0.28);
        tower(cx, s, y, { glow: true });
      },
    },
    {
      k: 1,
      s: 1,
      put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        thing(cx, s, 0.26, 0.33, y - 0.42, y - 0.3, 0.03, [30, 30, 33]);
        bin(cx, s, y - 0.3);
      },
    },
    {
      k: 2,
      s: 1,
      put(cx, s, y) {
        open(cx, s, y, 0.09);
        thing(cx, s, 0.3, 0.37, y + 0.3, y + 0.37, 0.1, [30, 30, 33]);
        thing(cx, s, 0.08, 0.15, y + 0.25, y + 0.32, 0.1, [40, 44, 58]);
        phones(cx, s, y - 0.36, 0.4, [226, 226, 224]);
      },
    },
    {
      k: 3,
      s: 1,
      put(cx, s, y) {
        shut(cx, s, y - 0.12);
        thing(cx, s, 0.26, 0.52, y + 0.1, y + 0.45, 0.012, [156, 164, 170]);
        thing(cx, s, 0.3, 0.5, y - 0.45, y - 0.32, 0.004, [248, 248, 246]);
        thing(cx, s, 0.08, 0.14, y - 0.3, y - 0.24, 0.006, [240, 220, 90]);
        tower(cx, s, y + 0.1);
        bin(cx, s, y - 0.28);
      },
    },
  ]);

  // ------------------------------------------------------------ at the east row's north end: the two pedestals
  {
    // west: the peace lily in its black pot and a camera lens on it (the pot's rim is the piece's top)
    const x0 = ROW_A - 0.53,
      x1 = ROW_A - 0.11,
      y0 = 1.5,
      y1 = 2.05,
      px = (x0 + x1) / 2,
      py = 1.8,
      q = 0.1;
    pedestal(x0, x1, y0, y1, -1);
    B(px - q, px + q, py - q, py + q, 0.6, 0.76, [30, 30, 33]);
    B(x0 + 0.05, x0 + 0.12, y0 + 0.05, y0 + 0.12, 0.6, 0.71, [28, 28, 32]);
    solids.push(whole());
    solids.push(
      ...plantOnStand({ x: px, y: py, h: 0.6, w: 0, p: 2 * q, ph: 0.16, kind: "lily", seed: 5, size: 0.8 }, M).slice(1),
    );
    block(x0, x1, y0, y1);
  }
  {
    // east: the office printer, its scanner lid and feeder, the slot where the paper comes out
    const x0 = ROW_A + 0.11,
      x1 = ROW_A + 0.53,
      y0 = 1.5,
      y1 = 2.05;
    pedestal(x0, x1, y0, y1, 1);
    B(x0 + 0.01, x1 - 0.01, y0 + 0.03, y1 - 0.03, 0.6, 0.9, [234, 234, 231]);
    B(x0 + 0.01, x1 - 0.01, y0 + 0.03, y1 - 0.03, 0.9, 0.93, [206, 208, 212]);
    B(x0 + 0.05, x1 - 0.05, y0 + 0.1, y1 - 0.1, 0.93, 0.99, [226, 226, 223]);
    B(x0 + 0.08, x1 - 0.08, y0 + 0.14, y1 - 0.14, 0.99, 0.996, [150, 154, 160]);
    B(x1 - 0.01, x1 - 0.008, y0 + 0.08, y1 - 0.08, 0.7, 0.76, [60, 62, 68]);
    B(x1 - 0.01, x1 - 0.008, y0 + 0.08, y0 + 0.2, 0.8, 0.86, [40, 60, 110]);
    solids.push(whole());
    block(x0, x1, y0, y1);
  }

  // ---------------------------------------------------------------------------------- by the windows: the lounge
  {
    // the sofa, its back to the windows: feet, the base, the arms, two back cushions, two seat cushions; on it the
    // yellow cushion and the plush chick (people sit on it: drawn after it, as on a chair)
    const x0 = 14.15,
      x1 = 15.7,
      y0 = NF + 0.05,
      y1 = y0 + 0.82,
      xm = (x0 + x1) / 2,
      C = [206, 198, 184],
      C2 = [216, 209, 196],
      C3 = [196, 188, 174];
    for (const [fx, fy] of [
      [x0 + 0.03, y0 + 0.03],
      [x1 - 0.09, y0 + 0.03],
      [x0 + 0.03, y1 - 0.09],
      [x1 - 0.09, y1 - 0.09],
    ])
      B(fx, fx + 0.06, fy, fy + 0.06, 0, 0.06, [62, 44, 34]);
    B(x0, x1, y0, y1, 0.06, 0.26, C3);
    B(x0, x0 + 0.18, y0, y1, 0.26, 0.6, C);
    B(x1 - 0.18, x1, y0, y1, 0.26, 0.6, C);
    B(x0 + 0.18, xm, y0, y0 + 0.24, 0.26, 0.82, C);
    B(xm, x1 - 0.18, y0, y0 + 0.24, 0.26, 0.8, C3);
    B(x0 + 0.18, xm - 0.005, y0 + 0.24, y1, 0.26, 0.43, C2);
    B(xm + 0.005, x1 - 0.18, y0 + 0.24, y1, 0.26, 0.43, C2);
    B(x1 - 0.5, x1 - 0.2, y0 + 0.25, y0 + 0.37, 0.43, 0.75, [198, 190, 44]); // the yellow cushion
    B(xm + 0.04, xm + 0.26, y0 + 0.4, y0 + 0.6, 0.43, 0.55, [242, 212, 62]);
    B(xm + 0.09, xm + 0.21, y0 + 0.44, y0 + 0.56, 0.55, 0.64, [246, 218, 72]); // the chick: its body, its head,
    B(xm + 0.13, xm + 0.17, y0 + 0.56, y0 + 0.59, 0.58, 0.61, [236, 140, 40]); // its beak
    solids.push(whole({ seatPiece: true }));
    block(x0, x1, y0, y1);
    // the coffee table: dark wood on splayed legs; a box of chocolates, glass dishes of sweets and sticks, a cardboard
    // box, tissues, a bottle, a little succulent
    const t0 = 14.32,
      t1 = 15.27,
      u0 = 1.2,
      u1 = 1.7,
      h = 0.42,
      W = [84, 50, 32];
    for (const [fx, fy] of [
      [t0 + 0.04, u0 + 0.04],
      [t1 - 0.08, u0 + 0.04],
      [t0 + 0.04, u1 - 0.08],
      [t1 - 0.08, u1 - 0.08],
    ])
      B(fx, fx + 0.04, fy, fy + 0.04, 0, h - 0.03, [66, 38, 24]);
    B(t0, t1, u0, u1, h - 0.03, h, W, { edge: "rgba(50,28,18,.9)" });
    B(t0 + 0.5, t0 + 0.82, u0 + 0.04, u0 + 0.22, h, h + 0.04, [236, 236, 232]);
    B(t0 + 0.6, t0 + 0.72, u0 + 0.04, u0 + 0.22, h + 0.04, h + 0.042, [206, 40, 44]);
    B(t0 + 0.42, t0 + 0.64, u0 + 0.26, u0 + 0.46, h, h + 0.012, [206, 212, 218]);
    B(t0 + 0.45, t0 + 0.61, u0 + 0.29, u0 + 0.43, h + 0.012, h + 0.04, [204, 44, 52]);
    B(t0 + 0.14, t0 + 0.38, u0 + 0.24, u0 + 0.46, h, h + 0.012, [206, 212, 218]);
    B(t0 + 0.17, t0 + 0.35, u0 + 0.27, u0 + 0.43, h + 0.012, h + 0.03, [228, 152, 62]);
    B(t0 + 0.7, t0 + 0.9, u0 + 0.27, u0 + 0.45, h, h + 0.12, [180, 142, 100]);
    B(t0 + 0.03, t0 + 0.12, u0 + 0.3, u0 + 0.44, h, h + 0.13, [78, 168, 96]);
    B(t0 + 0.3, t0 + 0.35, u0 + 0.08, u0 + 0.13, h, h + 0.17, [44, 150, 72]);
    B(t0 + 0.16, t0 + 0.25, u0 + 0.06, u0 + 0.15, h, h + 0.07, [40, 40, 44]);
    B(t0 + 0.18, t0 + 0.23, u0 + 0.08, u0 + 0.13, h + 0.07, h + 0.11, [96, 150, 92]);
    solids.push(whole());
    block(t0, t1, u0, u1);
  }
  // the bean bags by the window, leaning back to it (their hollows to the room), and the peace lily in the corner
  const LEAN_N = -2.27,
    /** @type {[number, number, (a: any, h: any) => number[]][]}  [x, y, the print] */
    BAGS = [
      [16.15, 0.6, popArt],
      [16.96, 0.64, label],
    ];
  for (const [cx, cy, print] of BAGS) {
    solids.push(beanBag(cx, cy, M, print, LEAN_N));
    block(cx - 0.38, cx + 0.38, cy - 0.38, cy + 0.38);
  }
  solids.push(
    ...plantOnStand(
      { x: 17.5, y: 0.31, h: 0, p: 0.24, ph: 0.62, kind: "lily", seed: 9, size: 1.1, pot: [26, 26, 29] },
      M,
    ),
  );
  block(17.38, 17.62, 0.19, 0.43);
  // the tall yucca in its white pot by the wall column
  solids.push(
    ...plantOnStand(
      { x: 13.36, y: 0.38, h: 0, p: 0.38, ph: 0.4, kind: "yucca", seed: 21, size: 1.25, pot: [238, 238, 234] },
      M,
    ),
  );
  block(13.17, 13.55, 0.19, 0.57);

  // ------------------------------------------------------------------------------------------ the east wall
  const r = seeded(4242);
  // books standing in a row on a shelf from y a to b, their spines to the room (x f the spines' face, d their depth)
  const SPINES = [
    [196, 44, 44],
    [36, 60, 120],
    [232, 228, 214],
    [30, 30, 34],
    [226, 170, 50],
    [44, 120, 96],
    [150, 60, 130],
    [220, 112, 44],
    [70, 150, 200],
    [120, 34, 40],
    [240, 240, 236],
    [60, 64, 74],
  ];
  const books = (f, a, b, z, hi, pick) => {
    for (let y = a; y < b - 0.02;) {
      const w = Math.min(b - y, 0.028 + r() * 0.03),
        h = hi * (0.78 + r() * 0.22),
        d = 0.14 + r() * 0.05;
      B(f, f + d, y, y + w - 0.002, z, z + h, pick ? pick(r()) : SPINES[Math.floor(r() * SPINES.length)]);
      y += w;
    }
  };
  // a pile of books lying flat
  const pile = (x0, x1, y0, y1, z, list) => {
    let at = z;
    for (const [h, rgb, inset = 0] of list) {
      B(x0 + inset, x1 - inset * 0.5, y0 + inset, y1 - inset, at, at + h, rgb);
      at += h;
    }
  };
  {
    // the tall oak bookcase: sides, back, top, five shelves; what is on them
    const x0 = EF - 0.28,
      x1 = EF,
      y0 = 0.62,
      y1 = 1.22,
      H = 2.0,
      t = 0.02,
      f = x0 + 0.03;
    B(x0, x1, y0, y0 + t, 0, H, OAK);
    B(x0, x1, y1 - t, y1, 0, H, OAK);
    B(x1 - 0.012, x1, y0 + t, y1 - t, 0.04, H - t, OAK_D);
    B(x0, x1 - 0.012, y0 + t, y1 - t, H - t, H, OAK);
    B(x1 - 0.012, x1, y0 + t, y1 - t, H - t, H, OAK);
    B(x0 + 0.01, x1 - 0.012, y0 + t, y1 - t, 0, 0.04, OAK_D);
    const zs = [0.04, 0.36, 0.68, 1.0, 1.32, 1.64];
    for (const z of zs) B(x0, x1 - 0.012, y0 + t, y1 - t, z, z + t, OAK);
    const s = k => zs[k] + t,
      a = y0 + t + 0.01,
      b = y1 - t - 0.01;
    pile(f, f + 0.2, a, a + 0.22, s(0), [
      [0.05, [86, 172, 98]],
      [0.02, [120, 30, 40], 0.01],
      [0.02, [34, 34, 40], 0.015],
    ]);
    B(f + 0.02, f + 0.2, a + 0.28, b, s(0), s(0) + 0.14, [236, 236, 232]);
    B(f, f + 0.16, a + 0.14, a + 0.46, s(1), s(1) + 0.12, [88, 100, 68]);
    B(f, f + 0.2, a, a + 0.12, s(1), s(1) + 0.16, [238, 238, 234]);
    pile(f, f + 0.2, a, a + 0.16, s(2), [
      [0.03, [232, 228, 214]],
      [0.025, [200, 80, 50], 0.01],
      [0.02, [240, 240, 236], 0.01],
    ]);
    pile(f, f + 0.2, a + 0.26, b, s(2), [
      [0.03, [240, 240, 236]],
      [0.03, [230, 226, 212], 0.01],
      [0.02, [60, 60, 66], 0.02],
      [0.03, [236, 236, 232], 0.02],
    ]);
    books(f, a + 0.04, a + 0.36, s(3), 0.22, q => (q < 0.7 ? [214, 196, 150] : [196, 176, 124]));
    books(f, a + 0.37, b, s(3), 0.22, q => (q < 0.5 ? [238, 236, 230] : [190, 44, 40]));
    books(f, b - 0.14, b, s(4), 0.24, q => (q < 0.4 ? [56, 128, 88] : q < 0.7 ? [222, 208, 170] : [36, 34, 36]));
    solids.push(whole());
    block(x0, x1, y0, y1);
  }
  {
    // the long low bookshelf: four black steel uprights, three oak shelves full of books, the oak top on them with
    // piles of books and three pots (their rims the piece's top: the plants grow out of them)
    const x0 = EF - 0.3,
      x1 = EF,
      y0 = 1.26,
      y1 = 3.46,
      tb = 0.02,
      Ht = 1.14,
      f = x0 + 0.04,
      RIM = 0.15;
    for (const [ux, uy] of [
      [x0, y0],
      [x1 - tb, y0],
      [x0, y1 - tb],
      [x1 - tb, y1 - tb],
    ])
      B(ux, ux + tb, uy, uy + tb, 0, Ht, STEEL);
    B(x0, x1, y0, y1, Ht, Ht + 0.03, OAK, { edge: "rgba(120,90,56,.9)" });
    const zs = [0.2, 0.5, 0.8];
    for (const z of zs) B(x0, x1, y0 + tb, y1 - tb, z, z + 0.025, OAK, { edge: "rgba(120,90,56,.9)" });
    const a = y0 + 0.04,
      b = y1 - 0.04;
    // the lowest shelf: a set of black volumes, then a mix; the middle: all colours; the upper: magazines lying, the
    // white paperbacks, a black set, the yellow ones
    books(f, a, a + 0.34, zs[0] + 0.025, 0.24, () => [34, 32, 34]);
    books(f, a + 0.36, b, zs[0] + 0.025, 0.24);
    books(f, a, b, zs[1] + 0.025, 0.25);
    pile(f, f + 0.22, a, a + 0.3, zs[2] + 0.025, [
      [0.03, [238, 238, 234]],
      [0.03, [226, 226, 222], 0.01],
      [0.03, [240, 240, 236], 0.005],
      [0.03, [214, 220, 226], 0.012],
    ]);
    pile(f, f + 0.2, a + 0.34, a + 0.56, zs[2] + 0.025, [
      [0.025, [240, 240, 236]],
      [0.02, [70, 150, 110], 0.01],
    ]);
    books(f, a + 0.62, a + 1.12, zs[2] + 0.025, 0.24, q => (q < 0.75 ? [240, 238, 232] : [196, 44, 44]));
    books(f, a + 1.14, a + 1.66, zs[2] + 0.025, 0.25, q => (q < 0.8 ? [30, 30, 34] : [196, 150, 60]));
    books(f, a + 1.68, b, zs[2] + 0.025, 0.25, q =>
      q < 0.6 ? [238, 226, 170] : q < 0.8 ? [196, 44, 44] : [240, 240, 236],
    );
    // on the top: piles of books and the pots
    const z = Ht + 0.03,
      /** @type {[number, number, number[], string, number, number][]}  [y, half width, colour, plant, size, seed] */
      pots = [
        [1.86, 0.09, [30, 30, 33], "pothos", 0.75, 31],
        [2.56, 0.11, [182, 98, 62], "lily", 0.75, 33],
        [3.1, 0.06, [30, 30, 33], "syngonium", 0.5, 35],
      ];
    pile(f, f + 0.22, a, a + 0.34, z, [
      [0.012, [232, 120, 44]],
      [0.045, [30, 30, 34], 0.01],
      [0.04, [26, 26, 30], 0.015],
      [0.04, [34, 34, 38], 0.02],
    ]);
    pile(f, f + 0.2, a + 0.86, a + 1.12, z, [
      [0.035, [140, 36, 34]],
      [0.03, [236, 236, 232], 0.01],
      [0.03, [228, 228, 224], 0.02],
    ]);
    pile(f, f + 0.2, a + 1.4, a + 1.7, z, [
      [0.035, [200, 40, 40]],
      [0.03, [30, 30, 34], 0.015],
      [0.025, [236, 232, 220], 0.02],
    ]);
    pile(f, f + 0.2, b - 0.2, b, z, [
      [0.04, [44, 62, 120]],
      [0.035, [56, 78, 140], 0.01],
      [0.03, [230, 150, 120], 0.02],
    ]);
    const px = x0 + 0.15;
    for (const [py, q, rgb] of pots) B(px - q, px + q, py - q, py + q, z, z + RIM, rgb);
    solids.push(whole());
    for (const [py, q, , kind, size, seed] of pots)
      solids.push(...plantOnStand({ x: px, y: py, h: z, w: 0, p: 2 * q, ph: RIM, kind, seed, size }, M).slice(1));
    block(x0, x1, y0, y1);
  }
  {
    // the tall white cabinet: two doors over two, bar handles by the middle, the locks of the lower ones
    const x0 = EF - 0.42,
      x1 = EF,
      y0 = 3.5,
      y1 = 4.3,
      ym = (y0 + y1) / 2,
      H = 2.2;
    B(x0 + 0.03, x1, y0 + 0.02, y1 - 0.02, 0, 0.06, [214, 214, 211]);
    B(x0 + 0.02, x1, y0, y1, 0.06, H, CAB);
    for (const [za, zb] of [
      [0.08, 0.93],
      [0.95, H - 0.01],
    ]) {
      B(x0, x0 + 0.02, y0 + 0.002, ym - 0.002, za, zb, WHITE);
      B(x0, x0 + 0.02, ym + 0.002, y1 - 0.002, za, zb, WHITE);
    }
    for (const [za, zb] of [
      [0.72, 0.88],
      [1.0, 1.16],
    ])
      for (const hy of [ym - 0.05, ym + 0.03]) B(x0 - 0.015, x0, hy, hy + 0.02, za, zb, [176, 178, 182]);
    for (const hy of [ym - 0.045, ym + 0.035]) B(x0 - 0.006, x0, hy, hy + 0.012, 0.9, 0.92, [60, 60, 64]);
    solids.push(whole());
    block(x0, x1, y0, y1);
  }
  {
    // the white unit: a narrow and a wide column of open shelves over doors with black handles; paper, boxes, a bag,
    // a stack of laptops in them; rolled posters on its top
    const x0 = EF - 0.4,
      x1 = EF,
      y0 = 4.3,
      y1 = 5.9,
      yu = 4.8,
      H = 2.2,
      t = 0.02,
      f = x0 + 0.05;
    B(x0 + 0.03, x1, y0 + 0.02, y1 - 0.02, 0, 0.06, [214, 214, 211]);
    B(x0, x1, y0, y0 + t, 0.06, H, CAB);
    B(x0, x1, y1 - t, y1, 0.06, H, CAB);
    B(x1 - t, x1, y0 + t, y1 - t, 0.06, H, [230, 230, 227]);
    B(x0, x1 - t, yu - t / 2, yu + t / 2, 0.06, H - t, CAB);
    B(x0, x1 - t, y0 + t, yu - t / 2, H - t, H, CAB);
    B(x0, x1 - t, yu - t / 2, y1 - t, H - t, H, CAB);
    // the doors and their handles
    const ym = (yu + t / 2 + y1 - t) / 2;
    for (const [a, b, hy] of [
      [y0 + t, yu - t / 2, y0 + t + 0.05],
      [yu + t / 2, ym, ym - 0.06],
      [ym, y1 - t, ym + 0.04],
    ]) {
      B(x0, x0 + 0.02, a + 0.002, b - 0.002, 0.08, 0.9, WHITE);
      B(x0 - 0.015, x0, hy, hy + 0.02, 0.6, 0.78, [30, 30, 33]);
    }
    // the shelves: the narrow column's, the wide column's
    const zn = [0.9, 1.22, 1.54, 1.86],
      zw = [0.9, 1.3, 1.62, 1.94];
    for (const z of zn) B(x0, x1 - t, y0 + t, yu - t / 2, z, z + t, CAB);
    for (const z of zw) B(x0, x1 - t, yu + t / 2, y1 - t, z, z + t, CAB);
    const n = k => zn[k] + t,
      w = k => zw[k] + t,
      a = y0 + t + 0.02,
      c = yu + t / 2 + 0.03,
      e = y1 - t - 0.03;
    B(f + 0.02, f + 0.2, a + 0.2, a + 0.4, n(0), n(0) + 0.07, [182, 142, 96]); // a carton
    B(f, f + 0.22, a + 0.06, a + 0.34, n(1), n(1) + 0.02, [36, 36, 40]);
    B(f, f + 0.22, a + 0.06, a + 0.34, n(1) + 0.07, n(1) + 0.09, [36, 36, 40]); // the wire trays
    B(f + 0.2, f + 0.22, a + 0.06, a + 0.34, n(1) + 0.02, n(1) + 0.07, [36, 36, 40]);
    pile(f, f + 0.24, a + 0.04, a + 0.36, n(2), [
      [0.03, [246, 246, 244]],
      [0.03, [238, 238, 236], 0.01],
      [0.03, [246, 246, 244], 0.004],
    ]);
    pile(f, f + 0.22, a + 0.1, a + 0.4, n(3), [
      [0.05, [44, 74, 178]],
      [0.05, [52, 84, 190], 0.004],
      [0.05, [44, 74, 178]],
      [0.05, [52, 84, 190], 0.004],
    ]); // reams of paper
    B(f, f + 0.2, a, a + 0.08, n(3), n(3) + 0.03, [240, 240, 238]);
    // (the wide column, from its foot: laptops in a stack and a carton; boxes and cables; a bag, bottles, a sign; a
    // projector and papers)
    pile(
      f,
      f + MACBOOK.D,
      c,
      c + MACBOOK.W,
      w(0),
      Array.from({ length: 7 }, (_, k) => [0.017, k % 2 ? [104, 106, 112] : [124, 126, 132]]),
    );
    B(f + 0.02, f + 0.22, e - 0.34, e - 0.04, w(0), w(0) + 0.1, [184, 144, 98]);
    B(f, f + 0.24, c, c + 0.3, w(1), w(1) + 0.2, [240, 240, 237]);
    B(f + 0.02, f + 0.2, c + 0.36, c + 0.6, w(1), w(1) + 0.07, [40, 70, 122]);
    B(f, f + 0.24, e - 0.34, e, w(1), w(1) + 0.15, [214, 220, 224]);
    B(f, f + 0.22, c + 0.02, c + 0.42, w(2), w(2) + 0.16, [36, 36, 40]);
    B(f + 0.02, f + 0.1, c + 0.5, c + 0.58, w(2), w(2) + 0.2, [74, 144, 204]);
    B(f + 0.02, f + 0.07, c + 0.62, c + 0.78, w(2), w(2) + 0.06, [222, 52, 96]);
    B(f, f + 0.22, e - 0.2, e, w(2), w(2) + 0.012, [246, 246, 244]);
    B(f, f + 0.2, c + 0.06, c + 0.38, w(3), w(3) + 0.08, [232, 232, 229]);
    pile(f, f + 0.22, e - 0.34, e - 0.02, w(3), [
      [0.02, [232, 92, 152]],
      [0.02, [246, 246, 244], 0.01],
      [0.03, [238, 238, 236], 0.004],
      [0.012, [226, 150, 60], 0.02],
    ]);
    // the rolled posters lying on the top
    B(x0 + 0.06, x0 + 0.18, y0 + 0.3, y1 - 0.2, H, H + 0.12, [240, 240, 238]);
    B(x0 + 0.2, x0 + 0.3, y0 + 0.5, y1 - 0.1, H, H + 0.1, [228, 230, 234]);
    solids.push(whole());
    block(x0, x1, y0, y1);
  }

  return {
    solids,
    blockers,
    // the part of the room it lays out (the plan's tables, desk and bookshelves there are gone; its chairs stay)
    area: [12.2, 0.15, 17.75, 6.1],
    // the east row and those at it move from the plan's place to its own
    shift: { from: [PLAN_A - 1.05, ROW_Y[0], PLAN_A + 1.05, ROW_Y[1]], dx: ROW_A - PLAN_A },
    // chairs of the plan that are gone (as the plan has them): the head's by the north wall, the one by the printer,
    // the second of the east row's west side (three places there: the first has the three monitors)
    noChair: [
      [17.235, 0.28],
      [PLAN_A + 0.8, SEAT_Y[3]],
      [PLAN_A - 0.8, SEAT_Y[1]],
    ],
    // a chair of the plan that moves along its row, and whoever sits on it: [x, y] as the plan has it, by so much
    moved: [{ at: [PLAN_A - 0.8, SEAT_Y[0]], dy: TRIPLE - SEAT_Y[0] }],
    // more places to sit: on the sofa, on a bean bag (looking into the room)
    spots: [
      { i: T(14.58), j: T(0.78), flip: false, back: false },
      { i: T(BAGS[1][0]), j: T(BAGS[1][1] + 0.1), flip: false, back: false },
    ],
  };
}
