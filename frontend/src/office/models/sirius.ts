// Sirius (m3), floor 2: the numbers of the old v2/sirius.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb, Vec2 } from "../types";
import type { ModelBuilder } from "./kit";

const X0 = 12.7, X1 = 16.85, Y0 = 7.7, Y1 = 11.1, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - 0.05, NF = Y0 + 0.05, G0 = 11.06, G1 = 11.12;
const GLASS: Vec2 = [WF, X1 - 0.069]; // the south glass (up to the wall by the stairs)
const TABLE = [13.65, 16.05, 8.95, 9.85] as const, CHAIR_X = [14.15, 14.85, 15.55], CHAIR_Y = [8.61, 10.19];
const DOOR_HANDLE = 13.05, FRAME: Rgb = [26, 26, 29], SKIRT: Rgb = [108, 102, 96], BOARD: Rgb = [244, 244, 241];

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way to this; glassLine
 * (x from, x to, y): the stretch of the south wall that is not built, the pane stands there; wallFace: x of the west
 * wall's face on Darth Vader's side, the column over there ends at it.
 */
export const SIRIUS: { readonly area: Rect; readonly glassLine: readonly [number, number, number]; readonly wallFace: number } = {
  area: [X0 * M, Y0 * M, X1 * M, Y1 * M],
  glassLine: [GLASS[0] * M, GLASS[1] * M, Y1 * M],
  wallFace: (X0 - 0.069) * M,
};

export function sirius(m: ModelBuilder): void {
  // the floor: big dark tiles, mottled a little
  m.flat(WF, NF, EF, G0, "#55504c");
  const fr = seeded(404);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < G0 - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(G0, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5b5550" : "#4f4a46");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#46413e");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#46413e");
  // the lining: the board wall on the west (the glass on the south line is a pane, below)
  m.lining(WF, WF + L, NF, G0, "#f3f3f0", "w");
  // the board wall: the white skin, the skirting, the wiped smudges, the vent, the notice, the marker shelf
  {
    const { at } = m.wall("w", WF + L);
    at(NF, G0, 0, 2.38, 0, 0.001, BOARD);
    at(NF, G0, 0, 0.07, 0.001, 0.008, SKIRT);
    const r = seeded(77), marks: [y0: number, y1: number, z0: number, z1: number][] = [];
    for (let k = 0; k < 26; k++) {
      const y0 = NF + 0.2 + r() * (G0 - NF - 0.6), z0 = 0.7 + r() * 1.25, w = 0.08 + r() * 0.35, h = 0.03 + r() * 0.09;
      const p: [number, number, number, number] = [y0, y0 + w, z0, z0 + h];
      // (one over another would lie in one plane)
      if (marks.some(q => q[0] < p[1] && p[0] < q[1] && q[2] < p[3] && p[2] < q[3])) continue;
      marks.push(p);
      at(p[0], p[1], p[2], p[3], 0.001, 0.0015, r() < 0.6 ? [237, 237, 234] : [230, 230, 226]);
    }
    at(10.5, 10.74, 1.96, 2.16, 0.001, 0.012, [24, 24, 27]);
    for (let z = 1.985; z < 2.14; z += 0.03) at(10.52, 10.72, z, z + 0.008, 0.012, 0.014, [52, 52, 56]);
    at(10.74, 10.92, 1.42, 1.66, 0.001, 0.003, [250, 250, 248]);
    for (let z = 1.46; z < 1.62; z += 0.025) at(10.76, 10.9, z, z + 0.007, 0.003, 0.004, [110, 110, 116]);
    at(10.72, 10.94, 1.18, 1.21, 0.001, 0.08, [26, 26, 29]); // the shelf
    for (const [y, c] of [[10.75, [30, 60, 160]], [10.79, [30, 30, 34]], [10.83, [190, 40, 40]], [10.87, [40, 130, 70]]] as const)
      at(y, y + 0.022, 1.21, 1.33, 0.02, 0.042, c);
    at(9.38, 9.5, 0.32, 0.4, 0.001, 0.012, [246, 246, 244]); // the socket
    m.end({ wall: "w" });
  }
  // the south glass the black rail at the floor, frosted to 1.5 m
  {
    const [a, b] = GLASS, joints: [number, number, Rgb][] = [];
    for (let x = a + 1.35; x < b - 0.2; x += 1.35) joints.push([x - 0.005, x + 0.005, [120, 132, 130]]);
    m.pane({ ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1], tint: "#cdd9d6", bands: [{ z0: 0.05, z1: 1.5, c: [192, 208, 204] }, { z0: 1.5, z1: 1.62, c: [148, 160, 158], a: 0.7 }], bottom: 0.05, posts: joints });
  }
  m.mark({ ax: 1, c: Y0, u: DOOR_HANDLE, handles: [{ u: DOOR_HANDLE, z0: 0.7, z1: 1.2 }], texts: [{ text: "SIRIUS", u0: 13.25, u1: 14.05, top: 1.2, q: 0.022, c: [236, 240, 240] }] });
  // the table: a white top on two black frames of square tube (the uprights, a bar on the floor and one under the top), a
  // beam between them; three black chairs on each side
  {
    const [x0, x1, y0, y1] = TABLE, h = 0.74, t = 0.04;
    m.box(x0, x1, y0, y1, h - 0.03, h, [245, 244, 240], { edge: "rgba(172,170,164,.9)" });
    for (const fx of [x0 + 0.25, x1 - 0.25 - t]) {
      m.box(fx, fx + t, y0 + 0.06, y1 - 0.06, 0, t, FRAME); // on the floor
      m.box(fx, fx + t, y0 + 0.06, y1 - 0.06, h - 0.03 - t, h - 0.03, FRAME); // under the top
      for (const fy of [y0 + 0.06, y1 - 0.06 - t]) m.box(fx, fx + t, fy, fy + t, t, h - 0.03 - t, FRAME); // the uprights
    }
    const ym = (y0 + y1) / 2;
    m.box(x0 + 0.25 + t, x1 - 0.25 - t, ym - 0.02, ym + 0.02, h - 0.03 - t, h - 0.03, FRAME);
    m.end();
    m.block(x0, x1, y0, y1);
    for (const x of CHAIR_X)
      for (const [cy, north] of [[CHAIR_Y[0], true], [CHAIR_Y[1], false]] as const) {
        m.chair(x, cy, { size: 0.42, style: "cantilever", black: true });
        m.place("desk", x, cy + (north ? 0.15 : -0.04), { flip: false, back: !north });
      }
  }
}
