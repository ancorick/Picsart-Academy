// The Work Space (staff), floor 2, its west side: the numbers of the old v2/workspace2.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb, Vec2 } from "../types";
import type { ModelBuilder } from "./kit";

const WF = 5.63, NF = 0.11, COL = 7.15, PIER = 6.03, GREEN: Rgb = [30, 64, 48], WHITE: Rgb = [242, 242, 240], INK: Rgb = [70, 74, 86];

/**
 * What the floor needs of it, TILES. shelves, corner (x0, y0, x1, y1): the plan's bookshelves in the first and its
 * sideboard in the second give way to this; pier: the green bay's side wall, of the colour given, rising with the north
 * wall (from the west wall's face to it the wall goes on in the walls' own colour); cooler: where the plan's one was;
 * table: the plan's long table by the north wall, its middle, and the x it begins at now, its east end where it was.
 */
export const WORKSPACE2: {
  readonly shelves: Rect;
  readonly corner: Rect;
  readonly pier: Rect;
  readonly pierColour: string;
  readonly wallFace: number;
  readonly cooler: Vec2;
  readonly table: { readonly at: Vec2; readonly from: number };
} = {
  shelves: [5.55 * M, 0.15 * M, 6.3 * M, 6.1 * M],
  corner: [6.1 * M, 0.15 * M, 7.15 * M, 0.75 * M],
  pier: [(PIER - 0.08) * M, NF * M, PIER * M, (NF + 0.6) * M],
  pierColour: "#1e4030",
  wallFace: WF * M,
  cooler: [7.8 * M, 0.32 * M],
  table: { at: [10.105 * M, 0.3 * M], from: 8.04 * M },
};

/** The whiteboard wall, the green corner with the counter, the cabinet, the coat stand, the cooler behind the column, the snake plant. */
export function workspace2(m: ModelBuilder): void {
  boardWall(m);
  greenWall(m);
  counter(m);
  cabinet(m);
  coatStand(m);
  m.cooler(7.6, NF + 0.02, { white: true, bottle: false });
  m.block(7.6, 7.91, NF, NF + 0.37);
  m.plant({ x: 5.85, y: 5.72, h: 0, p: 0.34, ph: 0.62, kind: "snake", seed: 41, size: 1.1 });
  m.block(5.68, 6.02, 5.55, 5.89);
}

