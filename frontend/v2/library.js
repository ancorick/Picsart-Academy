// Аудитория David Blackwell (the plan's Library) for v2's first floor, as in its photos (docs/david-blackwell). Sizes in
// metres; the room is x 0..5.36, y 0..6.65; the way in is the open east end of the south wall (x 3.42..5.36).
// - the class looks south, at the white wall with the whiteboard (aluminium frame, a marker tray);
// - the west and north walls whitewashed brick (bricks a little pink or whiter here and there, white mortar), two white
//   pilasters on the west wall and the black air duct along its top; the window in the north wall with three dark grey
//   roller blinds (the east one pulled up a little); the east wall white plaster;
// - 15 folding training tables in 3 columns x 5 rows (white tops on white legs with castors, a grey panel along the
//   front), two black mesh chairs behind each (app.js draws them as every office chair), a laptop in front of each chair
//   while someone sits there;
// - the teacher's small table at the front by the west wall, the teacher's chair between it and the wall, a bin in
//   the corner;
// - the floor big grey tiles.
// The inner walls are 1 m high here; their linings rise and sink with the camera like the outer walls (standing tall
// while they are at the back of the view), and what is on them shows while they stand up to it (decal.js).
// Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";

const WHITE = [240, 240, 236], LEG = [232, 232, 230], CASTER = [40, 40, 44], PANEL = [150, 152, 156], KNOB = [70, 72, 76];
const BRICK = [222, 214, 206], BRICK_PINK = [208, 190, 180], BRICK_WHITE = [238, 234, 228], MORTAR = [244, 242, 238];
const PAINT = [236, 234, 230], PLASTER = [228, 226, 222];

