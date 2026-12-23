// The bean bag: a soft pear, a sheet of points turned round its middle (09-models-b.md 2.2). Its top leans back into the
// corner (to the south-east unless turned), with a hollow in front where one sits, and closes in a small red knot.
// Metres in, tiles out.
import { M } from "../../config/types";
import type { Prim, Vec3 } from "../types";
import { colourOf } from "./kit";
import type { Colour } from "./kit";

const H = 0.86, LEAN = [0.09, 0.075] as const, FRONT = Math.atan2(-0.6, -0.8);
const AROUND = 56, UP = 24;
const KNOT = "#b83d33";

/** A point of it from its middle on the floor: th the angle round it, t up it (0..1), rot the whole bag's turn. */
export function bagPoint(th: number, t: number, rot = 0): Vec3 {
  // tucked in at the floor, widest low down, a pear closing to a round top
  let r = t < 0.14 ? 0.31 + (t / 0.14) * 0.07 : 0.38 * Math.sqrt(Math.max(0, 1 - ((t - 0.14) / 0.86) ** 2)) * (1 - 0.22 * t);
  const front = Math.max(0, Math.cos(th - FRONT - rot)), cr = Math.cos(rot), sr = Math.sin(rot);
  r *= 1 - 0.2 * Math.exp(-(((t - 0.55) / 0.2) ** 2)) * front * front;
  const lean = t ** 1.5;
  return [
    (LEAN[0] * cr - LEAN[1] * sr) * lean + Math.cos(th) * r,
    (LEAN[0] * sr + LEAN[1] * cr) * lean + Math.sin(th) * r * 0.95,
    t * H * (1 - 0.1 * front * t),
  ];
}

/** How dark a cell is of itself: the shade at the floor, the folds gathered under the knot. */
function puffAt(k: number, j: number): number {
  const t = j / UP;
  return (j < 2 ? 0.82 : 1) * (t > 0.7 ? 1 - ((0.18 * (t - 0.7)) / 0.3) * Math.abs(Math.sin((k * Math.PI * 7) / AROUND)) : 1);
}

/** print: the colour at a point of it, a round it (0..1), h up it (metres, 0..0.989). */
export function beanBagPrims(x: number, y: number, print: (a: number, h: number) => Colour, rot = 0): Prim[] {
  const pos = new Float32Array((AROUND + 1) * (UP + 1) * 3), cells = new Uint8Array(AROUND * UP * 4);
  // (the columns go against the angle: so a cell's corners run counter-clockwise from outside, as every face's do)
  for (let j = 0, at = 0; j <= UP; j++)
    for (let c = 0; c <= AROUND; c++) {
      const p = bagPoint((((AROUND - c) % AROUND) / AROUND) * Math.PI * 2, j / UP, rot);
      pos[at++] = (x + p[0]) * M;
      pos[at++] = (y + p[1]) * M;
      pos[at++] = p[2] * M;
    }
  for (let j = 0, at = 0; j < UP; j++)
    for (let c = 0; c < AROUND; c++, at += 4) {
      const k = AROUND - 1 - c;
      cells.set(colourOf(print((k + 0.5) / AROUND, ((j + 0.5) / UP) * H * 1.15)), at);
      cells[at + 3] = Math.round(255 * puffAt(k, j));
    }
  const top = bagPoint(0, 1, rot);
  return [
    { k: "sheet", cols: AROUND, rows: UP, pos, cells, c: [255, 255, 255], shade: "bag" },
    {
      k: "lathe",
      at: [(x + top[0]) * M, (y + top[1]) * M, (top[2] + 0.03) * M],
      profile: Array.from({ length: 7 }, (_, q) => [-0.015 * M * Math.cos((q * Math.PI) / 6), 0.025 * M * Math.sin((q * Math.PI) / 6)] as const),
      seg: 10,
      c: colourOf(KNOT),
      shade: "thing",
    },
  ];
}
