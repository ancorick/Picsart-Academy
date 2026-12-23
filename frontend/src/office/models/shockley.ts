// William Shockley (c5), floor 2: the numbers of the old v2/shockley.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb, Vec2 } from "../types";
import type { ModelBuilder, PlaceSpec } from "./kit";
import { inEll, inPoly, paint } from "./paint";
import type { Polygon } from "./paint";

const TOP: Rgb = [242, 242, 240], EDGE: Rgb = [118, 70, 42], FRAME: Rgb = [26, 26, 29], SKIRT: Rgb = [96, 94, 92], PLASTER: Rgb = [238, 236, 230];
const X0 = 0, X1 = 4.45, Y0 = 9.24, Y1 = 18.09, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const DOOR = [3.53, 4.34];
const COLS = [0.98, 3.25], ROWS = [10.55, 11.8, 13.05, 14.3, 15.55, 16.8], TEACHER: Vec2 = [3.25, 17.2];
const MX = 0.62, MZ = 1.0;
// the painting, as colours over its box: u to the right as seen (east), v up, metres
interface Head {
  /** the middle of the face and its half sizes */
  head: readonly [cu: number, cv: number, ru: number, rv: number];
  hair: "back" | "sides" | "full";
  glasses: boolean;
  moustache?: boolean;
  smile?: boolean;
  brow: Rgb;
  skin: Rgb;
  /** in the shade; in the light */
  skinD: Rgb;
  skinL: Rgb;
}
const pick = (n: number, list: readonly Rgb[]): Rgb => list[Math.max(0, Math.min(list.length - 1, Math.floor(((n + 1.2) / 2.4) * list.length)))];
function face(u: number, v: number, h: Head, n: number): Rgb | undefined {
  const [cu, cv, ru, rv] = h.head;
  const inHead = inEll(u, v, cu, cv, ru, rv);
  const hairBox = inEll(u, v, cu, cv + rv * 0.12, ru * 1.1, rv * 1.02);
  if (!inHead && !hairBox) {
    if (inEll(u, v, cu - ru * 0.98, cv - rv * 0.05, ru * 0.16, rv * 0.2) || inEll(u, v, cu + ru * 0.98, cv - rv * 0.05, ru * 0.16, rv * 0.2))
      return h.skinD; // ears
    return undefined;
  }
  const du = (u - cu) / ru, dv = (v - cv) / rv;
  if (h.hair === "back" && (dv > 0.42 || (dv > 0.05 && Math.abs(du) > 0.86)))
    return n > 0.5 ? [72, 60, 52] : [38, 32, 30];
  if (h.hair === "sides" && ((dv > 0.0 && dv < 0.6 && Math.abs(du) > 0.82) || !inHead))
    return inHead || dv < 0.65 ? (n > 0 ? [226, 224, 216] : [196, 194, 188]) : undefined;
  if (h.hair === "full" && (dv > 0.5 || (dv > 0.0 && Math.abs(du) > 0.84) || !inHead))
    return n > 0.1 ? [244, 244, 240] : [212, 212, 208];
  if (!inHead) return undefined;
  for (const s of [-1, 1]) {
    const eu = s * 0.38, ev = 0.12, r = Math.hypot(du - eu, (dv - ev) * 1.3);
    if (h.glasses && r > 0.24 && r < 0.33) return [46, 40, 38];
    if (r < 0.09) return [56, 46, 40];
  }
  if (h.glasses && Math.abs(dv - 0.12) < 0.05 && Math.abs(du) < 0.1) return [46, 40, 38]; // the bridge
  if (Math.abs(dv - 0.38) < 0.05 && Math.abs(Math.abs(du) - 0.38) < 0.2) return h.brow;
  if (Math.abs(du + 0.08) < 0.06 && dv < 0.05 && dv > -0.3) return h.skinD;
  if (h.moustache && dv < -0.34 && dv > -0.5 && Math.abs(du) < 0.42) return [246, 246, 242];
  if (dv < -0.5 && dv > -0.6 && Math.abs(du) < (h.smile ? 0.34 : 0.24)) return [150, 82, 74];
  if (Math.abs(du) > 0.72) return h.skinD;
  if (dv > 0.5 && n > 0) return h.skinL;
  return n > 0.6 ? h.skinL : h.skin;
}
// Shockley, Bardeen between the two, Brattain
const MAN_A: Head = {
  head: [0.55, 0.92, 0.17, 0.24], hair: "back", glasses: true, brow: [52, 42, 36], skin: [214, 172, 144], skinD: [184, 140, 114], skinL: [230, 192, 166] };
