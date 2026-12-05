// The Kitchen of v2's first floor, as in its photos (docs/kitchen), laid out from its door. Sizes in metres; the room is
// x 24.99..30.7, y 0..6.59; the door is at the south end of the west wall (y 5.64..6.59).
// - through the door a short passage, the cream south wall on the left, the first booth's high side on the right;
// - along the west wall two high-backed booths (a cream table between two benches of green cushions on white plinths,
//   the backs padded cream in three rows with green edges and green below), a dark grey panel on the wall behind them,
//   a dark mat under them; in the north-west corner the white shelves (bags, boxes) and the grey bin;
// - the north wall the big windows in black frames, their roller blinds rolled up; along them the walnut bar on a black
//   frame, white and black shell chairs at it (chair.js), a napkin holder and a salt cellar on it;
// - in the north-east corner the black double-door fridge (a glass door, the water at the front, a notice on it);
// - along the east wall the dark grey cabinets under the black top: the microwave, the double black sink and its tap,
//   the dish rack, the coffee press, the kettle; the open walnut shelves over it on black rods (mugs, stacks of paper
//   cups, jars), the paper towels, the sockets; the black duct along the top with its grilles;
// - parallel to the counter the high white table on black square loops, its bar stools on the west side, the green high
//   chair at its north end (the black square light hung over it is left out: floating over the room it hid the people);
//   three black steel posts from floor to ceiling;
// - the floor big light grey tiles, the walls cream, a grey skirting.
// The walls' linings rise and sink with the camera like the outer walls; what is on them shows while they stand up to it
// (decal.js). Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";

