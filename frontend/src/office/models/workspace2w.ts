// The Work Space (staff), floor 2, its two west rows of tables: the numbers of the old v2/workspace2w.js, metres.
import { M } from "../../config/types";
import type { Rect, Rgb } from "../types";
import type { ModelBuilder } from "./kit";
import { FELT, TOP, rowKit } from "./workrow";
import type { RowKit } from "./workrow";

const ROW_1 = 7.05, ROW_2 = 10.05;
const SILVER: Rgb = [178, 180, 186], DARK: Rgb = [28, 28, 31], PAPER: Rgb = [248, 248, 246];

/** What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's tables in it give way to these; its chairs and the people on them stay. */
export const WORKSPACE2W: { readonly area: Rect } = { area: [6.32 * M, 1.45 * M, 11.2 * M, 6.1 * M] };

/** Every place has its own set of things, as in the photos. */
export function workspace2w(m: ModelBuilder): void {
  const kit = rowKit(m);
  row1(kit);
  {
    const x0 = ROW_1 + 0.11, x1 = ROW_1 + 0.53, y0 = 1.5, y1 = 2.05;
    kit.pedestal(x0, x1, y0, y1, 1);
    m.end();
    m.block(x0, x1, y0, y1);
  }
  row2(kit);
}

/** By the whiteboard wall: a low felt screen of three panels between its sides. */
function row1({ put, monitor, keys, lap, thing, pot, rowOf }: RowKit): void {
  rowOf(ROW_1, { h: 0.36, rgb: FELT, panels: [[2.4, 3.57], [3.59, 4.76], [4.78, 5.95]] }, [
    {
      k: 0, s: -1,
      put(cx, s) {
        monitor(cx, s, 2.66, { w: 0.5 });
        keys(cx, s, 2.66);
      },
    },
    {
      k: 1, s: -1,
      put(cx, s) {
        monitor(cx, s, 3.5, { w: 0.5 });
        put(cx, s, 0.24, 0.42, 3.3, 3.31, TOP, TOP + 0.006, [240, 240, 238]);
        put(cx, s, 0.41, 0.42, 3.31, 3.5, TOP, TOP + 0.006, [240, 240, 238]); // a white cable
      },
    },
    {
      k: 2, s: -1,
      put(cx, s) {
        monitor(cx, s, 4.54, { w: 0.8, h: 0.36, curve: 0.03 });
        keys(cx, s, 4.5, { white: true });
        thing(cx, s, 0.2, 0.27, 4.84, 4.93, 0.035, DARK);
        thing(cx, s, 0.2, 0.3, 4.98, 5.08, 0.01, [204, 206, 210]);
        put(cx, s, 0.24, 0.26, 5.02, 5.04, TOP + 0.01, TOP + 0.24, [204, 206, 210]);
        put(cx, s, 0.215, 0.285, 5.01, 5.05, TOP + 0.24, TOP + 0.26, [214, 216, 220]);
        put(cx, s, 0.2, 0.215, 4.995, 5.065, TOP + 0.12, TOP + 0.24, [190, 192, 198]);
        put(cx, s, 0.285, 0.3, 4.995, 5.065, TOP + 0.12, TOP + 0.24, [190, 192, 198]);
      },
    },
    {
      k: 3, s: -1,
      put(cx, s) {
        thing(cx, s, 0.31, 0.53, 5.3, 5.62, 0.006, [236, 236, 232]);
        put(cx, s, 0.33, 0.41, 5.34, 5.5, TOP + 0.006, TOP + 0.0066, [34, 34, 38]);
        put(cx, s, 0.43, 0.51, 5.38, 5.58, TOP + 0.006, TOP + 0.0066, [60, 110, 170]);
        put(cx, s, 0.34, 0.39, 5.53, 5.6, TOP + 0.006, TOP + 0.0066, [210, 60, 50]);
        thing(cx, s, 0.05, 0.3, 5.6, 5.9, 0.15, [150, 148, 143]);
        put(cx, s, 0.05, 0.3, 5.6, 5.9, TOP + 0.15, TOP + 0.156, [170, 168, 162]);
        thing(cx, s, 0.32, 0.44, 5.66, 5.84, 0.012, [226, 140, 60]);
        thing(cx, s, 0.1, 0.16, 5.4, 5.46, 0.03, [240, 240, 238]);
        lap(cx, s, 5.44, 0.007); // (on the magazines)
      },
    },
    {
      k: 0, s: 1,
      put(cx, s) {
        thing(cx, s, 0.04, 0.3, 2.14, 2.36, 0.02, [34, 84, 56]);
        pot(cx, s, 0.08, 0.26, 2.16, 2.34, 0.14, [46, 48, 52], { kind: "pothos", seed: 12, size: 0.22 }, { z: 0.02 });
        thing(cx, s, 0.08, 0.26, 2.5, 2.63, 0.018, [36, 92, 60]);
        thing(cx, s, 0.3, 0.5, 2.72, 2.98, 0.003, [30, 30, 34]);
        put(cx, s, 0.37, 0.43, 2.82, 2.86, TOP + 0.003, TOP + 0.023, [34, 34, 38]);
        lap(cx, s, 2.55);
      },
    },
    {
      k: 1, s: 1,
      put(cx, s) {
        monitor(cx, s, 3.74, { w: 0.54, rise: 0.22, stand: SILVER });
        keys(cx, s, 3.4, { white: true, mouse: false });
        thing(cx, s, 0.37, 0.48, 3.04, 3.16, 0.008, [40, 40, 44]);
        thing(cx, s, 0.2, 0.26, 3.12, 3.3, 0.1, [246, 246, 242]);
        put(cx, s, 0.26, 0.262, 3.14, 3.28, TOP + 0.05, TOP + 0.09, [196, 60, 54]);
        thing(cx, s, 0.38, 0.44, 3.9, 3.98, 0.06, [150, 152, 158]);
      },
    },
    {
      k: 2, s: 1,
      put(cx, s) {
        monitor(cx, s, 4.98, { w: 0.54 });
        put(cx, s, 0.23, 0.5, 4.99, 5.0, TOP, TOP + 0.006, [20, 20, 22]);
        put(cx, s, 0.3, 0.31, 5.0, 5.3, TOP, TOP + 0.006, [20, 20, 22]);
        put(cx, s, 0.31, 0.46, 5.29, 5.3, TOP, TOP + 0.006, [20, 20, 22]);
        put(cx, s, 0.1, 0.44, 5.3, 5.7, 0, 0.07, [30, 30, 33]);
        put(cx, s, 0.12, 0.42, 5.32, 5.68, 0.07, 0.09, [46, 46, 50]);
        lap(cx, s, 4.5);
      },
    },
    {
      k: 3, s: 1,
      put(cx, s, y) {
        lap(cx, s, y);
      },
    },
  ]);
}

