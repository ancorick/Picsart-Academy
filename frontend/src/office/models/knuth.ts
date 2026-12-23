// Donald Knuth, floor 2: the numbers of the old v2/knuth.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb } from "../types";
import { FROST } from "./glass";
import type { PaneSpec } from "./glass";
import type { ModelBuilder, RoomDef } from "./kit";
import { inEll, inPoly, paint, toSeg } from "./paint";
import type { Point, Polygon } from "./paint";
import { windowParts } from "./windows";

const WHITE: Rgb = [240, 240, 238], LEG: Rgb = [232, 232, 230], CASTER: Rgb = [40, 40, 44], KNOB: Rgb = [92, 94, 100], PANEL: Rgb = [234, 234, 232];
const SKIRT: Rgb = [92, 90, 88];
const X0 = 17.76, X1 = 24.9, Y1 = 6.13, FACE = 0.07, L = 0.015; // FACE: half a wall's thickness; L: a lining's
const WF = X0 + FACE, EF = X1 - FACE, NF = FACE, G0 = 6.1, G1 = 6.16; // G0, G1: the glass on the south line
const COL = [18.4, 19.0] as const, COL_D = 0.56; // the column standing out of the north wall
const BLINDS = [19.18, 22.86] as const;
const ex = (d: number): number => X1 - d; // from the east wall
const DOOR = [ex(1.23), ex(0.13)] as const;
const TCOLS = [18.7, 19.75, 20.81, 21.87], TROWS = [1.31, 3.11, 4.9];

// ---------------------------------------------------------------- the mural
const MURAL_Y = 3.62, MURAL_Z = 0.62, MURAL_S = 1.15; // (MURAL_S: the portrait is drawn 1.15 times its shapes' size)
const GLYPH: Readonly<Record<string, readonly string[]>> = {
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"], O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"], A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"], K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"], T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"], " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};
const SHIRT: readonly Rgb[] = [[214, 124, 40], [184, 78, 30], [132, 46, 28], [238, 178, 72], [98, 36, 30], [204, 100, 36], [226, 150, 52]];
const SKIN: Rgb = [226, 178, 146], SKIN_D: Rgb = [196, 144, 114], SKIN_L: Rgb = [238, 196, 166], HAIR: Rgb = [240, 240, 236], HAIR_D: Rgb = [204, 204, 200];
const NAVY: Rgb = [42, 52, 84], NAVY_L: Rgb = [62, 76, 116];
const TORSO: Polygon = [[0.0, 0.0], [0.86, 0.0], [0.9, 0.2], [0.84, 0.55], [0.74, 0.66], [0.56, 0.78], [0.38, 0.79], [0.16, 0.72], [0.04, 0.62], [-0.02, 0.4]];
const ELBOW: Point = [1.02, 0.32], SHOULDER: Point = [0.74, 0.6], WRIST: Point = [0.93, 0.84], HEAD: Point = [0.46, 1.13];
const FINGERS: readonly (readonly [Point, Point])[] = [[[0.88, 1.02], [0.86, 1.13]], [[0.92, 1.03], [0.925, 1.16]], [[0.955, 1.0], [0.975, 1.12]]];

