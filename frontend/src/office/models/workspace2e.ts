// The Work Space (staff), floor 2, its east part: two rows of tables, the lounge by the windows, the shelves and cabinets
// along the east wall. The numbers of the old v2/workspace2e.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb, Vec2 } from "../types";
import type { ModelBuilder } from "./kit";
import { MACBOOK } from "./laptop";
import type { PlantKind } from "./plants";
import { label } from "./proxima";
import { CAB, FELT, FELT_D, ROW_Y, SEAT_Y, STEEL, TOP, WHITE, rowKit } from "./workrow";
import type { RowKit, ScreenArt } from "./workrow";

const EF = 17.65, NF = 0.11;
const ROW_A = 15.87, ROW_B = 13.13, PLAN_A = 16.17, TRIPLE = 2.87;
const OAK: Rgb = [190, 150, 100], OAK_D: Rgb = [164, 126, 82];
// the backs of the books
const SPINES: readonly Rgb[] = [[196, 44, 44], [36, 60, 120], [232, 228, 214], [30, 30, 34], [226, 170, 50], [44, 120, 96], [150, 60, 130], [220, 112, 44], [70, 150, 200], [120, 34, 40], [240, 240, 236], [60, 64, 74]];
// the pop-art bean bag's print: rounded patches of pink, yellow, teal and orange on charcoal
const CHAR: Rgb = [78, 70, 64];
const POP: readonly Rgb[] = [[238, 150, 190], [240, 222, 62], [112, 208, 198], [240, 160, 52], [236, 232, 220]];
const INK: Rgb = [26, 24, 24];
function popArt(a: number, h: number): Rgb {
  const U = a * 2.7, V = h, row = Math.floor(V / 0.2), sh = (row % 2) * 0.13, col = Math.floor((U + sh) / 0.26);
  const lu = (U + sh) / 0.26 - col - 0.5, lv = V / 0.2 - row - 0.5, kind = (((col * 5 + row * 3) % 5) + 5) % 5;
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

/**
 * What the floor needs of it, TILES, all as the PLAN has it. area (x0, y0, x1, y1): the plan's tables, desk and shelves in
 * it give way to this, its chairs stay; noChair: chairs that go all the same (the head's, the one by the printer, the
 * second on the east row's west side, where the first place has three monitors); moved: a chair that goes dy along its
 * row; then shift: the chairs of the east row and their people go dx to where the row stands now.
 */
export const WORKSPACE2E: {
  readonly area: Rect;
  readonly noChair: readonly Vec2[];
  readonly moved: readonly { readonly at: Vec2; readonly dy: number }[];
  readonly shift: { readonly from: Rect; readonly dx: number };
} = {
  area: [12.2 * M, 0.15 * M, 17.75 * M, 6.1 * M],
  noChair: [[17.235 * M, 0.28 * M], [(PLAN_A + 0.8) * M, SEAT_Y[3] * M], [(PLAN_A - 0.8) * M, SEAT_Y[1] * M]],
  moved: [{ at: [(PLAN_A - 0.8) * M, SEAT_Y[0] * M], dy: (TRIPLE - SEAT_Y[0]) * M }],
  shift: { from: [(PLAN_A - 1.05) * M, ROW_Y[0] * M, (PLAN_A + 1.05) * M, ROW_Y[1] * M], dx: (ROW_A - PLAN_A) * M },
};

/** A book's colour by its own number 0..1. */
type Pick = (q: number) => Rgb;
/** What lies in a pile, from below: [height, colour, how much smaller all round]. */
type Pile = readonly (readonly [h: number, c: Rgb, inset?: number])[];

/** One generator goes through both bookshelves on the east wall: the order of their books is data. */
export function workspace2e(m: ModelBuilder): void {
  const kit = rowKit(m);
  eastRow(kit);
  middleRow(kit);
  lilyPedestal(m, kit);
  printerPedestal(m, kit);
  lounge(m);
  // two bean bags leaning on the north wall (turned so)
  for (const [cx, cy, print] of [[16.15, 0.6, popArt], [16.96, 0.64, label]] as const) {
    m.beanBag(cx, cy, print, -2.27);
    m.end({ seat: true });
    m.block(cx - 0.38, cx + 0.38, cy - 0.38, cy + 0.38);
  }
  m.plant({ x: 17.5, y: 0.31, h: 0, p: 0.24, ph: 0.62, kind: "lily", seed: 9, size: 1.1, pot: [26, 26, 29] });
  m.block(17.38, 17.62, 0.19, 0.43);
  m.plant({ x: 13.36, y: 0.38, h: 0, p: 0.38, ph: 0.4, kind: "yucca", seed: 21, size: 1.25, pot: [238, 238, 234] });
  m.block(13.17, 13.55, 0.19, 0.57);
  // the east wall
  const r = seeded(4242);
  oakBookcase(m, r);
  longShelf(m, r);
  whiteCabinet(m);
  openShelves(m);
  m.place("spot", 14.58, 0.78, { flip: false, back: false }); // on the sofa
  m.place("spot", 16.96, 0.74, { flip: false, back: false }); // on the second bean bag
}

/** By the shelves: a low black screen with stickers on its north half. The first place has three monitors and another on end. */
function eastRow({ put, monitor, mat, keys, shut, open, phones, thing, tower, bin, rowOf }: RowKit): void {
  // what is on two of the lit screens: a red wallpaper, a skull
  const RED: readonly ScreenArt[] = [[0.3, 0.42, 0.1, 0.8, [62, 10, 14]], [0.58, 0.7, 0.1, 0.8, [62, 10, 14]], [0.42, 0.58, 0.1, 0.8, [212, 44, 40]], [0.4, 0.6, 0.86, 0.94, [240, 240, 236]]];
  const SKULL: readonly ScreenArt[] = [[0.4, 0.6, 0.3, 0.62, [206, 196, 128]], [0.44, 0.56, 0.2, 0.3, [176, 166, 104]], [0.42, 0.58, 0.82, 0.9, [236, 236, 232]], [0.44, 0.56, 0.08, 0.14, [60, 96, 150]]];
  rowOf(ROW_A, { h: 0.28, rgb: FELT_D }, [
    {
      k: 0, s: -1, y: TRIPLE,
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
      k: 2, s: -1,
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
      k: 3, s: -1,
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
      k: 0, s: 1,
      put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        mat(cx, s, y, 0.3);
        keys(cx, s, y, { on: true });
        bin(cx, s, y + 0.2);
      },
    },
    {
      k: 1, s: 1,
      put(cx, s, y) {
        monitor(cx, s, y - 0.2, { w: 0.5 });
        open(cx, s, y + 0.26, 0.09);
        thing(cx, s, 0.3, 0.37, y - 0.3, y - 0.23, 0.09, [30, 30, 33]);
        tower(cx, s, y);
      },
    },
    {
      k: 2, s: 1,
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
      k: 3, s: 1,
      put(cx, s, y) {
        put(cx, s, 0.12, 0.5, y - 0.1, y + 0.32, TOP, TOP + 0.24, [236, 236, 233]);
        put(cx, s, 0.14, 0.48, y - 0.08, y + 0.3, TOP + 0.24, TOP + 0.25, [74, 76, 82]);
        put(cx, s, 0.5, 0.502, y - 0.04, y + 0.26, TOP + 0.05, TOP + 0.09, [52, 54, 60]);
        thing(cx, s, 0.3, 0.37, y - 0.3, y - 0.23, 0.09, [246, 246, 244]);
        thing(cx, s, 0.2, 0.25, y - 0.42, y - 0.37, 0.18, [170, 214, 236]);
        tower(cx, s, y + 0.1);
        bin(cx, s, y - 0.3);
      },
    },
  ], (cx, north) => {
    if (!north) return;
    // the stickers on the felt
    const r = seeded(77), cols: readonly Rgb[] = [[236, 236, 232], [70, 130, 200], [214, 60, 56], [240, 200, 70], [120, 190, 140], [200, 204, 212]];
    for (let k = 0; k < 14; k++) {
      const y = 2.25 + k * 0.125 + r() * 0.03, z = TOP + 0.05 + (k % 3) * 0.065 + r() * 0.02, q = 0.04 + r() * 0.025;
      put(cx, 1, 0.015, 0.017, y, y + q, z, z + q, cols[Math.floor(r() * cols.length)]);
    }
  });
}

