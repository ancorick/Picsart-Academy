// Аудитория Darth Vader, floor 2: the board wall, the green wall with the TV, the frosted south glass, the long white
// table with ten chairs, the bean bag. The numbers of the old v2/darthvader.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb } from "../types";
import type { GlassText } from "./glass";
import type { ModelBuilder } from "./kit";

const GREEN = "#1e4e38", SKIRT_G: Rgb = [36, 58, 47];
const X0 = 7.4, X1 = 12.7, Y0 = 7.7, Y1 = 11.1, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + 0.05;
const GLASS = [X0 + FACE, X1 - FACE] as const, G0 = 11.06, G1 = 11.12; // on the south line: x from, to; y from, to
const TABLE = [8.4, 11.42, 8.7, 9.9] as const, CHAIR_X = [8.68, 9.29, 9.9, 10.51, 11.12], CHAIR_Y = [8.35, 10.24], BAG = [12.24, 10.66] as const;
const COL = [12.25, 8.8, 9.8] as const; // the plan's column on the east wall's line: its west face, its ends
const CHAR: Rgb = [46, 48, 52], CHALK: Rgb = [228, 224, 210], PINK: Rgb = [232, 128, 156], YELLOW: Rgb = [238, 202, 84], TEAL: Rgb = [96, 176, 172], BROWN: Rgb = [150, 96, 60];

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way; glassLine (x from,
 * x to, y): glass stands there, no wall is built; column (its west face's x, y from, y to): the plan's column there is
 * painted `green` and rises with the east wall.
 */
export const DARTHVADER: {
  readonly area: Rect;
  readonly glassLine: readonly [number, number, number];
  readonly column: readonly [number, number, number];
  readonly green: string;
} = {
  area: [X0 * M, Y0 * M, X1 * M, Y1 * M],
  glassLine: [GLASS[0] * M, GLASS[1] * M, Y1 * M],
  column: [COL[0] * M, COL[1] * M, COL[2] * M],
  green: GREEN,
};

export function darthvader(m: ModelBuilder): void {
  ground(m);
  const [, cy0, cy1] = COL;
  m.lining(WF, WF + L, NF, G0, "#f3f3f0", "w"); // the board
  m.lining(EF - L, EF, NF, cy0, GREEN, "e"); // cut round the column
  m.lining(EF - L, EF, cy1, G0, GREEN, "e");
  westWall(m);
  eastWall(m);
  // the south glass: frosted mint up to 1.3 m with a darker edge on top, clear over it, thin seams between the panes
  const [a, b] = GLASS, seams: (readonly [number, number, Rgb])[] = [];
  for (let x = a + 1.0; x < b - 0.2; x += 1.03) seams.push([x - 0.006, x + 0.006, [150, 168, 164]]);
  m.pane({
    ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1], tint: "#cfe7df",
    bands: [{ z0: 0.05, z1: 1.3, c: [208, 228, 220] }, { z0: 1.3, z1: 1.32, c: [180, 196, 190], a: 0.8 }],
    bottom: 0.05, posts: seams,
  });
  const q = 0.03;
  const name = (text: string, top: number): GlassText => ({ text, u0: 10.0, u1: 10.0 + 29 * q, top, q, c: [240, 244, 242] });
  m.mark({ ax: 1, c: Y0, u: 10.4, texts: [name("DARTH", 1.22), name("VADER", 0.98)] });
  table(m);
  const [cx, cy] = BAG, R = 0.38;
  m.beanBag(cx, cy, iceCream);
  m.end();
  m.block(cx - R, cx + R, cy - R, cy + R);
}

/** Big dark tiles, mottled a little. */
function ground(m: ModelBuilder): void {
  m.flat(WF, NF, EF, G0, "#57514d");
  const fr = seeded(303);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < G0 - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(
          x + 0.1 + fr() * 0.2,
          y + 0.08 + fr() * 0.2,
          Math.min(EF, x + 0.35 + fr() * 0.2),
          Math.min(G0, y + 0.3 + fr() * 0.2),
          fr() < 0.5 ? "#5d5752" : "#514b47",
        );
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#48433f");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#48433f");
}

/** The room's board: white paint the markers write on, wiped smudges, a grey skirting. */
function westWall(m: ModelBuilder): void {
  const { at } = m.wall("w", WF + L);
  at(NF, G0, 0, 2.38, 0, 0.001, [244, 244, 241]);
  at(NF, G0, 0, 0.06, 0.001, 0.006, [108, 102, 96]);
  const r = seeded(91), marks: (readonly [number, number, number, number])[] = [];
  for (let k = 0; k < 26; k++) {
    const y0 = NF + 0.2 + r() * (G0 - NF - 0.6), z0 = 0.7 + r() * 1.25, w = 0.08 + r() * 0.35, h = 0.03 + r() * 0.09;
    const mark = [y0, y0 + w, z0, z0 + h] as const;
    if (marks.some(o => o[0] < mark[1] && mark[0] < o[1] && o[2] < mark[3] && mark[2] < o[3])) continue;
    marks.push(mark);
    at(...mark, 0.001, 0.0015, r() < 0.6 ? [237, 237, 234] : [230, 230, 226]);
  }
  m.end();
}