const CREAM = [236, 229, 214], SKIRT = [176, 172, 166], BLACK = [24, 24, 27], GRAPHITE = [80, 82, 86], WALNUT = [124, 72, 40], WALNUT_L = [146, 88, 50];
const GREEN = [36, 72, 54], PAD = [222, 214, 200], PLINTH = [238, 234, 224], TABLE_TOP = [236, 228, 192];
const X0 = 24.99, X1 = 30.7, Y0 = 0, Y1 = 6.59, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const DOOR = [5.64, 6.59];
const BANDS = [[0, 1.0], [1.0, 1.35], [1.35, 1.7], [1.7, 2.05], [2.05, 2.38]];
// the counter along the east wall, the fridge in the corner, the white table, the walnut bar, the booths' panels
// (the counter runs on to the south wall; the white table's end stands against that wall)
const COUNTER = [EF - L - 0.6, EF - L, 1.0, SF - L], FRIDGE = [EF - L - 0.75, EF - L, NF + L, 0.98];
const TABLE = [28.55, 29.15, SF - L - 2.7, SF - L], BAR = [26.4, 29.65, NF + L, 0.5];
const PANELS = [1.45, 3.0, 4.55], BOOTH_X = [WF + L, 26.1];
const POSTS = [[26.65, 3.02], [27.95, 4.75], [27.85, 1.3]];

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function makeKitchen(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) => boxes.push({ b: [T(Math.min(x0, x1)), T(Math.min(y0, y1)), T(Math.max(x0, x1)), T(Math.max(y0, y1)), T(Math.min(z0, z1)), T(Math.max(z0, z1))], rgb, ...extra });
  const whole = (extra = {}) => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };
  const box = (x0, x1, y0, y1, z0, z1, c, extra = {}) => ({ kind: "box", b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)], c, cut: 0, ...extra });
  const solids = [], walls = [], blockers = [], flats = [], chairs = [], places = [];
  const block = (x0, x1, y0, y1) => blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });
  const onWall = n => {
    const all = boxes;
    boxes = [];
    for (const [z0, z1] of BANDS) {
      for (const bx of all) {
        const lo = Math.max(bx.b[4], T(z0)), hi = Math.min(bx.b[5], T(z1));
        if (hi > lo + 1e-6) boxes.push({ ...bx, b: [bx.b[0], bx.b[1], bx.b[2], bx.b[3], lo, hi] });
      }
      if (boxes.length) { solids.push(decal(boxes, n, T(0.01))); boxes = []; }
    }
  };

  // --- the floor: big light grey tiles, their seams; the dark mat under the booths
  flats.push({ b: [T(WF), T(NF), T(EF), T(SF)], c: "#d4cec6" });
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(SF)], c: "#beb8b0" });
  for (let y = NF + 0.6; y < SF; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#beb8b0" });
  flats.push({ b: [T(WF), T(PANELS[0]), T(BOOTH_X[1] + 0.06), T(PANELS[2] + 0.1)], c: "#4a4a4d" });

  // --- the walls' linings
  walls.push(
    box(WF, WF + L, NF, DOOR[0], 0, 1, "#ece5d6", { wall: true, n: [-1, 0] }),
    box(EF - L, EF, NF, SF, 0, 1, "#ece5d6", { wall: true, n: [1, 0] }),
    box(WF + L, EF - L, NF, NF + L, 0, 1, "#ece5d6", { wall: true, n: [0, -1] }),
    box(WF + L, EF - L, SF - L, SF, 0, 1, "#ece5d6", { wall: true, n: [0, 1] }),
  );

  // --- the west wall: the dark grey panel behind the booths, the black duct along the top, the skirting
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, DOOR[0], 0, 2.38, 0, 0.001, CREAM);
    at(NF, DOOR[0], 0, 0.07, 0.001, 0.007, SKIRT);
    at(PANELS[0], PANELS[2] + 0.1, 0.07, 2.22, 0.001, 0.004, [70, 70, 73]);                             // the dark panel
    at(NF + 0.1, DOOR[0] - 0.05, 2.18, 2.36, 0.02, 0.2, [30, 30, 33]);                                  // the duct
    onWall([-1, 0]);
  }
  // --- the north wall: the windows (black frames, dark glass with the room in it, the blinds rolled up at the top)
  {
    const f = NF + L, at = (u0, u1, z0, z1, d0, d1, c) => B(u0, u1, f + d0, f + d1, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, CREAM);
    at(WF + L, EF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    const w0 = 25.85, w1 = 29.75, z0 = 0.35, z1 = 2.3;
    at(w0, w1, z0, z1, 0.001, 0.004, [52, 54, 58]);                                                     // the frame
    const n = 3, pw = (w1 - w0) / n;
    for (let k = 0; k < n; k++) {
      const a = w0 + k * pw + 0.05, b = w0 + (k + 1) * pw - 0.05;
      at(a, b, z0 + 0.05, 1.22, 0.004, 0.006, [40, 44, 50]);                                            // the lower pane
      at(a, b, 1.3, z1 - 0.16, 0.004, 0.006, [46, 50, 58]);                                             // the upper pane
      at(a + 0.1, a + 0.5, 1.5, 1.9, 0.006, 0.007, [70, 74, 82]);                                       // the room in it
      at(a + 0.6, b - 0.2, 0.6, 0.9, 0.006, 0.007, [62, 64, 70]);
      at(a - 0.02, b + 0.02, z1 - 0.16, z1 - 0.04, 0.004, 0.07, [120, 122, 126]);                       // the blind's roller
      at(b - 0.04, b - 0.03, 1.4, z1 - 0.16, 0.07, 0.075, [200, 200, 200]);                             // its cord
    }
    onWall([0, -1]);
  }
  // --- the east wall: over the counter the paper towels, the sockets, the open shelves on rods (mugs, cups, jars);
  // the duct along the top with its grilles
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => B(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, SF - L, 0, 2.38, 0, 0.001, CREAM);
    at(NF, SF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    at(1.5, 1.82, 1.42, 1.72, 0.001, 0.12, [70, 72, 78]);                                              // the paper towels
    for (const y of [1.65, 3.55, 4.55]) { at(y, y + 0.16, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]); }
    const s0 = 2.0, s1 = 5.0, r = seeded(8);
    // (the rods in lengths between the shelves, none through a board: a rod through a board has no order with it)
    for (const y of [s0, (s0 + s1) / 2, s1]) for (const [z0, z1] of [[1.42, 1.43], [1.48, 1.76], [1.81, 2.38]]) at(y - 0.012, y + 0.012, z0, z1, 0.24, 0.26, BLACK);   // the rods
    for (const z of [1.45, 1.78]) {
      at(s0 - 0.05, s1 + 0.05, z, z + 0.03, 0.02, 0.27, WALNUT);                                        // a shelf
      at(s0 - 0.05, s1 + 0.05, z - 0.02, z, 0.02, 0.27, BLACK);
      // on it: mugs of all colours, stacks of white paper cups, jars
      for (let y = s0 + 0.06; y < s1 - 0.08;) {
        const k = r();
        if (k < 0.25) { at(y, y + 0.07, z + 0.03, z + 0.21, 0.08, 0.16, [244, 244, 242]); y += 0.09; }
        else if (k < 0.75) { const c = [[240, 196, 40], [40, 60, 110], [240, 240, 236], [180, 40, 40], [60, 60, 64], [210, 200, 180]][Math.floor(r() * 6)]; at(y, y + 0.08, z + 0.03, z + 0.12, 0.08, 0.17, c); y += 0.11; }
        else { at(y, y + 0.1, z + 0.03, z + 0.17, 0.07, 0.17, [200, 210, 214]); y += 0.13; }
      }
    }
    at(NF + 0.1, SF - 0.1, 2.15, 2.36, 0.02, 0.24, [30, 30, 33]);                                        // the duct
    for (const y of [1.6, 3.6]) at(y, y + 0.36, 2.18, 2.32, 0.24, 0.245, [120, 122, 126]);              // its grilles
    onWall([1, 0]);
  }
  // --- the south wall: cream, a socket and a switch by the table's end
  {
    const f = SF - L, at = (x0, x1, z0, z1, d0, d1, c) => B(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, CREAM);
    at(WF + L, EF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    at(28.7, 28.86, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]); at(28.9, 28.98, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]);
    onWall([0, 1]);
  }

  // --- the fridge: black, two doors over two drawers, the right door's glass, the water at the front, a notice
  {
    const [x0, x1, y0, y1] = FRIDGE, h = 1.8, ym = (y0 + y1) / 2;
    B(x0 + 0.02, x1, y0, y1, 0, h, [36, 36, 40]);
    B(x0, x0 + 0.02, y0 + 0.01, ym - 0.004, 0.75, h - 0.02, [42, 42, 46]);                              // the doors
    B(x0, x0 + 0.02, ym + 0.004, y1 - 0.01, 0.75, h - 0.02, [42, 42, 46]);
    B(x0 - 0.004, x0, ym + 0.06, y1 - 0.06, 0.95, 1.65, [22, 24, 30]);                                  // the glass
    B(x0 - 0.004, x0, y0 + 0.08, ym - 0.08, 1.0, 1.25, [60, 62, 68]);                                   // the water
    B(x0 - 0.006, x0 - 0.004, y0 + 0.08, ym - 0.1, 1.32, 1.6, [244, 244, 240]);                         // the notice
    B(x0, x0 + 0.02, y0 + 0.01, ym - 0.004, 0.04, 0.73, [42, 42, 46]);                                   // the drawers
    B(x0, x0 + 0.02, ym + 0.004, y1 - 0.01, 0.04, 0.73, [42, 42, 46]);
    solids.push(whole());
    block(x0, x1, y0, y1);
  }
  // --- the counter: dark grey cabinets (their handle grooves), the black top, the things on it
  {
    const [x0, x1, y0, y1] = COUNTER, h = 0.9;
    B(x0 + 0.04, x1, y0, y1, 0, 0.08, [40, 40, 44]);                                                    // the plinth
    B(x0, x1, y0, y1, 0.08, h - 0.04, GRAPHITE);                                                        // the cabinets
    for (let y = y0 + 0.6; y < y1 - 0.1; y += 0.6) B(x0 - 0.004, x0, y - 0.005, y + 0.005, 0.1, h - 0.06, [56, 58, 62]);   // their seams
    B(x0 - 0.004, x0, y0 + 0.05, y0 + 0.55, 0.55, 0.57, [40, 40, 44]);                                   // a drawer's groove
    B(x0 - 0.02, x1, y0, y1, h - 0.04, h, BLACK);                                                       // the top
    B(x1 - 0.5, x1 - 0.05, 1.1, 1.6, h, h + 0.3, [200, 202, 206]);                                      // the microwave
    B(x1 - 0.51, x1 - 0.5, 1.13, 1.48, h + 0.04, h + 0.26, [30, 32, 36]);
    B(x0 + 0.08, x1 - 0.12, 2.1, 2.48, h, h + 0.004, [36, 36, 40]); B(x0 + 0.08, x1 - 0.12, 2.52, 2.9, h, h + 0.004, [36, 36, 40]);   // the sink
    B(x1 - 0.1, x1 - 0.06, 2.48, 2.52, h, h + 0.3, BLACK); B(x1 - 0.28, x1 - 0.06, 2.48, 2.52, h + 0.3, h + 0.33, BLACK);   // the tap
    B(x0 + 0.12, x1 - 0.12, 3.0, 3.42, h, h + 0.2, [196, 198, 204]);                                    // the dish rack
    B(x0 + 0.14, x1 - 0.14, 3.02, 3.4, h + 0.2, h + 0.22, [220, 222, 226]);
    B(x1 - 0.3, x1 - 0.2, 2.02, 2.08, h, h + 0.2, [240, 210, 60]);                                       // the washing-up liquid
    B(x0 + 0.2, x0 + 0.32, 3.9, 4.02, h, h + 0.18, [60, 46, 36]);                                        // the coffee press
    B(x0 + 0.18, x0 + 0.38, 4.85, 5.05, h, h + 0.24, [196, 200, 206]);                                   // the kettle
    solids.push(whole());
    block(x0, x1, y0, y1);
    for (const y of [1.9, 2.8, 3.7]) places.push({ kind: "coffee", i: T(x0 - 0.45), j: T(y) });
  }
  // --- the high white table: the white top, black square loops at its ends; the black square light hung over it
  {
    const [x0, x1, y0, y1] = TABLE, h = 1.02;
    B(x0, x1, y0, y1, h - 0.04, h, [246, 246, 244], { edge: "rgba(60,60,64,.9)" });
    for (const y of [y0 + 0.03, y1 - 0.07]) {
      B(x0 + 0.03, x1 - 0.03, y, y + 0.04, 0, 0.04, BLACK);
      B(x0 + 0.03, x1 - 0.03, y, y + 0.04, h - 0.08, h - 0.04, BLACK);
      for (const x of [x0 + 0.03, x1 - 0.07]) B(x, x + 0.04, y, y + 0.04, 0.04, h - 0.08, BLACK);
    }
    B(x1 - 0.2, x1 - 0.06, y1 - 0.22, y1 - 0.08, h, h + 0.12, [236, 236, 236]);                         // the napkins
    solids.push(whole());
    block(x0, x1, y0, y1);
    // the stools on its west side, the green high chair at its north end
    const tones = [[244, 244, 242], [244, 244, 242], [30, 30, 33], [244, 244, 242]];
    [y0 + 0.35, y0 + 0.95, y0 + 1.55, y0 + 2.15].forEach((y, k) => {
      chairs.push({ ci: T(x0 - 0.27), cj: T(y), L: T(0.38), D: T(0.38), style: "shell", shell: tones[k], high: true });
      places.push({ kind: "desk", i: T(x0 - 0.12), j: T(y), flip: true, back: false });
    });
    chairs.push({ ci: T((x0 + x1) / 2), cj: T(y0 - 0.3), L: T(0.38), D: T(0.38), tint: [124, 156, 40] });
    places.push({ kind: "desk", i: T((x0 + x1) / 2), j: T(y0 - 0.15), flip: false, back: false });
  }
  // --- the walnut bar along the windows on its black frame, the shell chairs at it, the napkin holder and the salt
  {
    const [x0, x1, y0, y1] = BAR, h = 0.75;
    B(x0, x1, y0, y1, h - 0.04, h, WALNUT_L, { edge: "rgba(90,52,28,.9)" });
    for (let x = x0 + 0.04; x < x1; x += (x1 - x0 - 0.12) / 2) {
      B(x, x + 0.04, y0 + 0.03, y1 - 0.03, 0, 0.04, BLACK); B(x, x + 0.04, y0 + 0.03, y1 - 0.03, h - 0.08, h - 0.04, BLACK);
      for (const y of [y0 + 0.03, y1 - 0.07]) B(x, x + 0.04, y, y + 0.04, 0.04, h - 0.08, BLACK);
    }
    B(27.1, 27.22, y0 + 0.12, y0 + 0.24, h, h + 0.14, [28, 28, 30]);                                     // the napkin holder
    B(27.3, 27.35, y0 + 0.16, y0 + 0.21, h, h + 0.09, [236, 236, 236]);                                  // the salt
    solids.push(whole());
    block(x0, x1, y0, y1);
    const tones = [[30, 30, 33], [30, 30, 33], [244, 244, 242], [244, 244, 242], [244, 244, 242]];
    [26.75, 27.35, 27.95, 28.55, 29.25].forEach((x, k) => {
      chairs.push({ ci: T(x), cj: T(y1 + 0.27), L: T(0.38), D: T(0.38), style: "shell", shell: tones[k] });
      places.push({ kind: "desk", i: T(x), j: T(y1 + 0.31), flip: false, back: true });
    });
  }
  // --- the booths: the panels (a green core, padded cream in three rows on the sides the benches are, green edges),
  // the benches (white plinths, green cushions), the cream tables on a black foot, a napkin holder on each
  {
    const [bx0, bx1] = BOOTH_X, PT = 0.1;
    PANELS.forEach((p, k) => {
      B(bx0, bx1, p, p + PT, 0, 1.75, GREEN);                                                          // the panel's core
      for (const [s, y] of [[1, p + PT], [-1, p]]) {
        if ((s > 0 && k === PANELS.length - 1) || (s < 0 && k === 0)) continue;                         // (no bench there)
        const ya = s > 0 ? y : y - 0.035, yb = s > 0 ? y + 0.035 : y;
        B(bx0, bx1 - 0.05, ya, yb, 0.95, 1.72, PAD);                                                    // the padding
        for (const z of [1.2, 1.46]) B(bx0, bx1 - 0.05, s > 0 ? yb : ya - 0.003, s > 0 ? yb + 0.003 : ya, z, z + 0.01, [196, 188, 174]);   // its rows
      }
      solids.push(whole());                // (each panel, bench and table a whole object of its own: the people
    });                                    // sitting on a bench are drawn after it, and behind the panel in front)
    for (let k = 0; k + 1 < PANELS.length; k++) {
      const a = PANELS[k] + PT, b = PANELS[k + 1], bw = 0.45;
      for (const [y0, y1, face] of [[a + 0.035, a + bw, 1], [b - bw, b - 0.035, -1]]) {
        B(bx0, bx1 - 0.05, y0, y1, 0, 0.38, PLINTH);                                                     // the plinth
        B(bx0 + 0.02, bx1 - 0.07, y0 + 0.01, y1 - 0.01, 0.38, 0.46, GREEN);                              // the cushion
        for (const x of [25.38, 25.78]) places.push({ kind: "desk", i: T(x), j: T((y0 + y1) / 2 + face * 0.05), flip: false, back: face < 0 });
        solids.push(whole({ seatPiece: true }));
      }
      const t0 = a + bw + 0.04, t1 = b - bw - 0.04;
      B(bx0, bx1 - 0.12, t0, t1, 0.72, 0.75, TABLE_TOP, { edge: "rgba(150,140,110,.9)" });               // the table
      B(25.48, 25.56, (t0 + t1) / 2 - 0.04, (t0 + t1) / 2 + 0.04, 0.04, 0.72, BLACK);                    // its foot
      B(25.2, 25.84, (t0 + t1) / 2 - 0.05, (t0 + t1) / 2 + 0.05, 0, 0.04, BLACK);
      B(bx0 + 0.05, bx0 + 0.15, (t0 + t1) / 2 - 0.05, (t0 + t1) / 2 + 0.05, 0.75, 0.86, [236, 238, 240]);   // the napkins
      solids.push(whole());
    }
    block(bx0, bx1, PANELS[0], PANELS[2] + PT);
  }
  // --- the white shelves in the north-west corner (bags and boxes on them), the grey bin by them
  {
    const x0 = WF + L, x1 = WF + L + 0.36, y0 = 0.42, y1 = 1.3;
    B(x0, x1, y0, y0 + 0.025, 0, 1.8, [240, 240, 238]); B(x0, x1, y1 - 0.025, y1, 0, 1.8, [240, 240, 238]);
    for (const z of [0.05, 0.6, 1.1, 1.5]) B(x0, x1, y0 + 0.025, y1 - 0.025, z, z + 0.025, [240, 240, 238]);
    B(x0 + 0.05, x1 - 0.06, y0 + 0.1, y0 + 0.35, 1.125, 1.35, [236, 236, 232]); B(x0 + 0.06, x1 - 0.05, y0 + 0.45, y0 + 0.7, 1.125, 1.3, [180, 40, 40]);
    B(x0 + 0.06, x1 - 0.06, y0 + 0.2, y0 + 0.55, 0.625, 0.8, [40, 40, 44]); B(x0 + 0.05, x1 - 0.08, y0 + 0.6, y0 + 0.82, 0.625, 0.74, [200, 160, 110]);
    solids.push(whole());
    block(x0, x1, y0, y1);
    const bx0 = 25.5, by0 = 1.0;
    B(bx0, bx0 + 0.38, by0, by0 + 0.38, 0, 0.62, [112, 114, 118]);
    B(bx0 - 0.01, bx0 + 0.39, by0 - 0.01, by0 + 0.39, 0.62, 0.7, [30, 30, 33]);
    solids.push(whole());
    block(bx0, bx0 + 0.38, by0, by0 + 0.38);
  }
  // --- the black steel posts from the floor to the ceiling
  for (const [px, py] of POSTS) {
    B(px - 0.035, px + 0.035, py - 0.035, py + 0.035, 0.06, 2.38, [26, 26, 29]);
    B(px - 0.04, px + 0.04, py - 0.04, py + 0.04, 0, 0.06, [196, 198, 204]);
    solids.push(whole());
    block(px - 0.04, px + 0.04, py - 0.04, py + 0.04);
  }

  return { solids: [...solids, ...walls], flats, blockers, chairs, places, area: [T(X0), T(Y0), T(X1), T(Y1)] };
}
