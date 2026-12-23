// The technical support's corner of the General zone, by the Kitchen's wall, floor 1: the numbers of the old
// v2/techsupport.js, metres.
import { M } from "../../config/types";
import type { Rect, Rgb } from "../types";
import type { ModelBuilder, PlaceSpec } from "./kit";

const BLACK: Rgb = [26, 26, 29], CREAM: Rgb = [238, 229, 205], WOOD: Rgb = [196, 150, 98], SHELF: Rgb = [122, 76, 46], SLAT: Rgb = [140, 90, 54];
const SILVER: Rgb = [206, 209, 214], PINE: Rgb = [184, 128, 76], PINE_DARK: Rgb = [140, 92, 52], WHITE: Rgb = [238, 238, 234];
const BOOKS: readonly Rgb[] = [[40, 60, 140], [180, 40, 40], [232, 230, 222], [40, 110, 70], [210, 160, 40], [30, 30, 35], [120, 60, 120], [200, 90, 50], [70, 140, 190], [26, 52, 110]];
/** The books' own generator: not the one of the other models. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

const E = 24.92, N = 0.07; // the corner: the Kitchen wall's face (x), the window wall's (y)
const H = 0.75; // the desks
// along the Kitchen wall: the wooden desk, the rack, the bookcase
const yA = N + 0.8, yB = yA + 1.2, yR0 = yB + 0.16, yR1 = yR0 + 1.45, yB0 = yR1 + 0.06, yB1 = yB0 + 1.65;

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way to this; seat: the place
 * on its chair, looking north at the window desk (the chair is turned as its sitter looks).
 */
export const TECHSUPPORT: { readonly area: Rect; readonly seat: PlaceSpec } = {
  area: [(E - 1.95) * M, 0, (E + 0.05) * M, (N + 5.5) * M],
  seat: { kind: "desk", i: (E - 0.82) * M, j: (N + 1.17) * M - 0.04 * M, flip: false, back: true, teacher: false, sofa: false, bag: false },
};

/** The cream desk stands along the window, the rest along the Kitchen's wall; two poles on the dark carpet's edge. */
export function techsupport(m: ModelBuilder): void {
  creamDesk(m);
  woodenDesk(m);
  rack(m);
  bookcase(m);
  plaque(m);
  // the poles on the dark carpet's east edge, by the rack's end and by the doors; the blue stripe on the window wall
  for (const [x, y] of [[E - 0.9, yR1 + 0.12], [E - 0.9, 6.72]]) {
    m.box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 2.4, "#1c1c1f", { shade: "plain" });
    m.end();
    m.block(x - 0.05, x + 0.05, y - 0.05, y + 0.05);
  }
  m.lining(E - 0.55, E, N, N + 0.012, "#4aa3e0", "n"); // (0..2.4 m)
  m.chair(E - 0.82, N + 1.17, { size: 0.38 }); // facing the window desk
  // the footprints nobody walks through: the desk, desk2, the rack with its charger shelf
  m.block(E - 1.8, E, N + 0.03, N + 0.78);
  m.block(E - 0.6, E, yA, yB);
  m.block(E - 0.38, E, yR0 - 0.16, yR1);
  m.block(E - 0.52, E, yB0, yB1);
}

