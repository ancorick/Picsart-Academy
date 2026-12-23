// Claude Shannon, floor 2: the numbers of the old v2/shannon.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb } from "../types";
import { FROST } from "./glass";
import type { PaneSpec } from "./glass";
import type { ModelBuilder, PlaceSpec, RoomDef } from "./kit";
import { inEll, inPoly, paint, toSeg } from "./paint";
import type { Point, Polygon } from "./paint";
import { windowParts } from "./windows";

const WHITE: Rgb = [240, 240, 238], LEG: Rgb = [232, 232, 230], CASTER: Rgb = [40, 40, 44], KNOB: Rgb = [92, 94, 100], PANEL: Rgb = [234, 234, 232];
const FRAME: Rgb = [26, 26, 29], SKIRT: Rgb = [104, 98, 94], PLASTER: Rgb = [238, 236, 230], SOCKET: Rgb = [246, 246, 244];
const X0 = 24.9, X1 = 30.7, Y1 = 8.93, YC = 6.13, FACE = 0.07, L = 0.015; // YC: the wall on x 24.9 is north of it, the glass south
const WF = X0 + FACE, EF = X1 - FACE, NF = FACE, SF = Y1 - FACE, G0 = X0 - 0.03, G1 = X0 + 0.03; // G0, G1: the glass
const COL = [25.42, 26.3] as const, COL_D = 0.45; // the column standing out of the north wall
const BLINDS = [26.5, 29.88] as const;
const POST = [7.68, 7.74] as const, CLEAR = 7.25, PIL = [G1 + 0.07, 25.32] as const, PIL_D = 0.15; // the pilaster by the glass door
const ROWS = [1.0, 2.15, 3.3, 4.45, 5.6, 6.75], COLS = [25.9, 27.8, 29.7] as const;
const TEACHER = [29.75, 7.85] as const;

