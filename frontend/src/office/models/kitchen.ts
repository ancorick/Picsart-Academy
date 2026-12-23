// The Kitchen, floor 1: the numbers of the old v2/kitchen.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb } from "../types";
import type { ModelBuilder, RoomDef } from "./kit";

const CREAM: Rgb = [236, 229, 214], SKIRT: Rgb = [176, 172, 166], BLACK: Rgb = [24, 24, 27], GRAPHITE: Rgb = [80, 82, 86];
const WALNUT: Rgb = [124, 72, 40], WALNUT_L: Rgb = [146, 88, 50], GREEN: Rgb = [36, 72, 54], PAD: Rgb = [222, 214, 200];
const PLINTH: Rgb = [238, 234, 224], TABLE_TOP: Rgb = [236, 228, 192], OFF_WHITE: Rgb = [244, 244, 242], SOOT: Rgb = [30, 30, 33];
const MUGS: readonly Rgb[] = [[240, 196, 40], [40, 60, 110], [240, 240, 236], [180, 40, 40], [60, 60, 64], [210, 200, 180]];
const X0 = 24.99, X1 = 30.7, Y0 = 0, Y1 = 6.59, FACE = 0.07, L = 0.015; // FACE: half a wall's thickness; L: a lining's
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const DOOR = [5.64, 6.59] as const;
const COUNTER = [EF - L - 0.6, EF - L, 1.0, SF - L] as const, FRIDGE = [EF - L - 0.75, EF - L, NF + L, 0.98] as const;
const TABLE = [28.55, 29.15, SF - L - 2.7, SF - L] as const, BAR = [26.4, 29.65, NF + L, 0.5] as const;
const PANELS = [1.45, 3.0, 4.55] as const, BOOTH_X = [WF + L, 26.1] as const;
const POSTS = [[26.65, 3.02], [27.95, 4.75], [27.85, 1.3]] as const;