/** On it a laptop on a silver one, two keyboards, the PC tower with the headphones, shut laptops with sticky notes, the monitor, a red mug. */
function creamDesk(m: ModelBuilder): void {
  const x0 = E - 1.8, x1 = E, y0 = N + 0.03, y1 = N + 0.78;
  m.box(x0, x1, y0, y1, H - 0.03, H, CREAM, { edge: "rgba(160,150,128,.9)" });
  frame(m, "y", x0 + 0.04, y0, y1, H - 0.03);
  frame(m, "y", x1 - 0.08, y0, y1, H - 0.03);
  m.box(x0 + 0.06, x0 + 0.48, y0 + 0.3, y1 - 0.02, H, H + 0.003, [104, 140, 150]);
  m.box(x0 + 0.1, x0 + 0.45, y0 + 0.38, y1 - 0.08, H + 0.003, H + 0.02, SILVER);
  m.box(x0 + 0.13, x0 + 0.42, y0 + 0.41, y1 - 0.1, H + 0.02, H + 0.04, [38, 39, 43]);
  m.box(x0 + 0.1, x0 + 0.45, y0 + 0.08, y0 + 0.22, H, H + 0.015, [240, 240, 240]);
  m.box(x0 + 0.1, x0 + 0.28, y0 + 0.23, y0 + 0.29, H, H + 0.035, WHITE);
  m.box(x0 + 0.52, x0 + 0.72, y0 + 0.04, y0 + 0.5, H, H + 0.46, [22, 22, 25]);
  m.box(x0 + 0.55, x0 + 0.69, y0 + 0.14, y0 + 0.34, H + 0.46, H + 0.53, [46, 47, 52]);
  m.box(x0 + 0.54, x0 + 0.6, y0 + 0.5, y0 + 0.502, H + 0.34, H + 0.38, [90, 200, 120]); // its power light
  m.box(x0 + 0.52, x0 + 0.8, y0 + 0.52, y1 - 0.04, H, H + 0.017, SILVER);
  m.box(x0 + 0.54, x0 + 0.78, y0 + 0.54, y1 - 0.06, H + 0.017, H + 0.033, [214, 216, 220]);
  m.box(x0 + 0.58, x0 + 0.64, y0 + 0.57, y0 + 0.63, H + 0.033, H + 0.035, [244, 222, 80]);
  m.box(x0 + 0.68, x0 + 0.74, y0 + 0.6, y0 + 0.66, H + 0.033, H + 0.035, [242, 120, 170]);
  const mx = x1 - 0.8;
  m.box(mx - 0.09, mx + 0.09, y0 + 0.06, y0 + 0.2, H, H + 0.012, [30, 30, 33]);
  m.box(mx - 0.03, mx + 0.03, y0 + 0.08, y0 + 0.12, H + 0.012, H + 0.12, [30, 30, 33]);
  m.box(mx - 0.27, mx + 0.27, y0 + 0.12, y0 + 0.15, H + 0.12, H + 0.46, [16, 16, 19]);
  m.box(mx - 0.25, mx + 0.25, y0 + 0.15, y0 + 0.154, H + 0.14, H + 0.44, [40, 62, 98]);
  m.box(mx - 0.2, mx + 0.04, y0 + 0.154, y0 + 0.157, H + 0.23, H + 0.39, [120, 160, 210]); // a window open on it
  m.box(mx - 0.23, mx + 0.23, y0 + 0.154, y0 + 0.157, H + 0.145, H + 0.17, [24, 26, 32]); // the task bar
  m.box(mx - 0.23, mx + 0.23, y0 + 0.3, y0 + 0.46, H, H + 0.02, [34, 34, 38]);
  for (const v of [0.32, 0.36, 0.4])
    m.box(mx - 0.21, mx + 0.21, y0 + v, y0 + v + 0.025, H + 0.02, H + 0.023, [96, 96, 104]);
  m.box(mx + 0.3, mx + 0.36, y0 + 0.34, y0 + 0.44, H, H + 0.03, [36, 36, 40]);
  m.box(x1 - 0.22, x1 - 0.14, y0 + 0.22, y0 + 0.3, H, H + 0.1, [196, 40, 40]);
  m.end();
}

