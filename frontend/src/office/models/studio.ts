// The studio, Vardan Grigoryan's room, floor 1: the numbers of the old v2/studio.js, metres.
import { M } from "../../config/types";
import type { Rect, Rgb, Side, Vec2 } from "../types";
import type { ModelBuilder, WallFrame } from "./kit";

const BLACK: Rgb = [28, 28, 31], WHITE: Rgb = [242, 242, 238], PAD: Rgb = [34, 33, 35], PAD_SEAM: Rgb = [58, 56, 58], FOAM: Rgb = [22, 22, 25], BUMP: Rgb = [44, 44, 48];
const ORANGE: Rgb = [247, 160, 36], ORANGE_LIT: Rgb = [255, 196, 92], ORANGE_DARK: Rgb = [222, 118, 18], INK: Rgb = [22, 20, 20];
const X0 = 0, X1 = 3.37, Y0 = 6.65, Y1 = 10.1, FACE = 0.07, DOOR: Vec2 = [6.65, 7.58];
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const TOP = 2.38; // what hangs on a wall ends here
// the graffiti's letters, five squares high
const FAT: Readonly<Record<string, readonly string[]>> = {
  A: ["010", "101", "111", "101", "101"],
  N: ["1001", "1101", "1011", "1001", "1001"], Y: ["101", "101", "010", "010", "010"], T: ["111", "010", "010", "010", "010"], H: ["101", "101", "111", "101", "101"], I: ["1", "1", "1", "1", "1"],
  G: ["0111", "1000", "1011", "1001", "0111"], E: ["111", "100", "111", "100", "111"], C: ["011", "100", "100", "100", "011"], V: ["101", "101", "101", "101", "010"],
  R: ["110", "101", "110", "101", "101"], U: ["101", "101", "101", "101", "111"], O: ["010", "101", "101", "101", "010"], P: ["110", "101", "110", "100", "100"],
  S: ["011", "100", "010", "001", "110"], D: ["110", "101", "101", "101", "110"], M: ["10001", "11011", "10101", "10001", "10001"],
  " ": ["0", "0", "0", "0", "0"],
};

/** WallFrame.at: along the wall, up, out of its face. */
type At = WallFrame["at"];

/** What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture, seats and spots in it give way to this room's own. */
export const STUDIO: { readonly area: Rect } = { area: [X0 * M, Y0 * M, X1 * M, Y1 * M] };

/** Its people sit at the standing desk, in the gaming chair and in the mesh one, or stand about. */
export function studio(m: ModelBuilder): void {
  // the floor: light grey tiles (60 cm), their seams a shade darker
  m.flat(WF, NF, EF, SF, "#c9c6c0");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#b4b1ab");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#b4b1ab");
  // the walls' linings
  m.lining(WF, EF, NF, NF + 0.02, "#18181b", "n");
  m.lining(WF + 0.02, EF - 0.02, SF - 0.02, SF, "#ece9e2", "s");
  m.lining(WF, WF + 0.02, NF + 0.02, SF, "#222124", "w");
  m.lining(EF - 0.02, EF, DOOR[1] + 0.03, SF, "#222124", "e");
  foamWall(m);
  padded(m, "w", WF + 0.02, NF + 0.02, SF, [7.55, 9.25, 0.95, 2.05]);
  padded(m, "e", EF - 0.02, DOOR[1] + 0.03, SF, [8.25, 9.65, 0.7, 2.05]);
  // the light's switches by the door
  m.box(EF - 0.03, EF - 0.02, 7.7, 7.84, 0.22, 0.3, [240, 240, 238]);
  m.box(EF - 0.03, EF - 0.02, 7.86, 7.98, 0.22, 0.3, [240, 240, 238]);
  m.end({ wall: "e" });
  graffitiWall(m);
  longDesk(m);
  standingDesk(m);
  shelf(m);
  // the gaming chair behind the desk's middle, the black mesh one at its west end; the backpack between them
  const gx = 1.82, gy = 9.42, mx = 1.0, my = 9.38;
  m.chair(gx, gy, { size: 0.6, style: "gaming", dir: [0, -1] });
  m.box(1.28, 1.47, 9.55, 9.8, 0, 0.42, [24, 24, 27]); // the backpack
  m.box(1.3, 1.45, 9.8, 9.86, 0.06, 0.3, [34, 34, 38]); // its pocket
  m.box(1.34, 1.41, 9.6, 9.75, 0.42, 0.46, [40, 40, 44]); // its handle
  m.end();
  m.block(1.28, 1.47, 9.55, 9.86);
  // the black bin in the corner by the door
  m.cupBin(EF - 0.16, SF - 0.16, { scale: 0.78 });
  m.block(EF - 0.3, EF - 0.02, SF - 0.3, SF - 0.02);
  m.chair(mx, my, { size: 0.46 }); // the mesh chair
  m.place("desk", gx, gy - 0.15, { flip: false, back: true });
  m.place("desk", mx, my - 0.15, { flip: false, back: true });
  for (const [x, y] of [[2.85, 7.9], [1.6, 7.85], [2.8, 9.35], [0.5, 9.0]]) m.place("stand", x, y);
}