function walls(m: ModelBuilder): void {
  m.flat(WF, NF, EF, SF, "#d4cec6");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#beb8b0");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#beb8b0");
  m.flat(WF, PANELS[0], BOOTH_X[1] + 0.06, PANELS[2] + 0.1, "#4a4a4d"); // the mat under the booths
  m.lining(WF, WF + L, NF, DOOR[0], "#ece5d6", "w");
  m.lining(EF - L, EF, NF, SF, "#ece5d6", "e");
  m.lining(WF + L, EF - L, NF, NF + L, "#ece5d6", "n");
  m.lining(WF + L, EF - L, SF - L, SF, "#ece5d6", "s");
  // the west wall: the dark grey panel behind the booths, the black duct along the top
  {
    const { at } = m.wall("w", WF + L);
    at(NF, DOOR[0], 0, 2.38, 0, 0.001, CREAM);
    at(NF, DOOR[0], 0, 0.07, 0.001, 0.007, SKIRT);
    at(PANELS[0], PANELS[2] + 0.1, 0.07, 2.22, 0.001, 0.004, [70, 70, 73]); // the dark panel
    at(NF + 0.1, DOOR[0] - 0.05, 2.18, 2.36, 0.02, 0.2, SOOT); // the duct
    m.end({ wall: "w" });
  }
  // the north wall: the windows (black frames, dark glass with the room in it, the blinds rolled up at the top)
  {
    const { at } = m.wall("n", NF + L), w0 = 25.85, w1 = 29.75, z0 = 0.35, z1 = 2.3, n = 3, pw = (w1 - w0) / n;
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, CREAM);
    at(WF + L, EF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    at(w0, w1, z0, z1, 0.001, 0.004, [52, 54, 58]); // the frame
    for (let k = 0; k < n; k++) {
      const a = w0 + k * pw + 0.05, b = w0 + (k + 1) * pw - 0.05;
      at(a, b, z0 + 0.05, 1.22, 0.004, 0.006, [40, 44, 50]); // the lower pane
      at(a, b, 1.3, z1 - 0.16, 0.004, 0.006, [46, 50, 58]); // the upper pane
      at(a + 0.1, a + 0.5, 1.5, 1.9, 0.006, 0.007, [70, 74, 82]); // the room in it
      at(a + 0.6, b - 0.2, 0.6, 0.9, 0.006, 0.007, [62, 64, 70]);
      at(a - 0.02, b + 0.02, z1 - 0.16, z1 - 0.04, 0.004, 0.07, [120, 122, 126]); // the blind's roller
      at(b - 0.04, b - 0.03, 1.4, z1 - 0.16, 0.07, 0.075, [200, 200, 200]); // its cord
    }
    m.end({ wall: "n" });
  }
  // the east wall: over the counter the paper towels, the sockets, the open shelves on rods (mugs, cups, jars), the duct
  {
    const { at } = m.wall("e", EF - L), s0 = 2.0, s1 = 5.0, r = seeded(8);
    at(NF, SF - L, 0, 2.38, 0, 0.001, CREAM);
    at(NF, SF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    at(1.5, 1.82, 1.42, 1.72, 0.001, 0.12, [70, 72, 78]); // the paper towels
    for (const y of [1.65, 3.55, 4.55]) at(y, y + 0.16, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]); // the sockets
    for (const y of [s0, (s0 + s1) / 2, s1])
      for (const [z0, z1] of [[1.42, 1.43], [1.48, 1.76], [1.81, 2.38]] as const) at(y - 0.012, y + 0.012, z0, z1, 0.24, 0.26, BLACK); // the rods
    for (const z of [1.45, 1.78]) {
      at(s0 - 0.05, s1 + 0.05, z, z + 0.03, 0.02, 0.27, WALNUT); // a shelf
      at(s0 - 0.05, s1 + 0.05, z - 0.02, z, 0.02, 0.27, BLACK);
      for (let y = s0 + 0.06; y < s1 - 0.08; ) {
        const k = r();
        if (k < 0.25) {
          at(y, y + 0.07, z + 0.03, z + 0.21, 0.08, 0.16, OFF_WHITE); // a stack of paper cups
          y += 0.09;
        } else if (k < 0.75) {
          at(y, y + 0.08, z + 0.03, z + 0.12, 0.08, 0.17, MUGS[Math.floor(r() * 6)]!);
          y += 0.11;
        } else {
          at(y, y + 0.1, z + 0.03, z + 0.17, 0.07, 0.17, [200, 210, 214]); // a jar
          y += 0.13;
        }
      }
    }
    at(NF + 0.1, SF - 0.1, 2.15, 2.36, 0.02, 0.24, SOOT); // the duct
    for (const y of [1.6, 3.6]) at(y, y + 0.36, 2.18, 2.32, 0.24, 0.245, [120, 122, 126]); // its grilles
    m.end({ wall: "e" });
  }
  // the south wall: cream, a socket and a switch by the table's end
  {
    const { at } = m.wall("s", SF - L);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, CREAM);
    at(WF + L, EF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    at(28.7, 28.86, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]);
    at(28.9, 28.98, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]);
    m.end({ wall: "s" });
  }
}

