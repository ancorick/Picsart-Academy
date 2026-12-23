// Аудитория Grace Hopper (the plan's meeting room), floor 1: the glass front, the cream wall with the whiteboard, grey
// concrete with a yellow column, the wall written all over, cherry tables. The numbers of the old v2/hopper.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb } from "../types";
import { ductBehind, LOWER } from "./kit";
import type { ModelBuilder, WallFrame } from "./kit";

const CHERRY: Rgb = [178, 86, 38], EDGE: Rgb = [244, 242, 236], FRAME: Rgb = [28, 28, 31], BLACK: Rgb = [22, 22, 25], GREY: Rgb = [158, 158, 156];
const X0 = 5.36, X1 = 9.28, Y0 = 0, Y1 = 6.65, FACE = 0.07, L = 0.015; // L: how thick the linings are
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const G0 = 6.61, G1 = 6.69; // the glass partition (y from, to)
// the north wall's bay and its two columns are the building's own: the linings here cover their faces into the room
const BAY = 0.18, BAY_END = 8.11, C1 = 5.7, C2 = [7.05, 7.65] as const, COL_D = 0.74, DOOR = 1.2;
const TCOLS = [6.4, 8.1] as const, ROWS = [1.8, 2.8, 3.8], DOUBLE = [4.64, 5.46] as const;
const PILASTERS = [[2.05, 2.33], [3.62, 3.9]] as const, PIL_OUT = 0.12, CORNER = 6.22, BOARD = [4.08, 5.66] as const;
const EAX: readonly (readonly string[])[] = [
  ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
];

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way, its seats stay;
 * glassLine (x from, x to, y): the room's south wall is not built, the glass partition stands there (people keep out).
 */
export const HOPPER: { readonly area: Rect; readonly glassLine: readonly [number, number, number] } = {
  area: [X0 * M, Y0 * M, X1 * M, Y1 * M],
  glassLine: [X0 * M, X1 * M, Y1 * M],
};

export function hopper(m: ModelBuilder): void {
  m.flat(WF, NF, EF, G0, "#cfcac2");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#bbb6ad");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#bbb6ad");
  linings(m);
  westWall(m);
  northWall(m);
  // the glass partition: the lower panes clear, frosted ones over them, a light transom at the top
  const a = WF + L, b = EF - L, n = 4;
  m.pane({
    ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1],
    bands: [{ z0: 0.71, z1: 2.2, c: [236, 239, 239], a: 0.7 }, { z0: 2.25, z1: 2.38, c: [180, 190, 196], a: 0.4 }],
    bottom: 0.06, rails: [[0.66, 0.71], [2.2, 2.25]],
    posts: Array.from({ length: n - 1 }, (_, k) => {
      const x = a + ((b - a) * (k + 1)) / n;
      return [x - 0.025, x + 0.025] as const;
    }),
  });
  eastWall(m);
  for (const tx of TCOLS) tables(m, tx);
  tvStand(m);
  tripod(m);
  foldingChair(m);
}

function linings(m: ModelBuilder): void {
  m.lining(WF, C1, COL_D, COL_D + L, "#a2a2a0", "n"); // the corner column (concrete): its face into the room
  m.lining(C1, C1 + L, BAY, COL_D, "#9a9a98", "n"); // and its east side
  m.lining(C1 + L, C2[0] - L, BAY, BAY + L, "#9e9e9c", "n"); // the concrete between the columns
  m.lining(C2[0] - L, C2[0], BAY + L, COL_D, "#e8c410", "n"); // the middle column, yellow: its west side,
  m.lining(C2[0] - L, C2[1] + L, COL_D, COL_D + L, "#f0ce12", "n"); // its face,
  m.lining(C2[1], C2[1] + L, BAY + L, COL_D, "#e8c410", "n"); // its east side
  m.lining(C2[1] + L, BAY_END, BAY, BAY + L, "#9e9e9c", "n"); // the concrete to the bay's end
  m.lining(BAY_END, EF, NF, NF + L, "#9e9e9c", "n"); // and on to the east wall
  m.lining(WF, WF + L, COL_D + L, G0, "#eee8da", "w"); // cream plaster
  m.lining(EF - L, EF, DOOR, G0, "#f6f6f4", "e"); // the whiteboard wall
  for (const [a, b] of PILASTERS) {
    m.lining(WF + L, WF + L + PIL_OUT, a, b, "#f1ebde", "w");
    m.block(WF, WF + 0.14, a, b);
  }
  m.lining(WF + L, WF + L + 0.16, CORNER, G0, "#f1ebde", "w"); // the wider pilaster in the south corner
  m.block(WF, WF + 0.18, CORNER, G0);
}