/** North: the foam's bumps all over it. */
function foamWall(m: ModelBuilder): void {
  eggs(m.wall("n", NF + 0.02).at, WF + 0.02, EF - 0.02, 0, TOP);
  m.end({ wall: "n" });
}

/** South: the grey tile skirting; the graffiti: the play button, the band with the Academy's name, three lines of orange letters on black. */
function graffitiWall(m: ModelBuilder): void {
  const { at } = m.wall("s", SF - 0.02);
  at(WF + 0.02, EF - 0.02, 0, 0.08, 0, 0.008, [196, 194, 190]);
  const p = 0.031, start = 2.98; // a letter's square, where the lines start (x)
  const lines: readonly (readonly [text: string, indent: number, top: number])[] = [["ANYTHING TECH", 0, 1.94], ["EVERYTHING", 3, 1.72], ["EDUCATION", 1, 1.5]];
  // each letter a little up or down, as sprayed by hand
  const bump = [0, 0.012, -0.006, 0.01, -0.01, 0.006, 0.014, -0.004, 0.008, -0.012, 0.004, 0.01, -0.008];
  const dots: Vec2[] = [], grounds: number[] = [];
  lines.forEach(([text, indent, top], li) => {
    let g = indent, lo = Infinity, hi = -Infinity, west = start;
    [...text].forEach((ch, n) => {
      const rows = FAT[ch], w = rows[0].length, dz = bump[n % bump.length];
      rows.forEach((row, r) => {
        let c = 0;
        while (c < w) {
          if (row[c] !== "1") {
            c++;
            continue;
          }
          let e = c;
          while (e < w && row[e] === "1") e++; // a run of squares: one box
          const xa = start - (g + e) * p, xb = start - (g + c) * p, zt = top + dz - r * p;
          at(xa, xb, zt - p, zt, 0.004, 0.012, r === 0 ? ORANGE_LIT : r === 4 ? ORANGE_DARK : ORANGE);
          lo = Math.min(lo, zt - p);
          hi = Math.max(hi, zt);
          west = Math.min(west, xa);
          c = e;
        }
      });
      if (ch === " ") dots.push([start - (g + 0.5) * p, top - 2.5 * p]);
      g += w + 1;
    });
    const z1 = li === 0 ? hi + p : grounds[li - 1], z0 = lo - p * 0.6;
    grounds.push(z0);
    at(west - p, start + p - indent * p, z0, z1, 0, 0.004, INK);
    dots.push([west - 0.6 * p, (z0 + z1) / 2], [start + 0.4 * p - indent * p, z0 + 0.3 * p]);
  });
  for (const [x, z] of dots) at(x - 0.008, x + 0.008, z - 0.008, z + 0.008, 0.004, 0.007, [250, 250, 250]);
  const bandZ = lines[0][2] + 0.06, q = 0.011, word = "PICSART ACADEMY";
  const offs: number[] = []; // where each letter of it begins, in squares
  let wide = 0;
  for (const ch of word) {
    offs.push(wide);
    wide += FAT[ch][0].length + 1;
  }
  const bw = wide * q - q;
  const bx1 = start - 0.24, bx0 = bx1 - bw - 0.04;
  at(bx0, bx1, bandZ, bandZ + 5 * q + 0.03, 0, 0.004, INK);
  [...word].forEach((ch, n) =>
    FAT[ch].forEach((row, r) =>
      [...row].forEach((on, c) => {
        if (on !== "1") return;
        const xb = bx1 - 0.02 - (offs[n] + c) * q, zt = bandZ + 0.015 + 5 * q - r * q;
        at(xb - q, xb, zt - q, zt, 0.004, 0.007, [248, 248, 248]);
      }),
    ),
  );
  // the play button
  const lx1 = start + 0.02, lx0 = lx1 - 0.24, lz0 = bandZ - 0.01, lz1 = lz0 + 0.17;
  at(lx0, lx1, lz0, lz1, 0, 0.006, [214, 32, 36]);
  at(lx0 + 0.015, lx1 - 0.015, lz1 - 0.02, lz1 - 0.012, 0.006, 0.008, [236, 70, 70]); // its shine
  for (let k = 0; k < 5; k++) {
    const h = 0.07 * (1 - k / 5), xb = lx1 - 0.09 - k * 0.012;
    at(xb - 0.012, xb, (lz0 + lz1) / 2 - h / 2, (lz0 + lz1) / 2 + h / 2, 0.006, 0.009, [250, 250, 250]);
  }
  m.end({ wall: "s" });
}

