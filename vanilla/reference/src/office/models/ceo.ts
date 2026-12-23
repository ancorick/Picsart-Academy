// @ts-nocheck
// The CEO's desk by the north wall of the first floor, for v2, as in its photos (docs/ceo-desk). Sizes in metres:
// - a white height-adjustable desk (1.4 x 0.7 m) on black T legs with feet, a grey modesty panel on its front (the
//   room's side; the chair is on the wall's side, the CEO looks into the room), a dark desk mat, a monitor on a black
//   arm turned to the chair (its silver back to the room), a small pot with a plant on the desk;
// - tall black plant stands of square tube in a row on each side of it (across the wall), different heights, dark
//   square pots on them: a ZZ plant, a spider plant and a syngonium on the west, trailing pothos on the east (plants.js);
// - a short white three-drawer pedestal against the wall behind the desk, the chair free beside it; on the floor by it a
//   little pot with a spider plant (west), a dracaena and a spider plant (east), against the wall.
// Every piece is one whole object.
import { boxMesh } from "./stairs";
import { plantOnStand } from "./plants";

const DESK = { x0: 19.37, x1: 20.77, y0: 0.81, y1: 1.51, h: 0.74 };
const WHITE = [240, 240, 236],
  STEEL = [28, 28, 31],
  PANEL = [176, 178, 180],
  MAT = [58, 40, 34],
  SILVER = [196, 199, 204];