function counter(m: ModelBuilder): void {
  // the fridge: black, two doors over two drawers, the right door's glass, the water at the front
  {
    const [x0, x1, y0, y1] = FRIDGE, h = 1.8, ym = (y0 + y1) / 2, DOORS: Rgb = [42, 42, 46];
    m.box(x0 + 0.02, x1, y0, y1, 0, h, [36, 36, 40]);
    m.box(x0, x0 + 0.02, y0 + 0.01, ym - 0.004, 0.75, h - 0.02, DOORS);
    m.box(x0, x0 + 0.02, ym + 0.004, y1 - 0.01, 0.75, h - 0.02, DOORS);
    m.box(x0 - 0.004, x0, ym + 0.06, y1 - 0.06, 0.95, 1.65, [22, 24, 30]); // the glass
    m.box(x0 - 0.004, x0, y0 + 0.08, ym - 0.08, 1.0, 1.25, [60, 62, 68]); // the water
    m.box(x0 - 0.006, x0 - 0.004, y0 + 0.08, ym - 0.1, 1.32, 1.6, [244, 244, 240]); // the notice
    m.box(x0, x0 + 0.02, y0 + 0.01, ym - 0.004, 0.04, 0.73, DOORS); // the drawers
    m.box(x0, x0 + 0.02, ym + 0.004, y1 - 0.01, 0.04, 0.73, DOORS);
    m.end();
    m.block(x0, x1, y0, y1);
  }
  // the counter: dark grey cabinets (their handle grooves), the black top, the things on it
  const [x0, x1, y0, y1] = COUNTER, h = 0.9;
  m.box(x0 + 0.04, x1, y0, y1, 0, 0.08, [40, 40, 44]); // the plinth
  m.box(x0, x1, y0, y1, 0.08, h - 0.04, GRAPHITE); // the cabinets
  for (let y = y0 + 0.6; y < y1 - 0.1; y += 0.6) m.box(x0 - 0.004, x0, y - 0.005, y + 0.005, 0.1, h - 0.06, [56, 58, 62]); // their seams
  m.box(x0 - 0.004, x0, y0 + 0.05, y0 + 0.55, 0.55, 0.57, [40, 40, 44]); // a drawer's groove
  m.box(x0 - 0.02, x1, y0, y1, h - 0.04, h, BLACK); // the top
  m.box(x1 - 0.5, x1 - 0.05, 1.1, 1.6, h, h + 0.3, [200, 202, 206]); // the microwave
  m.box(x1 - 0.51, x1 - 0.5, 1.13, 1.48, h + 0.04, h + 0.26, [30, 32, 36]);
  m.box(x0 + 0.08, x1 - 0.12, 2.1, 2.48, h, h + 0.004, [36, 36, 40]);
  m.box(x0 + 0.08, x1 - 0.12, 2.52, 2.9, h, h + 0.004, [36, 36, 40]); // the sink
  m.box(x1 - 0.1, x1 - 0.06, 2.48, 2.52, h, h + 0.3, BLACK);
  m.box(x1 - 0.28, x1 - 0.06, 2.48, 2.52, h + 0.3, h + 0.33, BLACK); // the tap
  m.box(x0 + 0.12, x1 - 0.12, 3.0, 3.42, h, h + 0.2, [196, 198, 204]); // the dish rack
  m.box(x0 + 0.14, x1 - 0.14, 3.02, 3.4, h + 0.2, h + 0.22, [220, 222, 226]);
  m.box(x1 - 0.3, x1 - 0.2, 2.02, 2.08, h, h + 0.2, [240, 210, 60]); // the washing-up liquid
  m.box(x0 + 0.2, x0 + 0.32, 3.9, 4.02, h, h + 0.18, [60, 46, 36]); // the coffee press
  m.box(x0 + 0.18, x0 + 0.38, 4.85, 5.05, h, h + 0.24, [196, 200, 206]); // the kettle
  m.end();
  m.steam({ x: x0 + 0.28, y: 4.95, z: h + 0.25 }, 1).steam({ x: x0 + 0.26, y: 3.96, z: h + 0.19 }, 2);
  m.block(x0, x1, y0, y1);
  for (const y of [1.9, 2.8, 3.7]) m.place("coffee", x0 - 0.45, y);
}

