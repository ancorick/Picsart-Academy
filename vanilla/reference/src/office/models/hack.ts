// @ts-nocheck
// The "Hack the limits" corner of the hall's passage north of Ada Lovelace, as in its photos (docs/greenspace), for v2's
// first floor. Sizes in metres; the passage's south side is the Lecture hall's north wall (y 10.1), from the Staff Only
// door (x 3.42..5.1) to the booths (x 9.65..):
// - by the door a tall white open shelf (two columns of five, a white upright between them) with papers and books,
//   set into the wall and the Lecture hall's first column behind it (its front flush with the wall);
// - a long white desk along the wall from the shelf to the booths on thin black legs, black mesh chairs at it looking at the wall (app.js draws them
//   as every office chair), a laptop in front of each chair while someone sits there, nothing else on it;
// - on the wall over the desk the black mural: a hooded hacker bent over a laptop and "HACK THE LIMITS".
// The wall is an inner wall, 1 m high; its lining here rises and sinks with the camera like the outer walls (standing
// tall while it is at the back of the view), and the mural shows while it stands up to it (decal.js).
import { macbook } from "./laptop";
import { boxMesh } from "./stairs";
import { decal } from "./decal";

const WHITE = [242, 242, 238],
  BLACK = [26, 26, 29],
  INK = [24, 24, 26];
const FACE = 10.1 - 0.07; // the wall's face on the passage's side
const SHELF = [5.28, 5.73],
  SHELF_BACK = 10.45,
  DESK = [5.85, 9.6],
  CHAIRS = [6.15, 6.85, 7.55, 8.25, 8.95];
const BANDS = [
  [0, 1.0],
  [1.0, 1.35],
  [1.35, 1.7],
  [1.7, 2.05],
  [2.05, 2.38],
];

// the hooded hacker of the mural, in profile, bent over the laptop on the left (east, as seen from the passage):
// outlines in a unit square (x right, y down, as seen facing the wall), the white lines of the hood's rim, the folds
// and the fingers cut out of the black; rasterised finely (see the mural below)
const HOOD = [
  [0.5, 0],
  [0.6, 0.015],
  [0.69, 0.08],
  [0.74, 0.19],
  [0.76, 0.31],
  [0.79, 0.44],
  [0.85, 0.58],
  [0.91, 0.72],
  [0.97, 0.86],
  [1, 0.97],
  [0.5, 0.97],
  [0.43, 0.9],
  [0.4, 0.79],
  [0.41, 0.69],
  [0.33, 0.68],
  [0.25, 0.68],
  [0.2, 0.655],
  [0.19, 0.62],
  [0.25, 0.56],
  [0.31, 0.5],
  [0.36, 0.44],
  [0.34, 0.37],
  [0.31, 0.29],
  [0.31, 0.19],
  [0.35, 0.1],
  [0.42, 0.035],
];
const LAPTOP = [
  [0.01, 0.43],
  [0.14, 0.405],
  [0.2, 0.655],
  [0.07, 0.68],
];
const LAPTOP_BASE = [
  [0.07, 0.68],
  [0.2, 0.655],
  [0.42, 0.69],
  [0.3, 0.715],
];
const LINES = [
  [
    [0.49, 0.03],
    [0.41, 0.08],
    [0.36, 0.17],
    [0.355, 0.27],
    [0.38, 0.35],
    [0.41, 0.41],
  ], // the hood's rim
  [
    [0.56, 0.36],
    [0.53, 0.47],
    [0.52, 0.6],
  ],
  [
    [0.63, 0.4],
    [0.62, 0.52],
    [0.66, 0.68],
    [0.7, 0.8],
  ],
  [
    [0.71, 0.5],
    [0.75, 0.66],
    [0.83, 0.82],
  ],
  [
    [0.47, 0.62],
    [0.5, 0.75],
    [0.49, 0.88],
  ],
  [
    [0.44, 0.47],
    [0.36, 0.55],
    [0.3, 0.61],
  ], // the sleeve
  [
    [0.155, 0.41],
    [0.215, 0.655],
    [0.4, 0.685],
  ], // the laptop's edge
  [
    [0.24, 0.6],
    [0.27, 0.64],
  ],
  [
    [0.28, 0.58],
    [0.31, 0.62],
  ],
  [
    [0.32, 0.57],
    [0.35, 0.61],
  ], // the fingers
];
const inPoly = (pts, x, y) => {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
};
const nearLine = (pl, x, y, w) =>
  pl.some((p, k) => {
    if (!k) return false;
    const [ax, ay] = pl[k - 1],
      [bx, by] = p,
      dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy) < w;
  });