/** The skirting, the TV on its pole from the ceiling, the folded tripod by it, the holder of pens and keys. */
function eastWall(m: ModelBuilder): void {
  const [, cy0, cy1] = COL, { at } = m.wall("e", EF - L), ty0 = 7.8, ty1 = 8.62;
  at(NF, cy0, 0, 0.06, 0, 0.005, SKIRT_G);
  at(cy1, G0, 0, 0.06, 0, 0.005, SKIRT_G);
  at(ty0, ty1, 1.28, 1.86, 0.02, 0.07, [22, 22, 25]); // the TV
  at(ty0 + 0.03, ty1 - 0.03, 1.31, 1.83, 0.07, 0.073, [40, 42, 48]); // its screen
  at(ty0 + 0.1, ty0 + 0.36, 1.62, 1.76, 0.073, 0.075, [62, 64, 72]); // the light on it
  at((ty0 + ty1) / 2 - 0.02, (ty0 + ty1) / 2 + 0.02, 1.86, 2.38, 0.03, 0.07, [30, 30, 33]); // the pole
  at(8.69, 8.72, 0.05, 1.5, 0.02, 0.05, [34, 34, 38]); // the tripod, folded
  at(8.67, 8.74, 0, 0.05, 0.01, 0.08, [34, 34, 38]);
  at(cy1 + 0.25, cy1 + 0.37, 1.1, 1.22, 0.001, 0.08, [24, 24, 27]); // the holder
  at(cy1 + 0.27, cy1 + 0.3, 1.22, 1.34, 0.02, 0.05, [210, 210, 210]);
  at(cy1 + 0.31, cy1 + 0.35, 1.18, 1.3, 0.02, 0.06, [150, 106, 70]);
  m.end();
}

/** Two white tables pushed together, the seam between them; five chairs and laptops along each long side. */
function table(m: ModelBuilder): void {
  const [x0, x1, y0, y1] = TABLE, h = 0.74, xm = (x0 + x1) / 2;
  for (const [a, b] of [[x0, xm - 0.002], [xm + 0.002, x1]] as const) {
    m.box(a, b, y0, y1, h - 0.03, h, [244, 244, 241], { edge: "rgba(170,170,166,.9)" });
    for (const x of [a + 0.04, b - 0.08]) for (const y of [y0 + 0.04, y1 - 0.08]) m.box(x, x + 0.04, y, y + 0.04, 0, h - 0.03, [226, 226, 224]);
  }
  m.box(9.6, 9.84, 9.2, 9.34, h, h + 0.1, [236, 230, 212]); // the tissues
  m.box(9.68, 9.76, 9.24, 9.3, h + 0.1, h + 0.15, [252, 252, 252]);
  m.box(10.2, 10.36, 9.45, 9.49, h, h + 0.02, [24, 24, 27]); // the remote
  for (const x of CHAIR_X) {
    m.laptop(x, y0 + 0.14, h, "s");
    m.laptop(x, y1 - 0.14, h, "n");
  }
  m.end();
  m.block(x0, x1, y0, y1);
  for (const x of CHAIR_X) for (const y of CHAIR_Y) m.chair(x, y, { size: 0.38, style: "cantilever" });
}

/** The bag's print, an ice-cream parlour's chalk menu on charcoal: a round it 0..1, h up it in metres. */
function iceCream(a: number, h: number): Rgb {
  const U = a * 2.7, row = Math.floor(h / 0.15), sh = (row % 2) * 0.13, col = Math.floor((U + sh) / 0.26);
  const lu = (U + sh) / 0.26 - col, lv = h / 0.15 - row, kind = (((col * 5 + row * 7) % 8) + 8) % 8;
  const round = (u: number, v: number): number => Math.hypot((lu - u) * 1.3, lv - v);
  switch (kind) {
    case 0:
    case 4: // a line in script
      return lv > 0.35 && lv < 0.62 && lu > 0.1 && lu < 0.9 && Math.floor(lu * 11) % 3 ? CHALK : CHAR;
    case 1: // a list with prices
      return lv > 0.25 && lv < 0.75 && Math.floor(lu * 9) % 2 && Math.floor(lv * 6) % 2 ? CHALK : CHAR;
    case 2: // a cone, a scoop on it
      if (round(0.5, 0.68) < 0.2) return PINK;
      return lv < 0.5 && lv > 0.1 && Math.abs(lu - 0.5) < (lv - 0.1) * 0.5 ? YELLOW : CHAR;
    case 3: // a title in yellow
      return lv > 0.3 && lv < 0.7 && lu > 0.15 && lu < 0.85 && Math.floor(lu * 8) % 2 ? YELLOW : CHAR;
    case 5: // a sundae
      return round(0.5, 0.5) < 0.28 ? (lv > 0.5 ? TEAL : BROWN) : CHAR;
    case 6: // "Ice Cream", underlined
      if (lv > 0.4 && lv < 0.6 && lu > 0.05 && lu < 0.95) return CHALK;
      return lv > 0.62 && lv < 0.7 && lu > 0.3 && lu < 0.7 ? CHALK : CHAR;
    default: // two scoops
      return round(0.3, 0.5) < 0.16 ? PINK : round(0.7, 0.5) < 0.16 ? TEAL : CHAR;
  }
}