/** The portrait as colours over its box: u from its left edge (as seen), v up from its bottom; null: the wall shows. */
function portrait(u: number, v: number): Rgb | null {
  const n = Math.sin(u * 37 + v * 11) * Math.sin(u * 13 - v * 29) + Math.sin((u + v) * 61) * 0.4; // a painted texture
  if (inEll(u, v, 0.915, 0.965, 0.07, 0.085)) return n > 0.3 ? SKIN_L : n < -0.6 ? SKIN_D : SKIN; // the hand
  for (const [a, b] of FINGERS) if (toSeg(u, v, a, b) < 0.016) return SKIN;
  if (u > 0.82 && u < 0.87 && v > 0.99 && v < 1.06) return [150, 156, 128];
  if (toSeg(u, v, ELBOW, WRIST) < 0.065) return n > 0.4 ? NAVY_L : NAVY;
  const [hu, hv] = HEAD;
  if (inEll(u, v, hu + 0.02, hv, 0.15, 0.2)) {
    const dv = Math.abs(v - (hv + 0.04));
    if (u > hu + 0.035 && u < hu + 0.15 && dv < 0.042 && (dv > 0.03 || Math.abs(u - (hu + 0.035)) < 0.012 || Math.abs(u - (hu + 0.15)) < 0.012)) return [60, 54, 50]; // the glasses' rim
    if (Math.abs(u - (hu + 0.1)) < 0.014 && dv < 0.01) return [70, 60, 56]; // the eye
    if (u > hu + 0.08 && u < hu + 0.14 && Math.abs(v - (hv - 0.1)) < 0.007) return [168, 104, 90]; // the mouth
    if (Math.abs(u - (hu - 0.06)) < 0.025 && Math.abs(v - hv) < 0.045) return SKIN_D; // the ear
    return u < hu - 0.04 ? SKIN_D : n > 0.5 ? SKIN_L : SKIN;
  }
  if (u > hu + 0.15 && u < hu + 0.2 && v > hv - 0.04 && v < hv + 0.03 && inEll(u, v, hu + 0.15, hv - 0.005, 0.04, 0.035)) return SKIN; // the nose
  if (inEll(u, v, hu - 0.02, hv + 0.03, 0.2, 0.25) && u < hu + 0.1) return n > 0.2 ? HAIR : HAIR_D;
  if (u > hu - 0.08 && u < hu + 0.08 && v > 0.78 && v < 0.95) return v < 0.86 && n > -0.2 ? NAVY : SKIN_D; // the neck
  if (u > 0.6 && u < 0.78 && v > 0.24 && v < 0.36) {
    const line = u > 0.62 && u < 0.76 && v > 0.27 && v < 0.33 && Math.round((v - 0.27) / 0.012) % 2 === 0;
    return line ? [70, 74, 80] : [214, 218, 220]; // the badge
  }
  if (toSeg(u, v, [0.4, 0.8], [0.63, 0.36]) < 0.009 || toSeg(u, v, [0.53, 0.8], [0.74, 0.36]) < 0.009) return [236, 236, 232]; // its cord
  if (toSeg(u, v, SHOULDER, ELBOW) < 0.11 || inPoly(u, v, TORSO)) {
    if (v < 0.05 && Math.sin(u * 90) > 0.2) return null; // its painted bottom edge
    const k = Math.floor((n + 1.4) * 2.5 + Math.sin(u * 23 - v * 17) * 1.5) % SHIRT.length;
    return SHIRT[(k + SHIRT.length) % SHIRT.length]!;
  }
  return null;
}

/** The pale rays across the wall from the south, meeting at the portrait. */
const BEAMS: readonly { pts: Polygon; c: Rgb }[] = [
  { pts: [[-2.5, 1.5], [-2.5, 1.18], [0.02, 0.62], [0.02, 0.8]], c: [248, 247, 244] },
  { pts: [[-2.5, 1.12], [-2.5, 1.0], [0.02, 0.56], [0.02, 0.6]], c: [210, 208, 202] },
  { pts: [[-2.5, 0.78], [-2.5, 0.42], [0.02, 0.36], [0.02, 0.5]], c: [247, 246, 242] },
  { pts: [[-2.5, 0.36], [-2.5, 0.26], [0.02, 0.3], [0.02, 0.33]], c: [212, 210, 204] },
  { pts: [[-1.7, 1.52], [-1.25, 1.52], [0.04, 0.98], [0.04, 0.9]], c: [244, 243, 239] },
];

