// @ts-nocheck
// The technical support corner of the General zone, by the Kitchen's west wall (docs/photo_2026-11-26_15-17-42 … 45),
// for v2's first floor. Sizes in metres, read from the photos; E: the Kitchen wall's face, N: the outer (window) wall's.
// Along the Kitchen wall, from the window: the end of a long cream desk standing along the window, a desk with a wooden
// top, a black laptop rack and a tall wooden bookcase, then the doors to the Kitchen and the Cleaning room.
// - the cream desk: black square frame legs; a PC tower with headphones on it, a monitor, a black and a white keyboard,
//   a mouse, a red mug, closed silver laptops with sticky notes, a black laptop on a silver one on a blue-grey cutting
//   mat, a power strip;
// - the wooden desk: the same frames, a closed laptop, a pile of chargers and cables, a teal box of cables; a black
//   bin and a white drawer cart under it;
// - the rack: black steel posts and rails, four tiers of brown slotted boards with a silver laptop standing in every
//   slot, little wooden shelves with chargers on its side, a power strip on the floor;
// - the bookcase: a planked cabinet with a counter, two open sections of four shelves above with books (some lying in
//   stacks) and a black box at the top;
// - two thin black steel poles on the edge of the dark carpet, from the floor up; on the window wall, by the corner, a
//   blue stripe (it rises and sinks with the wall) and the red "Technical support" plaque (shown while the wall stands).
// Every piece of furniture is one whole object (boxMesh, stairs.js): its boxes never cut into one another, so it is
// drawn right from every side and while the camera turns.
import { boxMesh } from "./stairs";

const BLACK = [26, 26, 29],
  CREAM = [238, 229, 205],
  WOOD = [196, 150, 98],
  SHELF = [122, 76, 46],
  SLAT = [140, 90, 54];
const SILVER = [206, 209, 214],
  PINE = [184, 128, 76],
  PINE_DARK = [140, 92, 52],
  WHITE = [238, 238, 234];
const BOOKS = [
  [40, 60, 140],
  [180, 40, 40],
  [232, 230, 222],
  [40, 110, 70],
  [210, 160, 40],
  [30, 30, 35],
  [120, 60, 120],
  [200, 90, 50],
  [70, 140, 190],
  [26, 52, 110],
];