function hackerCells(n) {
  const rows = [];
  for (let r = 0; r < n; r++) {
    let row = "";
    for (let c = 0; c < n; c++) {
      const x = (c + 0.5) / n,
        y = (r + 0.5) / n;
      const ink =
        (inPoly(HOOD, x, y) || inPoly(LAPTOP, x, y) || inPoly(LAPTOP_BASE, x, y)) &&
        !LINES.some(l => nearLine(l, x, y, 0.011));
      row += ink ? "#" : ".";
    }
    rows.push(row);
  }
  return rows;
}
const HACKER = hackerCells(56);
const GLYPH = {
  H: ["101", "101", "111", "101", "101"],
  A: ["010", "101", "111", "101", "101"],
  C: ["011", "100", "100", "100", "011"],
  K: ["101", "101", "110", "101", "101"],
  T: ["111", "010", "010", "010", "010"],
  E: ["111", "100", "110", "100", "111"],
  L: ["100", "100", "100", "100", "111"],
  I: ["1", "1", "1", "1", "1"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  S: ["011", "100", "010", "001", "110"],
  " ": ["0", "0", "0", "0", "0"],
};

export function makeHack(M) {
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
  const solids = [],
    blockers = [],
    chairs = [],
    desks = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });

  // --- the wall's cream lining on the passage's side, as high as the wall (rising with it)
  for (const [p, q] of [
    [5.1, SHELF[0]],
    [SHELF[1], 9.62],
  ])
    solids.push({
      kind: "box",
      b: [T(p), T(FACE - 0.02), T(q), T(FACE), 0, T(1)],
      c: "#eee8da",
      cut: 0,
      wall: true,
      n: [0, 1],
    });
  // --- the mural, on the lining (x falls to the west: left to right as seen facing the wall)
  {
    const f = FACE - 0.02,
      at = (x0, x1, z0, z1) => B(x0, x1, f - 0.004, f, z0, z1, INK);
    // the hacker: each row's runs one box
    const p = 1.25 / HACKER.length,
      east = 7.32,
      top = 2.28;
    HACKER.forEach((row, r) => {
      let c = 0;
      while (c < row.length) {
        if (row[c] !== "#") {
          c++;
          continue;
        }
        let e = c;
        while (e < row.length && row[e] === "#") e++;
        at(east - e * p, east - c * p, top - (r + 1) * p, top - r * p);
        c = e;
      }
    });
    // "HACK THE LIMITS", east of him at his laptop's height, letters a little out of line (as glitched)
    const q = 0.026,
      start = 8.75,
      base = 1.62,
      word = "HACK THE LIMITS",
      jit = [0, 0.004, -0.003, 0.002, 0, -0.004, 0.003, 0, 0.002, -0.002, 0.004, 0, -0.003, 0.002, 0];
    let g = 0;
    [...word].forEach((ch, n) => {
      const rows = GLYPH[ch],
        w = rows[0].length;
      rows.forEach((row, r) => {
        let c = 0;
        while (c < w) {
          if (row[c] !== "1") {
            c++;
            continue;
          }
          let e = c;
          while (e < w && row[e] === "1") e++;
          const zt = base + 5 * q - r * q + jit[n % jit.length];
          at(start - (g + e) * q, start - (g + c) * q, zt - q, zt);
          c = e;
        }
      });
      g += w + 1;
    });
    // bands of height, one decal each
    const all = boxes;
    boxes = [];
    for (const [z0, z1] of BANDS) {
      const part = all.flatMap(bx => {
        const lo = Math.max(bx.b[4], T(z0)),
          hi = Math.min(bx.b[5], T(z1));
        return hi > lo + 1e-6 ? [{ ...bx, b: [...bx.b.slice(0, 4), lo, hi] }] : [];
      });
      if (part.length) solids.push(decal(part, [0, 1], T(0.01)));
    }
  }

  // --- the open shelf by the door: white sides, top, back and shelves, the black upright in the middle, a black plinth;
  // papers and books on the shelves
  {
    const [x0, x1] = SHELF,
      y0 = FACE - 0.02,
      y1 = SHELF_BACK,
      h = 2.0,
      mid = (x0 + x1) / 2;
    const COLUMN = [77, 72, 68],
      c = 0.03;
    B(x0, x1, y0, y1, 0, 0.08, COLUMN);
    // the column round it: its grey sides from the floor and its grey top over the shelf (the niche cut into it)
    B(x0, x0 + c, y0, y1, 0.08, 2.38, COLUMN);
    B(x1 - c, x1, y0, y1, 0.08, 2.38, COLUMN);
    B(x0 + c, x1 - c, y0, y1, h, 2.38, COLUMN); // over the shelf
    B(x0 + c, x1 - c, y1 - 0.01, y1, 0.08, h, [232, 232, 228]); // the back
    B(mid - 0.01, mid + 0.01, y0, y1 - 0.01, 0.08, h, WHITE); // the upright
    const levels = [0.08, 0.46, 0.84, 1.22, 1.6];
    /** @type {[number[], number][]}  [colour, height] */
    const things = [
      [[248, 248, 246], 0.05],
      [[40, 40, 44], 0.2],
      [[248, 248, 246], 0.07],
      [[60, 110, 180], 0.02],
      [[248, 248, 246], 0.04],
    ];
    levels.forEach((z, k) => {
      for (const [a, b] of [
        [x0 + c, mid - 0.01],
        [mid + 0.01, x1 - c],
      ]) {
        if (k > 0) B(a, b, y0, y1 - 0.01, z - 0.02, z, WHITE); // the shelf
        const [c, hgt] = things[(k * 2 + (a > mid ? 1 : 0)) % things.length];
        if ((k + (a > mid ? 1 : 0)) % 3 !== 2) B(a + 0.03, b - 0.03, y0 + 0.05, y1 - 0.06, z, z + hgt, c); // papers or books on it
      }
    });
    solids.push(whole());
    block(x0, x1, y0, y1);
  }

  // --- the long desk: a white top with a black edge under it, thin black legs; the chairs in front of it, a laptop in
  // front of each chair (open while someone sits there)
  {
    const [x0, x1] = DESK,
      y0 = FACE - 0.62,
      y1 = FACE - 0.025,
      h = 0.74,
      laps = [];
    B(x0, x1, y0, y1, h - 0.025, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    B(x0 + 0.02, x1 - 0.02, y0 + 0.02, y0 + 0.04, h - 0.06, h - 0.025, BLACK); // the edge under it
    for (const x of [x0 + 0.03, (x0 + x1) / 2 - 0.015, x1 - 0.06])
      for (const y of [y0 + 0.05, y1 - 0.06]) B(x, x + 0.03, y, y + 0.03, 0, h - 0.025, BLACK);
    for (const cx of CHAIRS) {
      const ly = y0 + 0.15,
        lap = { at: [T(cx), T(ly)], user: [T(cx), T(ly) - 0.6], on: false };
      macbook(B, cx, y0 + 0.15, h, "s", { lap }); // a MacBook (laptop.js)
      laps.push(lap);
      chairs.push({ ci: T(cx), cj: T(y0 - 0.3), L: T(0.46), D: T(0.46) });
      desks.push({ i: T(cx), j: T(y0 - 0.15), flip: false, back: false });
    }
    solids.push(whole({ laps }));
    block(x0, x1, y0, y1);
  }

  return {
    solids,
    blockers,
    chairs,
    desks,
    // the strip along the wall where the old things go (tiles)
    area: [T(5.1), T(FACE - 0.62), T(DESK[1] + 0.05), T(10.1)],
    // the niche cut through the wall (tiles): x from, to, the wall's line
    niche: [T(SHELF[0]), T(SHELF[1]), T(10.1)],
  };
}
