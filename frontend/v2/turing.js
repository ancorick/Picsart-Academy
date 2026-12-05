// Аудитория Alan Turing (the plan's Classroom 4 on the second floor) for v2, as in its photos (docs/alan-turing). Sizes in
// metres; the room is x 0..5.52, y 0..6.13; the way in is the door at the east end of the south wall (x 4.58..5.39).
// - the class looks east, at the whiteboard wall (white paint, grey with the markers' smudges, the sockets low on it);
// - the north wall: the windows behind three dark grey roller blinds, at the east end the notices, the air
//   conditioner's remote, the sanitiser and the small black shelf, the dome camera in the corner;
// - the west wall (behind the class): the portrait of Alan Turing painted on it (dark hair combed back, blue eyes, a
//   brown suit, a white shirt and an orange tie, an ochre wash behind his shoulder), and by him the drawing of his machine
//   (the tape with its 0s and 1s curling up at both ends to two reels, the head and its works over the tape); the
//   projector hung in front of them;
// - the plan's tables: folding training tables (white tops, white legs on castors, the white panel on the side away from
//   the class), two mesh office chairs behind each, their backs black, orange, burgundy or grey (app.js draws them,
//   chair.js); a laptop in front of each chair while someone sits there; the teacher's table at the front by the
//   north wall with the green box of tissues, a brown cloth and a marker, the grey mesh chair behind it; the bin;
// - the floor big dark tiles, a little mottled; the door's white frame.
// The walls' linings rise and sink with the camera like the outer walls; what is on them shows while they stand up to it
// (decal.js). Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";
import { windowParts } from "./windows.js";

const WHITE = [240, 240, 238], LEG = [232, 232, 230], CASTER = [40, 40, 44], KNOB = [92, 94, 100], PANEL = [234, 234, 232];
const SKIRT = [96, 94, 92], PLASTER = [238, 237, 232];
const TINTS = [null, null, null, [226, 112, 36], [112, 30, 40], [126, 128, 134]];   // black (most), orange, burgundy, grey

const X0 = 0, X1 = 5.52, Y0 = 0, Y1 = 6.13, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const DOOR = [4.58, 5.39];
const BANDS = [[0, 1.0], [1.0, 1.35], [1.35, 1.7], [1.7, 2.05], [2.05, 2.38]];
const BLINDS = [[0.3, 1.42], [1.46, 2.58], [2.62, 3.74]];
// the plan's tables (0.4 m along x, 1.4 m along y), the chairs 0.41 m west of them
const TABLES = [[0.86, 1.27], [0.86, 3.07], [0.86, 4.87], [1.92, 1.27], [1.92, 3.07], [1.92, 4.87], [2.97, 1.31], [2.97, 3.11], [2.97, 4.9]];
// the portrait on the west wall: its box starts at y PY (its left edge seen from the room, the south side) and runs
// 1.1 m north, its bottom PZ over the floor; the machine's drawing south of it
const PY = 3.75, PZ = 1.06, MY = 4.75, MZ = 1.5;

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const inEll = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
const inPoly = (u, v, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ui, vi] = pts[i], [uj, vj] = pts[j];
    if ((vi > v) !== (vj > v) && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) c = !c;
  }
  return c;
};

