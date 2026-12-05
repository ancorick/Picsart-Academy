// Аудитория Grace Hopper (the plan's Meeting room) for v2's first floor, as in its photos (docs/grace-hopper). Sizes in
// metres; the room is x 5.36..9.28, y 0..6.65; the way in is the glass door at the north end of the east wall (y 0..1.2).
// - the class looks south, at the glass partition in its black frame (frosted from a little above the floor, the lower
//   panes clear, the room behind them dark) and the big TV on its mobile stand by the west end of it;
// - the west wall cream plaster with pilasters, the whiteboard ("EAX", "Academy Platf…" in marker) between two of
//   them, the black light bars high on it and the black air duct along its top, a camera on a tripod in front of the board;
// - the north wall grey concrete, its middle column painted yellow, a dark grey roller blind east of it;
// - the south side no wall but the glass partition itself, on the wall's line (app.js leaves that wall out), the same
//   glass seen from the hall;
// - the east wall a whiteboard wall (white, glossy), notes in marker all over it, the room's webcam high at its south end;
// - the tables cherry-red tops with a white edge on black square frames (a loop at each end), the north side's chairs
//   black mesh office chairs (app.js draws them as every office chair), a laptop in front of each chair while someone
//   sits there; a folding chair (black mesh, a silver frame, castors) in the south-east corner;
// - the floor big light tiles.
// The inner walls are 1 m high here; their linings rise and sink with the camera like the outer walls (standing tall
// while they are at the back of the view), and what is on them shows while they stand up to it (decal.js).
// Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";
import { pane } from "./glass.js";

const CHERRY = [178, 86, 38], EDGE = [244, 242, 236], FRAME = [28, 28, 31], BLACK = [22, 22, 25];
const CREAM = [238, 232, 218], CONCRETE = [158, 158, 156], YELLOW = [240, 206, 18], GLOSS = [246, 246, 244];

// the room (the inner faces of its walls)
const X0 = 5.36, X1 = 9.28, Y0 = 0, Y1 = 6.65, FACE = 0.07;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const BANDS = [[0, 1.0], [1.0, 1.35], [1.35, 1.7], [1.7, 2.05], [2.05, 2.38]];
// the north wall's bay (0.18 m deep, to x 8.11) and its two columns (0.74 m deep): app.js builds them from the plan's
// items; the linings here cover their faces into the room
const G0 = 6.61, G1 = 6.69;   // the glass partition (y from, to)
const BAY = 0.18, BAY_END = 8.11, COLS = [[5.1, 5.7], [7.05, 7.65]], COL_D = 0.74, DOOR = 1.2;
// the tables: the plan's middles (1.2 m long); the north chairs 0.33 m north of them, each table a little south of the
// plan's middle so that no chair cuts into it (as in David Blackwell); the double tables at the front
const TCOLS = [6.4, 8.1], ROWS = [1.8, 2.8, 3.8], DOUBLE = [4.64, 5.46];
// the west wall's pilasters (y from, to) and the whiteboard between the middle and the south one
const PILASTERS = [[2.05, 2.33], [3.62, 3.9]], CORNER = 6.22, BOARD = [4.08, 5.66];

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// pixel letters 5 wide, 7 high ("1" filled)
const GLYPH = {
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
};