// a tiny seeded random (the books stay where they are)
function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export function makeTechSupport(M, { E = 24.92, N = 0.07 } = {}) {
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
  const whole = () => {
    const p = boxMesh(boxes);
    boxes = [];
    return p;
  };
  // a black square frame leg across a desk: two posts between a bar on the floor and one under the top. along: "x" when
  // the frame runs along x (at y = at), "y" when along y (at x = at); a..b its span, h the underside of the top
  const frame = (along, at, a, b, h) => {
    const t = 0.04,
      R = (u0, u1, v0, v1, z0, z1) =>
        along === "x" ? B(u0, u1, v0, v1, z0, z1, BLACK) : B(v0, v1, u0, u1, z0, z1, BLACK);
    R(a + 0.03, b - 0.03, at, at + t, 0, 0.04);
    R(a + 0.03, b - 0.03, at, at + t, h - 0.03, h);
    R(a + 0.03, a + 0.03 + t, at, at + t, 0.04, h - 0.03);
    R(b - 0.03 - t, b - 0.03, at, at + t, 0.04, h - 0.03);
  };
  const H = 0.75,
    out = {};

  // --- the long cream desk along the window, its far end at the Kitchen wall (y0: the window side)
  {
    const x0 = E - 1.8,
      x1 = E,
      y0 = N + 0.03,
      y1 = N + 0.78;
    B(x0, x1, y0, y1, H - 0.03, H, CREAM, { edge: "rgba(160,150,128,.9)" });
    frame("y", x0 + 0.04, y0, y1, H - 0.03);
    frame("y", x1 - 0.08, y0, y1, H - 0.03);
    // the near end: a cutting mat with a silver laptop and a black one on it; a white keyboard and a power strip by
    // the window
    B(x0 + 0.06, x0 + 0.48, y0 + 0.3, y1 - 0.02, H, H + 0.003, [104, 140, 150]);
    B(x0 + 0.1, x0 + 0.45, y0 + 0.38, y1 - 0.08, H + 0.003, H + 0.02, SILVER);
    B(x0 + 0.13, x0 + 0.42, y0 + 0.41, y1 - 0.1, H + 0.02, H + 0.04, [38, 39, 43]);
    B(x0 + 0.1, x0 + 0.45, y0 + 0.08, y0 + 0.22, H, H + 0.015, [240, 240, 240]);
    B(x0 + 0.1, x0 + 0.28, y0 + 0.23, y0 + 0.29, H, H + 0.035, WHITE);
    // the PC tower by the window, headphones on it; two closed laptops with sticky notes in front of it
    B(x0 + 0.52, x0 + 0.72, y0 + 0.04, y0 + 0.5, H, H + 0.46, [22, 22, 25]);
    B(x0 + 0.55, x0 + 0.69, y0 + 0.14, y0 + 0.34, H + 0.46, H + 0.53, [46, 47, 52]);
    B(x0 + 0.54, x0 + 0.6, y0 + 0.5, y0 + 0.502, H + 0.34, H + 0.38, [90, 200, 120]); // its power light
    B(x0 + 0.52, x0 + 0.8, y0 + 0.52, y1 - 0.04, H, H + 0.017, SILVER);
    B(x0 + 0.54, x0 + 0.78, y0 + 0.54, y1 - 0.06, H + 0.017, H + 0.033, [214, 216, 220]);
    B(x0 + 0.58, x0 + 0.64, y0 + 0.57, y0 + 0.63, H + 0.033, H + 0.035, [244, 222, 80]);
    B(x0 + 0.68, x0 + 0.74, y0 + 0.6, y0 + 0.66, H + 0.033, H + 0.035, [242, 120, 170]);
    // in front of the chair: the monitor (a black frame, the screen with a desktop on it), the keyboard with its rows
    // of keys, the mouse; by the corner a red mug
    const mx = x1 - 0.8;
    B(mx - 0.09, mx + 0.09, y0 + 0.06, y0 + 0.2, H, H + 0.012, [30, 30, 33]);
    B(mx - 0.03, mx + 0.03, y0 + 0.08, y0 + 0.12, H + 0.012, H + 0.12, [30, 30, 33]);
    B(mx - 0.27, mx + 0.27, y0 + 0.12, y0 + 0.15, H + 0.12, H + 0.46, [16, 16, 19]);
    B(mx - 0.25, mx + 0.25, y0 + 0.15, y0 + 0.154, H + 0.14, H + 0.44, [40, 62, 98]);
    B(mx - 0.2, mx + 0.04, y0 + 0.154, y0 + 0.157, H + 0.23, H + 0.39, [120, 160, 210]); // a window open on it
    B(mx - 0.23, mx + 0.23, y0 + 0.154, y0 + 0.157, H + 0.145, H + 0.17, [24, 26, 32]); // the task bar
    B(mx - 0.23, mx + 0.23, y0 + 0.3, y0 + 0.46, H, H + 0.02, [34, 34, 38]);
    for (const v of [0.32, 0.36, 0.4])
      B(mx - 0.21, mx + 0.21, y0 + v, y0 + v + 0.025, H + 0.02, H + 0.023, [96, 96, 104]);
    B(mx + 0.3, mx + 0.36, y0 + 0.34, y0 + 0.44, H, H + 0.03, [36, 36, 40]);
    B(x1 - 0.22, x1 - 0.14, y0 + 0.22, y0 + 0.3, H, H + 0.1, [196, 40, 40]);
    out.desk = whole();
  }
  // --- the desk with a wooden top along the Kitchen wall, round the corner from the cream one
  const yA = N + 0.8,
    yB = yA + 1.2;
  {
    const x0 = E - 0.6,
      x1 = E;
    B(x0, x1, yA, yB, H - 0.03, H, WOOD, { edge: "rgba(150,110,66,.9)" });
    frame("x", yA + 0.03, x0, x1, H - 0.03);
    frame("x", yB - 0.07, x0, x1, H - 0.03);
    B(x0 + 0.06, x0 + 0.42, yA + 0.06, yA + 0.4, H, H + 0.02, [118, 120, 126]); // a closed laptop
    [
      [0.08, 0.46, 0.12, 0.04],
      [0.22, 0.5, 0.16, 0.05],
      [0.12, 0.62, 0.14, 0.045],
      [0.3, 0.7, 0.12, 0.04],
      [0.18, 0.76, 0.1, 0.05],
    ].forEach(([u, v, w, h], k) =>
      B(x0 + u, x0 + u + w, yA + v, yA + v + 0.08, H, H + h, k % 2 ? [226, 226, 222] : [200, 204, 206]),
    ); // chargers and cables
    B(x0 + 0.1, x0 + 0.44, yB - 0.34, yB - 0.1, H, H + 0.08, [58, 140, 142]); // a teal box of cables
    B(x0 + 0.13, x0 + 0.4, yB - 0.31, yB - 0.13, H + 0.08, H + 0.11, [226, 226, 222]);
    // under it: the black bin, and the white drawer cart on castors (two drawers and an open shelf between them)
    B(x0 + 0.14, x0 + 0.4, yA + 0.12, yA + 0.38, 0, 0.34, [24, 24, 27]);
    const c0 = yB - 0.62,
      c1 = yB - 0.13,
      cx0 = x0 + 0.06,
      cx1 = x1 - 0.08;
    for (const [a, b] of [
      [c0 + 0.02, c0 + 0.06],
      [c1 - 0.06, c1 - 0.02],
    ])
      for (const [u, v] of [
        [cx0 + 0.02, cx0 + 0.06],
        [cx1 - 0.06, cx1 - 0.02],
      ])
        B(u, v, a, b, 0, 0.04, [40, 40, 44]);
    B(cx0, cx1, c0, c1, 0.04, 0.24, WHITE, { edge: "rgba(175,175,170,.9)" });
    // the open shelf: a back and two sides, dark inside, a small white box and a tool tray in it, a yellow lip in front
    B(cx1 - 0.02, cx1, c0, c1, 0.24, 0.42, WHITE);
    B(cx1 - 0.026, cx1 - 0.02, c0 + 0.02, c1 - 0.02, 0.24, 0.42, [62, 62, 66]);
    for (const [a, b] of [
      [c0, c0 + 0.02],
      [c1 - 0.02, c1],
    ])
      B(cx0, cx1 - 0.02, a, b, 0.24, 0.42, WHITE);
    B(cx0 + 0.06, cx0 + 0.2, c0 + 0.08, c0 + 0.22, 0.24, 0.29, [250, 250, 250]);
    B(cx0 + 0.06, cx0 + 0.3, c1 - 0.24, c1 - 0.06, 0.24, 0.27, [226, 150, 40]);
    B(cx0, cx0 + 0.02, c0 + 0.02, c1 - 0.02, 0.24, 0.255, [214, 170, 40]);
    B(cx0, cx1, c0, c1, 0.42, 0.6, WHITE, { edge: "rgba(175,175,170,.9)" });
    for (const z of [0.15, 0.52]) B(cx0 - 0.006, cx0, c0 + 0.16, c1 - 0.16, z, z + 0.015, [150, 150, 154]); // drawer handles
    out.desk2 = whole();
  }
  // --- the laptop rack: black posts and rails, four tiers of slotted boards with a laptop in every slot
  const yR0 = yB + 0.16,
    yR1 = yR0 + 1.45;
  {
    const x0 = E - 0.38,
      x1 = E,
      p = 0.03,
      top = 1.92;
    for (const x of [x0, x1 - p]) for (const y of [yR0, yR1 - p]) B(x, x + p, y, y + p, 0, top, BLACK);
    for (const y of [yR0, yR1 - p]) for (const z of [0.05, top - p]) B(x0 + p, x1 - p, y, y + p, z, z + p, BLACK); // the side bars
    B(x0, x0 + p, yR0 + p, yR1 - p, top - p, top, BLACK);
    B(x1 - p, x1, yR0 + p, yR1 - p, top - p, top, BLACK);
    for (const s of [0.3, 0.73, 1.16, 1.59]) {
      B(x0, x0 + p, yR0 + p, yR1 - p, s - 0.03, s, BLACK); // the front rail
      B(x1 - p, x1, yR0 + p, yR1 - p, s - 0.03, s, BLACK); // the back rail
      B(x0 + p, x1 - p, yR0 + p, yR1 - p, s - 0.022, s, SHELF); // the board
      // the slotted base: low thin walls set back from the front, a laptop standing between each two, packed close
      for (let y = yR0 + p + 0.01; y + 0.04 < yR1 - p; y += 0.046) {
        B(x0 + 0.1, x1 - 0.06, y, y + 0.006, s, s + 0.06, SLAT); // a slot's wall
        B(x0 + 0.04, x1 - 0.04, y + 0.012, y + 0.034, s, s + 0.225, SILVER); // the laptop in it
      }
    }
    for (const z of [0.9, 1.22, 1.54]) {
      // little shelves on its side
      B(x1 - 0.3, x1, yR0 - 0.16, yR0, z, z + 0.022, SHELF);
      B(x1 - 0.22, x1 - 0.1, yR0 - 0.13, yR0 - 0.05, z + 0.022, z + 0.08, WHITE); // a charger on each
    }
    B(x1 - 0.12, x1 - 0.06, yR0 + 0.35, yR0 + 0.85, 0, 0.035, WHITE); // a power strip on the floor
    out.rack = whole();
  }
  // --- the bookcase: a planked cabinet with a counter; above it two open sections of four shelves, with books
  const yB0 = yR1 + 0.06,
    yB1 = yB0 + 1.65;
  {
    const top = 2.2,
      xb = E - 0.5,
      xu = E - 0.4,
      bk = E - 0.02,
      w = 0.035,
      mid = (yB0 + yB1) / 2,
      r = rng(20261126);
    B(xb, E, yB0, yB1, 0, 0.78, PINE);
    for (let y = yB0 + 0.2; y < yB1 - 0.1; y += 0.2) B(xb - 0.004, xb, y, y + 0.012, 0.03, 0.76, PINE_DARK); // the planks' seams
    for (const y of [yB0 + 0.55, yB1 - 0.55]) B(xb - 0.006, xb - 0.004, y - 0.01, y + 0.01, 0.6, 0.66, [60, 40, 24]); // door pulls
    B(xb - 0.02, E, yB0, yB1, 0.78, 0.82, PINE); // the counter
    B(bk, E, yB0, yB1, 0.82, top, PINE_DARK); // the back
    for (const y of [yB0, mid - w / 2, yB1 - w]) B(xu, bk, y, y + w, 0.82, top - 0.04, PINE); // the sides and the middle
    B(xu, bk, yB0, yB1, top - 0.04, top, PINE); // the top
    const shelves = [0.82, 1.17, 1.52, 1.86],
      ceil = [1.17, 1.52, 1.86, top - 0.04];
    const sections = [
      [yB0 + w, mid - w / 2],
      [mid + w / 2, yB1 - w],
    ];
    for (const [a, b] of sections) for (const z of shelves.slice(1)) B(xu, bk, a, b, z, z + 0.025, PINE);
    // the black box at the top of the second section
    const boxAt = [sections[1][1] - 0.36, sections[1][1] - 0.06];
    B(xu + 0.04, xu + 0.3, boxAt[0], boxAt[1], shelves[3] + 0.025, shelves[3] + 0.2, [24, 24, 27]);
    // books, at the shelves' front edge as in the photos (seen from above, books at the back would hide under the shelf
    // over them); a few lying in stacks, gaps between some
    sections.forEach(([a, b], si) =>
      shelves.forEach((z0, k) => {
        const z = z0 + (k ? 0.025 : 0),
          room = ceil[k] - z - 0.03,
          end = si === 1 && k === 3 ? boxAt[0] - 0.02 : b - 0.015;
        let y = a + 0.015;
        while (y < end - 0.03) {
          if (r() < 0.16) {
            y += 0.04 + r() * 0.09;
            continue;
          } // a gap
          if (r() < 0.12 && end - y > 0.2) {
            // a stack lying flat
            const n = 2 + Math.floor(r() * 4),
              wd = 0.15 + r() * 0.05;
            for (let q = 0; q < n && (q + 1) * 0.03 < room; q++)
              B(
                xu + 0.012,
                xu + 0.012 + 0.18 + r() * 0.05,
                y,
                y + wd,
                z + q * 0.03,
                z + (q + 1) * 0.03,
                BOOKS[Math.floor(r() * BOOKS.length)],
              );
            y += wd + 0.01;
            continue;
          }
          const t = Math.min(0.02 + r() * 0.03, end - y),
            h = Math.min(0.17 + r() * 0.11, room),
            dep = 0.16 + r() * 0.07;
          B(xu + 0.012, xu + 0.012 + dep, y, y + t, z, z + h, BOOKS[Math.floor(r() * BOOKS.length)]);
          y += t + 0.002;
        }
      }),
    );
    out.bookcase = whole();
  }
  // the plaque: red, a logo and two lines of white letters (one whole object, shown while the window wall stands tall)
  {
    const x0 = E - 1.06,
      x1 = E - 0.68;
    B(x0, x1, N, N + 0.018, 1.72, 1.86, [214, 32, 62]);
    B(x0 + 0.03, x0 + 0.08, N + 0.018, N + 0.022, 1.75, 1.83, [255, 255, 255]);
    B(x0 + 0.11, x1 - 0.05, N + 0.018, N + 0.022, 1.8, 1.82, [255, 255, 255]);
    B(x0 + 0.11, x1 - 0.09, N + 0.018, N + 0.022, 1.76, 1.78, [255, 255, 255]);
    out.plaque = { ...whole(), onWall: [0, -1] };
  }

  const box = (x0, x1, y0, y1, z0, z1, c, extra = {}) => ({
    kind: "box",
    b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)],
    c,
    cut: 0,
    ...extra,
  });
  // the poles stand on the dark carpet's east edge, 0.9 m from the wall: by the rack's end and by the doors
  const poles = [
    [E - 0.9, yR1 + 0.12],
    [E - 0.9, 6.72],
  ];
  const fpBlock = p => ({
    ci: (p.fp[0] + p.fp[1]) / 2,
    cj: (p.fp[2] + p.fp[3]) / 2,
    L: p.fp[1] - p.fp[0],
    D: p.fp[3] - p.fp[2],
  });
  return {
    pieces: [out.desk, out.desk2, out.rack, out.bookcase, out.plaque],
    boxes: [
      ...poles.map(([x, y]) => box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 2.4, "#1c1c1f")),
      box(E - 0.55, E, N, N + 0.012, 0, 2.4, "#4aa3e0", { wall: true, n: [0, -1] }), // the blue stripe
    ],
    // the chair in front of the monitor and keyboard, beside the wooden desk, facing the window desk
    chair: { ci: T(E - 0.82), cj: T(N + 1.17), L: T(0.38), D: T(0.38) },
    blockers: [
      ...[out.desk, out.desk2, out.rack, out.bookcase].map(fpBlock),
      ...poles.map(([x, y]) => ({ ci: T(x), cj: T(y), L: T(0.1), D: T(0.1) })),
    ],
    // the old furniture in this corner (a desk with a lamp, a desk with a monitor, two bookshelves, a chair) goes
    area: [T(E - 1.95), T(0), T(E + 0.05), T(N + 5.5)],
  };
}