/** A closed laptop, chargers and cables, a teal box of them; a black bin and a white drawer cart under it. */
function woodenDesk(m: ModelBuilder): void {
  const x0 = E - 0.6, x1 = E;
  m.box(x0, x1, yA, yB, H - 0.03, H, WOOD, { edge: "rgba(150,110,66,.9)" });
  frame(m, "x", yA + 0.03, x0, x1, H - 0.03);
  frame(m, "x", yB - 0.07, x0, x1, H - 0.03);
  m.box(x0 + 0.06, x0 + 0.42, yA + 0.06, yA + 0.4, H, H + 0.02, [118, 120, 126]); // a closed laptop
  // chargers and cables
  [[0.08, 0.46, 0.12, 0.04], [0.22, 0.5, 0.16, 0.05], [0.12, 0.62, 0.14, 0.045], [0.3, 0.7, 0.12, 0.04], [0.18, 0.76, 0.1, 0.05]].forEach(([u, v, w, h], k) =>
    m.box(x0 + u, x0 + u + w, yA + v, yA + v + 0.08, H, H + h, k % 2 ? [226, 226, 222] : [200, 204, 206]),
  );
  m.box(x0 + 0.1, x0 + 0.44, yB - 0.34, yB - 0.1, H, H + 0.08, [58, 140, 142]); // a teal box of cables
  m.box(x0 + 0.13, x0 + 0.4, yB - 0.31, yB - 0.13, H + 0.08, H + 0.11, [226, 226, 222]);
  m.box(x0 + 0.14, x0 + 0.4, yA + 0.12, yA + 0.38, 0, 0.34, [24, 24, 27]);
  // the drawer cart
  const c0 = yB - 0.62, c1 = yB - 0.13, cx0 = x0 + 0.06, cx1 = x1 - 0.08;
  for (const [a, b] of [[c0 + 0.02, c0 + 0.06], [c1 - 0.06, c1 - 0.02]])
    for (const [u, v] of [[cx0 + 0.02, cx0 + 0.06], [cx1 - 0.06, cx1 - 0.02]])
      m.box(u, v, a, b, 0, 0.04, [40, 40, 44]);
  m.box(cx0, cx1, c0, c1, 0.04, 0.24, WHITE, { edge: "rgba(175,175,170,.9)" });
  m.box(cx1 - 0.02, cx1, c0, c1, 0.24, 0.42, WHITE);
  m.box(cx1 - 0.026, cx1 - 0.02, c0 + 0.02, c1 - 0.02, 0.24, 0.42, [62, 62, 66]);
  for (const [a, b] of [[c0, c0 + 0.02], [c1 - 0.02, c1]])
    m.box(cx0, cx1 - 0.02, a, b, 0.24, 0.42, WHITE);
  m.box(cx0 + 0.06, cx0 + 0.2, c0 + 0.08, c0 + 0.22, 0.24, 0.29, [250, 250, 250]);
  m.box(cx0 + 0.06, cx0 + 0.3, c1 - 0.24, c1 - 0.06, 0.24, 0.27, [226, 150, 40]);
  m.box(cx0, cx0 + 0.02, c0 + 0.02, c1 - 0.02, 0.24, 0.255, [214, 170, 40]);
  m.box(cx0, cx1, c0, c1, 0.42, 0.6, WHITE, { edge: "rgba(175,175,170,.9)" });
  for (const z of [0.15, 0.52]) m.box(cx0 - 0.006, cx0, c0 + 0.16, c1 - 0.16, z, z + 0.015, [150, 150, 154]); // drawer handles
  m.end();
}

/** Black posts and rails, four tiers of slotted boards with a laptop in every slot; the little shelves of chargers on its side. */
function rack(m: ModelBuilder): void {
  const x0 = E - 0.38, x1 = E, p = 0.03, top = 1.92;
  for (const x of [x0, x1 - p]) for (const y of [yR0, yR1 - p]) m.box(x, x + p, y, y + p, 0, top, BLACK);
  for (const y of [yR0, yR1 - p]) for (const z of [0.05, top - p]) m.box(x0 + p, x1 - p, y, y + p, z, z + p, BLACK); // the side bars
  m.box(x0, x0 + p, yR0 + p, yR1 - p, top - p, top, BLACK);
  m.box(x1 - p, x1, yR0 + p, yR1 - p, top - p, top, BLACK);
  for (const s of [0.3, 0.73, 1.16, 1.59]) {
    m.box(x0, x0 + p, yR0 + p, yR1 - p, s - 0.03, s, BLACK); // the front rail
    m.box(x1 - p, x1, yR0 + p, yR1 - p, s - 0.03, s, BLACK); // the back rail
    m.box(x0 + p, x1 - p, yR0 + p, yR1 - p, s - 0.022, s, SHELF); // the board
    for (let y = yR0 + p + 0.01; y + 0.04 < yR1 - p; y += 0.046) {
      m.box(x0 + 0.1, x1 - 0.06, y, y + 0.006, s, s + 0.06, SLAT); // a slot's wall
      m.box(x0 + 0.04, x1 - 0.04, y + 0.012, y + 0.034, s, s + 0.225, SILVER); // the laptop in it
    }
  }
  for (const z of [0.9, 1.22, 1.54]) {
    m.box(x1 - 0.3, x1, yR0 - 0.16, yR0, z, z + 0.022, SHELF);
    m.box(x1 - 0.22, x1 - 0.1, yR0 - 0.13, yR0 - 0.05, z + 0.022, z + 0.08, WHITE); // a charger on each
  }
  m.box(x1 - 0.12, x1 - 0.06, yR0 + 0.35, yR0 + 0.85, 0, 0.035, WHITE); // a power strip on the floor
  m.end();
}

