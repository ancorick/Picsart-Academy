// Аудитория David Blackwell (the plan's library), floor 1: brick walls, the window with its blinds, the whiteboard, 15
// training tables, the teacher's table. The numbers of the old v2/library.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb } from "../types";
import { ductBehind, LOWER } from "./kit";
import type { ModelBuilder, WallFrame } from "./kit";

const WHITE: Rgb = [240, 240, 236], LEG: Rgb = [232, 232, 230], CASTER: Rgb = [40, 40, 44], PANEL: Rgb = [150, 152, 156], KNOB: Rgb = [70, 72, 76];
const BRICK_PINK: Rgb = [208, 190, 180], BRICK_WHITE: Rgb = [238, 234, 228], MORTAR: Rgb = [244, 242, 238], SKIRTING: Rgb = [214, 210, 204];
const TOP_EDGE = "rgba(170,170,166,.9)";
const X0 = 0, X1 = 5.36, Y0 = 0, Y1 = 6.65, FACE = 0.07, GAP = 3.42; // GAP: the way in begins there
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
// the tables stand a little south of the plan's middles, so that no chair cuts into one
const COLS = [0.95, 2.65, 4.35], ROWS = [0.8, 1.9, 3.0, 4.1, 5.2];
const PILASTERS = [2.1, 4.3], PIL_W = 0.25, PIL_OUT = 0.12;
const WINDOW = [1.7, 4.1] as const;
const BAY = 4.88, COL_FRONT = 0.74; // the building's own bay and column: the linings stop at them

/** What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way, its seats stay. */
export const LIBRARY: { readonly area: Rect } = { area: [X0 * M, Y0 * M, X1 * M, Y1 * M] };

/** Its one place is the teacher's; the pupils' are the plan's. */
export function library(m: ModelBuilder): void {
  m.flat(WF, NF, EF, SF, "#bdb8b1");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#aaa59e");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#aaa59e");
  m.lining(WF, WF + 0.02, NF, SF, "#ddd5cd", "w");
  m.lining(WF + 0.02, BAY, NF, NF + 0.02, "#ddd5cd", "n");
  m.lining(WF + 0.02, GAP, SF - 0.02, SF, "#ecebe6", "s");
  m.lining(EF - 0.02, EF, COL_FRONT, SF, "#e4e2de", "e");
  for (const y of PILASTERS) {
    m.lining(WF + 0.02, WF + 0.02 + PIL_OUT, y, y + PIL_W, "#efede8", "w");
    m.block(WF, WF + 0.02 + PIL_OUT, y, y + PIL_W);
  }
  const rnd = seeded(4711); // one for all the bricks, the west wall's first
  westWall(m, rnd);
  northWall(m, rnd);
  southWall(m);
  eastWall(m);
  let n = 0;
  for (const ty of ROWS) for (const tx of COLS) trainingTable(m, tx, ty, n++ === 7);
  teachersCorner(m);
}

/** Whitewashed brick: white mortar between the courses, every other brick a little pinker or whiter. */
function bricks(at: WallFrame["at"], rnd: () => number, u0: number, u1: number, z0: number, z1: number): void {
  const H = 0.085, L = 0.26;
  for (let z = z0, r = 0; z + 0.02 < z1; z += H, r++) {
    const zt = Math.min(z1, z + H);
    at(u0, u1, zt - 0.009, zt, 0.003, 0.005, MORTAR);
    for (let u = u0 - ((r % 2) * L) / 2; u < u1; u += L) {
      const a = Math.max(u0, u + 0.008), b = Math.min(u1, u + L - 0.008);
      const k = rnd();
      if (b - a > 0.03 && k < 0.6) at(a, b, z + 0.004, zt - 0.011, 0, 0.003, k < 0.3 ? BRICK_PINK : BRICK_WHITE);
    }
  }
}

