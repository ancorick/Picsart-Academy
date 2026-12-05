// The east hallway of the second floor and its bay to the south, along the void over the first floor (the plan's
// hall2-e and hall2-s: x 16.85..24.9, y 6.13..10.3) for v2, as in its photos (docs/2nd-floor). Sizes in metres.
// - the floor big grey tiles, a little mottled (as in the classrooms off it);
// - the bay's south side is open to the floor below: a glass railing with a glitter film in it and a black handrail
//   on top (not the plan's wall), from the stairs to the bay's east wall;
// - two big tables of rough pine (a thick top, square legs with a white strip down each, the rails under the top)
//   across the bay, their ends towards the railing; two chairs on each long side (dark grey shells on oak A-frames,
//   chair.js);
// - the bookshelf against the bay's east wall, by Shannon's glass door: two pine units, a cabinet with two doors at the
//   foot of each, open shelves over it with books lying in stacks and standing, a trailing plant.
// Laptops, papers, cups and the coats on the chairs come and go: they are left out. The column by the stairs with its
// felt screen and coat rack is drawn in app.js. Every piece of furniture is one whole object (boxMesh, stairs.js), its
// boxes never cutting into one another.
import { boxMesh } from "./stairs.js";
import { pane } from "./glass.js";

const X0 = 16.85,
  X1 = 24.9,
  Y0 = 6.13,
  YS = 8.93,
  Y1 = 10.3;
const XW = X1 - 0.069; // the face of the bay's east wall (half the plan's wall thickness)
const RAIL = [17.86, XW]; // the railing along y 10.3, from the stairs on
const TABLES = [20.25, 22.8],
  TY = 9.1,
  TW = 1.3,
  TD = 2.0,
  CHAIR_Y = [8.6, 9.6];
const SHELF = [9.0, 9.64, 10.28],
  SHELF_D = 0.36;
const PINE = [214, 170, 112],
  PINE_D = [184, 136, 80],
  LEGC = [204, 158, 100],
  KNOT = [150, 100, 54],
  STRIP = [238, 238, 234];