/** The next one: four panels, the plants at its north end. */
function row2({ put, monitor, keys, lap, thing, pot, bin, rowOf }: RowKit): void {
  rowOf(ROW_2, { h: 0.3, rgb: FELT, panels: [[2.15, 3.08], [3.1, 4.03], [4.07, 5.0], [5.02, 5.95]] }, [
    {
      k: 0, s: -1,
      put(cx, s) {
        thing(cx, s, 0.17, 0.41, 2.15, 2.39, 0.012, [36, 36, 40]);
        pot(cx, s, 0.2, 0.38, 2.18, 2.36, 0.13, [40, 42, 46], { kind: "snake", seed: 7, size: 0.3 }, { z: 0.012, tag: true });
        thing(cx, s, 0.36, 0.52, 2.44, 2.66, 0.02, DARK);
        put(cx, s, 0.37, 0.51, 2.46, 2.64, TOP + 0.02, TOP + 0.035, [42, 42, 46]);
        monitor(cx, s, 2.9, { w: 0.62 });
      },
    },
    {
      k: 1, s: -1,
      put(cx, s) {
        monitor(cx, s, 3.62, { w: 0.62 });
        thing(cx, s, 0.27, 0.5, 3.42, 3.84, 0.003, [44, 50, 62]);
        put(cx, s, 0.3, 0.42, 3.6, 3.8, TOP + 0.003, TOP + 0.008, [70, 110, 170]);
        thing(cx, s, 0.3, 0.36, 3.2, 3.26, 0.09, [232, 236, 238]);
        thing(cx, s, 0.36, 0.43, 3.9, 3.97, 0.01, [240, 214, 80]);
      },
    },
    {
      k: 2, s: -1,
      put(cx, s, y) {
        thing(cx, s, 0.26, 0.47, 4.12, 4.36, 0.002, PAPER); // a sheet of paper
        lap(cx, s, y);
      },
    },
    {
      k: 3, s: -1,
      put(cx, s, y) {
        thing(cx, s, 0.06, 0.14, 4.9, 4.98, 0.07, [244, 244, 240]);
        put(cx, s, 0.07, 0.13, 4.91, 4.97, TOP + 0.07, TOP + 0.1, [112, 152, 110]);
        put(cx, s, 0.095, 0.105, 4.9, 4.905, TOP + 0.07, TOP + 0.17, [206, 206, 204]);
        put(cx, s, 0.095, 0.105, 4.975, 4.98, TOP + 0.07, TOP + 0.17, [206, 206, 204]);
        put(cx, s, 0.095, 0.105, 4.905, 4.975, TOP + 0.165, TOP + 0.17, [206, 206, 204]);
        bin(cx, s, 5.7);
        lap(cx, s, y);
      },
    },
    {
      k: 0, s: 1,
      put(cx, s) {
        pot(cx, s, 0.05, 0.25, 2.16, 2.36, 0.15, [34, 34, 38], { kind: "syngonium", seed: 23, size: 1.2 });
        monitor(cx, s, 2.84, { w: 0.54 });
        keys(cx, s, 2.84);
      },
    },
    {
      k: 1, s: 1,
      put(cx, s, y) {
        pot(cx, s, 0.05, 0.21, 3.22, 3.38, 0.15, [26, 26, 29], { kind: "pothos", seed: 3, size: 0.24 }, { tag: true });
        pot(cx, s, 0.04, 0.26, 3.4, 3.62, 0.11, [48, 50, 54], { kind: "pothos", seed: 8, size: 0.18 }, { tag: true });
        thing(cx, s, 0.07, 0.19, 3.7, 3.82, 0.07, [96, 186, 120]);
        put(cx, s, 0.1, 0.16, 3.74, 3.78, TOP + 0.07, TOP + 0.074, PAPER);
        thing(cx, s, 0.3, 0.44, 3.78, 3.88, 0.004, [30, 34, 44]);
        put(cx, s, 0.32, 0.36, 3.8, 3.86, TOP + 0.004, TOP + 0.0046, [236, 236, 232]);
        thing(cx, s, 0.05, 0.13, 3.9, 3.99, 0.09, [24, 24, 27]);
        put(cx, s, 0.055, 0.125, 3.905, 3.985, TOP + 0.09, TOP + 0.12, [70, 170, 96]);
        lap(cx, s, y);
      },
    },
    {
      k: 2, s: 1,
      put(cx, s, y) {
        pot(cx, s, 0.07, 0.25, 4.16, 4.34, 0.16, [152, 130, 130], { kind: "zz", seed: 5, size: 0.6 });
        for (const y of [4.19, 4.25, 4.31])
          put(cx, s, 0.25, 0.252, y - 0.012, y + 0.012, TOP + 0.02, TOP + 0.15, [132, 110, 110]); // its ribs
        thing(cx, s, 0.06, 0.2, 4.44, 4.62, 0.11, [92, 42, 28]);
        put(cx, s, 0.09, 0.11, 4.47, 4.49, TOP + 0.11, TOP + 0.19, [214, 50, 60]);
        put(cx, s, 0.14, 0.16, 4.55, 4.57, TOP + 0.11, TOP + 0.17, [40, 40, 44]);
        thing(cx, s, 0.22, 0.34, 4.71, 4.99, 0.018, [124, 68, 42]);
        put(cx, s, 0.22, 0.34, 4.845, 4.855, TOP + 0.018, TOP + 0.019, [90, 48, 30]);
        lap(cx, s, y);
      },
    },
    {
      k: 3, s: 1,
      put(cx, s, y) {
        thing(cx, s, 0.1, 0.34, 5.04, 5.28, 0.004, [150, 152, 158]);
        put(cx, s, 0.065, 0.08, 5.06, 5.26, TOP, TOP + 0.2, [128, 130, 136]);
        lap(cx, s, y);
      },
    },
  ]);
}