/** Faint patches on a plain wall between u0 and u1 (plaster, concrete), on a skin of the wall's own colour. */
function patches(at: WallFrame["at"], u0: number, u1: number, z0: number, z1: number, count: number, base: Rgb, spread: number, seed: number): void {
  const r = seeded(seed);
  at(u0, u1, 0, 2.38, 0, 0.001, base);
  for (let k = 0; k < count; k++) {
    const w = 0.08 + r() * 0.34, h = 0.04 + r() * 0.16;
    if (u1 - u0 < w + 0.04) continue;
    const u = u0 + 0.02 + r() * (u1 - u0 - w - 0.04), z = z0 + r() * (z1 - z0 - h), d = (r() - 0.5) * 2 * spread;
    at(u, u + w, z, z + h, 0.001, 0.002 + (k % 3) * 0.0005, base.map(c => Math.max(0, Math.min(255, c + d))));
  }
}

/** Cream plaster; the whiteboard with "EAX" in green and a line of handwriting; the duct along the top (it hides the light bars at every turn). */
function westWall(m: ModelBuilder): void {
  const { at } = m.wall("w", WF + L);
  let a = COL_D + L;
  for (const [p, q] of [...PILASTERS, [CORNER, CORNER]] as const) {
    patches(at, a, p, 0.12, 2.0, 10, [238, 232, 218], 4, Math.round(a * 100));
    at(a, p, 0, 0.08, 0.001, 0.006, [222, 216, 204]);
    a = q;
  }
  const [b0, b1] = BOARD, bz0 = 0.95, bz1 = 1.85;
  at(b0, b1, bz0, bz1, 0, 0.012, [196, 198, 202]); // the frame
  at(b0 + 0.025, b1 - 0.025, bz0 + 0.025, bz1 - 0.025, 0.012, 0.014, [250, 250, 249]); // the board
  at(b0 + 0.12, b0 + 0.6, bz1 - 0.2, bz1 - 0.17, 0.014, 0.015, [236, 238, 241]); // a shine
  // seen from the room this wall runs to the left as y grows: the letters go from the south end northwards
  const q = 0.03, gw = 5 * q + 0.05, x0 = (b0 + b1) / 2 + (3 * gw - 0.05) / 2, zt = bz1 - 0.16;
  EAX.forEach((glyph, k) =>
    glyph.forEach((row, r) =>
      [...row].forEach((v, c) => {
        if (v !== "1") return;
        const u = x0 - k * gw - (c + 1) * q, z = zt - (r + 1) * q;
        at(u, u + q, z, z + q, 0.014, 0.016, (r + c + k) % 3 ? [64, 138, 118] : [40, 96, 84]);
      }),
    ),
  );
  // "Academy Platf…": strokes up and down along a line, in brown and green
  const hr = seeded(31);
  for (let u = b0 + 0.22; u < b1 - 0.28; ) {
    const w = 0.012 + hr() * 0.02, gap = hr() < 0.14 ? 0.07 : 0.006, z = bz0 + 0.3 + (b1 - u) * 0.04 + hr() * 0.03;
    at(u, u + w, z, z + 0.03 + hr() * 0.05, 0.014, 0.0155, u > (b0 + b1) / 2 ? [150, 118, 70] : [90, 130, 96]);
    u += w + gap;
  }
  at(b0 + 0.15, b1 - 0.15, bz0 - 0.025, bz0, 0, 0.06, [188, 190, 194]); // the tray
  at(b0 + 0.4, b0 + 0.53, bz0, bz0 + 0.018, 0.025, 0.045, [30, 120, 90]); // a marker on it
  const front = 0.02, low = (0.36 - front) * LOWER, d0 = COL_D + L + 0.02, d1 = SF - 0.02;
  ductBehind(at, d0, d1, 2.23, 2.36, 0.18, 0.36, front, [34, 34, 37]);
  for (const y of [1.4, 2.9, 4.4, 5.9]) at(y, y + 0.04, 2.225 - low, 2.365 - low, front, front + 0.01, [56, 56, 60]); // its bands
  at(d0, d1, 2.36 - 0.18 * LOWER, 2.36, 0.001, 0.005, [42, 42, 46], { shade: "asis" }); // the cable tray between it and the wall, seen from above
  m.end();
}