// ---------------------------------------------------------------- the portrait
const PY = 2.2, PZ = 0.92, PW = 1.24, PH = 1.3, PCELL = 0.014;
// its outlines read off the photo of the wall: u to the right as seen from the room, v up
const SKIN: Rgb = [204, 138, 60], SKIN_D: Rgb = [172, 106, 44], SKIN_L: Rgb = [226, 168, 90], SKIN_S: Rgb = [140, 82, 34];
const HAIR: Rgb = [128, 128, 132], HAIR_D: Rgb = [70, 70, 76], HAIR_L: Rgb = [190, 190, 194], PAPER: Rgb = [244, 244, 240];
const NAVY: Rgb = [24, 30, 60], NAVY_L: Rgb = [34, 42, 80], NAVY_D: Rgb = [16, 20, 44], NAVY_F: Rgb = [20, 25, 52];
const PAGE_L: Rgb = [244, 228, 228], PAGE: Rgb = [230, 206, 210], PAGE_D: Rgb = [212, 182, 188];
const RED: Rgb = [204, 34, 28], RED_L: Rgb = [226, 58, 42], RED_D: Rgb = [160, 22, 20], WASH_A: Rgb = [218, 194, 198], WASH_B: Rgb = [206, 178, 186];
const HEAD: Polygon = [[0.508, 1.1], [0.515, 1.19], [0.565, 1.255], [0.645, 1.295], [0.73, 1.285], [0.795, 1.24], [0.825, 1.17], [0.83, 1.09], [0.8, 1.02], [0.55, 0.96]];
const FACE_P: Polygon = [
  [0.535, 1.15], [0.6, 1.178], [0.66, 1.192], [0.74, 1.18], [0.79, 1.15], [0.805, 1.09], [0.815, 1.02], [0.845, 0.975], [0.852, 0.925],
  [0.812, 0.865], [0.775, 0.82], [0.73, 0.8], [0.67, 0.83], [0.615, 0.885], [0.57, 0.945], [0.545, 1.0], [0.532, 1.08],
];
const FACE_SHADE: Polygon = FACE_P.map(([a, b]): Point => [a + (a - 0.67) * 0.08, b + (b - 1.0) * 0.08]); // a little larger: the shade round it
const NECK: Polygon = [[0.73, 0.8], [0.81, 0.86], [0.855, 0.92], [0.885, 0.87], [0.86, 0.83], [0.8, 0.78], [0.74, 0.77]];
const SHIRT: Polygon = [[0.715, 0.79], [0.8, 0.84], [0.855, 0.92], [0.885, 0.85], [0.775, 0.67], [0.7, 0.51], [0.688, 0.6], [0.7, 0.74]];
const TIE: Polygon = [[0.745, 0.757], [0.776, 0.752], [0.77, 0.69], [0.745, 0.59], [0.727, 0.578], [0.738, 0.69]];
const BODY: Polygon = [
  [0.61, 0.7], [0.72, 0.79], [0.88, 0.88], [0.98, 0.87], [1.11, 0.835], [1.165, 0.78], [1.185, 0.68], [1.185, 0.35], [1.165, 0.07],
  [1.13, 0.04], [0.76, 0.005], [0.75, 0.12], [0.62, 0.2], [0.4, 0.255], [0.39, 0.325], [0.55, 0.36], [0.565, 0.45], [0.575, 0.6],
];
const PAGES: Polygon = [[0.006, 0.285], [0.2, 0.3], [0.4, 0.272], [0.6, 0.258], [0.93, 0.215], [0.77, 0.19], [0.55, 0.172], [0.3, 0.142], [0.2, 0.18], [0.05, 0.25]];
const COVER: Polygon = [[-0.004, 0.29], [0.2, 0.3], [0.4, 0.272], [0.6, 0.258], [0.94, 0.215], [0.9, 0.185], [0.76, 0.155], [0.44, 0.08], [0.27, 0.055], [0.05, 0.205]];
const HAND_UP: Polygon = [[0.233, 0.301], [0.273, 0.321], [0.341, 0.326], [0.38, 0.322], [0.387, 0.27], [0.319, 0.256], [0.25, 0.285]];
const HAND_LOW: Polygon = [[0.284, 0.114], [0.398, 0.142], [0.546, 0.125], [0.694, 0.105], [0.7, 0.034], [0.637, 0.014], [0.489, 0.02], [0.375, 0.065], [0.296, 0.085]];
const WASH: Polygon = [
  [0.54, 0.62], [0.55, 0.8], [0.6, 0.86], [0.68, 0.84], [0.76, 0.87], [0.81, 0.92], [0.84, 1.06], [0.9, 1.06], [0.93, 0.97], [1.0, 0.915],
  [1.12, 0.885], [1.205, 0.845], [1.228, 0.74], [1.232, 0.4], [1.218, 0.08], [1.17, 0.012], [1.05, -0.005], [0.95, 0.04], [0.8, 0.1], [0.6, 0.38],
];
const LAPEL_R: readonly [Point, Point] = [[0.92, 0.845], [0.72, 0.51]], LAPEL_L: readonly [Point, Point] = [[0.655, 0.75], [0.69, 0.51]];
const ARM: readonly [Point, Point] = [[0.62, 0.69], [0.6, 0.36]];
const FO: Point = [0.6485, 1.0285], FE1: Point = [0.923, 0.385], FE2: Point = [-0.385, 0.923]; // the face's own axes: it is tilted