function tables(m: ModelBuilder): void {
  // the high white table: the white top, black square loops at its ends
  {
    const [x0, x1, y0, y1] = TABLE, h = 1.02;
    m.box(x0, x1, y0, y1, h - 0.04, h, [246, 246, 244], { edge: "rgba(60,60,64,.9)" });
    for (const y of [y0 + 0.03, y1 - 0.07]) {
      m.box(x0 + 0.03, x1 - 0.03, y, y + 0.04, 0, 0.04, BLACK);
      m.box(x0 + 0.03, x1 - 0.03, y, y + 0.04, h - 0.08, h - 0.04, BLACK);
      for (const x of [x0 + 0.03, x1 - 0.07]) m.box(x, x + 0.04, y, y + 0.04, 0.04, h - 0.08, BLACK);
    }
    m.box(x1 - 0.2, x1 - 0.06, y1 - 0.22, y1 - 0.08, h, h + 0.12, [236, 236, 236]); // the napkins
    m.end();
    m.block(x0, x1, y0, y1);
    const tones = [OFF_WHITE, OFF_WHITE, SOOT, OFF_WHITE];
    [y0 + 0.35, y0 + 0.95, y0 + 1.55, y0 + 2.15].forEach((y, k) => {
      m.chair(x0 - 0.27, y, { size: 0.38, style: "shell", shell: tones[k]!, high: true });
      m.place("desk", x0 - 0.12, y, { flip: true, back: false });
    });
    m.chair((x0 + x1) / 2, y0 - 0.3, { size: 0.38, tint: [124, 156, 40] });
    m.place("desk", (x0 + x1) / 2, y0 - 0.15, { flip: false, back: false });
  }
  // the walnut bar along the windows on its black frame, the shell chairs at it, the napkin holder and the salt
  {
    const [x0, x1, y0, y1] = BAR, h = 0.75;
    m.box(x0, x1, y0, y1, h - 0.04, h, WALNUT_L, { edge: "rgba(90,52,28,.9)" });
    for (let x = x0 + 0.04; x < x1; x += (x1 - x0 - 0.12) / 2) {
      m.box(x, x + 0.04, y0 + 0.03, y1 - 0.03, 0, 0.04, BLACK);
      m.box(x, x + 0.04, y0 + 0.03, y1 - 0.03, h - 0.08, h - 0.04, BLACK);
      for (const y of [y0 + 0.03, y1 - 0.07]) m.box(x, x + 0.04, y, y + 0.04, 0.04, h - 0.08, BLACK);
    }
    m.box(27.1, 27.22, y0 + 0.12, y0 + 0.24, h, h + 0.14, [28, 28, 30]); // the napkin holder
    m.box(27.3, 27.35, y0 + 0.16, y0 + 0.21, h, h + 0.09, [236, 236, 236]); // the salt
    m.end();
    m.block(x0, x1, y0, y1);
    const tones = [SOOT, SOOT, OFF_WHITE, OFF_WHITE, OFF_WHITE];
    [26.75, 27.35, 27.95, 28.55, 29.25].forEach((x, k) => {
      m.chair(x, y1 + 0.27, { size: 0.38, style: "shell", shell: tones[k]! });
      m.place("desk", x, y1 + 0.31, { flip: false, back: true });
    });
  }
}

function booths(m: ModelBuilder): void {
  // each panel, bench and table is a whole thing of its own; the panels: a green core, padded cream on the benches' sides
  const [bx0, bx1] = BOOTH_X, PT = 0.1;
  PANELS.forEach((p, k) => {
    m.box(bx0, bx1, p, p + PT, 0, 1.75, GREEN);
    for (const [s, y] of [[1, p + PT], [-1, p]] as const) {
      if ((s > 0 && k === PANELS.length - 1) || (s < 0 && k === 0)) continue; // (no bench there)
      const ya = s > 0 ? y : y - 0.035, yb = s > 0 ? y + 0.035 : y;
      m.box(bx0, bx1 - 0.05, ya, yb, 0.95, 1.72, PAD); // the padding
      for (const z of [1.2, 1.46]) m.box(bx0, bx1 - 0.05, s > 0 ? yb : ya - 0.003, s > 0 ? yb + 0.003 : ya, z, z + 0.01, [196, 188, 174]); // its rows
    }
    m.end();
  });
  for (let k = 0; k + 1 < PANELS.length; k++) {
    const a = PANELS[k]! + PT, b = PANELS[k + 1]!, bw = 0.45;
    for (const [y0, y1, face] of [[a + 0.035, a + bw, 1], [b - bw, b - 0.035, -1]] as const) {
      m.box(bx0, bx1 - 0.05, y0, y1, 0, 0.38, PLINTH);
      m.box(bx0 + 0.02, bx1 - 0.07, y0 + 0.01, y1 - 0.01, 0.38, 0.46, GREEN); // the cushion
      for (const x of [25.38, 25.78]) m.place("desk", x, (y0 + y1) / 2 + face * 0.05, { flip: false, back: face < 0 });
      m.end({ seat: true });
    }
    const t0 = a + bw + 0.04, t1 = b - bw - 0.04, ym = (t0 + t1) / 2;
    m.box(bx0, bx1 - 0.12, t0, t1, 0.72, 0.75, TABLE_TOP, { edge: "rgba(150,140,110,.9)" });
    m.box(25.48, 25.56, ym - 0.04, ym + 0.04, 0.04, 0.72, BLACK); // its foot
    m.box(25.2, 25.84, ym - 0.05, ym + 0.05, 0, 0.04, BLACK);
    m.box(bx0 + 0.05, bx0 + 0.15, ym - 0.05, ym + 0.05, 0.75, 0.86, [236, 238, 240]); // the napkins
    m.end();
  }
  m.block(bx0, bx1, PANELS[0], PANELS[2] + PT);
}