/** Along the north wall: a white top on a black frame; recorders and cables, a laptop, a folder, the spray, a notebook, the remote. */
function longDesk(m: ModelBuilder): void {
  const x0 = 0.32, x1 = 2.32, y0 = NF + 0.06, y1 = y0 + 0.7, h = 0.74;
  m.box(x0, x1, y0, y1, h - 0.025, h, WHITE, { edge: "rgba(170,170,166,.9)" });
  for (const x of [x0 + 0.02, x1 - 0.06])
    for (const y of [y0 + 0.02, y1 - 0.06]) m.box(x, x + 0.04, y, y + 0.04, 0, h - 0.06, BLACK);
  m.box(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, h - 0.06, h - 0.025, BLACK);
  for (const [a, b, c, d, z0, z1, k] of [[0.42, 0.86, 0.12, 0.52, 0, 0.03, 22], [0.48, 0.8, 0.16, 0.46, 0.03, 0.06, 30], [0.52, 0.64, 0.2, 0.3, 0.06, 0.1, 18], [0.66, 0.76, 0.3, 0.42, 0.06, 0.085, 40]])
    m.box(a, b, y0 + c, y0 + d, h + z0, h + z1, [k, k, k + 3]);
  for (const [a, b, c, d] of [[0.36, 0.42, 0.3, 0.312], [0.86, 0.96, 0.22, 0.232], [0.6, 0.612, 0.52, 0.66], [0.7, 0.712, 0.04, 0.12]])
    m.box(a, b, y0 + c, y0 + d, h, h + 0.01, [26, 26, 29]);
  m.box(0.5, 0.56, y0 + 0.04, y0 + 0.1, h, h + 0.035, [36, 36, 40]); // a charger
  m.box(0.98, 1.3, y0 + 0.16, y0 + 0.4, h, h + 0.02, [40, 41, 45]); // the laptop
  m.box(1.0, 1.3, y0 + 0.44, y0 + 0.68, h, h + 0.012, [238, 206, 88]); // the folder
  m.box(1.03, 1.27, y0 + 0.46, y0 + 0.66, h + 0.012, h + 0.016, [250, 250, 246]); // papers on it
  m.box(1.36, 1.44, y0 + 0.5, y0 + 0.62, h, h + 0.022, [246, 200, 40]); // the console
  m.box(1.375, 1.425, y0 + 0.52, y0 + 0.56, h + 0.022, h + 0.024, [40, 40, 44]); // its screen
  m.box(1.36, 1.42, y0 + 0.06, y0 + 0.12, h, h + 0.2, [118, 196, 92]); // the spray bottle
  m.box(1.375, 1.405, y0 + 0.075, y0 + 0.105, h + 0.2, h + 0.26, [236, 236, 236]); // its trigger
  m.box(1.6, 1.86, y0 + 0.34, y0 + 0.6, h, h + 0.012, [36, 44, 74]); // the notebook
  m.box(1.95, 2.0, y0 + 0.42, y0 + 0.47, h, h + 0.03, [232, 72, 36]); // a plug
  m.box(2.1, 2.15, y0 + 0.4, y0 + 0.58, h, h + 0.02, [244, 244, 240]); // the remote
  m.end();
  m.block(x0, x1, y0, y1);
}