/** s along the eyes, t up the face, from its middle; n the painted texture. */
function faceAt(s: number, t: number, n: number): Rgb {
  for (const es of [-0.056, 0.056]) {
    const ds = s - es, away = Math.abs(ds);
    if (t > 0.028 && t < 0.046 - away * 0.25 && away < 0.036) return [72, 46, 30]; // the brows
    if (away < 0.026 && t > 0.008 && t < 0.016) return [70, 44, 30]; // the lids
    if (Math.abs(ds - 0.003) < 0.009 && Math.abs(t) < 0.009) return Math.abs(ds - 0.003) < 0.004 ? [30, 30, 36] : [82, 104, 134]; // the eyes
    if (away < 0.024 && Math.abs(t) < 0.008) return [236, 226, 214];
    if (away < 0.026 && t > -0.022 && t < -0.01) return SKIN_D; // under the eyes
  }
  if (t < -0.105 && t > -0.122 && Math.abs(s - 0.004) < 0.022) return SKIN_S; // the nostrils
  if (t < -0.01 && t > -0.105 && s > -0.016 && s < -0.002) return SKIN_D; // the nose's side
  if (Math.abs(t + 0.153) < 0.007 && Math.abs(s) < 0.036) return [126, 62, 46]; // the mouth
  if (Math.abs(t + 0.176) < 0.006 && Math.abs(s) < 0.02) return SKIN_D; // under the lip
  if (s > 0.1 || t < -0.205 || (s > 0.07 && t < -0.05)) return n > 0.4 ? SKIN : SKIN_D; // the shaded side, the jaw
  if (s < -0.1 && t > -0.12) return n > -0.3 ? SKIN_L : SKIN; // the lit cheek
  return n > 0.55 ? SKIN_L : n < -0.6 ? SKIN_D : SKIN;
}

/** The portrait as colours over its box; null: the wall shows. What is nearer is asked first. */
function portrait(u: number, v: number): Rgb | null {
  const n = Math.sin(u * 41 + v * 15) * Math.sin(u * 17 - v * 33) + Math.sin((u + v) * 59) * 0.5;
  if (u > 0.688 && u < 0.734 && v < 0.105) return Math.abs(v - 0.05) < 0.012 ? [168, 170, 176] : [84, 86, 92]; // the watch
  if (u >= 0.734 && u < 0.752 && v < 0.115) return PAPER; // the cuff
  if (inPoly(u, v, HAND_LOW)) {
    if (toSeg(u, v, [0.3, 0.1], [0.5, 0.09]) < 0.008 || toSeg(u, v, [0.4, 0.13], [0.55, 0.11]) < 0.007) return SKIN_D;
    return n > 0.35 ? SKIN_L : SKIN;
  }
  if (inPoly(u, v, HAND_UP)) return toSeg(u, v, [0.26, 0.3], [0.37, 0.3]) < 0.006 ? SKIN_D : n > 0.2 ? SKIN_L : SKIN;
  if (u > 0.38 && u < 0.41 && v > 0.258 && v < 0.33) return PAPER;
  if (inPoly(u, v, PAGES)) {
    const e = Math.abs(((v - 0.142 - (u - 0.3) * 0.11) * 160) % 2);
    return u > 0.3 && e < 0.25 ? PAGE_D : n > 0.3 ? PAGE_L : PAGE;
  }
  if (inPoly(u, v, COVER)) return toSeg(u, v, [0.0, 0.285], [0.28, 0.068]) < 0.012 ? RED_D : n > 0.35 ? RED_L : RED;
  if (inEll(u, v, 0.838, 1.035, 0.022, 0.045)) return inEll(u, v, 0.84, 1.035, 0.01, 0.03) ? SKIN_S : SKIN_D; // the ear
  if (inPoly(u, v, FACE_P)) {
    const pu = u - FO[0], pv = v - FO[1];
    return faceAt(pu * FE1[0] + pv * FE1[1], pu * FE2[0] + pv * FE2[1], n);
  }
  if (inPoly(u, v, HEAD)) {
    const streak = Math.sin(u * 140 + v * 60 + Math.sin(v * 31) * 2);
    if (inPoly(u, v, FACE_SHADE)) return HAIR_D;
    return streak > 0.7 ? HAIR_L : streak < -0.75 || u > 0.8 ? HAIR_D : HAIR;
  }
  if (inPoly(u, v, TIE)) return v > 0.72 ? [26, 58, 140] : n > 0.3 ? [56, 100, 196] : [36, 78, 170];
  if (inPoly(u, v, SHIRT)) return toSeg(u, v, [0.72, 0.79], [0.775, 0.72]) < 0.006 ? [196, 196, 196] : [246, 246, 242];
  if (inPoly(u, v, NECK)) return SKIN_S;
  if (inPoly(u, v, BODY)) {
    if (toSeg(u, v, ...LAPEL_R) < 0.006 || toSeg(u, v, ...LAPEL_L) < 0.005 || toSeg(u, v, ...ARM) < 0.005) return NAVY_D;
    if (u > 0.79 && u < 0.93 && Math.abs(v - 0.478 + (u - 0.79) * 0.05) < 0.008) return NAVY_L; // the pocket
    if (u > 1.15 || toSeg(u, v, [0.62, 0.36], [0.75, 0.12]) < 0.02) return NAVY_D; // the shaded edges
    const fold = Math.sin(u * 26 - v * 17 + Math.sin(v * 9) * 1.5);
    return fold > 0.9 ? NAVY_L : fold < -0.92 ? NAVY_F : NAVY;
  }
  if (u > 1.07 && u < 1.12 && Math.abs(v - 0.085 - (u - 1.07) * 0.3) < 0.006) return [120, 110, 120];
  if (inPoly(u + 0.012 * Math.sin(v * 53 + u * 7), v + 0.012 * Math.sin(u * 47), WASH)) return n > 0 ? WASH_A : WASH_B; // the pale wash round him
  return null;
}