function corner(m: ModelBuilder): void {
  // the white shelves in the north-west corner (bags and boxes on them), the grey bin by them
  const x0 = WF + L, x1 = WF + L + 0.36, y0 = 0.42, y1 = 1.3, SHELF: Rgb = [240, 240, 238];
  m.box(x0, x1, y0, y0 + 0.025, 0, 1.8, SHELF);
  m.box(x0, x1, y1 - 0.025, y1, 0, 1.8, SHELF);
  for (const z of [0.05, 0.6, 1.1, 1.5]) m.box(x0, x1, y0 + 0.025, y1 - 0.025, z, z + 0.025, SHELF);
  m.box(x0 + 0.05, x1 - 0.06, y0 + 0.1, y0 + 0.35, 1.125, 1.35, [236, 236, 232]);
  m.box(x0 + 0.06, x1 - 0.05, y0 + 0.45, y0 + 0.7, 1.125, 1.3, [180, 40, 40]);
  m.box(x0 + 0.06, x1 - 0.06, y0 + 0.2, y0 + 0.55, 0.625, 0.8, [40, 40, 44]);
  m.box(x0 + 0.05, x1 - 0.08, y0 + 0.6, y0 + 0.82, 0.625, 0.74, [200, 160, 110]);
  m.end();
  m.block(x0, x1, y0, y1);
  const bx0 = 25.5, by0 = 1.0;
  m.box(bx0, bx0 + 0.38, by0, by0 + 0.38, 0, 0.62, [112, 114, 118]);
  m.box(bx0 - 0.01, bx0 + 0.39, by0 - 0.01, by0 + 0.39, 0.62, 0.7, SOOT);
  m.end();
  m.block(bx0, bx0 + 0.38, by0, by0 + 0.38);
  // the black steel posts from the floor to the ceiling
  for (const [px, py] of POSTS) {
    m.box(px - 0.035, px + 0.035, py - 0.035, py + 0.035, 0.06, 2.38, [26, 26, 29]);
    m.box(px - 0.04, px + 0.04, py - 0.04, py + 0.04, 0, 0.06, [196, 198, 204]);
    m.end();
    m.block(px - 0.04, px + 0.04, py - 0.04, py + 0.04);
  }
}

export function kitchen(m: ModelBuilder): void {
  walls(m);
  counter(m);
  tables(m);
  booths(m);
  corner(m);
}

/** area: the plan's furniture in it goes; its people take the model's "desk" places, the "coffee" ones are for standing at. */
export const kitchenRoom: RoomDef<{ area: Rect }> = {
  id: "kitchen",
  floor: 1,
  build: kitchen,
  extra: { area: [X0 * M, Y0 * M, X1 * M, Y1 * M] },
};