export function makeCeoDesk(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) =>
    boxes.push({
      b: [
        T(Math.min(x0, x1)),
        T(Math.min(y0, y1)),
        T(Math.max(x0, x1)),
        T(Math.max(y0, y1)),
        T(Math.min(z0, z1)),
        T(Math.max(z0, z1)),
      ],
      rgb,
      ...extra,
    });
  const whole = () => {
    const p = boxMesh(boxes);
    boxes = [];
    return p;
  };
  const solids = [],
    blockers = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });

  // the desk: the top, the T legs (a column at each end on a foot across), the beam under the top, the panel in front,
  // the mat, the monitor on its arm
  {
    const { x0, x1, y0, y1, h } = DESK,
      ym = (y0 + y1) / 2,
      th = 0.025;
    B(x0, x1, y0, y1, h - th, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const lx of [x0 + 0.12, x1 - 0.18]) {
      B(lx, lx + 0.06, y0 + 0.04, y1 - 0.04, 0, 0.035, STEEL); // the foot
      B(lx + 0.005, lx + 0.055, ym - 0.03, ym + 0.03, 0.035, h - th - 0.04, STEEL); // the column
      B(lx, lx + 0.06, y0 + 0.06, y1 - 0.06, h - th - 0.04, h - th, STEEL); // the bracket under the top
    }
    B(x0 + 0.18, x1 - 0.18, ym - 0.02, ym + 0.02, h - th - 0.04, h - th, STEEL); // the beam
    B(x0 + 0.2, x1 - 0.2, y1 - 0.06, y1 - 0.045, 0.28, h - th - 0.04, PANEL); // the modesty panel (the room's side)
    B(x0 + 0.3, x1 - 0.35, y0 + 0.08, y0 + 0.42, h, h + 0.003, MAT); // the mat
    // the monitor: its foot clamp and pole at the back edge, the screen turned to the chair (north), silver behind
    const mx = (x0 + x1) / 2;
    B(mx + 0.32, mx + 0.36, y1 - 0.12, y1 - 0.08, h, h + 0.42, STEEL); // the pole
    B(mx - 0.05, mx + 0.32, y1 - 0.12, y1 - 0.09, h + 0.36, h + 0.39, STEEL); // the arm
    B(mx - 0.3, mx + 0.3, y1 - 0.2, y1 - 0.15, h + 0.2, h + 0.56, SILVER); // the screen's back
    B(mx - 0.29, mx + 0.29, y1 - 0.205, y1 - 0.2, h + 0.21, h + 0.55, [20, 22, 26]); // its glass, to the chair
    solids.push(whole());
    block(x0, x1, y0, y1);
  }

  // the plants on their stands: west of the desk a ZZ plant (the tallest), a spider plant and a syngonium; east of it
  // the trailing pothos; on the desk a little pot; by the window a pedestal, a dracaena and a spider plant on the floor
  // (in two rows across the wall, as the user put them: three side by side west of the desk, two east of it)
  const stands = [
    { x: 18.96, y: 0.88, h: 1.05, kind: "zz", seed: 3 },
    { x: 18.96, y: 1.18, h: 0.9, kind: "spider", seed: 5 },
    { x: 18.96, y: 1.48, h: 0.75, kind: "syngonium", seed: 7 },
    { x: 21.0, y: 1.07, h: 1.1, kind: "pothos", seed: 11 },
    { x: 21.0, y: 1.42, h: 0.85, kind: "pothos", seed: 13, size: 0.8 },
  ];
  for (const s of stands) {
    solids.push(...plantOnStand({ ...s, w: 0.3 }, M));
    block(s.x - 0.16, s.x + 0.16, s.y - 0.16, s.y + 0.16);
  }
  // (the pot on the desk: on the desk's top, its own small stand of none)
  solids.push(
    ...plantOnStand(
      {
        x: DESK.x0 + 0.2,
        y: DESK.y1 - 0.18,
        h: DESK.h,
        w: 0,
        p: 0.13,
        ph: 0.12,
        kind: "syngonium",
        seed: 17,
        size: 0.55,
      },
      M,
    ).slice(1),
  );
  {
    // the pot itself, as a whole of its own on the desk
    const x = DESK.x0 + 0.2,
      y = DESK.y1 - 0.18,
      q = 0.065,
      z = DESK.h;
    B(x - q, x + q, y - q, y + q, z + 0.003, z + 0.12, [36, 38, 42]);
    solids.push(whole());
  }
  // the pedestal: white, three drawers, their handles; against the wall (its face at y 0.11 m) behind the desk, short,
  // the chair free beside it (someone comes and sits there); a little pot with a spider plant on the floor between them
  {
    const x0 = 20.47,
      x1 = 20.8,
      y0 = 0.11,
      y1 = 0.5,
      h = 0.6;
    B(x0, x1, y0, y1, 0.02, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const z of [0.2, 0.4]) B(x0 + 0.01, x1 - 0.01, y1, y1 + 0.003, z - 0.004, z + 0.004, [200, 200, 196]);
    for (const z of [0.12, 0.31, 0.5])
      B((x0 + x1) / 2 - 0.08, (x0 + x1) / 2 + 0.08, y1 + 0.003, y1 + 0.02, z - 0.008, z + 0.008, [150, 152, 156]);
    for (const [cx, cy] of [
      [x0 + 0.04, y0 + 0.04],
      [x1 - 0.06, y0 + 0.04],
      [x0 + 0.04, y1 - 0.06],
      [x1 - 0.06, y1 - 0.06],
    ])
      B(cx, cx + 0.02, cy, cy + 0.02, 0, 0.02, [60, 60, 64]);
    solids.push(whole());
    block(x0, x1, y0, y1);
  }
  solids.push(...plantOnStand({ x: 20.37, y: 0.22, h: 0, p: 0.15, ph: 0.13, kind: "spider", seed: 29, size: 0.55 }, M));
  block(20.29, 20.45, 0.14, 0.3);
  // the dracaena and a spider plant in pots on the floor right of the pedestal, against the wall (they stood by the
  // technical specialist's desk; the user moved them here)
  solids.push(...plantOnStand({ x: 20.98, y: 0.27, h: 0, p: 0.3, ph: 0.3, kind: "dracaena", seed: 19 }, M));
  block(20.82, 21.14, 0.11, 0.43);
  solids.push(...plantOnStand({ x: 21.3, y: 0.23, h: 0, p: 0.2, ph: 0.16, kind: "spider", seed: 23, size: 0.9 }, M));
  block(21.19, 21.41, 0.12, 0.34);

  // the region it replaces (the plan's desk and the plants round it)
  // (the chair's place stays: the CEO sits at the desk)
  return { solids, blockers, area: [18.5, 0.2, 22.95, 2.75], keepSeat: [20.1, 0.5] };
}