/** Brick between the pilasters, a notice, the thermostat, the black duct along the top. */
function westWall(m: ModelBuilder, rnd: () => number): void {
  const { at } = m.wall("w", WF + 0.02);
  let a = NF;
  for (const y of [...PILASTERS, SF]) {
    bricks(at, rnd, a, y, 0.1, 2.12);
    a = y + PIL_W;
  }
  at(NF, SF, 0, 0.1, 0, 0.008, SKIRTING);
  at(5.0, 5.21, 1.3, 1.6, 0, 0.006, [250, 250, 248]); // the notice
  for (let z = 1.36; z < 1.56; z += 0.035) at(5.03, 5.18, z, z + 0.008, 0.006, 0.007, [90, 90, 94]);
  at(4.75, 4.83, 1.42, 1.5, 0, 0.02, [244, 244, 242]); // the thermostat
  at(NF, SF, 2.12, 2.38, 0, 0.004, [226, 222, 216]); // a plain strip at the top
  const front = 0.02, low = (PIL_OUT + 0.19 - front) * LOWER;
  ductBehind(at, NF + 0.02, SF - 0.02, 2.16, 2.34, PIL_OUT + 0.01, PIL_OUT + 0.19, front, [30, 30, 33]);
  for (const y of [1.2, 3.3, 5.4]) at(y, y + 0.04, 2.155 - low, 2.345 - low, front, front + 0.01, [52, 52, 56]); // its seams
  m.end();
}

/** Brick round the window: a dark frame, the glass, the sill, three roller blinds, the east one pulled up a little. */
function northWall(m: ModelBuilder, rnd: () => number): void {
  const { at } = m.wall("n", NF + 0.02), [w0, w1] = WINDOW, wz0 = 0.5, wz1 = 2.3;
  bricks(at, rnd, WF + 0.02, w0, 0.1, 2.38);
  bricks(at, rnd, w1, BAY, 0.1, 2.38);
  bricks(at, rnd, w0, w1, 0.1, wz0 - 0.06);
  bricks(at, rnd, w0, w1, wz1 + 0.04, 2.38);
  at(WF + 0.02, BAY, 0, 0.1, 0, 0.008, SKIRTING);
  at(w0 - 0.05, w1 + 0.05, wz0 - 0.06, wz1 + 0.04, 0, 0.004, [56, 58, 62]); // the frame
  at(w0, w1, wz0, wz1, 0.004, 0.006, [176, 196, 208]); // the glass
  at(w0 - 0.08, w1 + 0.08, wz0 - 0.06, wz0 - 0.03, 0.006, 0.09, [236, 236, 232]); // the sill
  const third = (w1 - w0) / 3;
  [0.62, 0.62, 1.15].forEach((low, k) => {
    const a = w0 + k * third + 0.02, b = w0 + (k + 1) * third - 0.02;
    at(a, b, low, wz1 - 0.06, 0.006, 0.012, [78, 80, 85]); // the blind
    at(a, b, low - 0.03, low, 0.006, 0.016, [46, 48, 52]); // its bottom bar
    at(a - 0.01, b + 0.01, wz1 - 0.06, wz1, 0.006, 0.05, [60, 62, 66]); // the roller's box
  });
  for (let k = 1; k < 3; k++) at(w0 + k * third - 0.02, w0 + k * third + 0.02, wz0, wz1 - 0.06, 0.006, 0.02, [56, 58, 62]); // mullions
  m.end();
}

/** White, the whiteboard with its marker tray, a socket and the switch by the way in. */
function southWall(m: ModelBuilder): void {
  const { at } = m.wall("s", SF - 0.02), b0 = 0.95, b1 = 3.15, bz0 = 0.88, bz1 = 2.0;
  at(WF + 0.02, GAP, 0, 0.1, 0, 0.008, SKIRTING);
  at(b0, b1, bz0, bz1, 0, 0.012, [198, 200, 204]); // the frame
  at(b0 + 0.02, b1 - 0.02, bz0 + 0.02, bz1 - 0.02, 0.012, 0.014, [250, 250, 248]); // the board
  at(b0 + 0.3, b0 + 1.1, bz0 + 0.7, bz0 + 0.74, 0.014, 0.015, [236, 238, 240]); // a shine on it
  at(b0 + 0.1, b1 - 0.1, bz0 - 0.03, bz0, 0, 0.07, [190, 192, 196]); // the tray
  at(b0 + 0.4, b0 + 0.54, bz0, bz0 + 0.02, 0.03, 0.05, [30, 60, 160]); // markers on it
  at(b0 + 0.6, b0 + 0.74, bz0, bz0 + 0.02, 0.03, 0.05, [30, 30, 34]);
  at(3.2, 3.3, 1.1, 1.2, 0, 0.015, [246, 246, 244]);
  at(3.2, 3.3, 0.3, 0.38, 0, 0.015, [246, 246, 244]);
  m.end();
}

