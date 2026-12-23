// @ts-nocheck
// The Work Space of the second floor (x 5.52..17.76 m, y 0..6.13 m), its west side as in its photos (docs/workspace),
// for v2. Sizes in metres; the west wall's face (towards the room) at x 5.63, the north wall's at y 0.11.
// - the west wall is a whiteboard (painted to be written on): marker writing and little drawings on it, a socket;
// - at its north end a white cabinet of open shelves over two doors, a few white bottles on the shelves, and a white
//   coat stand south of it;
// - a thin dark green side wall of the bay from the cabinet's end to the north wall, flush with the cabinet's front;
// - along the north wall from the pier to the wall column (x 7.15) the wall dark green with a black counter in front
//   of it (a small sink and a tap, a dark paper-towel box on the green), the cabinet's end against it; the water cooler
//   behind the column;
// - at the wall's south end a snake plant in a tall black pot.
// What hangs on the walls shows while they stand up to it (decal.js); every piece is one whole object.
import { boxMesh } from "./stairs";
import { decal } from "./decal";
import { plantOnStand } from "./plants";
import { makeCooler } from "./cooler";

const WF = 5.63,
  NF = 0.11,
  COL = 7.15,
  PIER = 6.03,
  GREEN = [30, 64, 48],
  WHITE = [242, 242, 240],
  INK = [70, 74, 86];