const GLYPH: Readonly<Record<string, readonly string[]>> = {
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"], L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"], U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"], E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"], H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"], O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
};
/** The name beside him: a letter, its left edge and its top. "CLAUDE" goes down along his shoulder, "SHANNON" straight down. */
const NAME: readonly (readonly [string, number, number])[] = [
  ["C", 0.876, 1.052], ["L", 0.91, 0.961], ["A", 0.946, 0.916], ["U", 1.0, 0.887], ["D", 1.062, 0.876], ["E", 1.135, 0.842],
  ...[..."SHANNON"].map((c, k) => [c, 1.186, 0.751 - k * 0.074] as const),
];
const NQ = [0.007, 0.0075] as const; // a letter's cell

// ---------------------------------------------------------------- the floor and the walls
function floorAndLinings(m: ModelBuilder): void {
  // big dark tiles, mottled a little, their seams darker (the room and the hallway's end alike)
  const fr = seeded(212), x0 = G1, y0 = NF, x1 = EF, y1 = SF;
  m.flat(x0, y0, x1, y1, "#57514d");
  for (let x = x0; x < x1 - 0.05; x += 0.6)
    for (let y = y0; y < y1 - 0.05; y += 0.6)
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(x1, x + 0.35 + fr() * 0.2), Math.min(y1, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#48433f");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(y < YC ? WF : G1, y, EF, y + 0.012, "#48433f");
  m.flat(WF, NF, COL[0], COL_D, "#45403c"); // the recess, in its shade
  m.flat(WF, NF, COL[0], NF + 0.22, "#3c3734");
  m.lining(WF + L, COL[0], NF, NF + L, "#d6d4ce", "n"); // the recess's back
  m.lining(COL[0], COL[1], NF, COL_D, "#eeece6", "n"); // the column
  m.lining(COL[1], EF - L, NF, NF + L, "#ecebe6", "n");
  m.lining(WF, WF + L, NF, YC, "#ebe9e3", "w");
  m.lining(EF - L, EF, NF, SF, "#ecebe6", "e");
  m.lining(PIL[0], EF - L, SF - L, SF, "#ecebe6", "s");
  m.block(WF, COL[1], NF, COL_D);
}

function walls(m: ModelBuilder): void {
  // the north wall: the recess, the column, the windows from the column on, the dome camera
  const north = m.wall("n", NF + L).at, column = m.wall("n", COL_D).at;
  north(WF + L, COL[0], 0, 2.38, 0, 0.001, [214, 212, 206]);
  north(WF + L, COL[0], 0, 0.07, 0.001, 0.008, SKIRT);
  north(COL[0] - 0.2, COL[0] - 0.06, 0.3, 0.38, 0.001, 0.015, SOCKET);
  m.end({ wall: "n" });
  column(COL[0], COL[1], 0, 2.38, 0, 0.001, PLASTER);
  column(COL[0], COL[1], 0, 0.07, 0.001, 0.008, SKIRT);
  m.end({ wall: "n" });
  north(COL[1], EF - L, 0, 2.38, 0, 0.001, PLASTER);
  north(COL[1], EF - L, 0, 0.07, 0.001, 0.008, SKIRT);
  windowParts(north, BLINDS[0], BLINDS[1], 0.001);
  north(30.1, 30.22, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]);
  north(30.13, 30.19, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
  m.end({ wall: "n" });
  // the west wall: plaster, the skirting, the black duct along its top into the recess
  const west = m.wall("w", WF + L).at;
  west(NF, COL_D, 0, 2.38, 0, 0.001, [214, 212, 206]); // (in the recess, shaded)
  west(COL_D, YC, 0, 2.38, 0, 0.001, PLASTER);
  west(NF, YC, 0, 0.07, 0.001, 0.008, SKIRT);
  west(NF + L, YC - 0.05, 2.12, 2.36, 0.001, 0.25, [30, 30, 33]);
  west(2.4, 2.56, 0.3, 0.38, 0.001, 0.015, SOCKET);
  m.end({ wall: "w" });
  // the east wall: the portrait, the name beside it, sockets
  const east = m.wall("e", EF - L).at;
  east(NF, SF - L, 0, 2.38, 0, 0.001, PLASTER);
  east(NF, SF - L, 0, 0.07, 0.001, 0.008, SKIRT);
  paint(Math.round(PW / PCELL), Math.round(PH / PCELL), PCELL, portrait, (u0, u1, z0, z1, c) => east(PY + u0, PY + u1, PZ + z0, PZ + z1, 0.001, 0.0025, c));
  for (const [ch, u0, top] of NAME)
    GLYPH[ch]!.forEach((row, r) =>
      [...row].forEach((v, c) => {
        if (v === "1") east(PY + u0 + c * NQ[0], PY + u0 + (c + 1) * NQ[0], PZ + top - (r + 1) * NQ[1], PZ + top - r * NQ[1], 0.0025, 0.004, [58, 54, 54]);
      }),
    );
  for (const y of [5.3, 7.6]) {
    east(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, SOCKET);
    east(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
  }
  m.end({ wall: "e" });
}

/** The south wall: the whiteboard of four panels (aluminium edges, a shine, grey smudges), the pilaster with its notice and sanitiser. */
function southWall(m: ModelBuilder): void {
  const { at } = m.wall("s", SF - L), sr = seeded(404);
  at(PIL[0], EF - L, 0, 2.38, 0, 0.001, PLASTER);
  at(PIL[1], EF - L, 0, 0.07, 0.001, 0.008, SKIRT);
  for (const [x0, x1] of [[26.0, 26.8], [26.81, 27.8], [27.81, 28.8], [28.81, 29.5]] as const) {
    at(x0, x1, 1.0, 2.12, 0.001, 0.012, [196, 198, 202]);
    at(x0 + 0.015, x1 - 0.015, 1.015, 2.105, 0.012, 0.014, [248, 248, 247]);
    at(x0 + 0.12, x0 + 0.4, 1.86, 1.875, 0.014, 0.015, [232, 235, 239]); // a shine
    for (let k = 0; k < 3; k++) {
      const sx = x0 + 0.05 + sr() * (x1 - x0 - 0.25), sz = 1.08 + sr() * 0.65;
      at(sx, sx + 0.06 + sr() * 0.14, sz, sz + 0.03 + sr() * 0.06, 0.014, 0.015, [222, 222, 220]);
    }
  }
  at(25.95, 26.0, 1.2, 1.9, 0.001, 0.002, [214, 212, 206]); // grey along its end
  const p = PIL[0];
  at(p, PIL[1], 0, 2.38, 0.001, PIL_D, [240, 238, 232]);
  at(p, PIL[1], 0, 0.07, PIL_D, PIL_D + 0.007, SKIRT);
  at(p + 0.06, p + 0.24, 1.42, 1.68, PIL_D, PIL_D + 0.002, [250, 250, 248]); // the notice
  at(p + 0.08, p + 0.22, 1.63, 1.66, PIL_D + 0.002, PIL_D + 0.003, [40, 60, 120]);
  for (let z = 1.46; z < 1.6; z += 0.028) at(p + 0.08, p + 0.21, z, z + 0.008, PIL_D + 0.002, PIL_D + 0.003, [110, 110, 114]);
  at(p + 0.1, p + 0.22, 1.02, 1.05, PIL_D, PIL_D + 0.1, [40, 40, 44]); // the sanitiser's bracket
  at(p + 0.115, p + 0.205, 1.05, 1.24, PIL_D + 0.01, PIL_D + 0.09, [88, 170, 92]);
  at(p + 0.14, p + 0.18, 1.24, 1.29, PIL_D + 0.03, PIL_D + 0.07, [236, 236, 234]);
  at(30.0, 30.16, 0.3, 0.38, 0.001, 0.015, SOCKET);
  m.end({ wall: "s" });
}

/** The glass on the west, south of the wall: the door frosted all over, the fixed part in bands, clear by the post. */
function glassWall(m: ModelBuilder): void {
  const GREY: Rgb = [196, 206, 206];
  m.pane({
    ax: 0, c: X0, lo: YC, hi: SF, t: G1 - G0, n: [-1, 0],
    bands: [
      { u0: YC, u1: CLEAR, z0: 0.3, z1: 1.28, c: FROST }, { u0: YC, u1: CLEAR, z0: 1.28, z1: 1.42, c: [214, 222, 222] },
      { u0: YC, u1: CLEAR, z0: 1.42, z1: 1.72, c: FROST }, { u0: POST[1], u1: SF, z0: 0.05, z1: 2.32, c: FROST },
    ],
    bottom: 0.05, topRail: 0.06, posts: [POST],
    handles: [{ u: 8.6325, z0: 0.42, z1: 1.22 }],
    texts: [
      { text: "SHANNON", u0: 7.8, u1: 8.62, align: "left", top: 1.548, q: 0.02, qz: 0.024, c: GREY },
      { text: "CLAUDE", u0: 7.8, u1: 8.62, align: "left", top: 1.64, q: 0.008, qz: 0.0075, c: GREY },
    ],
  });
}

// ---------------------------------------------------------------- the desks
/** A folding training table: white legs on castors, the panel on the south side. */
function folding(m: ModelBuilder, tx: number, ty: number, w: number, d: number, h = 0.73): void {
  const x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2;
  m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
  for (const x of [x0 + 0.06, x1 - 0.1]) {
    m.box(x, x + 0.04, y0 + 0.02, y1 - 0.02, 0.05, 0.085, LEG);
    for (const y of [y0 + 0.03, y1 - 0.07]) m.box(x + 0.005, x + 0.035, y, y + 0.04, 0, 0.05, CASTER);
    m.box(x + 0.005, x + 0.035, ty - 0.02, ty + 0.02, 0.085, h - 0.06, LEG);
    m.box(x - 0.005, x + 0.045, y0 + 0.04, y1 - 0.04, h - 0.06, h - 0.03, LEG);
    const out = x < tx ? x - 0.017 : x + 0.045;
    m.box(out, out + 0.012, ty - 0.04, ty + 0.04, h - 0.13, h - 0.05, KNOB);
  }
  m.box(x0 + 0.13, x1 - 0.13, y1 - 0.04, y1 - 0.025, 0.26, h - 0.06, PANEL);
}

/** A table on black Z frames: the slanting leg is a stair of eight small boxes. */
function framed(m: ModelBuilder, tx: number, ty: number, w: number, d: number, h = 0.74): void {
  const x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2, n = 8;
  m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(60,60,64,.9)" });
  for (const x of [x0 + 0.05, x1 - 0.08]) {
    m.box(x, x + 0.03, y0 + 0.02, y1 - 0.02, 0, 0.03, FRAME); // the foot
    m.box(x, x + 0.03, y0 + 0.02, y1 - 0.02, h - 0.06, h - 0.03, FRAME); // the arm under the top
    m.box(x, x + 0.03, y1 - 0.05, y1 - 0.02, 0.03, h - 0.06, FRAME); // the upright at the back
    for (let k = 0; k < n; k++) {
      const yy = ty - (ty - y0 - 0.02) * ((k + 0.5) / n);
      m.box(x, x + 0.03, yy - 0.015, yy + 0.015, 0.03 + ((h - 0.09) * k) / n, 0.03 + ((h - 0.09) * (k + 1)) / n, FRAME);
    }
  }
  m.box(x0 + 0.08, x1 - 0.08, y1 - 0.05, y1 - 0.02, 0.1, 0.13, FRAME); // the bar along the back
}

function desks(m: ModelBuilder): void {
  // the class looks south: the lids on the south side, the chairs on the north one
  const rnd = seeded(1948);
  for (const ty of ROWS)
    for (const tx of COLS) {
      const mid = tx === COLS[1], h = mid ? 0.74 : 0.73;
      (mid ? framed : folding)(m, tx, ty, 1.4, 0.4);
      m.laptop(tx - 0.35, ty - 0.05, h, "s").laptop(tx + 0.35, ty - 0.05, h, "s");
      m.end();
      m.block(tx - 0.7, tx + 0.7, ty - 0.2, ty + 0.2);
      for (const dx of [-0.35, 0.35]) m.chair(tx + dx, ty - 0.34, { size: 0.38, style: "nest", black: rnd() < 0.2 });
    }
  const [tx, ty] = TEACHER, h = 0.73;
  folding(m, tx, ty, 1.0, 0.5);
  m.box(tx + 0.18, tx + 0.42, ty - 0.2, ty - 0.06, h, h + 0.1, [110, 170, 120]); // the tissues
  m.box(tx + 0.26, tx + 0.34, ty - 0.16, ty - 0.1, h + 0.1, h + 0.13, [250, 250, 250]);
  m.box(tx - 0.42, tx - 0.28, ty - 0.18, ty - 0.165, h, h + 0.015, [40, 70, 170]); // the marker
  m.laptop(tx - 0.05, ty + 0.08, h, "n");
  m.end();
  m.block(tx - 0.5, tx + 0.5, ty - 0.25, ty + 0.25);
  m.chair(tx - 0.05, ty + 0.5, { size: 0.38, tint: [40, 40, 44] });
}

export function shannon(m: ModelBuilder): void {
  floorAndLinings(m);
  walls(m);
  southWall(m);
  glassWall(m);
  desks(m);
}

/** Tiles. */
export interface ShannonExtra {
  /** the room (north of the glass) and the hallway's end: the plan's furniture in them goes */
  areas: readonly Rect[];
  /** the plan's own glass on it is not drawn, the model draws it (it still keeps people out, its door lets them through) */
  glassLine: Pick<PaneSpec, "ax" | "c" | "lo" | "hi">;
  /** behind the table by the south wall, looking north at the class */
  teacherSeat: PlaceSpec;
}
export const shannonRoom: RoomDef<ShannonExtra> = {
  id: "shannon",
  floor: 2,
  build: shannon,
  extra: {
    areas: [[X0 * M, 0, X1 * M, YC * M], [X0 * M, YC * M, X1 * M, Y1 * M]],
    glassLine: { ax: 0, c: X0 * M, lo: YC * M, hi: Y1 * M },
    teacherSeat: { kind: "desk", i: (TEACHER[0] - 0.05) * M, j: (TEACHER[1] + 0.46) * M, flip: false, back: true, teacher: true, sofa: false, bag: false },
  },
};