const MAN_B: Head = {
  head: [1.3, 1.0, 0.15, 0.21], hair: "sides", glasses: true, brow: [150, 140, 130], skin: [218, 170, 136], skinD: [186, 136, 104], skinL: [234, 192, 160] };
const MAN_C: Head = {
  head: [1.98, 0.86, 0.175, 0.23], hair: "full", glasses: false, moustache: true, smile: true, brow: [220, 220, 214], skin: [226, 168, 128], skinD: [192, 130, 96], skinL: [240, 190, 152] };
const BODY_A: Polygon = [[0.02, 0.0], [1.06, 0.0], [1.02, 0.3], [0.86, 0.5], [0.66, 0.62], [0.44, 0.62], [0.24, 0.5], [0.08, 0.3]];
const BODY_B: Polygon = [[0.96, 0.18], [1.68, 0.18], [1.66, 0.42], [1.52, 0.66], [1.38, 0.74], [1.22, 0.74], [1.08, 0.66], [0.98, 0.42]];
const BODY_C: Polygon = [[1.42, 0.0], [2.56, 0.0], [2.5, 0.28], [2.32, 0.46], [2.1, 0.56], [1.86, 0.56], [1.64, 0.46], [1.48, 0.28]];
// the two in front: his body, the suit's shades, the shirt, the tie
const FRONT: readonly (readonly [Head, Polygon, readonly Rgb[], Rgb, Rgb | null])[] = [
  [MAN_A, BODY_A, [[30, 46, 96], [46, 72, 142], [64, 98, 170], [38, 58, 118]], [236, 236, 232], [28, 30, 40]],
  [MAN_C, BODY_C, [[34, 34, 42], [50, 50, 60], [70, 70, 80], [28, 28, 34]], [172, 202, 222], null],
];
function painting(u: number, v: number): Rgb | null {
  const n = Math.sin(u * 41 + v * 13) * Math.sin(u * 17 - v * 31) + Math.sin((u - v) * 57) * 0.5;
  for (const [h, body, suit, shirt, tie] of FRONT) {
    const f = face(u, v, h, n), cu = h.head[0];
    if (f) return f;
    if (inPoly(u, v, body)) {
      const du = u - cu, vw = (v - 0.34) * 0.36; // the shirt's V
      if (v > 0.34 && v < 0.64 && Math.abs(du) < vw + 0.012) {
        if (Math.abs(du) > vw - 0.012) return suit[0]; // the lapels' edge
        if (tie && Math.abs(du) < 0.03 && v < 0.6) return tie;
        const k = n > 0.4 ? 14 : 0;
        return [shirt[0] - k, shirt[1] - k, shirt[2] - k];
      }
      if (v < 0.03 && Math.sin(u * 37) + Math.sin(u * 11) > 1.2) return null; // its painted bottom
      return pick(n + Math.sin(u * 29 - v * 23) * 0.6, suit);
    }
    if (u > cu - 0.07 && u < cu + 0.07 && v > 0.56 && v < h.head[1] - h.head[3] * 0.7) return h.skinD; // the neck
  }
  const f = face(u, v, MAN_B, n);
  if (f) return f;
  if (u > 1.25 && u < 1.36 && v > 0.7 && v < 0.82) return MAN_B.skinD;
  if (inPoly(u, v, BODY_B)) {
    if (v > 0.44 && Math.abs(u - 1.3) < (v - 0.44) * 0.42 + 0.02) return n > 0.3 ? [244, 182, 64] : [226, 150, 44]; // the orange shirt
    if (v < 0.21 && Math.sin(u * 37) + Math.sin(u * 11) > 1.2) return null;
    return pick(n, [[78, 42, 30], [104, 58, 38], [128, 74, 46], [92, 50, 34]]);
  }
  return null;
}

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way to this; teacherSeat:
 * behind the teacher's table, looking at the class.
 */
export const SHOCKLEY: { readonly area: Rect; readonly teacherSeat: PlaceSpec } = {
  area: [X0 * M, Y0 * M, X1 * M, Y1 * M],
  teacherSeat: { kind: "desk", i: (TEACHER[0] + 0.2) * M, j: (TEACHER[1] + 0.51) * M, flip: false, back: true, teacher: true, sofa: false, bag: false },
};