/** White plaster, its texture a few faint patches. */
function eastWall(m: ModelBuilder): void {
  const { at } = m.wall("e", EF - 0.02), r = seeded(99);
  at(COL_FRONT, SF, 0, 2.38, 0, 0.001, [228, 226, 222]);
  at(COL_FRONT, SF, 0, 0.1, 0.001, 0.008, SKIRTING);
  for (let k = 0; k < 70; k++) {
    const u = COL_FRONT + 0.05 + r() * (SF - COL_FRONT - 0.45), z = 0.15 + r() * 2.0, w = 0.1 + r() * 0.3, h = 0.04 + r() * 0.12;
    at(u, u + w, z, z + h, 0.001, 0.002 + (k % 3) * 0.0005, r() < 0.5 ? [233, 232, 228] : [222, 220, 216]);
  }
  m.end();
}

/** A folding table on two white legs with castors, a grey panel along its front (south), two chairs behind it. */
function trainingTable(m: ModelBuilder, tx: number, ty: number, remote: boolean): void {
  const x0 = tx - 0.6, x1 = tx + 0.6, y0 = ty - 0.12, y1 = ty + 0.38, h = 0.72;
  m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: TOP_EDGE });
  for (const x of [x0 + 0.06, x1 - 0.1]) {
    m.box(x, x + 0.04, y0 + 0.02, y1 - 0.02, 0.05, 0.085, LEG); // the foot
    for (const y of [y0 + 0.03, y1 - 0.07]) m.box(x + 0.005, x + 0.035, y, y + 0.04, 0, 0.05, CASTER);
    m.box(x + 0.005, x + 0.035, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, 0.085, h - 0.06, LEG); // the column
    m.box(x - 0.005, x + 0.045, y0 + 0.04, y1 - 0.04, h - 0.06, h - 0.03, LEG); // the arm
    const out = x < tx ? x - 0.012 : x + 0.04;
    m.box(out, out + 0.012, (y0 + y1) / 2 - 0.035, (y0 + y1) / 2 + 0.035, h - 0.13, h - 0.06, KNOB);
  }
  m.box(x0 + 0.12, x1 - 0.12, y1 - 0.035, y1 - 0.02, 0.28, h - 0.06, PANEL);
  if (remote) m.box(tx - 0.08, tx + 0.08, y0 + 0.3, y0 + 0.35, h, h + 0.02, [246, 246, 244]);
  for (const dx of [-0.3, 0.3]) {
    m.laptop(tx + dx, y0 + 0.13, h, "s");
    m.chair(tx + dx, ty - 0.33, { size: 0.38 });
  }
  m.end();
  m.block(x0, x1, y0, y1);
}

/** The teacher's small table along the west wall, the chair between them looking at the class, the bin in the corner. */
function teachersCorner(m: ModelBuilder): void {
  const x0 = 0.72, x1 = 1.22, y0 = 5.74, y1 = 6.44, h = 0.72;
  m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: TOP_EDGE });
  for (const y of [y0 + 0.04, y1 - 0.08]) {
    m.box(x0 + 0.02, x1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG);
    for (const x of [x0 + 0.03, x1 - 0.07]) m.box(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
    m.box((x0 + x1) / 2 - 0.02, (x0 + x1) / 2 + 0.02, y + 0.005, y + 0.035, 0.085, h - 0.06, LEG);
    m.box(x0 + 0.04, x1 - 0.04, y - 0.005, y + 0.045, h - 0.06, h - 0.03, LEG);
  }
  m.box(x0 + 0.25, x1 - 0.06, y1 - 0.18, y1 - 0.02, h, h + 0.1, [238, 230, 212]); // tissues
  m.box(x0 + 0.31, x1 - 0.12, y1 - 0.13, y1 - 0.07, h + 0.1, h + 0.13, [252, 252, 252]);
  m.laptop(x0 + 0.14, 6.07, h, "e");
  m.end();
  m.block(x0, x1, y0, y1);
  const bx = WF + 0.04, by = SF - 0.04;
  m.box(bx, bx + 0.24, by - 0.24, by, 0, 0.34, [26, 26, 29]);
  m.box(bx + 0.02, bx + 0.22, by - 0.22, by - 0.02, 0.34, 0.345, [60, 60, 64]); // the bag in it
  m.end();
  m.block(bx, bx + 0.24, by - 0.24, by);
  m.chair(0.42, 6.07, { size: 0.46 });
  m.place("desk", 0.57, 6.07, { flip: true, back: false, teacher: true });
}