/** Grey concrete, a thing for each stretch between the columns; the roller blind east of the yellow one. */
function northWall(m: ModelBuilder): void {
  const past = m.wall("n", NF + L).at, bay = m.wall("n", BAY + L).at, d0 = BAY_END + 0.06, d1 = EF - 0.14;
  patches(past, BAY_END, EF, 0.1, 2.3, 8, GREY, 10, 7);
  past(d0, d1, 0, 2.3, 0.001, 0.012, [26, 26, 28]); // the frame
  past(d0 + 0.04, d1 - 0.04, 0.02, 2.14, 0.012, 0.016, [78, 80, 84]); // the blind
  past(d0 + 0.08, d1 - 0.08, 0.06, 2.1, 0.016, 0.017, [88, 90, 95]); // its sheen
  past(d0 + 0.04, d1 - 0.04, 0.02, 0.05, 0.016, 0.024, [46, 46, 50]); // its bottom bar
  past(d0 + 0.02, d1 - 0.02, 2.14, 2.26, 0.012, 0.06, [52, 52, 56]); // the roller's box
  past(d1 + 0.03, d1 + 0.1, 0.3, 0.37, 0.001, 0.015, [240, 240, 238]); // the socket
  m.end();
  patches(bay, C2[1] + L, BAY_END, 0.1, 2.3, 6, GREY, 10, 8);
  m.end();
  patches(bay, C1 + L, C2[0] - L, 0.1, 2.3, 22, GREY, 10, 5);
  bay(6.3, 6.42, 2.22, 2.34, 0.001, 0.1, [244, 244, 242]); // the camera's dome
  bay(6.33, 6.39, 2.18, 2.22, 0.03, 0.08, [40, 40, 44]);
  m.end();
}

/** White and glossy, notes in grey marker in rows all over it: words of strokes, here and there a line under one. */
function eastWall(m: ModelBuilder): void {
  const { at } = m.wall("e", EF - L), r = seeded(77);
  at(DOOR, SF - L, 0, 2.38, 0, 0.001, [246, 246, 244]); // the board's skin
  at(DOOR, SF - L, 0, 0.08, 0.001, 0.006, [214, 214, 212]); // the skirting
  for (let z = 2.05; z > 0.7; z -= 0.13 + r() * 0.05) {
    let u = DOOR + 0.2 + r() * 0.5;
    const end = SF - 0.4 - r() * 1.2, ink: Rgb = r() < 0.75 ? [172, 174, 182] : [150, 166, 176];
    while (u < end) {
      const word = 0.06 + r() * 0.16;
      for (let v = u; v < u + word; v += 0.018) at(v, v + 0.01, z + r() * 0.012, z + 0.022 + r() * 0.028, 0.001, 0.0025, ink);
      u += word + 0.04 + r() * 0.05;
      if (r() < 0.04) at(u - word - 0.06, u - 0.05, z - 0.012, z - 0.006, 0.001, 0.0025, ink);
    }
    if (r() < 0.35) z -= 0.16; // a gap between the notes
  }
  at(6.1, 6.22, 2.12, 2.2, 0, 0.06, [24, 24, 27]); // the webcam
  at(6.14, 6.18, 2.15, 2.17, 0.06, 0.065, [70, 90, 120]);
  m.end();
}