/** West: the whiteboard wall written over with a marker: headings, lines, little squares; a socket. */
function boardWall(m: ModelBuilder): void {
  const f = WF, at = (y0: number, y1: number, z0: number, z1: number, c: Rgb, d = 0.001): unknown => m.box(f, f + d, y0, y1, z0, z1, c);
  at(1.9, 5.4, 0.35, 2.3, [250, 250, 249]);
  const r = seeded(31);
  for (const [y0, w] of [[2.35, 0.42], [3.05, 0.38], [3.7, 0.3]]) {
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
  for (const [y, z, s] of [[2.6, 1.85, 0.08], [3.15, 1.9, 0.07], [3.3, 1.78, 0.06], [3.55, 1.88, 0.09], [3.6, 1.76, 0.07]]) {
    at(y, y + s, z, z + 0.006, INK, 0.0015);
    at(y, y + s, z + s - 0.006, z + s, INK, 0.0015);
    at(y, y + 0.006, z, z + s, INK, 0.0015);
    at(y + s - 0.006, y + s, z, z + s, INK, 0.0015);
  }
  at(2.2, 2.212, 1.7, 1.86, INK, 0.0015);
  at(2.15, 2.26, 1.74, 1.75, INK, 0.0015);
  at(2.15, 2.26, 1.81, 1.82, INK, 0.0015);
  at(4.75, 4.87, 0.3, 0.38, [236, 236, 234], 0.012); // the socket
  m.end({ wall: "w" });
}

/** North, between the pier and the column: the green bay's back, the coffee machine's box on it. */
function greenWall(m: ModelBuilder): void {
  const f = NF, at = (x0: number, x1: number, z0: number, z1: number, c: Rgb, d0: number, d1: number): unknown => m.box(x0, x1, f + d0, f + d1, z0, z1, c);
  at(PIER, COL, 0, 2.38, GREEN, 0, 0.002);
  at(6.55, 6.77, 1.35, 1.62, [34, 36, 40], 0.002, 0.1);
  m.end({ wall: "n" });
}

/** In the green bay: dark doors under a black top, the sink and its tap. */
function counter(m: ModelBuilder): void {
  const x0 = PIER, x1 = COL, y0 = NF, y1 = NF + 0.56, h = 0.9;
  m.box(x0, x1, y0, y1 - 0.02, 0.08, h - 0.03, [62, 64, 68]);
  m.box(x0 + 0.02, x1 - 0.02, y0, y1 - 0.05, 0, 0.08, [30, 30, 33]); // the plinth, set back
  m.box(x0, x1, y1 - 0.02, y1, 0.1, h - 0.05, [70, 72, 77]); // the doors' faces
  m.box(x0, x1, y0, y1 + 0.02, h - 0.03, h, [20, 20, 22]); // the black top
  m.box(6.45, 6.85, y0 + 0.12, y0 + 0.42, h, h + 0.004, [120, 124, 130]); // the sink
  m.box(6.63, 6.67, y0 + 0.04, y0 + 0.08, h, h + 0.3, [150, 154, 160]); // the tap
  m.box(6.63, 6.67, y0 + 0.08, y0 + 0.19, h + 0.27, h + 0.3, [150, 154, 160]);
  m.end();
  m.block(x0, x1, y0, y1 + 0.02);
}

/** White, three wide: doors below, open shelves over them, white bottles on two of these. */
function cabinet(m: ModelBuilder): void {
  const x0 = WF, x1 = WF + 0.4, y0 = NF + 0.6, n = 3, cw = 0.38, y1 = y0 + n * cw, H = 2.05, t = 0.02;
  m.box(x0, x1, y0, y0 + t, 0, H, WHITE);
  m.box(x0, x1, y1 - t, y1, 0, H, WHITE); // the sides
  m.box(x0, x1, y0 + t, y1 - t, H - t, H, WHITE); // the top
  m.box(x0, x0 + 0.02, y0 + t, y1 - t, 0, H - t, [232, 232, 230]); // the back
  m.box(x0 + 0.02, x1, y0 + t, y1 - t, 0, 0.06, [220, 220, 218]); // the plinth
  m.box(x0 + 0.02, x1, y0 + t, y1 - t, 0.82, 0.84, WHITE); // the shelf over the doors
  for (const z of [1.25, 1.65]) m.box(x0 + 0.02, x1, y0 + t, y1 - t, z, z + t, WHITE); // the shelves
  for (let k = 0; k < n; k++) {
    const a = y0 + k * cw + (k ? 0.01 : t), b = y0 + (k + 1) * cw - (k < n - 1 ? 0.01 : t);
    m.box(x1 - 0.02, x1, a + 0.002, b - 0.002, 0.06, 0.82, WHITE); // its door
    m.box(x1, x1 + 0.012, b - 0.06, b - 0.04, 0.62, 0.72, [150, 152, 156]); // the knob
    if (k < n - 1)
      for (const [za, zb] of [[0.06, 0.82], [0.84, 1.25], [1.27, 1.65], [1.67, H - t]])
        m.box(x0 + 0.02, x1 - (za < 0.1 ? 0.02 : 0), b, b + 0.02, za, zb, WHITE); // the upright after it
  }
  for (const [y, z] of [[y0 + 0.08, 0.84], [y0 + 0.16, 0.84], [y0 + 0.24, 0.84], [y1 - 0.3, 1.27], [y1 - 0.2, 1.27]])
    m.box(x0 + 0.12, x0 + 0.2, y, y + 0.06, z, z + 0.22, [250, 250, 250]);
  m.end();
  m.block(x0, x1 + 0.02, y0, y1);
}

/** White: a pole on a crossed foot, four hooks at the top. */
function coatStand(m: ModelBuilder): void {
  const cx = 5.88, cy = 2.12; // (south of the cabinet's end, y 1.85)
  m.box(cx - 0.16, cx + 0.16, cy - 0.02, cy + 0.02, 0, 0.03, WHITE);
  m.box(cx - 0.02, cx + 0.02, cy - 0.16, cy - 0.02, 0, 0.03, WHITE);
  m.box(cx - 0.02, cx + 0.02, cy + 0.02, cy + 0.16, 0, 0.03, WHITE);
  m.box(cx - 0.015, cx + 0.015, cy - 0.015, cy + 0.015, 0.03, 1.78, WHITE);
  m.box(cx + 0.015, cx + 0.11, cy - 0.01, cy + 0.01, 1.6, 1.63, WHITE);
  m.box(cx - 0.11, cx - 0.015, cy - 0.01, cy + 0.01, 1.6, 1.63, WHITE);
  m.box(cx - 0.01, cx + 0.01, cy + 0.015, cy + 0.11, 1.5, 1.53, WHITE);
  m.box(cx - 0.01, cx + 0.01, cy - 0.11, cy - 0.015, 1.5, 1.53, WHITE);
  m.end();
  m.block(cx - 0.17, cx + 0.17, cy - 0.17, cy + 0.17);
}