const GLITTER = "#b9bcc2";
const BOOKS = [
  [184, 52, 44],
  [46, 84, 150],
  [232, 228, 214],
  [70, 130, 96],
  [216, 170, 60],
  [92, 60, 110],
  [40, 40, 44],
  [222, 110, 60],
  [150, 170, 190],
];

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function makeBay(M) {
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
    flats = [],
    blockers = [],
    chairs = [],
    places = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });

  // --- the floor: big grey tiles (60 cm), mottled, their seams darker
  const fr = seeded(611),
    fx0 = X0,
    fx1 = XW,
    fy0 = Y0 + 0.04,
    fy1 = Y1;
  flats.push({ b: [T(fx0), T(fy0), T(fx1), T(fy1)], c: "#5b5652" });
  for (let x = fx0; x < fx1 - 0.05; x += 0.6)
    for (let y = fy0; y < fy1 - 0.05; y += 0.6) {
      if (fr() < 0.5)
        flats.push({
          b: [
            T(x + 0.08 + fr() * 0.2),
            T(y + 0.06 + fr() * 0.2),
            T(Math.min(fx1, x + 0.33 + fr() * 0.22)),
            T(Math.min(fy1, y + 0.3 + fr() * 0.2)),
          ],
          c: fr() < 0.5 ? "#615b56" : "#55504c",
        });
    }
  for (let x = fx0 + 0.6; x < fx1; x += 0.6) flats.push({ b: [T(x), T(fy0), T(x + 0.012), T(fy1)], c: "#4b4643" });
  for (let y = fy0 + 0.6; y < fy1; y += 0.6) flats.push({ b: [T(fx0), T(y), T(fx1), T(y + 0.012)], c: "#4b4643" });

  // --- the railing (glass.js, the same from both sides): the black channel on the floor's edge, the glass with its
  // glitter film, the black handrail
  {
    const [a, b] = RAIL,
      y = Y1;
    solids.push(
      pane(M, {
        ax: 1,
        c: y - 0.01,
        lo: a,
        hi: b,
        t: 0.02,
        z1: 1.03,
        tint: GLITTER,
        alpha: 0.3,
        bands: [{ z0: 0.05, z1: 0.98, c: [185, 188, 194], a: 0.55, grain: true }],
        bottom: 0.05,
        topRail: 0.05,
        topFrom: 0.5,
        topW: 0.015,
      }),
    );
    block(a, b, y - 0.06, y);
  }

  // --- the tables: a thick top of rough pine (its grain), four square legs (a white strip down the outer face of
  // each), the rails under the top between them; two chairs on each long side
  for (const tx of TABLES) {
    const x0 = tx - TW / 2,
      x1 = tx + TW / 2,
      y0 = TY - TD / 2,
      y1 = TY + TD / 2,
      h = 0.76,
      th = 0.05,
      lg = 0.09,
      ins = 0.04;
    B(x0, x1, y0, y1, h - th, h, PINE, { grain: true, edge: "rgba(150,104,56,.9)" });
    // knots and darker streaks of the grain on the top (flat on it)
    const kr = seeded(Math.round(tx * 100)),
      marks = [];
    for (let k = 0; k < 9; k++) {
      const kx = x0 + 0.1 + kr() * (TW - 0.3),
        ky = y0 + 0.1 + kr() * (TD - 0.5),
        long = kr() < 0.5;
      const mark = [kx, kx + (long ? 0.03 : 0.05), ky, ky + (long ? 0.25 + kr() * 0.2 : 0.035)];
      if (
        marks.some(
          m => m[0] < mark[1] + 0.02 && mark[0] < m[1] + 0.02 && m[2] < mark[3] + 0.02 && mark[2] < m[3] + 0.02,
        )
      )
        continue;
      marks.push(mark);
      B(mark[0], mark[1], mark[2], mark[3], h, h + 0.001, long ? PINE_D : KNOT);
    }
    for (const lx of [x0 + ins, x1 - ins - lg])
      for (const ly of [y0 + ins, y1 - ins - lg]) {
        B(lx, lx + lg, ly, ly + lg, 0, h - th, LEGC, { grain: true });
        const out = lx < tx ? lx - 0.003 : lx + lg; // the white strip
        B(out, out + 0.003, ly + 0.035, ly + 0.055, 0.02, h - th - 0.02, STRIP);
      }
    for (const ly of [y0 + ins, y1 - ins - 0.025])
      B(x0 + ins + lg, x1 - ins - lg, ly, ly + 0.025, h - th - 0.1, h - th, PINE_D); // the rails across
    for (const lx of [x0 + ins, x1 - ins - 0.025])
      B(lx, lx + 0.025, y0 + ins + lg, y1 - ins - lg, h - th - 0.1, h - th, PINE_D); // along
    solids.push(whole());
    block(x0, x1, y0, y1);
    for (const cy of CHAIR_Y)
      for (const s of [-1, 1]) {
        const cx = tx + s * 0.86;
        chairs.push({ ci: T(cx), cj: T(cy), L: T(0.42), D: T(0.42), style: "aframe" });
        // the place: the sitter looks at the table (west of it: east, +i; east of it: west, -i)
        places.push({ kind: "desk", i: T(cx + (s < 0 ? 0.15 : -0.04)), j: T(cy), flip: true, back: s > 0 });
      }
  }

  // --- the bookshelf: two pine units against the east wall (open to the west), each a cabinet with two doors at its
  // foot and open shelves over it; books in stacks and standing, half the shelves fuller than the others; a trailing
  // plant on the first shelf of the north one
  {
    const xb = XW - SHELF_D,
      r = seeded(88),
      H = 2.1,
      t = 0.025,
      levels = [0.55, 0.92, 1.29, 1.66];
    for (let k = 0; k < 2; k++) {
      const y0 = SHELF[k],
        y1 = SHELF[k + 1];
      B(xb, XW, y0, y0 + t, 0, H, PINE, { grain: true }); // the sides
      B(xb, XW, y1 - t, y1, 0, H, PINE, { grain: true });
      B(xb, XW, y0 + t, y1 - t, H - t, H, PINE, { grain: true }); // the top
      B(xb + 0.02, XW, y0 + t, y1 - t, 0, 0.04, PINE_D); // the plinth
      const ym = (y0 + y1) / 2; // the doors
      B(xb, xb + 0.02, y0 + t, ym - 0.002, 0.04, levels[0], PINE, { grain: true });
      B(xb, xb + 0.02, ym + 0.002, y1 - t, 0.04, levels[0], PINE, { grain: true });
      B(xb + 0.02, XW, ym - 0.002, ym + 0.002, 0.04, levels[0], PINE_D);
      for (const ky of [ym - 0.04, ym + 0.03]) B(xb - 0.012, xb, ky, ky + 0.01, 0.42, 0.48, [60, 56, 52]); // the knobs
      for (const lz of levels) B(xb, XW, y0 + t, y1 - t, lz, lz + t, PINE, { grain: true }); // the shelves
      // what stands on the shelves over the cabinet (between this shelf's top and the next one)
      for (let s = 0; s < levels.length; s++) {
        const z0 = levels[s] + t,
          zTop = (s + 1 < levels.length ? levels[s + 1] : H - t) - 0.02;
        let y = y0 + t + 0.02;
        const end = y1 - t - 0.02;
        if (k === 0 && s === 0) {
          // the plant
          B(xb + 0.08, xb + 0.22, y, y + 0.14, z0, z0 + 0.1, [176, 120, 80]);
          const g = [
            [0, 0.16, 0.1, 0.2],
            [0.02, 0.14, 0.2, 0.27],
            [-0.02, 0.18, 0.27, 0.33],
          ];
          for (const [dx0, dw, za, zb] of g)
            B(xb + 0.04 + dx0, xb + 0.04 + dx0 + dw + 0.08, y - 0.02, y + 0.2, z0 + za, z0 + zb, [74, 128, 70]);
          B(xb + 0.01, xb + 0.04, y + 0.02, y + 0.16, z0 + 0.02, z0 + 0.2, [62, 112, 60]); // a stem hanging over
          y += 0.26;
        }
        while (y < end - 0.06) {
          const kind = r();
          if (kind < 0.25) {
            y += 0.06 + r() * 0.12;
            continue;
          } // a gap
          if (kind < 0.62) {
            // a stack lying flat
            const w = Math.min(end - y, 0.16 + r() * 0.08),
              n = 2 + Math.floor(r() * 5);
            let z = z0;
            for (let q = 0; q < n && z < zTop - 0.05; q++) {
              const bh = 0.025 + r() * 0.025,
                inset = r() * 0.03;
              B(
                xb + 0.04 + inset,
                XW - 0.03,
                y + inset * 0.5,
                y + w - inset * 0.5,
                z,
                Math.min(zTop, z + bh),
                BOOKS[Math.floor(r() * BOOKS.length)],
              );
              z += bh;
            }
            y += w + 0.02;
          } else {
            // books standing side by side
            const n = 2 + Math.floor(r() * 6);
            for (let q = 0; q < n && y < end - 0.03; q++) {
              const bw = 0.022 + r() * 0.025,
                bh = Math.min(zTop - z0, 0.18 + r() * 0.08);
              B(xb + 0.05 + r() * 0.03, XW - 0.03, y, y + bw, z0, z0 + bh, BOOKS[Math.floor(r() * BOOKS.length)]);
              y += bw + 0.002;
            }
            y += 0.03;
          }
        }
      }
    }
    solids.push(whole());
    block(xb - 0.02, XW, SHELF[0], SHELF[2]);
  }

  return {
    solids,
    flats,
    blockers,
    chairs,
    places,
    // the bay (x0, y0, x1, y1) where the plan's furniture gives way to this; the railing's line (x from, to, y): the
    // plan's wall there is not built
    area: [T(19.2), T(Y0 + 1.8), T(X1), T(Y1)],
    railLine: [T(RAIL[0]), T(X1), T(Y1)],
  };
}