// --- the portrait: u to the right as seen (north), v up, metres; null where the wall shows
const SKIN = [222, 160, 100], SKIN_D = [190, 124, 74], SKIN_L = [236, 186, 128], HAIR = [66, 38, 26], HAIR_L = [96, 58, 38];
const SUIT = [[96, 48, 32], [124, 66, 42], [70, 34, 24], [108, 56, 36]], OCHRE = [[226, 176, 108], [214, 156, 88], [234, 196, 136]];
const BODY = [[0.0, 0.0], [1.02, 0.0], [1.0, 0.18], [0.9, 0.34], [0.72, 0.43], [0.62, 0.5], [0.4, 0.5], [0.26, 0.42], [0.1, 0.3], [0.02, 0.16]];
const HEAD = [0.5, 0.8, 0.16, 0.23];
function portrait(u, v) {
  const n = Math.sin(u * 43 + v * 17) * Math.sin(u * 19 - v * 37) + Math.sin((u + v) * 53) * 0.5;
  const [cu, cv, ru, rv] = HEAD, du = (u - cu) / ru, dv = (v - cv) / rv;
  // the hair: over the top, combed back, a parting on his right; the sides short
  if (inEll(u, v, cu - 0.005, cv + 0.06, ru * 1.04, rv * 0.98) && (dv > 0.5 - Math.max(0, du) * 0.25 || (Math.abs(du) > 0.86 && dv > 0.1))) {
    if (Math.abs(du + 0.42) < 0.05 && dv > 0.55) return HAIR_L;                                         // the parting
    return n > 0.4 ? HAIR_L : HAIR;
  }
  if (inEll(u, v, cu, cv, ru, rv)) {
    for (const s of [-1, 1]) {
      const eu = s * 0.36, ev = 0.12;
      if (Math.abs(du - eu) < 0.16 && Math.abs(dv - ev) < 0.05) return Math.abs(du - eu) < 0.07 ? [70, 116, 170] : [246, 240, 232];   // the eyes
      if (Math.abs(du - eu) < 0.2 && Math.abs(dv - 0.3) < 0.05) return [74, 44, 30];                     // the brows
    }
    if (Math.abs(du - 0.04) < 0.07 && dv < 0.05 && dv > -0.32) return SKIN_D;                            // the nose's side
    if (dv < -0.5 && dv > -0.58 && Math.abs(du - 0.03) < 0.26) return [170, 92, 70];                    // the mouth
    if (du < -0.68 || dv < -0.84) return SKIN_D;                                                        // the shade
    return n > 0.5 ? SKIN_L : SKIN;
  }
  if (inEll(u, v, cu - ru * 0.98, cv, 0.03, 0.05)) return SKIN_D;                                     // the ear
  // the neck, the collar and the tie, the suit
  if (Math.abs(u - cu) < 0.08 && v > 0.44 && v < 0.6) return SKIN_D;
  if (inPoly(u, v, BODY)) {
    const dx = u - cu, vw = (v - 0.05) * 0.3;
    if (v > 0.05 && v < 0.5 && Math.abs(dx) < vw + 0.02) {
      if (Math.abs(dx) > vw) return SUIT[2];                                                            // the lapels' edge
      if (Math.abs(dx) < 0.03 + (v > 0.44 ? 0.01 : 0)) return n > 0.3 ? [246, 150, 50] : [232, 124, 30];   // the tie
      return [244, 242, 236];                                                                            // the shirt
    }
    if (v < 0.03 && Math.sin(u * 37) + Math.sin(u * 13) > 1.1) return null;
    const k = Math.floor((n + 1.5) * 1.4 + Math.sin(u * 23 - v * 29)) % SUIT.length;
    return SUIT[(k + SUIT.length) % SUIT.length];
  }
  // the ochre wash behind his shoulder and head, on his left (to the right as seen), its edge ragged
  if (u > 0.6 && u < 1.06 - v * 0.3 + Math.sin(v * 31) * 0.025 && v > 0.08 && v < 0.88 + Math.sin(u * 23) * 0.04) return OCHRE[(Math.floor((n + 2) * 2) + 3) % 3];
  return null;
}
// --- the machine: the tape across, curling up at both ends to two reels, the head's works over its middle; u, v as above,
// 0.66 m wide, 0.5 m high
const BIT = { 0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"] };
function machine(u, v) {
  const ink = [86, 62, 40], tape = [236, 204, 140], tapeD = [214, 172, 104];
  // the reels: discs at both ends, their spindles up
  for (const ru of [0.08, 0.58]) {
    if (Math.abs(u - ru) < 0.008 && v > 0.33 && v < 0.43) return [70, 70, 76];
    if (inEll(u, v, ru, 0.3, 0.07, 0.035)) return inEll(u, v, ru, 0.3, 0.055, 0.025) ? tapeD : ink;
  }
  // the tape: a band with the digits, its ends rising to the reels
  if (v > 0.06 && v < 0.15 && u > 0.04 && u < 0.62) {
    if (v < 0.068 || v > 0.142) return ink;
    const cell = Math.floor((u - 0.06) / 0.05), cu = (u - 0.06) - cell * 0.05;
    const digit = "0101101010"[cell];
    if (digit && cu > 0.012 && cu < 0.038) {
      const c = Math.floor((cu - 0.012) / 0.0087), r = 4 - Math.floor((v - 0.08) / 0.011);
      if (r >= 0 && r < 5 && BIT[digit][r][c] === "1") return ink;
    }
    return tape;
  }
  for (const [x, s] of [[0.04, 1], [0.62, -1]]) if (v >= 0.06 && v < 0.3 && Math.abs(u - (x + s * 0.0 - s * Math.sin((v - 0.06) * 6) * 0.02)) < 0.022) return v > 0.27 ? ink : tape;
  // the head and its works: a grey box over the tape, wheels, a little orange light on top
  if (u > 0.24 && u < 0.42 && v > 0.15 && v < 0.42) {
    if (inEll(u, v, 0.29, 0.25, 0.03, 0.03) || inEll(u, v, 0.37, 0.32, 0.028, 0.028)) return [96, 98, 108];
    if (Math.abs(u - 0.33) < 0.012 && v > 0.38) return [240, 140, 40];
    if (u < 0.25 || u > 0.41 || v > 0.41) return [70, 72, 80];
    return (Math.floor(u * 60) + Math.floor(v * 60)) % 3 ? [168, 170, 180] : [140, 142, 152];
  }
  // the ochre wash under it
  if (inEll(u, v, 0.33, 0.12, 0.34, 0.1)) return [234, 200, 146];
  return null;
}

export function makeTuring(M) {
  const T = v => v * M;
  let boxes = [];
  const B = (x0, x1, y0, y1, z0, z1, rgb, extra = {}) => boxes.push({ b: [T(Math.min(x0, x1)), T(Math.min(y0, y1)), T(Math.max(x0, x1)), T(Math.max(y0, y1)), T(Math.min(z0, z1)), T(Math.max(z0, z1))], rgb, ...extra });
  const whole = (extra = {}) => { const p = { ...boxMesh(boxes), ...extra }; boxes = []; return p; };
  const box = (x0, x1, y0, y1, z0, z1, c, extra = {}) => ({ kind: "box", b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)], c, cut: 0, ...extra });
  const solids = [], walls = [], blockers = [], flats = [], chairs = [];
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
  const paint = (cols, rows, p, colour, put) => {
    for (let r = 0; r < rows; r++) {
      let start = 0, cur = null;
      for (let c = 0; c <= cols; c++) {
        const col = c < cols ? colour((c + 0.5) * p, (r + 0.5) * p) : null;
        const same = col && cur && col[0] === cur[0] && col[1] === cur[1] && col[2] === cur[2];
        if (!same) { if (cur) put(start * p, c * p, r * p, (r + 1) * p, cur); start = c; cur = col; }
      }
    }
  };

  // --- the floor: big dark tiles (60 cm), mottled a little, their seams darker
  flats.push({ b: [T(WF), T(NF), T(EF), T(SF)], c: "#57514d" });
  const fr = seeded(41);
  for (let x = WF; x < EF - 0.05; x += 0.6) for (let y = NF; y < SF - 0.05; y += 0.6) {
    if (fr() < 0.45) flats.push({ b: [T(x + 0.1 + fr() * 0.2), T(y + 0.08 + fr() * 0.2), T(Math.min(EF, x + 0.35 + fr() * 0.2)), T(Math.min(SF, y + 0.3 + fr() * 0.2))], c: fr() < 0.5 ? "#5d5752" : "#514b47" });
  }
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(SF)], c: "#48433f" });
  for (let y = NF + 0.6; y < SF; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#48433f" });

  // --- the walls' linings
  walls.push(
    box(WF, WF + L, NF, SF, 0, 1, "#eeece6", { wall: true, n: [-1, 0] }),
    box(EF - L, EF, NF, SF, 0, 1, "#f2f2ef", { wall: true, n: [1, 0] }),
    box(WF + L, EF - L, NF, NF + L, 0, 1, "#eeece6", { wall: true, n: [0, -1] }),
    box(WF + L, DOOR[0], SF - L, SF, 0, 1, "#eeece6", { wall: true, n: [0, 1] }),
    box(DOOR[1], EF - L, SF - L, SF, 0, 1, "#eeece6", { wall: true, n: [0, 1] }),
  );

  // --- the west wall: the portrait, the machine's drawing, the projector hung in front of them
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    // (seen from the room the wall runs to the left as y grows: u -> y = start - u)
    paint(Math.round(1.12 / 0.02), Math.round(1.12 / 0.02), 0.02, portrait, (u0, u1, z0, z1, c) => at(PY - u1, PY - u0, PZ + z0, PZ + z1, 0.001, 0.0025, c));
    paint(Math.round(0.66 / 0.012), Math.round(0.46 / 0.012), 0.012, machine, (u0, u1, z0, z1, c) => at(MY - u1, MY - u0, MZ + z0, MZ + z1, 0.001, 0.0025, c));
    const py = 2.12;                                                                                  // (north of his face, as in the photo)
    at(py - 0.03, py + 0.03, 2.27, 2.38, 0.36, 0.4, [60, 60, 64]);                                   // the projector's rod
    at(py - 0.17, py + 0.17, 2.14, 2.27, 0.24, 0.54, [238, 238, 236]);                               // its body
    at(py - 0.12, py - 0.04, 2.17, 2.24, 0.54, 0.56, [60, 66, 76]);                                  // the lens
    onWall([-1, 0]);
  }
  // --- the north wall: the blinds; at the east end the notices, the remote, the sanitiser, the shelf; the dome camera
  {
    const f = NF + L, at = (u0, u1, z0, z1, d0, d1, c) => B(u0, u1, f + d0, f + d1, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(WF + L, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    windowParts(at, BLINDS[0][0], BLINDS[BLINDS.length - 1][1], 0.001);   // the windows, floor to ceiling, the grey blinds down (windows.js)
    at(3.86, 4.06, 1.48, 1.76, 0.001, 0.003, [250, 250, 248]);                                       // a notice
    for (let z = 1.54; z < 1.72; z += 0.03) at(3.89, 4.03, z, z + 0.008, 0.003, 0.004, [110, 110, 114]);
    at(4.12, 4.2, 1.36, 1.49, 0.001, 0.02, [246, 246, 244]);                                         // the remote's holder
    at(3.88, 3.98, 1.02, 1.24, 0.001, 0.09, [246, 246, 246]);                                        // the sanitiser
    at(3.91, 3.95, 0.98, 1.02, 0.03, 0.06, [200, 200, 204]);
    at(3.8, 4.1, 0.86, 0.88, 0.001, 0.13, [28, 28, 31]);                                             // the shelf
    at(3.85, 3.91, 0.88, 1.0, 0.03, 0.09, [80, 150, 110]);
    at(0.12, 0.24, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]);                                         // the dome camera
    at(0.15, 0.21, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    onWall([0, -1]);
  }
  // --- the whiteboard wall: white, smudged grey by the markers (wiped patches), the sockets
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => B(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, SF, 0, 2.38, 0, 0.001, [246, 246, 243]);
    at(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    const r = seeded(13);
    for (let k = 0; k < 140; k++) {
      const u = 0.5 + r() * 4.8, z = 0.8 + r() * 1.4, w = 0.03 + r() * 0.12, h = 0.01 + r() * 0.03;
      at(u, u + w, z, z + h, 0.001, 0.0018, r() < 0.5 ? [236, 236, 233] : [229, 229, 226]);
    }
    for (const y of [2.2, 4.35]) { at(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); at(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]); at(y + 0.1, y + 0.13, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]); }
    onWall([1, 0]);
  }
  // --- the south wall: plaster, the skirting, the door's white frame, a socket by it
  {
    const f = SF - L, at = (x0, x1, z0, z1, d0, d1, c) => B(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + L, DOOR[0], 0, 2.38, 0, 0.001, PLASTER);
    at(WF + L, DOOR[0] - 0.07, 0, 0.08, 0.001, 0.008, SKIRT);
    at(DOOR[0] - 0.07, DOOR[0], 0, 2.12, 0.001, 0.025, [248, 248, 246]);
    at(4.3, 4.38, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    onWall([0, 1]);
    at(DOOR[1], EF - L, 0, 2.38, 0, 0.001, PLASTER);
    at(DOOR[1], DOOR[1] + 0.06, 0, 2.12, 0.001, 0.025, [248, 248, 246]);
    onWall([0, 1]);
  }

  // --- the training tables, as in Donald Knuth (knuth.js): a white top on two white legs on castors, the panel on the
  // side away from the class; a laptop in front of each chair
  const table = (tx, ty, w, d, panel, h = 0.73) => {
    const x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2;
    B(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const y of [y0 + 0.06, y1 - 0.1]) {
      B(x0 + 0.02, x1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG);
      for (const x of [x0 + 0.03, x1 - 0.07]) B(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
      B(tx - 0.02, tx + 0.02, y + 0.005, y + 0.035, 0.085, h - 0.06, LEG);
      B(x0 + 0.04, x1 - 0.04, y - 0.005, y + 0.045, h - 0.06, h - 0.03, LEG);
      const out = y < ty ? y - 0.017 : y + 0.045;
      B(tx - 0.04, tx + 0.04, out, out + 0.012, h - 0.13, h - 0.05, KNOB);
    }
    const px = panel > 0 ? x1 - 0.04 : x0 + 0.025;
    B(px, px + 0.015, y0 + 0.13, y1 - 0.13, 0.26, h - 0.06, PANEL);
  };
  const laptop = (lx, ly, face, h = 0.73) => {
    // face -1: the sitter west of it (the lid on its east side), +1 east
    const lap = { at: [T(lx), T(ly)], user: [T(lx) + face * 0.6, T(ly)], on: false }, s = -face;
    macbook(B, lx, ly, h, s > 0 ? "e" : "w", { lap });                                     // a MacBook (laptop.js)
    return lap;
  };
  const rnd = seeded(1912);
  for (const [tx, ty] of TABLES) {
    table(tx, ty, 0.4, 1.4, 1);
    solids.push(whole({ laps: [laptop(tx - 0.05, ty - 0.35, -1), laptop(tx - 0.05, ty + 0.35, -1)] }));
    block(tx - 0.2, tx + 0.2, ty - 0.7, ty + 0.7);
    for (const dy of [-0.35, 0.35]) chairs.push({ ci: T(tx - 0.41), cj: T(ty + dy), L: T(0.38), D: T(0.38), tint: TINTS[Math.floor(rnd() * TINTS.length)] });
  }
  // the teacher's table at the front by the north wall, the grey mesh chair behind it (east); on it the green box of
  // tissues, the brown cloth, the marker, the laptop looking east; the bin by the front wall
  {
    const tx = 4.27, ty = 1.11, h = 0.73;
    table(tx, ty, 0.5, 1.0, -1);
    B(tx - 0.2, tx - 0.06, ty - 0.45, ty - 0.2, h, h + 0.1, [110, 170, 120]);
    B(tx - 0.16, tx - 0.1, ty - 0.37, ty - 0.28, h + 0.1, h + 0.13, [250, 250, 250]);
    B(tx - 0.18, tx + 0.04, ty + 0.2, ty + 0.44, h, h + 0.012, [112, 86, 62]);                      // the cloth
    B(tx - 0.12, tx - 0.02, ty + 0.3, ty + 0.32, h + 0.012, h + 0.03, [30, 30, 34]);                 // the marker on it
    solids.push(whole({ laps: [laptop(tx + 0.05, ty - 0.02, 1)] }));
    block(tx - 0.25, tx + 0.25, ty - 0.5, ty + 0.5);
    chairs.push({ ci: T(4.94), cj: T(ty), L: T(0.38), D: T(0.38), tint: [126, 128, 134] });
    const bx = 5.27, by = 2.45;
    B(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12, 0, 0.36, [24, 24, 27]);
    B(bx - 0.1, bx + 0.1, by - 0.1, by + 0.1, 0.36, 0.365, [56, 56, 60]);
    solids.push(whole());
    block(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12);
  }

  return { solids: [...solids, ...walls], flats, blockers, chairs, area: [T(X0), T(Y0), T(X1), T(Y1)] };
}