/** The west wall: the rays, the portrait, the name in an arc round the head; the projector high up by it. */
function westWall(m: ModelBuilder): void {
  const { at } = m.wall("w", WF + L);
  at(NF, G0, 0, 2.38, 0, 0.001, [232, 230, 224]);
  at(NF, G0, 0, 0.08, 0.001, 0.008, SKIRT);
  // (seen from the room the wall runs to the left as y grows)
  const y = (u: number): number => MURAL_Y - u;
  const layer = (d0: number, d1: number) => (u0: number, u1: number, z0: number, z1: number, c: Rgb): void => {
    at(y(u1), y(u0), MURAL_Z + z0, MURAL_Z + z1, d0, d1, c);
  };
  const rays = layer(0.001, 0.0025), figure = layer(0.0025, 0.004), ox = 2.5, p = 0.04, S = MURAL_S;
  paint(Math.round(2.56 / p), Math.round(1.56 / p), p, (u, v) => BEAMS.find(b => inPoly(u - ox, v, b.pts))?.c ?? null, (u0, u1, z0, z1, c) => rays(u0 - ox, u1 - ox, z0, z1, c));
  paint(Math.round((1.16 * S) / 0.02), Math.round((1.38 * S) / 0.02), 0.02, (u, v) => portrait(u / S, v / S), figure);
  // the name: from below the head's left up over it, the letters' tops outwards; a cell is lit if its middle is in a letter
  const text = "DONALD KNUTH", q = 0.011 * S, R = 0.31 * S, from = (240 / 180) * Math.PI, hu = HEAD[0] * S, hv = HEAD[1] * S;
  const cells = Math.ceil((R + 8 * q) / q) + 1;
  for (let a = -cells; a <= cells; a++)
    for (let b = -cells; b <= cells; b++) {
      const du = a * q, dv = b * q, r = Math.hypot(du, dv);
      if (r < R || r >= R + 7 * q) continue;
      let th = Math.atan2(dv, du);
      if (th < 0) th += 2 * Math.PI;
      const s = (from - th) * (R + 3.5 * q), col = Math.floor(s / q);
      if (s < 0) continue;
      const k = Math.floor(col / 6), cx = col % 6, row = 6 - Math.floor((r - R) / q);
      if (k >= text.length || cx > 4) continue;
      if (GLYPH[text[k]!]![row]![cx] === "1") figure(hu + du - q / 2, hu + du + q / 2, hv + dv - q / 2, hv + dv + q / 2, [74, 72, 70]);
    }
  const py = 2.0;
  at(py - 0.03, py + 0.03, 2.27, 2.38, 0.56, 0.6, [60, 60, 64]); // the projector's rod
  at(py - 0.17, py + 0.17, 2.14, 2.27, 0.44, 0.74, [238, 238, 236]); // its body
  at(py + 0.04, py + 0.12, 2.17, 2.24, 0.74, 0.76, [60, 66, 76]); // its lens
  m.end({ wall: "w" });
}

// ---------------------------------------------------------------- the other walls
function floorAndLinings(m: ModelBuilder): void {
  m.flat(WF, NF, EF, G0, "#5f5b57");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#524e4b");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#524e4b");
  m.flat(WF, NF, COL[0], COL_D, "#57534f"); // the recess, in its shade
  m.lining(WF + L, COL[0], NF, NF + L, "#d8d6d0", "n"); // the recess's back
  m.lining(COL[0], COL[1], NF, COL_D, "#eeece6", "n"); // the column
  m.lining(COL[1], EF - L, NF, NF + L, "#ecebe6", "n");
  m.lining(WF, WF + L, NF, G0, "#ebe9e3", "w");
  m.lining(EF - L, EF, NF, G0, "#f5f5f3", "e"); // the whiteboard wall
  m.block(WF, COL[1], NF, COL_D);
}