/** A cherry-red top with a white edge on two black square loops, one at each end. */
function table(m: ModelBuilder, x0: number, x1: number, y0: number, y1: number): void {
  const h = 0.74;
  m.box(x0, x1, y0, y1, h - 0.028, h - 0.004, EDGE);
  m.box(x0, x1, y0, y1, h - 0.004, h, CHERRY, { edge: "rgba(120,58,24,.7)" });
  for (const x of [x0 + 0.06, x1 - 0.085]) {
    m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME); // the foot
    m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.055, h - 0.028, FRAME); // the bar under the top
    for (const y of [y0 + 0.03, y1 - 0.055]) m.box(x, x + 0.025, y, y + 0.025, 0.025, h - 0.055, FRAME); // the uprights
  }
}

/** A column of them: three tables and a double one at the front, the chairs on the north side (and one on the south). */
function tables(m: ModelBuilder, tx: number): void {
  const h = 0.74;
  for (const ty of ROWS) {
    const y0 = ty - 0.12, y1 = ty + 0.33;
    table(m, tx - 0.6, tx + 0.6, y0, y1);
    for (const dx of [-0.3, 0.3]) {
      m.laptop(tx + dx, y0 + 0.14, h, "s");
      m.chair(tx + dx, ty - 0.33, { size: 0.38 });
    }
    m.end();
    m.block(tx - 0.6, tx + 0.6, y0, y1);
  }
  const [y0, y1] = DOUBLE, ym = (y0 + y1) / 2;
  table(m, tx - 0.6, tx + 0.6, y0, ym - 0.002);
  table(m, tx - 0.6, tx + 0.6, ym + 0.002, y1);
  for (const dx of [-0.3, 0.3]) {
    m.laptop(tx + dx, y0 + 0.14, h, "s");
    m.chair(tx + dx, y0 - 0.21, { size: 0.38 });
  }
  if (tx === TCOLS[1]) {
    m.laptop(8.4, y1 - 0.14, h, "n");
    m.chair(8.4, y1 + 0.23, { size: 0.38 });
  }
  m.end();
  m.block(tx - 0.6, tx + 0.6, y0, y1);
}

/** The TV at the west end of the glass, looking north at the class: two feet with castors, a shelf under it, the UPS. */
function tvStand(m: ModelBuilder): void {
  const cx = 6.3, py = 6.4;
  for (const x of [cx - 0.32, cx + 0.24]) {
    m.box(x, x + 0.08, 5.98, 6.5, 0.035, 0.08, BLACK); // the foot
    for (const y of [5.99, 6.45]) m.box(x + 0.015, x + 0.065, y, y + 0.05, 0, 0.035, [50, 50, 54]); // castors
  }
  m.box(cx - 0.24, cx + 0.24, py, py + 0.06, 0.035, 0.08, BLACK); // the bar between the feet
  for (const x of [cx - 0.18, cx + 0.12]) m.box(x, x + 0.06, py, py + 0.06, 0.08, 1.95, [36, 36, 40]); // the posts
  m.box(cx - 0.03, cx + 0.03, py - 0.04, py, 0.93, 1.02, BLACK); // the shelf's arm
  m.box(cx - 0.26, cx + 0.26, 6.04, py - 0.04, 1.0, 1.02, [30, 30, 33]); // the shelf
  m.box(cx - 0.7, cx + 0.7, py - 0.07, py - 0.005, 1.08, 1.9, [20, 20, 23]); // the TV
  m.box(cx - 0.67, cx + 0.67, py - 0.075, py - 0.07, 1.11, 1.87, [34, 38, 46]); // its screen
  m.box(cx - 0.5, cx - 0.1, py - 0.077, py - 0.075, 1.6, 1.75, [52, 58, 70]); // a reflection on it
  m.box(cx + 0.5, cx + 0.8, 6.18, 6.46, 0, 0.2, [26, 26, 29]); // the UPS
  m.box(cx + 0.53, cx + 0.6, 6.175, 6.18, 0.12, 0.16, [80, 200, 120]); // its light
  m.end();
  m.block(cx - 0.7, cx + 0.8, 5.98, 6.5);
}