/** A planked cabinet with a counter; over it two open sections of four shelves full of books. */
function bookcase(m: ModelBuilder): void {
  const top = 2.2, xb = E - 0.5, xu = E - 0.4, bk = E - 0.02, w = 0.035, mid = (yB0 + yB1) / 2, r = rng(20261126);
  m.box(xb, E, yB0, yB1, 0, 0.78, PINE);
  for (let y = yB0 + 0.2; y < yB1 - 0.1; y += 0.2) m.box(xb - 0.004, xb, y, y + 0.012, 0.03, 0.76, PINE_DARK); // the planks' seams
  for (const y of [yB0 + 0.55, yB1 - 0.55]) m.box(xb - 0.006, xb - 0.004, y - 0.01, y + 0.01, 0.6, 0.66, [60, 40, 24]); // door pulls
  m.box(xb - 0.02, E, yB0, yB1, 0.78, 0.82, PINE); // the counter
  m.box(bk, E, yB0, yB1, 0.82, top, PINE_DARK); // the back
  for (const y of [yB0, mid - w / 2, yB1 - w]) m.box(xu, bk, y, y + w, 0.82, top - 0.04, PINE); // the sides and the middle
  m.box(xu, bk, yB0, yB1, top - 0.04, top, PINE); // the top
  const shelves = [0.82, 1.17, 1.52, 1.86], ceil = [1.17, 1.52, 1.86, top - 0.04];
  const sections = [[yB0 + w, mid - w / 2], [mid + w / 2, yB1 - w]];
  for (const [a, b] of sections) for (const z of shelves.slice(1)) m.box(xu, bk, a, b, z, z + 0.025, PINE);
  const boxAt = [sections[1][1] - 0.36, sections[1][1] - 0.06];
  m.box(xu + 0.04, xu + 0.3, boxAt[0], boxAt[1], shelves[3] + 0.025, shelves[3] + 0.2, [24, 24, 27]);
  sections.forEach(([a, b], si) =>
    shelves.forEach((z0, k) => {
      const z = z0 + (k ? 0.025 : 0), room = ceil[k] - z - 0.03, end = si === 1 && k === 3 ? boxAt[0] - 0.02 : b - 0.015;
      let y = a + 0.015;
      while (y < end - 0.03) {
        if (r() < 0.16) {
          y += 0.04 + r() * 0.09; // a gap
          continue;
        }
        if (r() < 0.12 && end - y > 0.2) {
          // a stack lying flat
          const n = 2 + Math.floor(r() * 4), wd = 0.15 + r() * 0.05;
          for (let q = 0; q < n && (q + 1) * 0.03 < room; q++)
            m.box(xu + 0.012, xu + 0.012 + 0.18 + r() * 0.05, y, y + wd, z + q * 0.03, z + (q + 1) * 0.03, BOOKS[Math.floor(r() * BOOKS.length)]);
          y += wd + 0.01;
          continue;
        }
        const t = Math.min(0.02 + r() * 0.03, end - y), h = Math.min(0.17 + r() * 0.11, room), dep = 0.16 + r() * 0.07;
        m.box(xu + 0.012, xu + 0.012 + dep, y, y + t, z, z + h, BOOKS[Math.floor(r() * BOOKS.length)]);
        y += t + 0.002;
      }
    }),
  );
  m.end();
}

/** "Technical support" in red on the window wall: a logo and two white lines. */
function plaque(m: ModelBuilder): void {
  const x0 = E - 1.06, x1 = E - 0.68;
  m.box(x0, x1, N, N + 0.018, 1.72, 1.86, [214, 32, 62]);
  m.box(x0 + 0.03, x0 + 0.08, N + 0.018, N + 0.022, 1.75, 1.83, [255, 255, 255]);
  m.box(x0 + 0.11, x1 - 0.05, N + 0.018, N + 0.022, 1.8, 1.82, [255, 255, 255]);
  m.box(x0 + 0.11, x1 - 0.09, N + 0.018, N + 0.022, 1.76, 1.78, [255, 255, 255]);
  m.end({ wall: "n" });
}

/** A black square loop under a desk's end: a..b along the axis, at: where it stands across it, h high. */
function frame(m: ModelBuilder, along: "x" | "y", at: number, a: number, b: number, h: number): void {
  const t = 0.04, R = (u0: number, u1: number, v0: number, v1: number, z0: number, z1: number): unknown =>
    along === "x" ? m.box(u0, u1, v0, v1, z0, z1, BLACK) : m.box(v0, v1, u0, u1, z0, z1, BLACK);
  R(a + 0.03, b - 0.03, at, at + t, 0, 0.04);
  R(a + 0.03, b - 0.03, at, at + t, h - 0.03, h);
  R(a + 0.03, a + 0.03 + t, at, at + t, 0.04, h - 0.03);
  R(b - 0.03 - t, b - 0.03, at, at + t, 0.04, h - 0.03);
}