function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function makeWorkspace2(M) {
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
  const solids = [],
    blockers = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });

  // the whiteboard wall: its gloss (a white skin), the writing in marker, the doodles, a socket
  {
    const f = WF,
      at = (y0, y1, z0, z1, c, d = 0.001) => B(f, f + d, y0, y1, z0, z1, c);
    at(1.9, 5.4, 0.35, 2.3, [250, 250, 249]);
    const r = seeded(31);
    // three columns of headings with lists under them, a line across, more lines below
    for (const [y0, w] of [
      [2.35, 0.42],
      [3.05, 0.38],
      [3.7, 0.3],
    ]) {
      at(y0, y0 + w, 1.62, 1.64, INK, 0.0015); // the heading
      at(y0, y0 + w, 1.585, 1.59, INK, 0.0015); // underlined
      for (let k = 0; k < 4; k++) {
        const ln = 0.18 + r() * 0.3;
        at(y0 + 0.03, y0 + 0.03 + ln, 1.5 - k * 0.08, 1.512 - k * 0.08, INK, 0.0015);
      }
    }
    at(2.3, 4.2, 1.14, 1.146, INK, 0.0015); // the line across
    for (let k = 0; k < 3; k++) {
      const ln = 0.3 + r() * 0.35;
      at(2.35, 2.35 + ln, 1.04 - k * 0.09, 1.052 - k * 0.09, INK, 0.0015);
    }
    // the doodles over the lists: little squares and a dollar sign
    for (const [y, z, s] of [
      [2.6, 1.85, 0.08],
      [3.15, 1.9, 0.07],
      [3.3, 1.78, 0.06],
      [3.55, 1.88, 0.09],
      [3.6, 1.76, 0.07],
    ]) {
      at(y, y + s, z, z + 0.006, INK, 0.0015);
      at(y, y + s, z + s - 0.006, z + s, INK, 0.0015);
      at(y, y + 0.006, z, z + s, INK, 0.0015);
      at(y + s - 0.006, y + s, z, z + s, INK, 0.0015);
    }
    at(2.2, 2.212, 1.7, 1.86, INK, 0.0015);
    at(2.15, 2.26, 1.74, 1.75, INK, 0.0015);
    at(2.15, 2.26, 1.81, 1.82, INK, 0.0015);
    at(4.75, 4.87, 0.3, 0.38, [236, 236, 234], 0.012); // the socket
    solids.push(decal(boxes, [-1, 0], T(0.004)));
    boxes = [];
  }

  // the green bay of the north wall in the corner, the dark towel box on it
  {
    const f = NF,
      at = (x0, x1, z0, z1, c, d0, d1) => B(x0, x1, f + d0, f + d1, z0, z1, c);
    at(PIER, COL, 0, 2.38, GREEN, 0, 0.002);
    at(6.55, 6.77, 1.35, 1.62, [34, 36, 40], 0.002, 0.1);
    solids.push(decal(boxes, [0, -1], T(0.01)));
    boxes = [];
  }
  // the counter in front of it: dark base cabinets, a black top, a little sink and a tap
  {
    const x0 = PIER,
      x1 = COL,
      y0 = NF,
      y1 = NF + 0.56,
      h = 0.9;
    B(x0, x1, y0, y1 - 0.02, 0.08, h - 0.03, [62, 64, 68]);
    B(x0 + 0.02, x1 - 0.02, y0, y1 - 0.05, 0, 0.08, [30, 30, 33]); // the plinth, set back
    B(x0, x1, y1 - 0.02, y1, 0.1, h - 0.05, [70, 72, 77]); // the doors' faces
    B(x0, x1, y0, y1 + 0.02, h - 0.03, h, [20, 20, 22]); // the black top
    B(6.45, 6.85, y0 + 0.12, y0 + 0.42, h, h + 0.004, [120, 124, 130]); // the sink
    B(6.63, 6.67, y0 + 0.04, y0 + 0.08, h, h + 0.3, [150, 154, 160]); // the tap
    B(6.63, 6.67, y0 + 0.08, y0 + 0.19, h + 0.27, h + 0.3, [150, 154, 160]);
    solids.push(whole());
    block(x0, x1, y0, y1 + 0.02);
  }
  // the white cabinet against the west wall, from the counter on: three columns, a door at the foot of each, open
  // shelves above, a few bottles in them
  {
    const x0 = WF,
      x1 = WF + 0.4,
      y0 = NF + 0.6,
      n = 3,
      cw = 0.38,
      y1 = y0 + n * cw,
      H = 2.05,
      t = 0.02;
    B(x0, x1, y0, y0 + t, 0, H, WHITE);
    B(x0, x1, y1 - t, y1, 0, H, WHITE); // the sides
    B(x0, x1, y0 + t, y1 - t, H - t, H, WHITE); // the top
    B(x0, x0 + 0.02, y0 + t, y1 - t, 0, H - t, [232, 232, 230]); // the back
    B(x0 + 0.02, x1, y0 + t, y1 - t, 0, 0.06, [220, 220, 218]); // the plinth
    B(x0 + 0.02, x1, y0 + t, y1 - t, 0.82, 0.84, WHITE); // the shelf over the doors
    for (const z of [1.25, 1.65]) B(x0 + 0.02, x1, y0 + t, y1 - t, z, z + t, WHITE); // the shelves
    for (let k = 0; k < n; k++) {
      const a = y0 + k * cw + (k ? 0.01 : t),
        b = y0 + (k + 1) * cw - (k < n - 1 ? 0.01 : t);
      B(x1 - 0.02, x1, a + 0.002, b - 0.002, 0.06, 0.82, WHITE); // its door
      B(x1, x1 + 0.012, b - 0.06, b - 0.04, 0.62, 0.72, [150, 152, 156]); // the knob
      if (k < n - 1)
        for (const [za, zb] of [
          [0.06, 0.82],
          [0.84, 1.25],
          [1.27, 1.65],
          [1.67, H - t],
        ])
          B(x0 + 0.02, x1 - (za < 0.1 ? 0.02 : 0), b, b + 0.02, za, zb, WHITE); // the upright after it
    }
    // white bottles on two of the shelves
    for (const [y, z] of [
      [y0 + 0.08, 0.84],
      [y0 + 0.16, 0.84],
      [y0 + 0.24, 0.84],
      [y1 - 0.3, 1.27],
      [y1 - 0.2, 1.27],
    ])
      B(x0 + 0.12, x0 + 0.2, y, y + 0.06, z, z + 0.22, [250, 250, 250]);
    solids.push(whole());
    block(x0, x1 + 0.02, y0, y1);
  }
  // the white coat stand south of it: a pole on a foot, hooks at the top
  {
    const cx = 5.88,
      cy = 2.12; // (south of the cabinet's end, y 1.85)
    B(cx - 0.16, cx + 0.16, cy - 0.02, cy + 0.02, 0, 0.03, WHITE);
    B(cx - 0.02, cx + 0.02, cy - 0.16, cy - 0.02, 0, 0.03, WHITE);
    B(cx - 0.02, cx + 0.02, cy + 0.02, cy + 0.16, 0, 0.03, WHITE);
    B(cx - 0.015, cx + 0.015, cy - 0.015, cy + 0.015, 0.03, 1.78, WHITE);
    // the hooks, from the pole's sides out
    B(cx + 0.015, cx + 0.11, cy - 0.01, cy + 0.01, 1.6, 1.63, WHITE);
    B(cx - 0.11, cx - 0.015, cy - 0.01, cy + 0.01, 1.6, 1.63, WHITE);
    B(cx - 0.01, cx + 0.01, cy + 0.015, cy + 0.11, 1.5, 1.53, WHITE);
    B(cx - 0.01, cx + 0.01, cy - 0.11, cy - 0.015, 1.5, 1.53, WHITE);
    solids.push(whole());
    block(cx - 0.17, cx + 0.17, cy - 0.17, cy + 0.17);
  }
  // the water cooler behind the column: a white floor-standing one with no bottle on top (its photo), its back to the wall
  solids.push(makeCooler(7.6, NF + 0.02, M, { white: true, bottle: false }));
  block(7.6, 7.91, NF, NF + 0.37);
  // the snake plant in its tall black pot at the wall's south end
  solids.push(...plantOnStand({ x: 5.85, y: 5.72, h: 0, p: 0.34, ph: 0.62, kind: "snake", seed: 41, size: 1.1 }, M));
  block(5.68, 6.02, 5.55, 5.89);

  // the water cooler behind the column (x 7.15..7.55), the long table along the wall a little shorter for it
  // the thin side wall of the green bay, from the cabinet's end to the north wall, flush with its front, green as the bay
  return {
    pier: [PIER - 0.08, NF, PIER, NF + 0.6],
    pierColour: "#1e4030",
    solids,
    blockers,
    cooler: [7.8, 0.32],
    table: { from: 8.04, at: [10.105, 0.3] },
    area: [5.55, 0.15, 6.3, 6.1],
    corner: [6.1, 0.15, 7.15, 0.75],
  };
}