/** A phone on a tripod in front of the whiteboard, looking east at the class. */
function tripod(m: ModelBuilder): void {
  const cx = 5.7, cy = 4.4, hub = 0.78, steps = 6;
  for (const a of [Math.PI, Math.PI / 3, -Math.PI / 3])
    for (let k = 0; k < steps; k++) {
      const r = 0.035 + (0.17 * (k + 0.5)) / steps, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      m.box(x - 0.011, x + 0.011, y - 0.011, y + 0.011, hub * (1 - (k + 1) / steps), hub * (1 - k / steps), [30, 30, 33]);
    }
  m.box(cx - 0.02, cx + 0.02, cy - 0.02, cy + 0.02, hub, hub + 0.05, [40, 40, 44]); // the hub
  m.box(cx - 0.01, cx + 0.01, cy - 0.01, cy + 0.01, hub + 0.05, 1.42, [60, 60, 64]); // the column
  m.box(cx - 0.03, cx + 0.03, cy - 0.03, cy + 0.03, 1.42, 1.47, [34, 34, 38]); // the head
  m.box(cx + 0.03, cx + 0.06, cy - 0.005, cy + 0.005, 1.44, 1.45, [34, 34, 38]); // its handle
  m.box(cx - 0.015, cx + 0.015, cy - 0.045, cy + 0.045, 1.47, 1.62, [24, 24, 27]); // the phone
  m.box(cx + 0.015, cx + 0.017, cy - 0.04, cy + 0.04, 1.48, 1.61, [40, 50, 70]);
  m.end();
  m.block(cx - 0.2, cx + 0.2, cy - 0.2, cy + 0.2);
}

/** In the south-east corner: a silver frame on castors, a black mesh seat and back. Nobody sits on it. */
function foldingChair(m: ModelBuilder): void {
  const x0 = 8.78, x1 = 9.2, y0 = 6.08, y1 = 6.5, SILVER: Rgb = [196, 198, 204];
  for (const x of [x0 + 0.02, x1 - 0.05])
    for (const y of [y0 + 0.02, y1 - 0.05]) {
      m.box(x, x + 0.03, y, y + 0.03, 0, 0.04, BLACK); // castors
      m.box(x + 0.005, x + 0.025, y + 0.005, y + 0.025, 0.04, 0.44, SILVER); // the legs
    }
  m.box(x0 + 0.02, x1 - 0.02, y0 + 0.03, y1 - 0.06, 0.44, 0.48, [30, 30, 33]); // the seat
  for (const x of [x0 + 0.025, x1 - 0.045]) m.box(x, x + 0.02, y1 - 0.045, y1 - 0.025, 0.44, 0.92, SILVER); // the back's uprights
  m.box(x0 + 0.045, x1 - 0.045, y1 - 0.05, y1 - 0.02, 0.55, 0.9, [36, 36, 40]); // the back
  for (const x of [x0, x1 - 0.04]) m.box(x, x + 0.04, y0 + 0.06, y1 - 0.08, 0.64, 0.67, BLACK); // the arms
  for (const x of [x0 + 0.01, x1 - 0.03]) m.box(x, x + 0.02, y0 + 0.08, y0 + 0.1, 0.48, 0.64, SILVER);
  m.end();
  m.block(x0, x1, y0, y1);
}