/** In the middle: a white top on two black T legs; the monitor on its arm, tissues, a bottle, a tablet, papers, the laptop. */
function standingDesk(m: ModelBuilder): void {
  const dx0 = 0.78, dx1 = 2.38, dy0 = 8.15, dy1 = 8.9, dh = 0.74;
  m.box(dx0, dx1, dy0, dy1, dh - 0.025, dh, WHITE, { edge: "rgba(170,170,166,.9)" });
  for (const x of [dx0 + 0.2, dx1 - 0.26]) {
    m.box(x - 0.01, x + 0.07, dy0 + 0.02, dy1 - 0.02, 0, 0.04, BLACK); // the foot
    m.box(x, x + 0.06, (dy0 + dy1) / 2 - 0.045, (dy0 + dy1) / 2 + 0.045, 0.04, 0.4, [40, 40, 44]); // the column
    m.box(x + 0.008, x + 0.052, (dy0 + dy1) / 2 - 0.035, (dy0 + dy1) / 2 + 0.035, 0.4, dh - 0.06, [30, 30, 33]);
    m.box(x - 0.005, x + 0.065, dy0 + 0.06, dy1 - 0.06, dh - 0.06, dh - 0.025, BLACK); // the arm
  }
  m.box(dx0 + 0.27, dx1 - 0.26, (dy0 + dy1) / 2 - 0.02, (dy0 + dy1) / 2 + 0.02, dh - 0.09, dh - 0.06, BLACK); // the beam
  const mx = 1.28;
  m.box(mx - 0.03, mx + 0.03, dy0 + 0.02, dy0 + 0.08, dh, dh + 0.03, [36, 36, 40]);
  m.box(mx - 0.015, mx + 0.015, dy0 + 0.035, dy0 + 0.065, dh + 0.03, dh + 0.32, [44, 44, 48]);
  m.box(mx - 0.015, mx + 0.015, dy0 + 0.065, dy0 + 0.2, dh + 0.29, dh + 0.32, [44, 44, 48]);
  m.box(mx - 0.3, mx + 0.3, dy0 + 0.2, dy0 + 0.23, dh + 0.17, dh + 0.53, [26, 26, 29]); // the screen's back
  m.box(mx - 0.285, mx + 0.285, dy0 + 0.23, dy0 + 0.234, dh + 0.185, dh + 0.515, [34, 46, 66]); // its glass
  m.box(2.02, 2.27, dy1 - 0.26, dy1 - 0.08, dh, dh + 0.11, [236, 226, 204]); // tissues
  m.box(2.1, 2.19, dy1 - 0.2, dy1 - 0.14, dh + 0.11, dh + 0.15, [252, 252, 252]);
  m.box(1.94, 2.0, dy0 + 0.18, dy0 + 0.24, dh, dh + 0.22, [206, 222, 226]); // the glass bottle
  m.box(1.95, 1.99, dy0 + 0.19, dy0 + 0.23, dh + 0.22, dh + 0.25, [170, 180, 184]);
  m.box(1.58, 1.84, dy0 + 0.24, dy0 + 0.42, dh, dh + 0.012, [22, 22, 24]); // the tablet
  m.box(2.05, 2.3, dy0 + 0.06, dy0 + 0.3, dh, dh + 0.004, [248, 248, 244]); // papers
  m.box(1.86, 1.92, dy1 - 0.12, dy1 - 0.06, dh, dh + 0.015, [190, 192, 196]); // a little dish
  m.box(0.84, 1.04, dy0 + 0.04, dy0 + 0.16, dh, dh + 0.3, [214, 198, 168]);
  m.laptop(1.0, dy1 - 0.14, dh, "n");
  m.end();
  m.block(dx0, dx1, dy0, dy1);
}

