// The "Hack the limits" corner of the hall's passage north of Ada Lovelace, floor 1: the shelf set into the wall by the
// Staff Only door, the long desk with five chairs, the mural over it. The numbers of the old v2/hack.js, metres.
import { M } from "../../config/types";
import type { Rect, Rgb } from "../types";
import type { ModelBuilder } from "./kit";
import { inPoly } from "./paint";

type Line = readonly (readonly [number, number])[];
const WHITE: Rgb = [242, 242, 238], BLACK: Rgb = [26, 26, 29], INK: Rgb = [24, 24, 26], COLUMN: Rgb = [77, 72, 68];
const FACE = 10.1 - 0.07; // the wall's face on the passage's side
const SHELF = [5.28, 5.73] as const, SHELF_BACK = 10.45, DESK = [5.85, 9.6] as const, CHAIRS = [6.15, 6.85, 7.55, 8.25, 8.95];

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's things along the wall in it give way; niche
 * (x from, x to, the wall's y): cut through the wall, the shelf stands in it.
 */
export const HACK: { readonly area: Rect; readonly niche: readonly [number, number, number] } = {
  area: [5.1 * M, (FACE - 0.62) * M, (DESK[1] + 0.05) * M, 10.1 * M],
  niche: [SHELF[0] * M, SHELF[1] * M, 10.1 * M],
};

// The hacker in profile, bent over the laptop: outlines in a unit square (x right, y down, as seen facing the wall)
const HOOD: Line = [
  [0.5, 0], [0.6, 0.015], [0.69, 0.08], [0.74, 0.19], [0.76, 0.31], [0.79, 0.44], [0.85, 0.58], [0.91, 0.72], [0.97, 0.86], [1, 0.97],
  [0.5, 0.97], [0.43, 0.9], [0.4, 0.79], [0.41, 0.69], [0.33, 0.68], [0.25, 0.68], [0.2, 0.655], [0.19, 0.62], [0.25, 0.56], [0.31, 0.5],
  [0.36, 0.44], [0.34, 0.37], [0.31, 0.29], [0.31, 0.19], [0.35, 0.1], [0.42, 0.035],
];
const LAPTOP: Line = [[0.01, 0.43], [0.14, 0.405], [0.2, 0.655], [0.07, 0.68]];
const LAPTOP_BASE: Line = [[0.07, 0.68], [0.2, 0.655], [0.42, 0.69], [0.3, 0.715]];
// the white lines cut out of the black
const LINES: readonly Line[] = [
  [[0.49, 0.03], [0.41, 0.08], [0.36, 0.17], [0.355, 0.27], [0.38, 0.35], [0.41, 0.41]], // the hood's rim
  [[0.56, 0.36], [0.53, 0.47], [0.52, 0.6]], // folds
  [[0.63, 0.4], [0.62, 0.52], [0.66, 0.68], [0.7, 0.8]],
  [[0.71, 0.5], [0.75, 0.66], [0.83, 0.82]],
  [[0.47, 0.62], [0.5, 0.75], [0.49, 0.88]],
  [[0.44, 0.47], [0.36, 0.55], [0.3, 0.61]], // the sleeve
  [[0.155, 0.41], [0.215, 0.655], [0.4, 0.685]], // the laptop's edge
  [[0.24, 0.6], [0.27, 0.64]], // the fingers
  [[0.28, 0.58], [0.31, 0.62]],
  [[0.32, 0.57], [0.35, 0.61]],
];
const GLYPH: Readonly<Record<string, readonly string[]>> = {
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
// how far each letter is out of line, as if glitched
const JITTER = [0, 0.004, -0.003, 0.002, 0, -0.004, 0.003, 0, 0.002, -0.002, 0.004, 0, -0.003, 0.002, 0];

const nearLine = (pl: Line, x: number, y: number, w: number): boolean =>
  pl.some((p, k) => {
    if (!k) return false;
    const [ax, ay] = pl[k - 1]!, dx = p[0] - ax, dy = p[1] - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy) < w;
  });
/** The hacker as n rows of n cells, "1" where it is black. */
function hackerCells(n: number): string[] {
  return Array.from({ length: n }, (_, r) => {
    let row = "";
    for (let c = 0; c < n; c++) {
      const x = (c + 0.5) / n, y = (r + 0.5) / n;
      const ink = (inPoly(x, y, HOOD) || inPoly(x, y, LAPTOP) || inPoly(x, y, LAPTOP_BASE)) && !LINES.some(l => nearLine(l, x, y, 0.011));
      row += ink ? "1" : "0";
    }
    return row;
  });
}
/** Each run of "1" in a row: its first cell and the one past its last. */
function runs(row: string, put: (from: number, to: number) => void): void {
  for (const run of row.matchAll(/1+/g)) put(run.index, run.index + run[0].length);
}

/** Its places: one at each chair, facing the wall. */
export function hack(m: ModelBuilder): void {
  m.lining(5.1, SHELF[0], FACE - 0.02, FACE, "#eee8da", "s");
  m.lining(SHELF[1], 9.62, FACE - 0.02, FACE, "#eee8da", "s");
  mural(m);
  shelf(m);
  desk(m);
}

/** On the lining. x falls to the west: left to right as one faces the wall. */
function mural(m: ModelBuilder): void {
  const wall = m.wall("s", FACE - 0.02);
  const at = (x0: number, x1: number, z0: number, z1: number): void => void wall.at(x0, x1, z0, z1, 0, 0.004, INK);
  const hacker = hackerCells(56), p = 1.25 / hacker.length, east = 7.32, top = 2.28;
  hacker.forEach((row, r) => runs(row, (c, e) => at(east - e * p, east - c * p, top - (r + 1) * p, top - r * p)));
  const q = 0.026, start = 8.75, base = 1.62;
  let g = 0;
  [..."HACK THE LIMITS"].forEach((ch, n) => {
    const rows = GLYPH[ch]!;
    rows.forEach((row, r) =>
      runs(row, (c, e) => {
        const zt = base + 5 * q - r * q + JITTER[n % JITTER.length]!;
        at(start - (g + e) * q, start - (g + c) * q, zt - q, zt);
      }),
    );
    g += rows[0]!.length + 1;
  });
  m.end();
}

/** Two columns of five open shelves in the hall's grey column, papers and books on them. */
function shelf(m: ModelBuilder): void {
  const [x0, x1] = SHELF, y0 = FACE - 0.02, y1 = SHELF_BACK, h = 2.0, mid = (x0 + x1) / 2, t = 0.03;
  m.box(x0, x1, y0, y1, 0, 0.08, COLUMN);
  m.box(x0, x0 + t, y0, y1, 0.08, 2.38, COLUMN);
  m.box(x1 - t, x1, y0, y1, 0.08, 2.38, COLUMN);
  m.box(x0 + t, x1 - t, y0, y1, h, 2.38, COLUMN); // over the shelf
  m.box(x0 + t, x1 - t, y1 - 0.01, y1, 0.08, h, [232, 232, 228]); // the back
  m.box(mid - 0.01, mid + 0.01, y0, y1 - 0.01, 0.08, h, WHITE); // the upright
  const things: readonly (readonly [Rgb, number])[] = [
    [[248, 248, 246], 0.05], [[40, 40, 44], 0.2], [[248, 248, 246], 0.07], [[60, 110, 180], 0.02], [[248, 248, 246], 0.04],
  ];
  [0.08, 0.46, 0.84, 1.22, 1.6].forEach((z, k) => {
    for (const [a, b] of [[x0 + t, mid - 0.01], [mid + 0.01, x1 - t]] as const) {
      const east = a > mid ? 1 : 0, [c, high] = things[(k * 2 + east) % things.length]!;
      if (k > 0) m.box(a, b, y0, y1 - 0.01, z - 0.02, z, WHITE); // the shelf
      if ((k + east) % 3 !== 2) m.box(a + 0.03, b - 0.03, y0 + 0.05, y1 - 0.06, z, z + high, c);
    }
  });
  m.end();
  m.block(x0, x1, y0, y1);
}

/** A white top with a black edge under it on thin black legs, a laptop in front of each chair. */
function desk(m: ModelBuilder): void {
  const [x0, x1] = DESK, y0 = FACE - 0.62, y1 = FACE - 0.025, h = 0.74;
  m.box(x0, x1, y0, y1, h - 0.025, h, WHITE, { edge: "rgba(170,170,166,.9)" });
  m.box(x0 + 0.02, x1 - 0.02, y0 + 0.02, y0 + 0.04, h - 0.06, h - 0.025, BLACK); // the edge under it
  for (const x of [x0 + 0.03, (x0 + x1) / 2 - 0.015, x1 - 0.06])
    for (const y of [y0 + 0.05, y1 - 0.06]) m.box(x, x + 0.03, y, y + 0.03, 0, h - 0.025, BLACK);
  for (const cx of CHAIRS) {
    m.laptop(cx, y0 + 0.15, h, "s");
    m.chair(cx, y0 - 0.3, { size: 0.46 });
    m.place("desk", cx, y0 - 0.15, { flip: false, back: false });
  }
  m.end();
  m.block(x0, x1, y0, y1);
}