/** By the column: a tall grey felt screen in a black frame. */
function middleRow({ monitor, keys, shut, open, phones, thing, tower, bin, rowOf }: RowKit): void {
  rowOf(ROW_B, { h: 0.36, rgb: FELT, cap: true }, [
    {
      k: 0, s: -1,
      put(cx, s, y) {
        monitor(cx, s, y - 0.16, { w: 0.52 });
        open(cx, s, y + 0.3);
        tower(cx, s, y - 0.1);
      },
    },
    {
      k: 1, s: -1,
      put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        bin(cx, s, y + 0.25);
      },
    },
    {
      k: 2, s: -1,
      put(cx, s, y) {
        monitor(cx, s, y - 0.18, { w: 0.5 });
        shut(cx, s, y + 0.25);
        phones(cx, s, y - 0.3, 0.32);
      },
    },
    {
      k: 3, s: -1,
      put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        tower(cx, s, y + 0.05);
      },
    },
    {
      k: 0, s: 1,
      put(cx, s, y) {
        monitor(cx, s, y - 0.24, { w: 0.46 });
        monitor(cx, s, y + 0.24, { w: 0.46 });
        keys(cx, s, y);
        phones(cx, s, y + 0.36, 0.28);
        tower(cx, s, y, { glow: true });
      },
    },
    {
      k: 1, s: 1,
      put(cx, s, y) {
        monitor(cx, s, y, { w: 0.54 });
        keys(cx, s, y);
        thing(cx, s, 0.26, 0.33, y - 0.42, y - 0.3, 0.03, [30, 30, 33]);
        bin(cx, s, y - 0.3);
      },
    },
    {
      k: 2, s: 1,
      put(cx, s, y) {
        open(cx, s, y, 0.09);
        thing(cx, s, 0.3, 0.37, y + 0.3, y + 0.37, 0.1, [30, 30, 33]);
        thing(cx, s, 0.08, 0.15, y + 0.25, y + 0.32, 0.1, [40, 44, 58]);
        phones(cx, s, y - 0.36, 0.4, [226, 226, 224]);
      },
    },
    {
      k: 3, s: 1,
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
}

/** At the east row's north end, west: drawers, the lily in its pot, a little speaker. */
function lilyPedestal(m: ModelBuilder, kit: RowKit): void {
  const x0 = ROW_A - 0.53, x1 = ROW_A - 0.11, y0 = 1.5, y1 = 2.05, px = (x0 + x1) / 2, py = 1.8, q = 0.1;
  kit.pedestal(x0, x1, y0, y1, -1);
  m.box(px - q, px + q, py - q, py + q, 0.6, 0.76, [30, 30, 33]);
  m.box(x0 + 0.05, x0 + 0.12, y0 + 0.05, y0 + 0.12, 0.6, 0.71, [28, 28, 32]);
  m.foliage({ x: px, y: py, z: 0.6 + 0.16, r: q, kind: "lily", seed: 5, size: 0.8 });
  m.end();
  m.block(x0, x1, y0, y1);
}

/** At the east row's north end, east: drawers, the big office printer. */
function printerPedestal(m: ModelBuilder, kit: RowKit): void {
  const x0 = ROW_A + 0.11, x1 = ROW_A + 0.53, y0 = 1.5, y1 = 2.05;
  kit.pedestal(x0, x1, y0, y1, 1);
  m.box(x0 + 0.01, x1 - 0.01, y0 + 0.03, y1 - 0.03, 0.6, 0.9, [234, 234, 231]);
  m.box(x0 + 0.01, x1 - 0.01, y0 + 0.03, y1 - 0.03, 0.9, 0.93, [206, 208, 212]);
  m.box(x0 + 0.05, x1 - 0.05, y0 + 0.1, y1 - 0.1, 0.93, 0.99, [226, 226, 223]);
  m.box(x0 + 0.08, x1 - 0.08, y0 + 0.14, y1 - 0.14, 0.99, 0.996, [150, 154, 160]);
  m.box(x1 - 0.01, x1 - 0.008, y0 + 0.08, y1 - 0.08, 0.7, 0.76, [60, 62, 68]);
  m.box(x1 - 0.01, x1 - 0.008, y0 + 0.08, y0 + 0.2, 0.8, 0.86, [40, 60, 110]);
  m.end();
  m.block(x0, x1, y0, y1);
}

/** By the windows: the beige sofa with its cushion and the plush chick, the dark table with sweets before it. */
function lounge(m: ModelBuilder): void {
  const x0 = 14.15, x1 = 15.7, y0 = NF + 0.05, y1 = y0 + 0.82, xm = (x0 + x1) / 2, C: Rgb = [206, 198, 184], C2: Rgb = [216, 209, 196], C3: Rgb = [196, 188, 174];
  for (const [fx, fy] of [[x0 + 0.03, y0 + 0.03], [x1 - 0.09, y0 + 0.03], [x0 + 0.03, y1 - 0.09], [x1 - 0.09, y1 - 0.09]])
    m.box(fx, fx + 0.06, fy, fy + 0.06, 0, 0.06, [62, 44, 34]);
  m.box(x0, x1, y0, y1, 0.06, 0.26, C3);
  m.box(x0, x0 + 0.18, y0, y1, 0.26, 0.6, C);
  m.box(x1 - 0.18, x1, y0, y1, 0.26, 0.6, C);
  m.box(x0 + 0.18, xm, y0, y0 + 0.24, 0.26, 0.82, C);
  m.box(xm, x1 - 0.18, y0, y0 + 0.24, 0.26, 0.8, C3);
  m.box(x0 + 0.18, xm - 0.005, y0 + 0.24, y1, 0.26, 0.43, C2);
  m.box(xm + 0.005, x1 - 0.18, y0 + 0.24, y1, 0.26, 0.43, C2);
  m.box(x1 - 0.5, x1 - 0.2, y0 + 0.25, y0 + 0.37, 0.43, 0.75, [198, 190, 44]); // the yellow cushion
  m.box(xm + 0.04, xm + 0.26, y0 + 0.4, y0 + 0.6, 0.43, 0.55, [242, 212, 62]);
  m.box(xm + 0.09, xm + 0.21, y0 + 0.44, y0 + 0.56, 0.55, 0.64, [246, 218, 72]); // the chick: its body, its head,
  m.box(xm + 0.13, xm + 0.17, y0 + 0.56, y0 + 0.59, 0.58, 0.61, [236, 140, 40]); // its beak
  m.end({ seat: true });
  m.block(x0, x1, y0, y1);
  const t0 = 14.32, t1 = 15.27, u0 = 1.2, u1 = 1.7, h = 0.42, W: Rgb = [84, 50, 32];
  for (const [fx, fy] of [[t0 + 0.04, u0 + 0.04], [t1 - 0.08, u0 + 0.04], [t0 + 0.04, u1 - 0.08], [t1 - 0.08, u1 - 0.08]])
    m.box(fx, fx + 0.04, fy, fy + 0.04, 0, h - 0.03, [66, 38, 24]);
  m.box(t0, t1, u0, u1, h - 0.03, h, W, { edge: "rgba(50,28,18,.9)" });
  m.box(t0 + 0.5, t0 + 0.82, u0 + 0.04, u0 + 0.22, h, h + 0.04, [236, 236, 232]);
  m.box(t0 + 0.6, t0 + 0.72, u0 + 0.04, u0 + 0.22, h + 0.04, h + 0.042, [206, 40, 44]);
  m.box(t0 + 0.42, t0 + 0.64, u0 + 0.26, u0 + 0.46, h, h + 0.012, [206, 212, 218]);
  m.box(t0 + 0.45, t0 + 0.61, u0 + 0.29, u0 + 0.43, h + 0.012, h + 0.04, [204, 44, 52]);
  m.box(t0 + 0.14, t0 + 0.38, u0 + 0.24, u0 + 0.46, h, h + 0.012, [206, 212, 218]);
  m.box(t0 + 0.17, t0 + 0.35, u0 + 0.27, u0 + 0.43, h + 0.012, h + 0.03, [228, 152, 62]);
  m.box(t0 + 0.7, t0 + 0.9, u0 + 0.27, u0 + 0.45, h, h + 0.12, [180, 142, 100]);
  m.box(t0 + 0.03, t0 + 0.12, u0 + 0.3, u0 + 0.44, h, h + 0.13, [78, 168, 96]);
  m.box(t0 + 0.3, t0 + 0.35, u0 + 0.08, u0 + 0.13, h, h + 0.17, [44, 150, 72]);
  m.box(t0 + 0.16, t0 + 0.25, u0 + 0.06, u0 + 0.15, h, h + 0.07, [40, 40, 44]);
  m.box(t0 + 0.18, t0 + 0.23, u0 + 0.08, u0 + 0.13, h + 0.07, h + 0.11, [96, 150, 92]);
  m.end();
  m.block(t0, t1, u0, u1);
}

/** The tall one in the corner, six shelves of oak. */
function oakBookcase(m: ModelBuilder, r: () => number): void {
  const x0 = EF - 0.28, x1 = EF, y0 = 0.62, y1 = 1.22, H = 2.0, t = 0.02, f = x0 + 0.03;
  m.box(x0, x1, y0, y0 + t, 0, H, OAK);
  m.box(x0, x1, y1 - t, y1, 0, H, OAK);
  m.box(x1 - 0.012, x1, y0 + t, y1 - t, 0.04, H - t, OAK_D);
  m.box(x0, x1 - 0.012, y0 + t, y1 - t, H - t, H, OAK);
  m.box(x1 - 0.012, x1, y0 + t, y1 - t, H - t, H, OAK);
  m.box(x0 + 0.01, x1 - 0.012, y0 + t, y1 - t, 0, 0.04, OAK_D);
  const zs = [0.04, 0.36, 0.68, 1.0, 1.32, 1.64];
  for (const z of zs) m.box(x0, x1 - 0.012, y0 + t, y1 - t, z, z + t, OAK);
  const s = (k: number): number => zs[k] + t, a = y0 + t + 0.01, b = y1 - t - 0.01;
  pile(m, f, f + 0.2, a, a + 0.22, s(0), [[0.05, [86, 172, 98]], [0.02, [120, 30, 40], 0.01], [0.02, [34, 34, 40], 0.015]]);
  m.box(f + 0.02, f + 0.2, a + 0.28, b, s(0), s(0) + 0.14, [236, 236, 232]);
  m.box(f, f + 0.16, a + 0.14, a + 0.46, s(1), s(1) + 0.12, [88, 100, 68]);
  m.box(f, f + 0.2, a, a + 0.12, s(1), s(1) + 0.16, [238, 238, 234]);
  pile(m, f, f + 0.2, a, a + 0.16, s(2), [[0.03, [232, 228, 214]], [0.025, [200, 80, 50], 0.01], [0.02, [240, 240, 236], 0.01]]);
  pile(m, f, f + 0.2, a + 0.26, b, s(2), [[0.03, [240, 240, 236]], [0.03, [230, 226, 212], 0.01], [0.02, [60, 60, 66], 0.02], [0.03, [236, 236, 232], 0.02]]);
  books(m, r, f, a + 0.04, a + 0.36, s(3), 0.22, q => (q < 0.7 ? [214, 196, 150] : [196, 176, 124]));
  books(m, r, f, a + 0.37, b, s(3), 0.22, q => (q < 0.5 ? [238, 236, 230] : [190, 44, 40]));
  books(m, r, f, b - 0.14, b, s(4), 0.24, q => (q < 0.4 ? [56, 128, 88] : q < 0.7 ? [222, 208, 170] : [36, 34, 36]));
  m.end();
  m.block(x0, x1, y0, y1);
}

/** The long low one: oak boards in a black frame, full of books; plants and piles of books on its top. */
function longShelf(m: ModelBuilder, r: () => number): void {
  const x0 = EF - 0.3, x1 = EF, y0 = 1.26, y1 = 3.46, tb = 0.02, Ht = 1.14, f = x0 + 0.04, RIM = 0.15;
  for (const [ux, uy] of [[x0, y0], [x1 - tb, y0], [x0, y1 - tb], [x1 - tb, y1 - tb]])
    m.box(ux, ux + tb, uy, uy + tb, 0, Ht, STEEL);
  m.box(x0, x1, y0, y1, Ht, Ht + 0.03, OAK, { edge: "rgba(120,90,56,.9)" });
  const zs = [0.2, 0.5, 0.8];
  for (const z of zs) m.box(x0, x1, y0 + tb, y1 - tb, z, z + 0.025, OAK, { edge: "rgba(120,90,56,.9)" });
  const a = y0 + 0.04, b = y1 - 0.04;
  books(m, r, f, a, a + 0.34, zs[0] + 0.025, 0.24, () => [34, 32, 34]);
  books(m, r, f, a + 0.36, b, zs[0] + 0.025, 0.24);
  books(m, r, f, a, b, zs[1] + 0.025, 0.25);
  pile(m, f, f + 0.22, a, a + 0.3, zs[2] + 0.025, [[0.03, [238, 238, 234]], [0.03, [226, 226, 222], 0.01], [0.03, [240, 240, 236], 0.005], [0.03, [214, 220, 226], 0.012]]);
  pile(m, f, f + 0.2, a + 0.34, a + 0.56, zs[2] + 0.025, [[0.025, [240, 240, 236]], [0.02, [70, 150, 110], 0.01]]);
  books(m, r, f, a + 0.62, a + 1.12, zs[2] + 0.025, 0.24, q => (q < 0.75 ? [240, 238, 232] : [196, 44, 44]));
  books(m, r, f, a + 1.14, a + 1.66, zs[2] + 0.025, 0.25, q => (q < 0.8 ? [30, 30, 34] : [196, 150, 60]));
  books(m, r, f, a + 1.68, b, zs[2] + 0.025, 0.25, q => q < 0.6 ? [238, 226, 170] : q < 0.8 ? [196, 44, 44] : [240, 240, 236]);
  const z = Ht + 0.03, pots: readonly (readonly [y: number, half: number, c: Rgb, kind: PlantKind, size: number, seed: number])[] = [
    [1.86, 0.09, [30, 30, 33], "pothos", 0.75, 31], [2.56, 0.11, [182, 98, 62], "lily", 0.75, 33], [3.1, 0.06, [30, 30, 33], "syngonium", 0.5, 35],
  ];
  pile(m, f, f + 0.22, a, a + 0.34, z, [[0.012, [232, 120, 44]], [0.045, [30, 30, 34], 0.01], [0.04, [26, 26, 30], 0.015], [0.04, [34, 34, 38], 0.02]]);
  pile(m, f, f + 0.2, a + 0.86, a + 1.12, z, [[0.035, [140, 36, 34]], [0.03, [236, 236, 232], 0.01], [0.03, [228, 228, 224], 0.02]]);
  pile(m, f, f + 0.2, a + 1.4, a + 1.7, z, [[0.035, [200, 40, 40]], [0.03, [30, 30, 34], 0.015], [0.025, [236, 232, 220], 0.02]]);
  pile(m, f, f + 0.2, b - 0.2, b, z, [[0.04, [44, 62, 120]], [0.035, [56, 78, 140], 0.01], [0.03, [230, 150, 120], 0.02]]);
  const px = x0 + 0.15;
  for (const [py, q, rgb] of pots) m.box(px - q, px + q, py - q, py + q, z, z + RIM, rgb);
  for (const [py, q, , kind, size, seed] of pots) m.foliage({ x: px, y: py, z: z + RIM, r: q, kind, seed, size });
  m.end();
  m.block(x0, x1, y0, y1);
}

/** Tall and white: two doors over two, their handles by the middle, the locks. */
function whiteCabinet(m: ModelBuilder): void {
  const x0 = EF - 0.42, x1 = EF, y0 = 3.5, y1 = 4.3, ym = (y0 + y1) / 2, H = 2.2;
  m.box(x0 + 0.03, x1, y0 + 0.02, y1 - 0.02, 0, 0.06, [214, 214, 211]);
  m.box(x0 + 0.02, x1, y0, y1, 0.06, H, CAB);
  for (const [za, zb] of [[0.08, 0.93], [0.95, H - 0.01]]) {
    m.box(x0, x0 + 0.02, y0 + 0.002, ym - 0.002, za, zb, WHITE);
    m.box(x0, x0 + 0.02, ym + 0.002, y1 - 0.002, za, zb, WHITE);
  }
  for (const [za, zb] of [[0.72, 0.88], [1.0, 1.16]])
    for (const hy of [ym - 0.05, ym + 0.03]) m.box(x0 - 0.015, x0, hy, hy + 0.02, za, zb, [176, 178, 182]);
  for (const hy of [ym - 0.045, ym + 0.035]) m.box(x0 - 0.006, x0, hy, hy + 0.012, 0.9, 0.92, [60, 60, 64]);
  m.end();
  m.block(x0, x1, y0, y1);
}

/** White: open shelves over doors, a narrow section and a wide one; paper, boxes, a stack of laptops, rolled posters on the top. */
function openShelves(m: ModelBuilder): void {
  const x0 = EF - 0.4, x1 = EF, y0 = 4.3, y1 = 5.9, yu = 4.8, H = 2.2, t = 0.02, f = x0 + 0.05;
  m.box(x0 + 0.03, x1, y0 + 0.02, y1 - 0.02, 0, 0.06, [214, 214, 211]);
  m.box(x0, x1, y0, y0 + t, 0.06, H, CAB);
  m.box(x0, x1, y1 - t, y1, 0.06, H, CAB);
  m.box(x1 - t, x1, y0 + t, y1 - t, 0.06, H, [230, 230, 227]);
  m.box(x0, x1 - t, yu - t / 2, yu + t / 2, 0.06, H - t, CAB);
  m.box(x0, x1 - t, y0 + t, yu - t / 2, H - t, H, CAB);
  m.box(x0, x1 - t, yu - t / 2, y1 - t, H - t, H, CAB);
  const ym = (yu + t / 2 + y1 - t) / 2;
  for (const [a, b, hy] of [[y0 + t, yu - t / 2, y0 + t + 0.05], [yu + t / 2, ym, ym - 0.06], [ym, y1 - t, ym + 0.04]]) {
    m.box(x0, x0 + 0.02, a + 0.002, b - 0.002, 0.08, 0.9, WHITE);
    m.box(x0 - 0.015, x0, hy, hy + 0.02, 0.6, 0.78, [30, 30, 33]);
  }
  const zn = [0.9, 1.22, 1.54, 1.86], zw = [0.9, 1.3, 1.62, 1.94];
  for (const z of zn) m.box(x0, x1 - t, y0 + t, yu - t / 2, z, z + t, CAB);
  for (const z of zw) m.box(x0, x1 - t, yu + t / 2, y1 - t, z, z + t, CAB);
  const n = (k: number): number => zn[k] + t, w = (k: number): number => zw[k] + t, a = y0 + t + 0.02, c = yu + t / 2 + 0.03, e = y1 - t - 0.03;
  m.box(f + 0.02, f + 0.2, a + 0.2, a + 0.4, n(0), n(0) + 0.07, [182, 142, 96]); // a carton
  m.box(f, f + 0.22, a + 0.06, a + 0.34, n(1), n(1) + 0.02, [36, 36, 40]);
  m.box(f, f + 0.22, a + 0.06, a + 0.34, n(1) + 0.07, n(1) + 0.09, [36, 36, 40]); // the wire trays
  m.box(f + 0.2, f + 0.22, a + 0.06, a + 0.34, n(1) + 0.02, n(1) + 0.07, [36, 36, 40]);
  pile(m, f, f + 0.24, a + 0.04, a + 0.36, n(2), [[0.03, [246, 246, 244]], [0.03, [238, 238, 236], 0.01], [0.03, [246, 246, 244], 0.004]]);
  pile(m, f, f + 0.22, a + 0.1, a + 0.4, n(3), [[0.05, [44, 74, 178]], [0.05, [52, 84, 190], 0.004], [0.05, [44, 74, 178]], [0.05, [52, 84, 190], 0.004]]); // reams of paper
  m.box(f, f + 0.2, a, a + 0.08, n(3), n(3) + 0.03, [240, 240, 238]);
  pile(m, f, f + MACBOOK.D, c, c + MACBOOK.W, w(0), Array.from({ length: 7 }, (_, k): [number, Rgb] => [0.017, k % 2 ? [104, 106, 112] : [124, 126, 132]]));
  m.box(f + 0.02, f + 0.22, e - 0.34, e - 0.04, w(0), w(0) + 0.1, [184, 144, 98]);
  m.box(f, f + 0.24, c, c + 0.3, w(1), w(1) + 0.2, [240, 240, 237]);
  m.box(f + 0.02, f + 0.2, c + 0.36, c + 0.6, w(1), w(1) + 0.07, [40, 70, 122]);
  m.box(f, f + 0.24, e - 0.34, e, w(1), w(1) + 0.15, [214, 220, 224]);
  m.box(f, f + 0.22, c + 0.02, c + 0.42, w(2), w(2) + 0.16, [36, 36, 40]);
  m.box(f + 0.02, f + 0.1, c + 0.5, c + 0.58, w(2), w(2) + 0.2, [74, 144, 204]);
  m.box(f + 0.02, f + 0.07, c + 0.62, c + 0.78, w(2), w(2) + 0.06, [222, 52, 96]);
  m.box(f, f + 0.22, e - 0.2, e, w(2), w(2) + 0.012, [246, 246, 244]);
  m.box(f, f + 0.2, c + 0.06, c + 0.38, w(3), w(3) + 0.08, [232, 232, 229]);
  pile(m, f, f + 0.22, e - 0.34, e - 0.02, w(3), [[0.02, [232, 92, 152]], [0.02, [246, 246, 244], 0.01], [0.03, [238, 238, 236], 0.004], [0.012, [226, 150, 60], 0.02]]);
  m.box(x0 + 0.06, x0 + 0.18, y0 + 0.3, y1 - 0.2, H, H + 0.12, [240, 240, 238]);
  m.box(x0 + 0.2, x0 + 0.3, y0 + 0.5, y1 - 0.1, H, H + 0.1, [228, 230, 234]);
  m.end();
  m.block(x0, x1, y0, y1);
}

/** Books side by side from y a to b on a shelf at z, their backs at x f, up to hi high. */
function books(m: ModelBuilder, r: () => number, f: number, a: number, b: number, z: number, hi: number, pick?: Pick): void {
  for (let y = a; y < b - 0.02;) {
    const w = Math.min(b - y, 0.028 + r() * 0.03), h = hi * (0.78 + r() * 0.22), d = 0.14 + r() * 0.05;
    m.box(f, f + d, y, y + w - 0.002, z, z + h, pick ? pick(r()) : SPINES[Math.floor(r() * SPINES.length)]);
    y += w;
  }
}

/** Things one on another. */
function pile(m: ModelBuilder, x0: number, x1: number, y0: number, y1: number, z: number, list: Pile): void {
  let at = z;
  for (const [h, rgb, inset = 0] of list) {
    m.box(x0 + inset, x1 - inset * 0.5, y0 + inset, y1 - inset, at, at + h, rgb);
    at += h;
  }
}