/** The tables stand across the room in two columns, two at each, looking south at the front wall. */
export function shockley(m: ModelBuilder): void {
  // the floor: big dark tiles (60 cm), mottled a little, their seams darker
  m.flat(WF, NF, EF, SF, "#57514d");
  const fr = seeded(5);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < SF - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(SF, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#48433f");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#48433f");
  // the walls' linings
  m.lining(WF, WF + L, NF, SF, "#eeece6", "w");
  m.lining(EF - L, EF, NF, SF, "#eeece6", "e");
  m.lining(WF + L, DOOR[0], NF, NF + L, "#eeece6", "n");
  m.lining(DOOR[1], EF - L, NF, NF + L, "#eeece6", "n");
  m.lining(WF + L, EF - L, SF - L, SF, "#f2f1ec", "s");
  paintingWall(m);
  longWalls(m);
  frontWall(m);
  for (const tx of COLS)
    for (const ty of ROWS) {
      if (tx === TEACHER[0] && ty === ROWS[ROWS.length - 1]) continue; // (the teacher's table there)
      const y0 = ty - 0.12, y1 = ty + 0.38;
      table(m, tx - 0.7, tx + 0.7, y0, y1);
      for (const dx of [-0.35, 0.35]) {
        m.laptop(tx + dx, y0 + 0.14, 0.74, "s");
        m.chair(tx + dx, ty - 0.33, { size: 0.38 });
        m.place("desk", tx + dx, ty - 0.2, { flip: false, back: false });
      }
      m.end();
      m.block(tx - 0.7, tx + 0.7, y0, y1);
    }
  teachersTable(m);
}

/** North: the painting of the three, their names under it, the door's white frame. */
function paintingWall(m: ModelBuilder): void {
  const { at } = m.wall("n", NF + L);
  at(WF + L, DOOR[0], 0, 2.38, 0, 0.001, PLASTER);
  at(WF + L, DOOR[0] - 0.07, 0, 0.08, 0.001, 0.008, SKIRT);
  paint(Math.round(2.6 / 0.02), Math.round(1.3 / 0.02), 0.02, painting, (u0, u1, z0, z1, c) => at(MX + u0, MX + u1, MZ + z0, MZ + z1, 0.001, 0.0025, c));
  const r = seeded(17);
  for (const [u, v] of [[0.2, 0.8], [1.02, 0.9], [2.22, 0.68]]) {
    for (let k = 0, uu = u; k < 11; k++) {
      const h = 0.012 + r() * 0.02;
      at(MX + uu, MX + uu + 0.008, MZ + v + k * 0.006, MZ + v + k * 0.006 + h, 0.001, 0.0025, [60, 56, 54]);
      uu += 0.011 + (k === 4 ? 0.02 : 0);
    }
  }
  at(DOOR[0] - 0.07, DOOR[0], 0, 2.12, 0.001, 0.025, [246, 246, 244]); // the door's frame
  m.end({ wall: "n" });
  at(DOOR[1], DOOR[1] + 0.07, 0, 2.12, 0.001, 0.025, [246, 246, 244]);
  at(DOOR[1] + 0.07, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
  m.end({ wall: "n" });
}

/** West and east: plaster, the skirting, the sockets, the black grilles of the air high up by the front. */
function longWalls(m: ModelBuilder): void {
  const { at } = m.wall("w", WF + L);
  at(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
  at(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
  for (const y of [12.6, 16.2]) {
    at(y, y + 0.08, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    at(y + 0.025, y + 0.055, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
  }
  at(17.0, 17.3, 2.05, 2.3, 0.001, 0.02, [30, 30, 33]); // the grille
  for (let z = 2.08; z < 2.28; z += 0.04) at(17.02, 17.28, z, z + 0.012, 0.02, 0.022, [60, 60, 64]);
  m.end({ wall: "w" });
  const { at: at2 } = m.wall("e", EF - L);
  at2(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
  at2(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
  at2(16.55, 16.85, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // three sockets
  for (const y of [16.58, 16.68, 16.78]) at2(y, y + 0.04, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
  at2(12.1, 12.18, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
  at2(16.3, 16.6, 2.05, 2.3, 0.001, 0.02, [30, 30, 33]); // the grille
  for (let z = 2.08; z < 2.28; z += 0.04) at2(16.32, 16.58, z, z + 0.012, 0.02, 0.022, [60, 60, 64]);
  m.end({ wall: "e" });
}

/** South: white, the projector's picture falls on it; a small black holder, the sockets, the dome camera. */
function frontWall(m: ModelBuilder): void {
  const { at } = m.wall("s", SF - L);
  at(WF + L, EF - L, 0, 2.38, 0, 0.001, [242, 241, 236]);
  at(WF + L, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
  at(3.6, 3.7, 1.0, 1.16, 0.001, 0.05, [28, 28, 31]);
  for (const x of [1.4, 3.0]) {
    at(x, x + 0.08, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    at(x + 0.025, x + 0.055, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
  }
  at(0.25, 0.37, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]);
  at(0.28, 0.34, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
  m.end({ wall: "s" });
}

/** The teacher's table at the front of the east column: tissues, the glass cleaner, a plug, a power bank, a pen, the laptop; the bin in the corner. */
function teachersTable(m: ModelBuilder): void {
  const [tx, ty] = TEACHER, y0 = ty - 0.25, y1 = ty + 0.25, h = 0.74;
  table(m, tx - 0.7, tx + 0.7, y0, y1);
  m.box(tx + 0.36, tx + 0.6, y0 + 0.04, y0 + 0.18, h, h + 0.1, [232, 222, 200]); // the tissues
  m.box(tx + 0.4, tx + 0.56, y0 + 0.07, y0 + 0.15, h + 0.1, h + 0.112, [196, 176, 140]);
  m.box(tx + 0.44, tx + 0.52, y0 + 0.09, y0 + 0.13, h + 0.112, h + 0.17, [252, 252, 252]);
  m.box(tx + 0.12, tx + 0.22, y0 + 0.04, y0 + 0.1, h, h + 0.18, [70, 140, 220]); // the glass cleaner
  m.box(tx + 0.15, tx + 0.19, y0 + 0.05, y0 + 0.09, h + 0.18, h + 0.24, [246, 246, 246]);
  m.box(tx + 0.19, tx + 0.25, y0 + 0.055, y0 + 0.085, h + 0.21, h + 0.235, [246, 246, 246]);
  m.box(tx + 0.62, tx + 0.68, y0 + 0.06, y0 + 0.12, h, h + 0.05, [240, 100, 30]); // the plug
  m.box(tx - 0.3, tx - 0.18, y0 + 0.28, y0 + 0.36, h, h + 0.02, [90, 92, 98]); // the power bank
  m.box(tx + 0.46, tx + 0.58, y0 + 0.4, y0 + 0.41, h, h + 0.01, [30, 30, 34]); // the pen
  const lx = tx + 0.2;
  m.laptop(lx, y1 - 0.14, h, "n");
  m.end();
  m.block(tx - 0.7, tx + 0.7, y0, y1);
  m.chair(lx, ty + 0.55, { size: 0.38 }); // (its back reaches 0.225 m behind: clear of the wall)
  const bx = EF - 0.17, by = SF - 0.17;
  m.box(bx - 0.13, bx + 0.13, by - 0.13, by + 0.13, 0, 0.38, [24, 24, 27]);
  m.box(bx - 0.11, bx + 0.11, by - 0.11, by + 0.11, 0.38, 0.385, [56, 56, 60]);
  m.end();
  m.block(bx - 0.13, bx + 0.13, by - 0.13, by + 0.13);
}

/** A white top with a brown edge on two black square loops: a foot on the floor, two uprights, a bar under the top. */
function table(m: ModelBuilder, x0: number, x1: number, y0: number, y1: number, h = 0.74): void {
  m.box(x0, x1, y0, y1, h - 0.026, h - 0.005, EDGE);
  m.box(x0, x1, y0, y1, h - 0.005, h, TOP, { edge: "rgba(110,66,40,.8)" });
  for (const x of [x0 + 0.05, x1 - 0.075]) {
    m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME);
    m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.052, h - 0.026, FRAME);
    for (const y of [y0 + 0.03, y1 - 0.055]) m.box(x, x + 0.025, y, y + 0.025, 0.025, h - 0.052, FRAME);
  }
}