export function makeHopper(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) => boxes.push({ b: [T(Math.min(x0, x1)), T(Math.min(y0, y1)), T(Math.max(x0, x1)), T(Math.max(y0, y1)), T(Math.min(z0, z1)), T(Math.max(z0, z1))], rgb, ...extra });
  const whole = (extra = {}) => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };
  const box = (x0, x1, y0, y1, z0, z1, c, extra = {}) => ({ kind: "box", b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)], c, cut: 0, ...extra });
  const solids = [], walls = [], blockers = [], flats = [], chairs = [], seats = [];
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
  // faint patches on a plain wall between u0 and u1 (the plaster's or the concrete's texture), on a skin of the
  // wall's own colour (a decal is lit its own way: the patches and what they lie on must be lit alike)
  const patches = (put, u0, u1, z0, z1, count, base, spread, seed) => {
    const r = seeded(seed);
    put(u0, u1, 0, 2.38, 0, 0.001, base);
    for (let k = 0; k < count; k++) {
      const w = 0.08 + r() * 0.34, h = 0.04 + r() * 0.16;
      if (u1 - u0 < w + 0.04) continue;
      const u = u0 + 0.02 + r() * (u1 - u0 - w - 0.04), z = z0 + r() * (z1 - z0 - h), d = (r() - 0.5) * 2 * spread;
      put(u, u + w, z, z + h, 0.001, 0.002 + (k % 3) * 0.0005, base.map(c => Math.max(0, Math.min(255, c + d))));
    }
  };

  // --- the floor: big light tiles (60 cm), their seams a shade darker
  flats.push({ b: [T(WF), T(NF), T(EF), T(G0)], c: "#cfcac2" });
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(G0)], c: "#bbb6ad" });
  for (let y = NF + 0.6; y < G0; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#bbb6ad" });

  // --- the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  const [c1, c2] = COLS, L = 0.015;
  const N = { wall: true, n: [0, -1] };
  walls.push(
    box(WF, c1[1], COL_D, COL_D + L, 0, 1, "#a2a2a0", N),                                  // the corner column (concrete): its face into the room
    box(c1[1], c1[1] + L, BAY, COL_D, 0, 1, "#9a9a98", N),                                  // and its east side
    box(c1[1] + L, c2[0] - L, BAY, BAY + L, 0, 1, "#9e9e9c", N),                            // the north wall's concrete between the columns
    box(c2[0] - L, c2[0], BAY + L, COL_D, 0, 1, "#e8c410", N),                              // the middle column, yellow: its west side,
    box(c2[0] - L, c2[1] + L, COL_D, COL_D + L, 0, 1, "#f0ce12", N),                        // its face,
    box(c2[1], c2[1] + L, BAY + L, COL_D, 0, 1, "#e8c410", N),                              // its east side
    box(c2[1] + L, BAY_END, BAY, BAY + L, 0, 1, "#9e9e9c", N),                              // the concrete to the bay's end
    box(BAY_END, EF, NF, NF + L, 0, 1, "#9e9e9c", N),                                       // and on to the east wall
    box(WF, WF + L, COL_D + L, G0, 0, 1, "#eee8da", { wall: true, n: [-1, 0] }),            // the west wall's cream plaster
    box(EF - L, EF, DOOR, G0, 0, 1, "#f6f6f4", { wall: true, n: [1, 0] }),                  // the whiteboard wall
  );
  // the west wall's pilasters and the wider one in its south corner, standing out of it from the floor up
  for (const [a, b] of PILASTERS) { walls.push(box(WF + L, WF + L + 0.12, a, b, 0, 1, "#f1ebde", { wall: true, n: [-1, 0] })); block(WF, WF + 0.14, a, b); }
  walls.push(box(WF + L, WF + L + 0.16, CORNER, G0, 0, 1, "#f1ebde", { wall: true, n: [-1, 0] }));
  block(WF, WF + 0.18, CORNER, G0);

  // --- the west wall: cream plaster; the whiteboard (a rounded aluminium frame, "EAX" in green-outlined letters, a line
  // of handwriting under it); the black light bars high up between the pilasters; the black duct along the top
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    let a = COL_D + L;
    for (const [p, q] of [...PILASTERS, [CORNER, CORNER]]) { patches(at, a, p, 0.12, 2.0, 10, [238, 232, 218], 4, Math.round(a * 100)); at(a, p, 0, 0.08, 0.001, 0.006, [222, 216, 204]); a = q; }
    const [b0, b1] = BOARD, bz0 = 0.95, bz1 = 1.85;
    at(b0, b1, bz0, bz1, 0, 0.012, [196, 198, 202]);                                               // the frame
    at(b0 + 0.025, b1 - 0.025, bz0 + 0.025, bz1 - 0.025, 0.012, 0.014, [250, 250, 249]);           // the board
    at(b0 + 0.12, b0 + 0.6, bz1 - 0.2, bz1 - 0.17, 0.014, 0.015, [236, 238, 241]);                 // a shine
    // "EAX": each letter's pixels in green, a darker rim round them
    // (seen from the room the west wall runs to the left as y grows: the letters go from the south end northwards)
    const q = 0.03, gw = 5 * q + 0.05, x0 = (b0 + b1) / 2 + (3 * gw - 0.05) / 2, zt = bz1 - 0.16;
    ["E", "A", "X"].forEach((ch, k) => {
      GLYPH[ch].forEach((row, r) => [...row].forEach((v, c) => {
        if (v !== "1") return;
        const u = x0 - k * gw - (c + 1) * q, z = zt - (r + 1) * q;
        at(u, u + q, z, z + q, 0.014, 0.016, (r + c + k) % 3 ? [64, 138, 118] : [40, 96, 84]);
      }));
    });
    // "Academy Platf…": a line of handwriting (strokes up and down along it), in brown and green
    const hr = seeded(31);
    for (let u = b0 + 0.22, k = 0; u < b1 - 0.28; k++) {
      const w = 0.012 + hr() * 0.02, gap = hr() < 0.14 ? 0.07 : 0.006, z = bz0 + 0.3 + (b1 - u) * 0.04 + hr() * 0.03;
      at(u, u + w, z, z + 0.03 + hr() * 0.05, 0.014, 0.0155, u > (b0 + b1) / 2 ? [150, 118, 70] : [90, 130, 96]);
      u += w + gap;
    }
    at(b0 + 0.15, b1 - 0.15, bz0 - 0.025, bz0, 0, 0.06, [188, 190, 194]);                         // the tray
    at(b0 + 0.4, b0 + 0.53, bz0, bz0 + 0.018, 0.025, 0.045, [30, 120, 90]);                       // a marker on it
    // the light bars between the pilasters, the duct over everything along the top
    for (const [p, q2] of [[0.95, 1.95], [2.45, 3.5], [4.0, 5.6], [5.75, 6.12]]) at(p, q2, 2.08, 2.15, 0.001, 0.06, BLACK);
    at(COL_D + L + 0.02, SF - 0.02, 2.23, 2.36, 0.18, 0.36, [34, 34, 37]);                         // the duct
    for (const y of [1.4, 2.9, 4.4, 5.9]) at(y, y + 0.04, 2.225, 2.365, 0.36, 0.37, [56, 56, 60]);  // its bands
    at(COL_D + L + 0.02, SF - 0.02, 2.34, 2.36, 0.001, 0.17, [42, 42, 46]);                         // the cable tray over the bars
    onWall([-1, 0]);
  }

  // --- the north wall: grey concrete (patches lighter and darker); the dark grey roller blind east of the yellow
  // column (a black frame, its roller's box at the top); a socket by it; the dome camera high up between the columns. One decal for
  // each stretch between the columns (one for all of them sorted at the east column, behind it)
  {
    const f = BAY + L, at = (u0, u1, z0, z1, d0, d1, c, y = f) => B(u0, u1, y + d0, y + d1, z0, z1, c);
    const d0 = BAY_END + 0.06, d1 = EF - 0.14, GREY = [158, 158, 156];
    {
      const at2 = (u0, u1, z0, z1, e0, e1, c) => at(u0, u1, z0, z1, e0, e1, c, NF + L);
      patches(at2, BAY_END, EF, 0.1, 2.3, 8, GREY, 10, 7);
      at2(d0, d1, 0, 2.3, 0.001, 0.012, [26, 26, 28]);                                             // the frame
      at2(d0 + 0.04, d1 - 0.04, 0.02, 2.14, 0.012, 0.016, [78, 80, 84]);                          // the blind
      at2(d0 + 0.08, d1 - 0.08, 0.06, 2.1, 0.016, 0.017, [88, 90, 95]);                           // its sheen
      at2(d0 + 0.04, d1 - 0.04, 0.02, 0.05, 0.016, 0.024, [46, 46, 50]);                          // its bottom bar
      at2(d0 + 0.02, d1 - 0.02, 2.14, 2.26, 0.012, 0.06, [52, 52, 56]);                           // the roller's box
      at2(d1 + 0.03, d1 + 0.1, 0.3, 0.37, 0.001, 0.015, [240, 240, 238]);                          // the socket
      onWall([0, -1]);
    }
    patches(at, c2[1] + L, BAY_END, 0.1, 2.3, 6, GREY, 10, 8);
    onWall([0, -1]);
    patches(at, c1[1] + L, c2[0] - L, 0.1, 2.3, 22, GREY, 10, 5);
    at(6.3, 6.42, 2.22, 2.34, 0.001, 0.1, [244, 244, 242]);                                        // the camera's dome
    at(6.33, 6.39, 2.18, 2.22, 0.03, 0.08, [40, 40, 44]);
    onWall([0, -1]);
  }

  // --- the south side: the glass partition (glass.js, the same from both sides) in its black frame (the rails, the
  // mullions): the lower panes clear, the frosted panes over them, a light transom at the top
  {
    const a = WF + L, b = EF - L, n = 4;
    solids.push(pane(M, {
      ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1],
      bands: [{ z0: 0.71, z1: 2.2, c: [236, 239, 239], a: 0.7 }, { z0: 2.25, z1: 2.38, c: [180, 190, 196], a: 0.4 }],
      bottom: 0.06, rails: [[0.66, 0.71], [2.2, 2.25]],
      posts: Array.from({ length: n - 1 }, (_, k) => { const x = a + (b - a) * (k + 1) / n; return [x - 0.025, x + 0.025]; }),
    }));
  }

  // --- the east wall: the whiteboard wall, notes in grey marker in rows all over it (words of strokes), a drawn
  // underline here and there; the webcam high at its south end
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => B(f - d1, f - d0, u0, u1, z0, z1, c);
    at(DOOR, SF - L, 0, 2.38, 0, 0.001, GLOSS);                                                    // the board's skin
    at(DOOR, SF - L, 0, 0.08, 0.001, 0.006, [214, 214, 212]);                                       // the skirting
    const r = seeded(77);
    for (let z = 2.05; z > 0.7; z -= 0.13 + r() * 0.05) {
      let u = DOOR + 0.2 + r() * 0.5;
      const end = SF - 0.4 - r() * 1.2, ink = r() < 0.75 ? [172, 174, 182] : [150, 166, 176];
      while (u < end) {
        const word = 0.06 + r() * 0.16;
        for (let v = u; v < u + word; v += 0.018) at(v, v + 0.01, z + r() * 0.012, z + 0.022 + r() * 0.028, 0.001, 0.0025, ink);
        u += word + 0.04 + r() * 0.05;
        if (r() < 0.04) at(u - word - 0.06, u - 0.05, z - 0.012, z - 0.006, 0.001, 0.0025, ink);
      }
      if (r() < 0.35) z -= 0.16;                                                                    // a gap between the notes
    }
    at(6.1, 6.22, 2.12, 2.2, 0, 0.06, [24, 24, 27]);                                                // the webcam
    at(6.14, 6.18, 2.15, 2.17, 0.06, 0.065, [70, 90, 120]);
    onWall([1, 0]);
  }

  // --- the tables: a cherry-red top with a white edge on two black square loops (one at each end: the foot along the
  // depth on the floor, two uprights, the bar under the top), a laptop in front of each chair, open while someone sits there
  const table = (x0, x1, y0, y1, laps, h = 0.74) => {
    B(x0, x1, y0, y1, h - 0.028, h - 0.004, EDGE);
    B(x0, x1, y0, y1, h - 0.004, h, CHERRY, { edge: "rgba(120,58,24,.7)" });
    for (const x of [x0 + 0.06, x1 - 0.085]) {
      B(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME);                                     // the foot
      B(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.055, h - 0.028, FRAME);                         // the bar under the top
      for (const y of [y0 + 0.03, y1 - 0.055]) B(x, x + 0.025, y, y + 0.025, 0.025, h - 0.055, FRAME);   // the uprights
    }
  };
  const laptop = (lx, ly, face, h = 0.74) => {
    // face: +1 the sitter is south of it (it opens to the south), -1 north
    const lap = { at: [T(lx), T(ly)], user: [T(lx), T(ly) + face * 0.6], on: false }, s = -face;
    macbook(B, lx, ly, h, s > 0 ? "s" : "n", { lap });                                     // a MacBook (laptop.js)
    return lap;
  };
  for (const tx of TCOLS) {
    for (const ty of ROWS) {
      const y0 = ty - 0.12, y1 = ty + 0.33, laps = [];
      table(tx - 0.6, tx + 0.6, y0, y1);
      for (const dx of [-0.3, 0.3]) { laps.push(laptop(tx + dx, y0 + 0.14, -1)); chairs.push({ ci: T(tx + dx), cj: T(ty - 0.33), L: T(0.38), D: T(0.38) }); }
      solids.push(whole({ laps }));
      block(tx - 0.6, tx + 0.6, y0, y1);
    }
    // the double tables: two pushed together, the chairs on the north side (and one on the south)
    const [y0, y1] = DOUBLE, ym = (y0 + y1) / 2, laps = [];
    table(tx - 0.6, tx + 0.6, y0, ym - 0.002);
    table(tx - 0.6, tx + 0.6, ym + 0.002, y1);
    for (const dx of [-0.3, 0.3]) { laps.push(laptop(tx + dx, y0 + 0.14, -1)); chairs.push({ ci: T(tx + dx), cj: T(y0 - 0.21), L: T(0.38), D: T(0.38) }); }
    if (tx === TCOLS[1]) { laps.push(laptop(8.4, y1 - 0.14, 1)); chairs.push({ ci: T(8.4), cj: T(y1 + 0.23), L: T(0.38), D: T(0.38) }); }
    solids.push(whole({ laps }));
    block(tx - 0.6, tx + 0.6, y0, y1);
  }

  // --- the TV on its mobile stand at the west end of the glass: two feet with castors, two black posts, the screen on
  // them looking north at the class, a laptop shelf under it; the black UPS on the floor by it; cables
  {
    const cx = 6.3, py = 6.4;
    for (const x of [cx - 0.32, cx + 0.24]) {
      B(x, x + 0.08, 5.98, 6.5, 0.035, 0.08, BLACK);                                               // the foot
      for (const y of [5.99, 6.45]) B(x + 0.015, x + 0.065, y, y + 0.05, 0, 0.035, [50, 50, 54]);  // castors
    }
    B(cx - 0.24, cx + 0.24, py, py + 0.06, 0.035, 0.08, BLACK);                                    // the bar between the feet
    for (const x of [cx - 0.18, cx + 0.12]) B(x, x + 0.06, py, py + 0.06, 0.08, 1.95, [36, 36, 40]);   // the posts
    B(cx - 0.03, cx + 0.03, py - 0.04, py, 0.93, 1.02, BLACK);                                     // the shelf's arm
    B(cx - 0.26, cx + 0.26, 6.04, py - 0.04, 1.0, 1.02, [30, 30, 33]);                             // the shelf
    B(cx - 0.7, cx + 0.7, py - 0.07, py - 0.005, 1.08, 1.9, [20, 20, 23]);                         // the TV
    B(cx - 0.67, cx + 0.67, py - 0.075, py - 0.07, 1.11, 1.87, [34, 38, 46]);                      // its screen
    B(cx - 0.5, cx - 0.1, py - 0.077, py - 0.075, 1.6, 1.75, [52, 58, 70]);                        // a reflection on it
    B(cx + 0.5, cx + 0.8, 6.18, 6.46, 0, 0.2, [26, 26, 29]);                                       // the UPS
    B(cx + 0.53, cx + 0.6, 6.175, 6.18, 0.12, 0.16, [80, 200, 120]);                               // its light
    solids.push(whole());
    block(cx - 0.7, cx + 0.8, 5.98, 6.5);
  }

  // --- the camera on its tripod in front of the whiteboard: three legs spreading to the floor, the column, the head,
  // a phone in its holder looking east at the class
  {
    const cx = 5.7, cy = 4.4, hub = 0.78, steps = 6;
    for (const a of [Math.PI, Math.PI / 3, -Math.PI / 3]) {
      for (let k = 0; k < steps; k++) {
        const r = 0.035 + 0.17 * (k + 0.5) / steps, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        B(x - 0.011, x + 0.011, y - 0.011, y + 0.011, hub * (1 - (k + 1) / steps), hub * (1 - k / steps), [30, 30, 33]);
      }
    }
    B(cx - 0.02, cx + 0.02, cy - 0.02, cy + 0.02, hub, hub + 0.05, [40, 40, 44]);                   // the hub
    B(cx - 0.01, cx + 0.01, cy - 0.01, cy + 0.01, hub + 0.05, 1.42, [60, 60, 64]);                // the column
    B(cx - 0.03, cx + 0.03, cy - 0.03, cy + 0.03, 1.42, 1.47, [34, 34, 38]);                      // the head
    B(cx + 0.03, cx + 0.06, cy - 0.005, cy + 0.005, 1.44, 1.45, [34, 34, 38]);                    // its handle
    B(cx - 0.015, cx + 0.015, cy - 0.045, cy + 0.045, 1.47, 1.62, [24, 24, 27]);                  // the phone
    B(cx + 0.015, cx + 0.017, cy - 0.04, cy + 0.04, 1.48, 1.61, [40, 50, 70]);
    solids.push(whole());
    block(cx - 0.2, cx + 0.2, cy - 0.2, cy + 0.2);
  }

  // --- the folding chair in the south-east corner: a silver frame on castors, a black mesh seat and back, black arms
  {
    const x0 = 8.78, x1 = 9.2, y0 = 6.08, y1 = 6.5, SILVER = [196, 198, 204];
    for (const x of [x0 + 0.02, x1 - 0.05]) for (const y of [y0 + 0.02, y1 - 0.05]) {
      B(x, x + 0.03, y, y + 0.03, 0, 0.04, BLACK);                                                // castors
      B(x + 0.005, x + 0.025, y + 0.005, y + 0.025, 0.04, 0.44, SILVER);                          // the legs
    }
    B(x0 + 0.02, x1 - 0.02, y0 + 0.03, y1 - 0.06, 0.44, 0.48, [30, 30, 33]);                      // the seat
    for (const x of [x0 + 0.025, x1 - 0.045]) B(x, x + 0.02, y1 - 0.045, y1 - 0.025, 0.44, 0.92, SILVER);   // the back's uprights
    B(x0 + 0.045, x1 - 0.045, y1 - 0.05, y1 - 0.02, 0.55, 0.9, [36, 36, 40]);                     // the back
    for (const x of [x0, x1 - 0.04]) B(x, x + 0.04, y0 + 0.06, y1 - 0.08, 0.64, 0.67, BLACK);    // the arms
    for (const x of [x0 + 0.01, x1 - 0.03]) B(x, x + 0.02, y0 + 0.08, y0 + 0.1, 0.48, 0.64, SILVER);
    solids.push(whole());
    block(x0, x1, y0, y1);
  }

  return {
    solids: [...solids, ...walls], flats, blockers, chairs,
    area: [T(X0), T(Y0), T(X1), T(Y1)],
    // the room's south wall (x from, to, y): not built, the glass partition stands there
    glassLine: [T(X0), T(X1), T(Y1)],
  };
}