function northWall(m: ModelBuilder): void {
  const { at } = m.wall("n", NF + L), column = m.wall("n", COL_D).at;
  at(WF + L, COL[0], 0, 2.38, 0, 0.001, [216, 214, 208]);
  at(WF + L, COL[0], 0, 0.08, 0.001, 0.008, SKIRT);
  m.end({ wall: "n" });
  column(COL[0], COL[1], 0, 2.38, 0, 0.001, [238, 236, 230]);
  column(COL[0], COL[1], 0, 0.08, 0.001, 0.008, SKIRT);
  m.end({ wall: "n" });
  at(COL[1], EF - L, 0, 2.38, 0, 0.001, [236, 235, 230]);
  at(COL[1], EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
  windowParts(at, BLINDS[0], BLINDS[1], 0.001);
  at(ex(1.23), ex(1.01), 1.45, 1.75, 0.001, 0.003, [250, 250, 248]);
  at(ex(0.97), ex(0.75), 1.48, 1.78, 0.001, 0.003, [250, 250, 248]); // notices
  for (let z = 1.52; z < 1.72; z += 0.03) {
    at(ex(1.2), ex(1.05), z, z + 0.008, 0.003, 0.004, [110, 110, 114]);
    at(ex(0.94), ex(0.79), z + 0.03, z + 0.038, 0.003, 0.004, [110, 110, 114]);
  }
  at(ex(0.61), ex(0.51), 1.12, 1.38, 0.001, 0.025, [244, 244, 242]); // the intercom
  at(ex(0.58), ex(0.54), 1.2, 1.32, 0.025, 0.028, [120, 124, 130]);
  at(ex(0.43), ex(0.35), 1.35, 1.48, 0.001, 0.02, [246, 246, 244]); // the remote's holder
  at(ex(0.73), ex(0.63), 1.02, 1.24, 0.001, 0.09, [246, 246, 246]); // the sanitiser
  at(ex(0.7), ex(0.66), 0.98, 1.02, 0.03, 0.06, [200, 200, 204]);
  at(ex(0.83), ex(0.49), 0.86, 0.88, 0.001, 0.13, [28, 28, 31]); // the shelf and its bottles
  at(ex(0.78), ex(0.72), 0.88, 1.0, 0.03, 0.09, [80, 150, 110]);
  at(ex(0.65), ex(0.53), 0.88, 0.94, 0.02, 0.1, [190, 190, 194]);
  at(ex(0.25), ex(0.13), 2.24, 2.34, 0.001, 0.1, [244, 244, 242]); // the dome camera
  at(ex(0.22), ex(0.16), 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
  m.end({ wall: "n" });
}

/** The whiteboard wall: marker hatching at both ends, a scribbled word, sockets. */
function eastWall(m: ModelBuilder): void {
  const { at } = m.wall("e", EF - L);
  at(NF, G0, 0, 2.38, 0, 0.001, [247, 247, 245]);
  at(NF, G0, 0, 0.08, 0.001, 0.008, SKIRT);
  at(NF, G0, 2.2, 2.38, 0.001, 0.002, [238, 238, 234]);
  // rows of slanted strokes, each a stair of small squares
  const hatch = (y0: number, y1: number, z0: number, z1: number, ink: Rgb): void => {
    for (let s = y0; s < y1; s += 0.075)
      for (let k = 0; k < 14; k++) {
        const yy = s + k * 0.018, zz = z0 + k * 0.045;
        if (yy > y1 || zz > z1) break;
        at(yy, yy + 0.014, zz, zz + 0.04, 0.001, 0.002, ink);
      }
  };
  hatch(0.35, 1.05, 0.95, 1.75, [150, 152, 160]);
  hatch(5.15, 5.95, 0.9, 1.9, [140, 144, 152]);
  const r = seeded(9);
  for (let u = 5.32, k = 0; k < 16; k++) {
    const w = 0.012, h = 0.03 + r() * 0.07;
    at(u, u + w, 1.36 + r() * 0.02, 1.36 + h, 0.002, 0.003, [90, 92, 100]);
    u += 0.014 + (k % 4 === 3 ? 0.03 : 0.004);
  }
  for (const y of [2.3, 4.3]) {
    at(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    at(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [160, 160, 164]);
    at(y + 0.1, y + 0.13, 0.32, 0.36, 0.015, 0.016, [160, 160, 164]);
  }
  m.end({ wall: "e" });
}

function glassWall(m: ModelBuilder): void {
  const x0 = DOOR[0] - 0.12, len = 71 * 0.016; // the name ends .12 short of the door
  m.pane({
    ax: 1, c: (G0 + G1) / 2, lo: WF + L, hi: EF - L, t: G1 - G0, n: [0, 1],
    bands: [{ z0: 0.3, z1: 1.25, c: FROST }, { z0: 1.38, z1: 1.52, c: FROST }],
    bottom: 0.05, topRail: 0.06,
    posts: [...[19.25, 20.75, 22.25].map(x => [x - 0.02, x + 0.02] as const), [DOOR[0] - 0.05, DOOR[0]], [DOOR[1], DOOR[1] + 0.04]],
    handles: [{ u: DOOR[0] + 0.0925, z0: 0.75, z1: 1.7 }],
    texts: [{ text: "DONALD KNUTH", u0: x0 - len, u1: x0, top: 1.6, q: 0.016, c: [246, 248, 248] }],
  });
}

// ---------------------------------------------------------------- the tables
/** A training table: a white top on two white legs with castors, a panel along its east side or its west one. */
function table(m: ModelBuilder, tx: number, ty: number, w: number, d: number, panel: "e" | "w"): void {
  const h = 0.73, x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2;
  m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
  for (const y of [y0 + 0.06, y1 - 0.1]) {
    m.box(x0 + 0.02, x1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG); // the foot
    for (const x of [x0 + 0.03, x1 - 0.07]) m.box(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
    m.box(tx - 0.02, tx + 0.02, y + 0.005, y + 0.035, 0.085, h - 0.06, LEG); // the column
    m.box(x0 + 0.04, x1 - 0.04, y - 0.005, y + 0.045, h - 0.06, h - 0.03, LEG); // the arm
    const out = y < ty ? y - 0.017 : y + 0.045;
    m.box(tx - 0.04, tx + 0.04, out, out + 0.012, h - 0.13, h - 0.05, KNOB);
  }
  const px = panel === "e" ? x1 - 0.04 : x0 + 0.025;
  m.box(px, px + 0.015, y0 + 0.13, y1 - 0.13, 0.26, h - 0.06, PANEL);
}

function tables(m: ModelBuilder): void {
  const h = 0.73, rnd = seeded(2026);
  for (const tx of TCOLS)
    for (const ty of TROWS) {
      table(m, tx, ty, 0.4, 1.4, "e");
      m.laptop(tx - 0.05, ty - 0.35, h, "e").laptop(tx - 0.05, ty + 0.35, h, "e");
      m.end();
      m.block(tx - 0.2, tx + 0.2, ty - 0.7, ty + 0.7);
      for (const dy of [-0.35, 0.35]) m.chair(tx - 0.41, ty + dy, { size: 0.38, style: "nest", black: rnd() < 0.25 });
    }
  // the teacher's table by the north wall, its panel towards the class, the office chair behind it, the bin
  const tx = ex(1.17), ty = 0.97;
  table(m, tx, ty, 0.5, 1.0, "w");
  m.box(tx - 0.2, tx - 0.06, ty - 0.45, ty - 0.2, h, h + 0.1, [110, 170, 120]); // the tissues
  m.box(tx - 0.16, tx - 0.1, ty - 0.37, ty - 0.28, h + 0.1, h + 0.13, [250, 250, 250]);
  m.laptop(tx + 0.05, ty + 0.1, h, "w");
  m.box(tx - 0.05, tx + 0.09, ty + 0.36, ty + 0.375, h, h + 0.015, [40, 70, 170]); // the marker
  m.end();
  m.block(tx - 0.25, tx + 0.25, ty - 0.5, ty + 0.5);
  m.chair(ex(0.49), ty, { size: 0.38 });
  const bx = ex(0.31), by = 1.62;
  m.box(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12, 0, 0.36, [24, 24, 27]);
  m.box(bx - 0.1, bx + 0.1, by - 0.1, by + 0.1, 0.36, 0.365, [56, 56, 60]);
  m.end();
  m.block(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12);
}

export function knuth(m: ModelBuilder): void {
  floorAndLinings(m);
  westWall(m);
  northWall(m);
  eastWall(m);
  glassWall(m);
  tables(m);
}

/**
 * Tiles. area: the plan's furniture in it goes. glassLine: the plan's own glass on it is not drawn, the model draws it (it
 * still keeps people out, its door lets them through).
 */
export const knuthRoom: RoomDef<{ area: Rect; glassLine: Pick<PaneSpec, "ax" | "c" | "lo" | "hi"> }> = {
  id: "knuth",
  floor: 2,
  build: knuth,
  extra: { area: [X0 * M, 0, X1 * M, Y1 * M], glassLine: { ax: 1, c: Y1 * M, lo: X0 * M, hi: (X1 + 0.1) * M } },
};