// the room (the inner faces of its walls)
const X0 = 0, X1 = 5.36, Y0 = 0, Y1 = 6.65, FACE = 0.07, GAP = 3.42;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const BANDS = [[0, 1.0], [1.0, 1.35], [1.35, 1.7], [1.7, 2.05], [2.05, 2.38]];
const TOP = 2.38;
// the tables: the middles of the plan's (1.2 m long), the chairs 0.33 m north of them; each table here stands a little
// south of the plan's middle (0.5 m deep, 0.21 m from the chairs' middles: a chair and a table must not overlap)
const COLS = [0.95, 2.65, 4.35], ROWS = [0.8, 1.9, 3.0, 4.1, 5.2];
const PILASTERS = [2.1, 4.3], PIL_W = 0.25, PIL_OUT = 0.12;
const WINDOW = [1.7, 4.1];
// the north wall's bay (0.18 m deep) from x 4.88 and the column on the line of the east wall (its west part here,
// x 5.10.., 0.74 m deep): app.js builds them; the linings here stop at them
const BAY = 4.88, COL_FRONT = 0.74;

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function makeLibrary(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) => boxes.push({ b: [T(Math.min(x0, x1)), T(Math.min(y0, y1)), T(Math.max(x0, x1)), T(Math.max(y0, y1)), T(Math.min(z0, z1)), T(Math.max(z0, z1))], rgb, ...extra });
  const whole = (extra = {}) => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };
  const box = (x0, x1, y0, y1, z0, z1, c, extra = {}) => ({ kind: "box", b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)], c, cut: 0, ...extra });
  const solids = [], walls = [], blockers = [], flats = [], chairs = [];
  const block = (x0, x1, y0, y1) => blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });
  // what was put on a wall (the boxes so far), cut into the bands of height, one decal a band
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
  // whitewashed brick on a wall between u0 and u1 (along it), z0..z1: the white mortar between the courses, every
  // other brick tinted a little (pinker or whiter); put(u0, u1, z0, z1, d0, d1, c) makes a box at u along the wall
  const rnd = seeded(4711);
  const bricks = (put, u0, u1, z0, z1) => {
    const H = 0.085, L = 0.26;
    for (let z = z0, r = 0; z + 0.02 < z1; z += H, r++) {
      const zt = Math.min(z1, z + H);
      put(u0, u1, zt - 0.009, zt, 0.003, 0.005, MORTAR);
      for (let u = u0 - (r % 2) * L / 2; u < u1; u += L) {
        const a = Math.max(u0, u + 0.008), b = Math.min(u1, u + L - 0.008);
        const k = rnd();
        if (b - a > 0.03 && k < 0.6) put(a, b, z + 0.004, zt - 0.011, 0, 0.003, k < 0.3 ? BRICK_PINK : BRICK_WHITE);
      }
    }
  };

  // --- the floor: big grey tiles (60 cm), their seams a shade darker
  flats.push({ b: [T(WF), T(NF), T(EF), T(SF)], c: "#bdb8b1" });
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(SF)], c: "#aaa59e" });
  for (let y = NF + 0.6; y < SF; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#aaa59e" });

  // --- the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  walls.push(
    box(WF, WF + 0.02, NF, SF, 0, 1, "#ddd5cd", { wall: true, n: [-1, 0] }),                     // the west wall's brick
    box(WF + 0.02, BAY, NF, NF + 0.02, 0, 1, "#ddd5cd", { wall: true, n: [0, -1] }),              // the north wall's brick
    box(WF + 0.02, GAP, SF - 0.02, SF, 0, 1, "#ecebe6", { wall: true, n: [0, 1] }),              // the white front wall
    box(EF - 0.02, EF, COL_FRONT, SF, 0, 1, "#e4e2de", { wall: true, n: [1, 0] }),               // the east wall's plaster
  );
  // the white pilasters on the west wall, standing out of it from the floor up as high as it stands
  for (const y of PILASTERS) {
    walls.push(box(WF + 0.02, WF + 0.02 + PIL_OUT, y, y + PIL_W, 0, 1, "#efede8", { wall: true, n: [-1, 0] }));
    block(WF, WF + 0.02 + PIL_OUT, y, y + PIL_W);
  }

  // --- the west wall: brick in the bays between the pilasters; a notice and the thermostat; the black duct along the top
  {
    const f = WF + 0.02, at = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    let a = NF;
    for (const y of [...PILASTERS, SF]) { bricks(at, a, y, 0.1, 2.12); a = y + PIL_W; }
    at(NF, SF, 0, 0.1, 0, 0.008, [214, 210, 204]);                                                  // the skirting
    at(5.0, 5.21, 1.3, 1.6, 0, 0.006, [250, 250, 248]);                                            // the notice
    for (let z = 1.36; z < 1.56; z += 0.035) at(5.03, 5.18, z, z + 0.008, 0.006, 0.007, [90, 90, 94]);
    at(4.75, 4.83, 1.42, 1.5, 0, 0.02, [244, 244, 242]);                                            // the thermostat
    at(NF, SF, 2.12, 2.38, 0, 0.004, [226, 222, 216]);                                              // a plain strip at the top
    at(NF + 0.02, SF - 0.02, 2.16, 2.34, PIL_OUT + 0.01, PIL_OUT + 0.19, [30, 30, 33]);            // the duct
    for (const y of [1.2, 3.3, 5.4]) at(y, y + 0.04, 2.155, 2.345, PIL_OUT + 0.19, PIL_OUT + 0.2, [52, 52, 56]);   // its seams
    onWall([-1, 0]);
  }
  // --- the north wall: brick round the window; the window: a dark frame, the glass, the sill, three roller blinds
  {
    const f = NF + 0.02, at = (u0, u1, z0, z1, d0, d1, c) => B(u0, u1, f + d0, f + d1, z0, z1, c);
    const [w0, w1] = WINDOW, wz0 = 0.5, wz1 = 2.3;
    bricks(at, WF + 0.02, w0, 0.1, 2.38); bricks(at, w1, BAY, 0.1, 2.38);
    bricks(at, w0, w1, 0.1, wz0 - 0.06); bricks(at, w0, w1, wz1 + 0.04, 2.38);
    at(WF + 0.02, BAY, 0, 0.1, 0, 0.008, [214, 210, 204]);
    at(w0 - 0.05, w1 + 0.05, wz0 - 0.06, wz1 + 0.04, 0, 0.004, [56, 58, 62]);                       // the frame
    at(w0, w1, wz0, wz1, 0.004, 0.006, [176, 196, 208]);                                            // the glass
    at(w0 - 0.08, w1 + 0.08, wz0 - 0.06, wz0 - 0.03, 0.006, 0.09, [236, 236, 232]);                 // the sill
    const third = (w1 - w0) / 3, low = [0.62, 0.62, 1.15];
    for (let k = 0; k < 3; k++) {
      const a = w0 + k * third + 0.02, b = w0 + (k + 1) * third - 0.02;
      at(a, b, low[k], wz1 - 0.06, 0.006, 0.012, [78, 80, 85]);                                    // the blind
      at(a, b, low[k] - 0.03, low[k], 0.006, 0.016, [46, 48, 52]);                                 // its bottom bar
      at(a - 0.01, b + 0.01, wz1 - 0.06, wz1, 0.006, 0.05, [60, 62, 66]);                          // the roller's box
    }
    for (let k = 1; k < 3; k++) { const u = w0 + k * third; at(u - 0.02, u + 0.02, wz0, wz1 - 0.06, 0.006, 0.02, [56, 58, 62]); }   // mullions
    onWall([0, -1]);
  }
  // --- the front wall: white, the whiteboard in an aluminium frame with its marker tray; a socket and the switch by
  // the way in
  {
    const f = SF - 0.02, at = (x0, x1, z0, z1, d0, d1, c) => B(x0, x1, f - d1, f - d0, z0, z1, c);
    const b0 = 0.95, b1 = 3.15, bz0 = 0.88, bz1 = 2.0;
    at(WF + 0.02, GAP, 0, 0.1, 0, 0.008, [214, 210, 204]);
    at(b0, b1, bz0, bz1, 0, 0.012, [198, 200, 204]);                                               // the frame
    at(b0 + 0.02, b1 - 0.02, bz0 + 0.02, bz1 - 0.02, 0.012, 0.014, [250, 250, 248]);                // the board
    at(b0 + 0.3, b0 + 1.1, bz0 + 0.7, bz0 + 0.74, 0.014, 0.015, [236, 238, 240]);                  // a shine on it
    at(b0 + 0.1, b1 - 0.1, bz0 - 0.03, bz0, 0, 0.07, [190, 192, 196]);                             // the tray
    at(b0 + 0.4, b0 + 0.54, bz0, bz0 + 0.02, 0.03, 0.05, [30, 60, 160]);                           // markers on it
    at(b0 + 0.6, b0 + 0.74, bz0, bz0 + 0.02, 0.03, 0.05, [30, 30, 34]);
    at(3.2, 3.3, 1.1, 1.2, 0, 0.015, [246, 246, 244]); at(3.2, 3.3, 0.3, 0.38, 0, 0.015, [246, 246, 244]);
    onWall([0, 1]);
  }
  // --- the east wall: white plaster, its texture a few faint patches
  {
    const f = EF - 0.02, at = (u0, u1, z0, z1, d0, d1, c) => B(f - d1, f - d0, u0, u1, z0, z1, c);
    // (on a skin of the wall's colour: a decal is lit its own way, the patches and what they lie on must be lit alike)
    at(COL_FRONT, SF, 0, 2.38, 0, 0.001, [228, 226, 222]);
    at(COL_FRONT, SF, 0, 0.1, 0.001, 0.008, [214, 210, 204]);
    const r = seeded(99);
    for (let k = 0; k < 70; k++) {
      const u = COL_FRONT + 0.05 + r() * (SF - COL_FRONT - 0.45), z = 0.15 + r() * 2.0, w = 0.1 + r() * 0.3, h = 0.04 + r() * 0.12;
      at(u, u + w, z, z + h, 0.001, 0.002 + (k % 3) * 0.0005, r() < 0.5 ? [233, 232, 228] : [222, 220, 216]);
    }
    onWall([1, 0]);
  }

  // --- the training tables: a white top on two white legs (a foot along the table's depth on two castors, a column, an
  // arm under the top, the folding knob), a grey panel along the front (south) side; a laptop in front of each chair,
  // open while someone sits there (the lid up on the far side)
  const desks = [];
  let n = 0;
  for (const ty of ROWS) for (const tx of COLS) {
    const x0 = tx - 0.6, x1 = tx + 0.6, y0 = ty - 0.12, y1 = ty + 0.38, h = 0.72, laps = [];
    B(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.06, x1 - 0.1]) {
      B(x, x + 0.04, y0 + 0.02, y1 - 0.02, 0.05, 0.085, LEG);                                       // the foot
      for (const y of [y0 + 0.03, y1 - 0.07]) B(x + 0.005, x + 0.035, y, y + 0.04, 0, 0.05, CASTER);   // castors
      B(x + 0.005, x + 0.035, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, 0.085, h - 0.06, LEG);       // the column
      B(x - 0.005, x + 0.045, y0 + 0.04, y1 - 0.04, h - 0.06, h - 0.03, LEG);                         // the arm
      const out = x < tx ? x - 0.012 : x + 0.04;
      B(out, out + 0.012, (y0 + y1) / 2 - 0.035, (y0 + y1) / 2 + 0.035, h - 0.13, h - 0.06, KNOB);     // the knob
    }
    B(x0 + 0.12, x1 - 0.12, y1 - 0.035, y1 - 0.02, 0.28, h - 0.06, PANEL);                           // the panel
    if (n === 7) B(tx - 0.08, tx + 0.08, y0 + 0.3, y0 + 0.35, h, h + 0.02, [246, 246, 244]);        // a remote
    for (const dx of [-0.3, 0.3]) {
      const lx = tx + dx, ly = y0 + 0.13, lap = { at: [T(lx), T(ly)], user: [T(lx), T(ly) - 0.6], on: false };
      macbook(B, lx, y0 + 0.13, h, "s", { lap });                                          // a MacBook (laptop.js)
      laps.push(lap);
      chairs.push({ ci: T(lx), cj: T(ty - 0.33), L: T(0.38), D: T(0.38) });
    }
    solids.push(whole({ laps }));
    block(x0, x1, y0, y1);
    n++;
  }

  // --- the teacher's small table at the front by the west wall (along it), the chair between it and the wall looking
  // east at the class; a laptop and the tissues on it; the bin in the corner
  const tx0 = 0.72, tx1 = 1.22, ty0 = 5.74, ty1 = 6.44, th = 0.72;
  {
    B(tx0, tx1, ty0, ty1, th - 0.03, th, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const y of [ty0 + 0.04, ty1 - 0.08]) {
      B(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG);
      for (const x of [tx0 + 0.03, tx1 - 0.07]) B(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
      B((tx0 + tx1) / 2 - 0.02, (tx0 + tx1) / 2 + 0.02, y + 0.005, y + 0.035, 0.085, th - 0.06, LEG);
      B(tx0 + 0.04, tx1 - 0.04, y - 0.005, y + 0.045, th - 0.06, th - 0.03, LEG);
    }
    B(tx0 + 0.25, tx1 - 0.06, ty1 - 0.18, ty1 - 0.02, th, th + 0.1, [238, 230, 212]);             // tissues
    B(tx0 + 0.31, tx1 - 0.12, ty1 - 0.13, ty1 - 0.07, th + 0.1, th + 0.13, [252, 252, 252]);
    const lx = tx0 + 0.14, ly = 6.07, lap = { at: [T(lx), T(ly)], user: [T(lx) - 0.6, T(ly)], on: false };
    macbook(B, tx0 + 0.14, ly, th, "e", { lap });                                          // a MacBook (laptop.js)
    solids.push(whole({ laps: [lap] }));
    block(tx0, tx1, ty0, ty1);
    // the bin: black, square, a bag in it
    const bx0 = WF + 0.04, by1 = SF - 0.04;
    B(bx0, bx0 + 0.24, by1 - 0.24, by1, 0, 0.34, [26, 26, 29]);
    B(bx0 + 0.02, bx0 + 0.22, by1 - 0.22, by1 - 0.02, 0.34, 0.345, [60, 60, 64]);
    solids.push(whole());
    block(bx0, bx0 + 0.24, by1 - 0.24, by1);
  }
  chairs.push({ ci: T(0.42), cj: T(6.07), L: T(0.46), D: T(0.46) });

  return {
    solids: [...solids, ...walls], flats, blockers, chairs,
    // the people's places: at every chair (the plan's seats are already there), the teacher's at the teacher's chair
    teacherSeat: { i: T(0.57), j: T(6.07), flip: true, back: false, teacher: true },
    area: [T(X0), T(Y0), T(X1), T(Y1)],
  };
}
