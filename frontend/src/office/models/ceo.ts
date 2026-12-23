// The CEO's desk by the north wall of the first floor, the plants on stands and in pots round it, the pedestal behind
// it. The chair and its place are the plan's. The numbers of the old v2/ceo.js, metres.
import { M } from "../../config/types";
import type { Rect, Rgb } from "../types";
import type { ModelBuilder } from "./kit";
import type { PlantSpec } from "./plants";

const DESK = { x0: 19.37, x1: 20.77, y0: 0.81, y1: 1.51, h: 0.74 } as const;
const WHITE: Rgb = [240, 240, 236], STEEL: Rgb = [28, 28, 31], PANEL: Rgb = [176, 178, 180], MAT: Rgb = [58, 40, 34], SILVER: Rgb = [196, 199, 204];
// in two rows across the wall: three west of the desk, two east of it
const STANDS: readonly PlantSpec[] = [
  { x: 18.96, y: 0.88, h: 1.05, kind: "zz", seed: 3 },
  { x: 18.96, y: 1.18, h: 0.9, kind: "spider", seed: 5 },
  { x: 18.96, y: 1.48, h: 0.75, kind: "syngonium", seed: 7 },
  { x: 21.0, y: 1.07, h: 1.1, kind: "pothos", seed: 11 },
  { x: 21.0, y: 1.42, h: 0.85, kind: "pothos", seed: 13, size: 0.8 },
];

/** What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's CEO's desk and plants in it give way. */
export const CEO: { readonly area: Rect } = { area: [18.5 * M, 0.2 * M, 22.95 * M, 2.75 * M] };

export function ceo(m: ModelBuilder): void {
  desk(m);
  for (const s of STANDS) {
    m.plant({ ...s, w: 0.3 });
    m.block(s.x - 0.16, s.x + 0.16, s.y - 0.16, s.y + 0.16);
  }
  {
    // the little pot on the desk
    const x = DESK.x0 + 0.2, y = DESK.y1 - 0.18, q = 0.065, z = DESK.h;
    m.box(x - q, x + q, y - q, y + q, z + 0.003, z + 0.12, [36, 38, 42]);
    m.foliage({ x, y, z: z + 0.12, r: q, kind: "syngonium", seed: 17, size: 0.55 });
    m.end();
  }
  pedestal(m);
  // on the floor by the pedestal, against the wall
  m.plant({ x: 20.37, y: 0.22, h: 0, p: 0.15, ph: 0.13, kind: "spider", seed: 29, size: 0.55 });
  m.block(20.29, 20.45, 0.14, 0.3);
  m.plant({ x: 20.98, y: 0.27, h: 0, p: 0.3, ph: 0.3, kind: "dracaena", seed: 19 });
  m.block(20.82, 21.14, 0.11, 0.43);
  m.plant({ x: 21.3, y: 0.23, h: 0, p: 0.2, ph: 0.16, kind: "spider", seed: 23, size: 0.9 });
  m.block(21.19, 21.41, 0.12, 0.34);
}

/** A white top on black T legs, the monitor on its arm turned to the chair (north), its silver back to the room. */
function desk(m: ModelBuilder): void {
  const { x0, x1, y0, y1, h } = DESK, ym = (y0 + y1) / 2, th = 0.025;
  m.box(x0, x1, y0, y1, h - th, h, WHITE, { edge: "rgba(170,170,166,.9)" });
  for (const lx of [x0 + 0.12, x1 - 0.18]) {
    m.box(lx, lx + 0.06, y0 + 0.04, y1 - 0.04, 0, 0.035, STEEL); // the foot
    m.box(lx + 0.005, lx + 0.055, ym - 0.03, ym + 0.03, 0.035, h - th - 0.04, STEEL); // the column
    m.box(lx, lx + 0.06, y0 + 0.06, y1 - 0.06, h - th - 0.04, h - th, STEEL); // the bracket under the top
  }
  m.box(x0 + 0.18, x1 - 0.18, ym - 0.02, ym + 0.02, h - th - 0.04, h - th, STEEL); // the beam
  m.box(x0 + 0.2, x1 - 0.2, y1 - 0.06, y1 - 0.045, 0.28, h - th - 0.04, PANEL); // the modesty panel (the room's side)
  m.box(x0 + 0.3, x1 - 0.35, y0 + 0.08, y0 + 0.42, h, h + 0.003, MAT); // the mat
  const mx = (x0 + x1) / 2;
  m.box(mx + 0.32, mx + 0.36, y1 - 0.12, y1 - 0.08, h, h + 0.42, STEEL); // the pole
  m.box(mx - 0.05, mx + 0.32, y1 - 0.12, y1 - 0.09, h + 0.36, h + 0.39, STEEL); // the arm
  m.box(mx - 0.3, mx + 0.3, y1 - 0.2, y1 - 0.15, h + 0.2, h + 0.56, SILVER); // the screen's back
  m.box(mx - 0.29, mx + 0.29, y1 - 0.205, y1 - 0.2, h + 0.21, h + 0.55, [20, 22, 26]); // its glass, to the chair
  m.end();
  m.block(x0, x1, y0, y1);
}

/** White, three drawers with their handles, on four small feet against the wall. */
function pedestal(m: ModelBuilder): void {
  const x0 = 20.47, x1 = 20.8, y0 = 0.11, y1 = 0.5, h = 0.6;
  m.box(x0, x1, y0, y1, 0.02, h, WHITE, { edge: "rgba(170,170,166,.9)" });
  for (const z of [0.2, 0.4]) m.box(x0 + 0.01, x1 - 0.01, y1, y1 + 0.003, z - 0.004, z + 0.004, [200, 200, 196]);
  for (const z of [0.12, 0.31, 0.5]) m.box((x0 + x1) / 2 - 0.08, (x0 + x1) / 2 + 0.08, y1 + 0.003, y1 + 0.02, z - 0.008, z + 0.008, [150, 152, 156]);
  for (const [cx, cy] of [[x0 + 0.04, y0 + 0.04], [x1 - 0.06, y0 + 0.04], [x0 + 0.04, y1 - 0.06], [x1 - 0.06, y1 - 0.06]] as const)
    m.box(cx, cx + 0.02, cy, cy + 0.02, 0, 0.02, [60, 60, 64]);
  m.end();
  m.block(x0, x1, y0, y1);
}
