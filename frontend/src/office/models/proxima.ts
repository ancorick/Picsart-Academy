// Proxima (m1), floor 2: the numbers of the old v2/proxima.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb, Vec2 } from "../types";
import type { ModelBuilder } from "./kit";

const GREEN_L: Rgb = [38, 94, 68], SKIRT: Rgb = [150, 148, 144], SKIRT_G: Rgb = [36, 58, 47], FRAME: Rgb = [26, 26, 29];
const X0 = 4.45, X1 = 7.4, Y0 = 7.7, Y1 = 11.1, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + 0.05, SF = Y1 - FACE;
// x0, y0, y1; then x0, x1, y0, y1 each
const EAST_COL = [6.8, 9.3, 10.25] as const, COLUMN = [5.0, 5.57, 9.3, 10.25] as const, TABLE = [5.68, 6.7, 9.53, 10.03] as const, BAG: Vec2 = [6.95, 10.64];
const GLASS: Vec2 = [X0 + FACE, X1 - FACE], G0 = 11.06, G1 = 11.12;
const CREAM: Rgb = [234, 214, 168], NAVY: Rgb = [38, 52, 84], RED: Rgb = [196, 50, 42], TEAL: Rgb = [104, 176, 182], SKY: Rgb = [158, 204, 216], MUSTARD: Rgb = [218, 172, 70], ORANGE: Rgb = [224, 128, 50], INK: Rgb = [30, 28, 28];
/** The bean bag's print, vintage labels: the colour at a point of it, a round it 0..1, h up it. The Work Space's second bag has it too. */
export function label(a: number, h: number): Rgb {
  const U = a * 2.7, V = h; // metres round it, metres up
  const row = Math.floor(V / 0.17), sh = (row % 2) * 0.12, col = Math.floor((U + sh) / 0.24);
  const lu = (U + sh) / 0.24 - col, lv = V / 0.17 - row, kind = (((col * 7 + row * 11) % 10) + 10) % 10;
  const round = Math.hypot((lu - 0.5) * 1.4, lv - 0.5);
  switch (kind) {
    case 0:
      return lv > 0.38 && lv < 0.58 && lu > 0.12 && lu < 0.88 && Math.floor(lu * 9) % 3 ? NAVY : CREAM; // "Vintage" in navy
    case 1:
      return lv > 0.42 && lv < 0.56 && lu > 0.1 && lu < 0.9 ? INK : CREAM; // a line of print
    case 2:
    case 7:
      return lv < 0.3 || lv > 0.7 ? RED : lu > 0.12 && lu < 0.88 && Math.floor(lu * 8) % 2 ? INK : CREAM; // "EXCLUSIVE": red, a cream band, lettered
    case 3:
      return lv > 0.15 && lv < 0.85 ? (Math.abs(lv - 0.5) < 0.1 && lu > 0.2 && lu < 0.8 ? NAVY : TEAL) : CREAM; // a teal tag
    case 4:
      return lv > 0.1 && lv < 0.9 && lu > 0.08 && lu < 0.92
        ? Math.abs(lv - 0.5) < 0.1 && lu > 0.2 && lu < 0.8
          ? RED
          : SKY
        : CREAM; // a pale blue tag
    case 5:
      return round < 0.42 ? (round < 0.22 ? CREAM : MUSTARD) : CREAM; // a round stamp
    case 6:
      return lv > 0.2 && lv < 0.8 ? (lu < 0.3 ? RED : NAVY) : CREAM; // a navy banner, a red end
    case 8:
      return round < 0.4 ? ORANGE : CREAM; // an orange stamp
    default:
      return lv > 0.3 && lv < 0.7 ? (lu > 0.15 && lu < 0.85 && Math.floor(lu * 7) % 2 ? CREAM : INK) : CREAM; // "TRADING": a black bar
  }
}

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way to this; glassLine
 * (x from, x to, y): the stretch of the south wall that is not built, the pane stands there.
 */
export const PROXIMA: { readonly area: Rect; readonly glassLine: readonly [number, number, number] } = {
  area: [X0 * M, Y0 * M, X1 * M, Y1 * M],
  glassLine: [GLASS[0] * M, GLASS[1] * M, Y1 * M],
};