/** By the west wall: a white top on a black frame, boxes and folders under it; the red bag beside it. */
function shelf(m: ModelBuilder): void {
  const x0 = WF + 0.1, x1 = x0 + 0.46, y0 = 7.72, y1 = 8.16, h = 0.74;
  m.box(x0, x1, y0, y1, h - 0.03, h, [238, 232, 214], { edge: "rgba(170,166,150,.9)" });
  for (const x of [x0, x1 - 0.03]) for (const y of [y0, y1 - 0.03]) m.box(x, x + 0.03, y, y + 0.03, 0, h - 0.03, BLACK);
  for (const z of [0.06, 0.36]) m.box(x0 + 0.03, x1 - 0.03, y0 + 0.01, y1 - 0.01, z, z + 0.02, [236, 236, 232]);
  m.box(x0 + 0.06, x0 + 0.22, y0 + 0.06, y0 + 0.36, 0.08, 0.24, [222, 214, 196]); // boxes and folders
  m.box(x0 + 0.26, x0 + 0.4, y0 + 0.08, y0 + 0.3, 0.08, 0.3, [70, 96, 150]);
  m.box(x0 + 0.06, x0 + 0.36, y0 + 0.05, y0 + 0.35, 0.38, 0.46, [214, 204, 176]);
  m.box(x0 + 0.05, x0 + 0.17, y0 + 0.05, y0 + 0.17, h, h + 0.07, [30, 30, 33]); // the clock
  m.box(x0 + 0.17, x0 + 0.171, y0 + 0.07, y0 + 0.15, h + 0.02, h + 0.05, [220, 40, 40]);
  m.box(x0 + 0.3, x0 + 0.36, y0 + 0.28, y0 + 0.34, h, h + 0.1, [60, 60, 64]); // the pen pot
  m.box(x0 + 0.2, x0 + 0.42, y0 + 0.06, y0 + 0.22, h, h + 0.015, [176, 106, 58]); // a leather folder
  m.box(x0 + 0.12, x0 + 0.3, y1 - 0.12, y1 - 0.02, h, h + 0.006, [180, 222, 90]); // sticky notes
  m.end();
  m.block(x0, x1, y0, y1);
  m.box(x1 + 0.02, x1 + 0.14, y1 + 0.02, y1 + 0.13, 0, 0.36, [196, 30, 40]); // the red bag
  m.box(x1 + 0.04, x1 + 0.12, y1 + 0.06, y1 + 0.09, 0.36, 0.42, [140, 20, 28]); // its handles
  m.end();
}

/** The foam's bumps, row over row, over u0..u1, z0..z1 of a wall. */
function eggs(put: At, u0: number, u1: number, z0: number, z1: number): void {
  for (let z = z0 + 0.04, r = 0; z + 0.08 < z1; z += 0.16, r++) {
    for (let u = u0 + 0.04 + (r % 2) * 0.1; u + 0.1 < u1; u += 0.2) put(u, u + 0.1, z, z + 0.08, 0, 0.018, BUMP);
  }
}

/** A wall in black leather: panels with seams across and up, round a framed square of foam (hole: u0, u1, z0, z1). */
function padded(m: ModelBuilder, side: Side, face: number, u0: number, u1: number, hole: Rect): void {
  const [h0, h1, hz0, hz1] = hole, along = m.wall(side, face).at;
  along(h0, h1, hz0, hz1, 0, 0.004, FOAM);
  eggs((a, b, z0, z1, d0, d1, c) => along(a, b, z0, z1, 0.004 + d0, 0.004 + d1, c), h0, h1, hz0, hz1);
  along(h0 - 0.06, h1 + 0.06, hz1, hz1 + 0.06, 0, 0.03, PAD);
  along(h0 - 0.06, h1 + 0.06, hz0 - 0.06, hz0, 0, 0.03, PAD);
  along(h0 - 0.06, h0, hz0, hz1, 0, 0.03, PAD);
  along(h1, h1 + 0.06, hz0, hz1, 0, 0.03, PAD);
  const outside = (a: number, b: number, z0: number, z1: number): boolean => !(b > h0 - 0.06 && a < h1 + 0.06 && z1 > hz0 - 0.06 && z0 < hz1 + 0.06);
  for (let u = u0 + 0.4; u < u1 - 0.1; u += 0.4)
    for (let z = 0.1; z < TOP; z += 0.42) {
      const z1 = Math.min(TOP, z + 0.42);
      if (outside(u, u + 0.012, z, z1)) along(u, u + 0.012, z, z1, 0, 0.004, PAD_SEAM);
    }
  for (let z = 0.52; z < TOP - 0.05; z += 0.42)
    for (let u = u0; u < u1; u += 0.4) {
      const a = u + 0.012, b = Math.min(u1, u + 0.4);
      if (b > a && outside(a, b, z, z + 0.012)) along(a, b, z, z + 0.012, 0.004, 0.008, PAD_SEAM);
    }
  m.end({ wall: side });
}