export function proxima(m: ModelBuilder): void {
  // the floor: big dark tiles, mottled a little
  m.flat(WF, NF, EF, SF, "#57514d");
  const fr = seeded(77);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < SF - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(SF, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#48433f");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#48433f");
  // the walls' linings: green (the glass on the south line is a pane, below)
  m.lining(WF, WF + L, NF, SF, "#1e4e38", "w");
  m.lining(EF - L, EF, NF, SF, "#1e4e38", "e");
  {
    const [x0, y0, y1] = EAST_COL;
    m.lining(x0, EF - L, y0, y1, "#1e4e38", "e");
    m.block(x0, EF, y0, y1);
  }
  {
    const [a, b, c, d] = COLUMN, h = 2.38;
    m.box(a + 0.012, b - 0.012, c + 0.012, d - 0.012, 0, h, [236, 233, 224]);
    m.box(a, b, c, c + 0.012, 0, 0.08, SKIRT);
    m.box(a, b, d - 0.012, d, 0, 0.08, SKIRT);
    m.box(a, a + 0.012, c + 0.012, d - 0.012, 0, 0.08, SKIRT);
    m.box(b - 0.012, b, c + 0.012, d - 0.012, 0, 0.08, SKIRT);
    m.end();
    m.block(a, b, c, d);
  }
  // the long walls: the linings are their green, on them the skirting; on the west one the box of the ducts along the
  // top (on the east one it ran into the column); on the east one the key holder over the bean bag
  {
    const { at } = m.wall("w", WF + L);
    at(NF, SF - L, 0, 0.06, 0.001, 0.005, SKIRT_G);
    at(NF, SF - L, 2.12, 2.38, 0.001, 0.26, GREEN_L);
    at(NF + 1.2, NF + 1.5, 1.9, 2.12, 0.001, 0.14, GREEN_L); // a step down of it
    m.end({ wall: "w" });
  }
  {
    const { at } = m.wall("e", EF - L);
    at(NF, EAST_COL[1], 0, 0.06, 0.001, 0.005, SKIRT_G);
    at(EAST_COL[2], SF - L, 0, 0.06, 0.001, 0.005, SKIRT_G);
    at(10.42, 10.52, 1.28, 1.42, 0.001, 0.06, [22, 22, 24]); // the key holder
    at(10.44, 10.5, 1.2, 1.28, 0.02, 0.05, [120, 80, 52]);
    at(9.15, 9.3, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // a socket
    m.end({ wall: "e" });
  }
  // the south glass clear all over: the void over Ada Lovelace beyond it
  {
    const [a, b] = GLASS, mid = (a + b) / 2;
    m.pane({ ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1], bottom: 0.05, posts: [[mid - 0.025, mid + 0.025]] });
  }
  // the name on the front's glass (the plan's), a planet's ring of dots round its O
  const q = 0.03, top = 1.16, ring: [number, number, number][] = [];
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * Math.PI * 2;
    ring.push([14.5 + (Math.cos(t) * 0.12) / q, top - 3.5 * q + Math.sin(t) * 0.05, 0.016]);
  }
  m.mark({ ax: 1, c: Y0, u: 5.3, texts: [{ text: "PROXIMA", u0: 4.75, u1: 4.75 + 41 * q, top, q, c: [246, 248, 248], dots: ring }] });
  // the table between the two columns: a white top on two black square loops (one at each end); the tissues and a pen
  {
    const [x0, x1, y0, y1] = TABLE, h = 0.74;
    m.box(x0, x1, y0, y1, h - 0.025, h, [244, 244, 242], { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.05, x1 - 0.075]) {
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME);
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.05, h - 0.025, FRAME);
      for (const y of [y0 + 0.03, y1 - 0.055]) m.box(x, x + 0.025, y, y + 0.025, 0.025, h - 0.05, FRAME);
    }
    m.box(x1 - 0.3, x1 - 0.12, y1 - 0.2, y1 - 0.06, h, h + 0.1, [238, 232, 216]); // the tissues (by the window)
    m.box(x1 - 0.24, x1 - 0.18, y1 - 0.17, y1 - 0.09, h + 0.1, h + 0.16, [252, 252, 252]);
    m.box(x0 + 0.12, x0 + 0.26, y1 - 0.12, y1 - 0.11, h, h + 0.01, [30, 30, 34]); // the pen
    for (const x of [5.94, 6.44]) m.laptop(x, y0 + 0.14, h, "s");
    m.end();
    m.block(x0, x1, y0, y1);
    m.chair(5.94, y0 - 0.21, { size: 0.38, style: "cantilever" });
    m.chair(6.44, y0 - 0.21, { size: 0.38, tint: [126, 128, 134] });
    for (const x of [5.94, 6.44]) m.place("desk", x, y0 - 0.06, { flip: false, back: false });
  }
  // the bean bag, the sitter on it looking west
  {
    const [cx, cy] = BAG, R = 0.38;
    m.beanBag(cx, cy, label, 0);
    m.end({ seat: true });
    m.block(cx - R, cx + R, cy - R, cy + R);
    m.place("desk", cx - 0.12, cy - 0.1, { flip: true, back: true, bag: true });
  }
}
