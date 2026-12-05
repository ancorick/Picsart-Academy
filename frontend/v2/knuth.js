// Аудитория Donald Knuth (the plan's Classroom 3 on the second floor) for v2, as in its photos (docs/donald-knuth).
// Sizes in metres; the room is x 17.76..24.9, y 0..6.13 (since its renovation its east wall stands in line with the
// partition across the hallway's east end); the way in is the glass door at the east end of its south side.
// - the class looks east, at the whiteboard wall (white paint the markers write on, hatching drawn in marker at both
//   ends, a word scribbled by the south one; the sockets low on it);
// - the north wall: the windows behind three dark grey roller blinds; the column by the west corner standing out of
//   it, the narrow recess between the column and the west wall (the room's "pit", as in its photo); at the east end
//   the notices, the intercom, the air conditioner's remote, the sanitiser and the small black shelf, the dome camera;
// - the west wall: the portrait of Donald Knuth painted on it (white hair, glasses, the orange-brown-red patterned shirt,
//   the navy sleeve of the arm raised to his face, something small in his fingers, the lanyard and the badge), his
//   name in an arc round his head, the light rays painted on the wall south of him; the projector by it, high up;
// - the south side: the glass partition in its black frame, frosted in a wide band and a narrow one over it, the glass
//   door at the east end with its long black handle, "DONALD KNUTH" on the glass by it;
// - 12 folding training tables (white tops, white legs on castors, the white modesty panel on the side away from
//   the class, the grey hinge knobs) in 4 columns x 3 rows, two nesting chairs behind each (white frames, grey mesh,
//   chair.js), a laptop in front of each chair while someone sits there; the teacher's table at the front by the
//   north wall, the black office chair behind it, the tissues, the bin;
// - the floor big dark grey tiles, a dark skirting.
// Holes and scrapes in the real walls are left out. The room's walls are 1 m high; their linings rise and sink with
// the camera like the outer walls, what is on them shows while they stand up to it (decal.js). Every piece of
// furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";
import { windowParts } from "./windows.js";
import { pane, FROST } from "./glass.js";

const WHITE = [240, 240, 238],
  LEG = [232, 232, 230],
  CASTER = [40, 40, 44],
  KNOB = [92, 94, 100],
  PANEL = [234, 234, 232];
const FRAME = [26, 26, 29],
  SKIRT = [92, 90, 88];

// the room (the inner faces of its walls; the glass stands on the line y 6.13)
const X0 = 17.76,
  X1 = 24.9,
  Y1 = 6.13,
  FACE = 0.07,
  L = 0.015;
const WF = X0 + FACE,
  EF = X1 - FACE,
  NF = FACE,
  G0 = 6.1,
  G1 = 6.16;
const BANDS = [
  [0, 1.0],
  [1.0, 1.35],
  [1.35, 1.7],
  [1.7, 2.05],
  [2.05, 2.38],
];
// the column standing out of the north wall by the west corner, the recess between it and the west wall
const COL = [18.4, 19.0],
  COL_D = 0.56;
const BLINDS = [
  [19.18, 20.38],
  [20.42, 21.62],
  [21.66, 22.86],
];
// what is by the east wall, measured from it: the door, the things at the north wall's east end, the teacher's corner
const ex = d => X1 - d;
const DOOR = [ex(1.23), ex(0.13)];
// the tables (the plan's middles: 0.4 m wide along x, 1.4 m long along y), the chairs 0.41 m west of them
const TCOLS = [18.7, 19.75, 20.81, 21.87],
  TROWS = [1.31, 3.11, 4.9];
// the mural on the west wall: where the portrait's box starts (its left edge seen from the room, the south side; it
// runs 1.33 m to the north) and how high its bottom is
const MURAL_Y = 3.62,
  MURAL_Z = 0.62,
  MURAL_S = 1.15; // (MURAL_S: the portrait drawn 1.15 times its shapes' size)

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// pixel letters 5 wide, 7 high
const GLYPH = {
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// --- the portrait, as colours over its box: u from its left edge (as seen), v up from its bottom, metres; null where
// the wall shows. Shapes from the photo, the shirt in painted strokes.
const inEll = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
const inPoly = (u, v, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ui, vi] = pts[i],
      [uj, vj] = pts[j];
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) c = !c;
  }
  return c;
};
// distance from (u, v) to the segment a-b
/** @param {number} u  @param {number} v  @param {number[]} a  @param {number[]} b */
const segD = (u, v, [au, av], [bu, bv]) => {
  const du = bu - au,
    dv = bv - av,
    t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)));
  return Math.hypot(u - au - t * du, v - av - t * dv);
};
const SHIRT = [
  [214, 124, 40],
  [184, 78, 30],
  [132, 46, 28],
  [238, 178, 72],
  [98, 36, 30],
  [204, 100, 36],
  [226, 150, 52],
];
const SKIN = [226, 178, 146],
  SKIN_D = [196, 144, 114],
  SKIN_L = [238, 196, 166],
  HAIR = [240, 240, 236],
  HAIR_D = [204, 204, 200];
const NAVY = [42, 52, 84],
  NAVY_L = [62, 76, 116];
const TORSO = [
  [0.0, 0.0],
  [0.86, 0.0],
  [0.9, 0.2],
  [0.84, 0.55],
  [0.74, 0.66],
  [0.56, 0.78],
  [0.38, 0.79],
  [0.16, 0.72],
  [0.04, 0.62],
  [-0.02, 0.4],
];
const ELBOW = [1.02, 0.32],
  SHOULDER = [0.74, 0.6],
  WRIST = [0.93, 0.84];
const HEAD = [0.46, 1.13];
function portrait(u, v) {
  const n = Math.sin(u * 37 + v * 11) * Math.sin(u * 13 - v * 29) + Math.sin((u + v) * 61) * 0.4; // a painted texture
  // the hand: the palm, the fingers up, the small thing between thumb and finger
  if (inEll(u, v, 0.915, 0.965, 0.07, 0.085)) return n > 0.3 ? SKIN_L : n < -0.6 ? SKIN_D : SKIN;
  for (const [a, b] of [
    [
      [0.88, 1.02],
      [0.86, 1.13],
    ],
    [
      [0.92, 1.03],
      [0.925, 1.16],
    ],
    [
      [0.955, 1.0],
      [0.975, 1.12],
    ],
  ])
    if (segD(u, v, a, b) < 0.016) return SKIN;
  if (u > 0.82 && u < 0.87 && v > 0.99 && v < 1.06) return [150, 156, 128];
  // the forearm in the navy sleeve, from the elbow up to the wrist
  if (segD(u, v, ELBOW, WRIST) < 0.065) return n > 0.4 ? NAVY_L : NAVY;
  // the head: hair round the back and the top, the face turned to the hand, the ear, the glasses, the eye, the mouth
  const [hu, hv] = HEAD;
  const face = inEll(u, v, hu + 0.02, hv, 0.15, 0.2);
  if (face) {
    if (
      u > hu + 0.035 &&
      u < hu + 0.15 &&
      Math.abs(v - (hv + 0.04)) < 0.042 &&
      (Math.abs(v - (hv + 0.04)) > 0.03 || Math.abs(u - (hu + 0.035)) < 0.012 || Math.abs(u - (hu + 0.15)) < 0.012)
    )
      return [60, 54, 50]; // the glasses' rim
    if (Math.abs(u - (hu + 0.1)) < 0.014 && Math.abs(v - (hv + 0.04)) < 0.01) return [70, 60, 56]; // the eye
    if (u > hu + 0.08 && u < hu + 0.14 && Math.abs(v - (hv - 0.1)) < 0.007) return [168, 104, 90]; // the mouth
    if (Math.abs(u - (hu - 0.06)) < 0.025 && Math.abs(v - hv) < 0.045) return SKIN_D; // the ear
    return u < hu - 0.04 ? SKIN_D : n > 0.5 ? SKIN_L : SKIN;
  }
  if (
    u > hu + 0.15 &&
    u < hu + 0.2 &&
    v > hv - 0.04 &&
    v < hv + 0.03 &&
    inEll(u, v, hu + 0.15, hv - 0.005, 0.04, 0.035)
  )
    return SKIN; // the nose
  if (inEll(u, v, hu - 0.02, hv + 0.03, 0.2, 0.25) && u < hu + 0.1) return n > 0.2 ? HAIR : HAIR_D; // the hair
  // the neck, the navy collar
  if (u > hu - 0.08 && u < hu + 0.08 && v > 0.78 && v < 0.95) return v < 0.86 && n > -0.2 ? NAVY : SKIN_D;
  // the lanyard down to the badge, the badge
  const badge = u > 0.6 && u < 0.78 && v > 0.24 && v < 0.36;
  if (badge)
    return u > 0.62 && u < 0.76 && v > 0.27 && v < 0.33 && Math.round((v - 0.27) / 0.012) % 2 === 0
      ? [70, 74, 80]
      : [214, 218, 220];
  if (segD(u, v, [0.4, 0.8], [0.63, 0.36]) < 0.009 || segD(u, v, [0.53, 0.8], [0.74, 0.36]) < 0.009)
    return [236, 236, 232];
  // the upper arm (the shirt's sleeve, out to the elbow) and the shirt
  if (segD(u, v, SHOULDER, ELBOW) < 0.11 || inPoly(u, v, TORSO)) {
    if (v < 0.05 && Math.sin(u * 90) > 0.2) return null; // its painted bottom edge
    const k = Math.floor((n + 1.4) * 2.5 + Math.sin(u * 23 - v * 17) * 1.5) % SHIRT.length;
    return SHIRT[(k + SHIRT.length) % SHIRT.length];
  }
  return null;
}

export function makeKnuth(M) {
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
  const whole = (extra = {}) => {
    const p = { ...boxMesh(boxes), ...extra };
    boxes = [];
    return p;
  };
  const box = (x0, x1, y0, y1, z0, z1, c, extra = {}) => ({
    kind: "box",
    b: [T(x0), T(y0), T(x1), T(y1), T(z0), T(z1)],
    c,
    cut: 0,
    ...extra,
  });
  const solids = [],
    walls = [],
    blockers = [],
    flats = [],
    chairs = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });
  // what was put on a wall (the boxes so far), cut into the bands of height, one decal a band
  const onWall = n => {
    const all = boxes;
    boxes = [];
    for (const [z0, z1] of BANDS) {
      for (const bx of all) {
        const lo = Math.max(bx.b[4], T(z0)),
          hi = Math.min(bx.b[5], T(z1));
        if (hi > lo + 1e-6) boxes.push({ ...bx, b: [bx.b[0], bx.b[1], bx.b[2], bx.b[3], lo, hi] });
      }
      if (boxes.length) {
        solids.push(decal(boxes, n, T(0.01)));
        boxes = [];
      }
    }
  };
  // a picture given as colours over cells (cols x rows, cell p metres, u right as seen, v up): runs of one colour along a
  // row merged into one box; put(u0, u1, z0, z1, rgb) places it
  const paint = (cols, rows, p, colour, put) => {
    for (let r = 0; r < rows; r++) {
      let start = 0,
        cur = null;
      for (let c = 0; c <= cols; c++) {
        const col = c < cols ? colour((c + 0.5) * p, (r + 0.5) * p) : null;
        const same = col && cur && col[0] === cur[0] && col[1] === cur[1] && col[2] === cur[2];
        if (!same) {
          if (cur) put(start * p, c * p, r * p, (r + 1) * p, cur);
          start = c;
          cur = col;
        }
      }
    }
  };

  // --- the floor: big dark grey tiles (60 cm), their seams darker
  flats.push({ b: [T(WF), T(NF), T(EF), T(G0)], c: "#5f5b57" });
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(G0)], c: "#524e4b" });
  for (let y = NF + 0.6; y < G0; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#524e4b" });
  flats.push({ b: [T(WF), T(NF), T(COL[0]), T(COL_D)], c: "#57534f" }); // the recess, in its shade

  // --- the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js), the column
  // (the glass on the south line is a pane, below)
  const N = { wall: true, n: [0, -1] };
  walls.push(
    box(WF + L, COL[0], NF, NF + L, 0, 1, "#d8d6d0", N), // the recess's back
    box(COL[0], COL[1], NF, COL_D, 0, 1, "#eeece6", N), // the column
    box(COL[1], EF - L, NF, NF + L, 0, 1, "#ecebe6", N), // the north wall
    box(WF, WF + L, NF, G0, 0, 1, "#ebe9e3", { wall: true, n: [-1, 0] }), // the west wall
    box(EF - L, EF, NF, G0, 0, 1, "#f5f5f3", { wall: true, n: [1, 0] }), // the whiteboard wall
  );
  block(WF, COL[1], NF, COL_D);

  // --- the west wall: the mural (the rays, the portrait, the name round the head), the projector high up by it
  {
    const f = WF + L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    const BASE = [232, 230, 224];
    at(NF, G0, 0, 2.38, 0, 0.001, BASE); // the skin
    at(NF, G0, 0, 0.08, 0.001, 0.008, SKIRT); // the skirting
    // (seen from the room the wall runs to the left as y grows: u of the picture -> y = MURAL_Y - u)
    const y = u => MURAL_Y - u,
      put = (u0, u1, z0, z1, c) => at(y(u1), y(u0), MURAL_Z + z0, MURAL_Z + z1, 0.001, 0.0025, c);
    // the rays: pale beams across the wall from the south, meeting at the portrait, a grey shade along each
    const beams = [
      {
        pts: [
          [-2.5, 1.5],
          [-2.5, 1.18],
          [0.02, 0.62],
          [0.02, 0.8],
        ],
        c: [248, 247, 244],
      },
      {
        pts: [
          [-2.5, 1.12],
          [-2.5, 1.0],
          [0.02, 0.56],
          [0.02, 0.6],
        ],
        c: [210, 208, 202],
      },
      {
        pts: [
          [-2.5, 0.78],
          [-2.5, 0.42],
          [0.02, 0.36],
          [0.02, 0.5],
        ],
        c: [247, 246, 242],
      },
      {
        pts: [
          [-2.5, 0.36],
          [-2.5, 0.26],
          [0.02, 0.3],
          [0.02, 0.33],
        ],
        c: [212, 210, 204],
      },
      {
        pts: [
          [-1.7, 1.52],
          [-1.25, 1.52],
          [0.04, 0.98],
          [0.04, 0.9],
        ],
        c: [244, 243, 239],
      },
    ];
    const ox = 2.5,
      p = 0.04;
    paint(
      Math.round(2.56 / p),
      Math.round(1.56 / p),
      p,
      (u, v) => {
        for (const b of beams) if (inPoly(u - ox, v, b.pts)) return b.c;
        return null;
      },
      (u0, u1, z0, z1, c) => put(u0 - ox, u1 - ox, z0, z1, c),
    );
    // the portrait (on the rays: one layer further out)
    const put2 = (u0, u1, z0, z1, c) => at(y(u1), y(u0), MURAL_Z + z0, MURAL_Z + z1, 0.0025, 0.004, c);
    const S = MURAL_S;
    paint(Math.round((1.16 * S) / 0.02), Math.round((1.38 * S) / 0.02), 0.02, (u, v) => portrait(u / S, v / S), put2);
    // "DONALD KNUTH" in an arc round the head, from below its left up over it, the letters' tops outwards
    const text = "DONALD KNUTH",
      q = 0.011 * S,
      R = 0.31 * S,
      from = (240 / 180) * Math.PI,
      hu = HEAD[0] * S,
      hv = HEAD[1] * S;
    const cells = Math.ceil((R + 8 * q) / q) + 1;
    for (let a = -cells; a <= cells; a++)
      for (let b = -cells; b <= cells; b++) {
        const du = a * q,
          dv = b * q,
          r = Math.hypot(du, dv);
        if (r < R || r >= R + 7 * q) continue;
        let th = Math.atan2(dv, du);
        if (th < 0) th += 2 * Math.PI;
        const s = (from - th) * (R + 3.5 * q),
          col = Math.floor(s / q);
        if (s < 0) continue;
        const k = Math.floor(col / 6),
          cx = col % 6,
          row = 6 - Math.floor((r - R) / q);
        if (k >= text.length || cx > 4) continue;
        if (GLYPH[text[k]][row][cx] === "1")
          put2(hu + du - q / 2, hu + du + q / 2, hv + dv - q / 2, hv + dv + q / 2, [74, 72, 70]);
      }
    // the projector, hung from the ceiling by the wall: its rod, the white body, the lens looking east
    const py = 2.0;
    at(py - 0.03, py + 0.03, 2.27, 2.38, 0.56, 0.6, [60, 60, 64]); // the rod
    at(py - 0.17, py + 0.17, 2.14, 2.27, 0.44, 0.74, [238, 238, 236]); // the body
    at(py + 0.04, py + 0.12, 2.17, 2.24, 0.74, 0.76, [60, 66, 76]); // the lens
    onWall([-1, 0]);
  }

  // --- the north wall: the recess (only its skirting), the column's skirting; the three roller blinds on the windows
  // (their roller boxes at the top, the dark channels between them); at the east end the notices, the intercom, the
  // air conditioner's remote, the sanitiser and the small black shelf with its bottles, the dome camera in the corner
  {
    const f = NF + L,
      at = (u0, u1, z0, z1, d0, d1, c, y = f) => B(u0, u1, y + d0, y + d1, z0, z1, c);
    at(WF + L, COL[0], 0, 2.38, 0, 0.001, [216, 214, 208]);
    at(WF + L, COL[0], 0, 0.08, 0.001, 0.008, SKIRT);
    onWall([0, -1]);
    at(COL[0], COL[1], 0, 2.38, 0, 0.001, [238, 236, 230], COL_D); // the column's face
    at(COL[0], COL[1], 0, 0.08, 0.001, 0.008, SKIRT, COL_D);
    onWall([0, -1]);
    at(COL[1], EF - L, 0, 2.38, 0, 0.001, [236, 235, 230]);
    at(COL[1], EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    windowParts(at, BLINDS[0][0], BLINDS[BLINDS.length - 1][1], 0.001); // the windows, floor to ceiling, the grey blinds down (windows.js)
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
    at(ex(0.83), ex(0.49), 0.86, 0.88, 0.001, 0.13, [28, 28, 31]); // the shelf
    at(ex(0.78), ex(0.72), 0.88, 1.0, 0.03, 0.09, [80, 150, 110]);
    at(ex(0.65), ex(0.53), 0.88, 0.94, 0.02, 0.1, [190, 190, 194]);
    at(ex(0.25), ex(0.13), 2.24, 2.34, 0.001, 0.1, [244, 244, 242]); // the dome camera
    at(ex(0.22), ex(0.16), 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    onWall([0, -1]);
  }

  // --- the whiteboard wall: white, glossy; marker hatching at both ends (rows of slanted strokes), a scribbled word by
  // the south one, the sockets
  {
    const f = EF - L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, G0, 0, 2.38, 0, 0.001, [247, 247, 245]);
    at(NF, G0, 0, 0.08, 0.001, 0.008, SKIRT);
    at(NF, G0, 2.2, 2.38, 0.001, 0.002, [238, 238, 234]);
    // hatching: strokes leaning, each a stair of small squares (seen from the room y runs to the right)
    const hatch = (y0, y1, z0, z1, ink) => {
      for (let s = y0; s < y1; s += 0.075) {
        for (let k = 0; k < 14; k++) {
          const yy = s + k * 0.018,
            zz = z0 + k * 0.045;
          if (yy > y1 || zz > z1) break;
          at(yy, yy + 0.014, zz, zz + 0.04, 0.001, 0.002, ink);
        }
      }
    };
    hatch(0.35, 1.05, 0.95, 1.75, [150, 152, 160]);
    hatch(5.15, 5.95, 0.9, 1.9, [140, 144, 152]);
    // the word: a few letters' strokes
    const r = seeded(9);
    for (let u = 5.32, k = 0; k < 16; k++) {
      const w = 0.012,
        h = 0.03 + r() * 0.07;
      at(u, u + w, 1.36 + r() * 0.02, 1.36 + h, 0.002, 0.003, [90, 92, 100]);
      u += 0.014 + (k % 4 === 3 ? 0.03 : 0.004);
    }
    for (const y of [2.3, 4.3]) {
      at(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [160, 160, 164]);
      at(y + 0.1, y + 0.13, 0.32, 0.36, 0.015, 0.016, [160, 160, 164]);
    }
    onWall([1, 0]);
  }

  // --- the glass (glass.js, the same from both sides): its black frame (the rails, the posts between the panes, the
  // thick ones by the door), the frosted band and the narrow one over it, the door's long handle, the room's name on the
  // glass by the door
  {
    const x0 = DOOR[0] - 0.12,
      len = 71 * 0.016;
    solids.push(
      pane(M, {
        ax: 1,
        c: (G0 + G1) / 2,
        lo: WF + L,
        hi: EF - L,
        t: G1 - G0,
        n: [0, 1],
        bands: [
          { z0: 0.3, z1: 1.25, c: FROST },
          { z0: 1.38, z1: 1.52, c: FROST },
        ],
        bottom: 0.05,
        topRail: 0.06,
        posts: [
          ...[19.25, 20.75, 22.25].map(x => [x - 0.02, x + 0.02]),
          [DOOR[0] - 0.05, DOOR[0]],
          [DOOR[1], DOOR[1] + 0.04],
        ],
        handles: [{ u: DOOR[0] + 0.0925, z0: 0.75, z1: 1.7 }],
        texts: [{ text: "DONALD KNUTH", u0: x0 - len, u1: x0, top: 1.6, q: 0.016, c: [246, 248, 248] }],
      }),
    );
  }

  // --- the training tables: a white top on two white legs at its ends (a foot across on two castors, a column, an arm
  // under the top, the grey hinge knob outside), the white panel along the side away from the class; a laptop in
  // front of each chair, open while someone sits there (the lid up on the far side)
  const table = (tx, ty, w, d, panel, h = 0.73) => {
    const x0 = tx - w / 2,
      x1 = tx + w / 2,
      y0 = ty - d / 2,
      y1 = ty + d / 2;
    B(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const y of [y0 + 0.06, y1 - 0.1]) {
      B(x0 + 0.02, x1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG); // the foot
      for (const x of [x0 + 0.03, x1 - 0.07]) B(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
      B(tx - 0.02, tx + 0.02, y + 0.005, y + 0.035, 0.085, h - 0.06, LEG); // the column
      B(x0 + 0.04, x1 - 0.04, y - 0.005, y + 0.045, h - 0.06, h - 0.03, LEG); // the arm
      const out = y < ty ? y - 0.017 : y + 0.045;
      B(tx - 0.04, tx + 0.04, out, out + 0.012, h - 0.13, h - 0.05, KNOB); // the knob
    }
    const px = panel > 0 ? x1 - 0.04 : x0 + 0.025;
    B(px, px + 0.015, y0 + 0.13, y1 - 0.13, 0.26, h - 0.06, PANEL); // the panel
  };
  const laptop = (lx, ly, h = 0.73) => {
    // opening to the west (the sitter there), the lid on its east side
    const lap = { at: [T(lx), T(ly)], user: [T(lx) - 0.6, T(ly)], on: false };
    macbook(B, lx, ly, h, "e", { lap }); // a MacBook (laptop.js)
    return lap;
  };
  const rnd = seeded(2026);
  for (const tx of TCOLS)
    for (const ty of TROWS) {
      table(tx, ty, 0.4, 1.4, 1);
      const laps = [laptop(tx - 0.05, ty - 0.35), laptop(tx - 0.05, ty + 0.35)];
      solids.push(whole({ laps }));
      block(tx - 0.2, tx + 0.2, ty - 0.7, ty + 0.7);
      for (const dy of [-0.35, 0.35])
        chairs.push({ ci: T(tx - 0.41), cj: T(ty + dy), L: T(0.38), D: T(0.38), style: "nest", black: rnd() < 0.25 });
    }
  // the teacher's table (0.5 x 1.0 m) at the front by the north wall, the black office chair behind it (east), the
  // panel towards the class; on it the green box of tissues, the laptop (looking east, at the teacher), a marker
  {
    const tx = ex(1.17),
      ty = 0.97,
      h = 0.73;
    table(tx, ty, 0.5, 1.0, -1);
    B(tx - 0.2, tx - 0.06, ty - 0.45, ty - 0.2, h, h + 0.1, [110, 170, 120]); // the tissues
    B(tx - 0.16, tx - 0.1, ty - 0.37, ty - 0.28, h + 0.1, h + 0.13, [250, 250, 250]);
    const lx = tx + 0.05,
      ly = ty + 0.1,
      lap = { at: [T(lx), T(ly)], user: [T(lx) + 0.6, T(ly)], on: false };
    macbook(B, lx, ly, h, "w", { lap }); // a MacBook (laptop.js)
    B(tx - 0.05, tx + 0.09, ty + 0.36, ty + 0.375, h, h + 0.015, [40, 70, 170]); // the marker
    solids.push(whole({ laps: [lap] }));
    block(tx - 0.25, tx + 0.25, ty - 0.5, ty + 0.5);
    chairs.push({ ci: T(ex(0.49)), cj: T(ty), L: T(0.38), D: T(0.38) });
    // the bin: black, round-ish, by the wall behind the teacher
    const bx = ex(0.31),
      by = 1.62;
    B(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12, 0, 0.36, [24, 24, 27]);
    B(bx - 0.1, bx + 0.1, by - 0.1, by + 0.1, 0.36, 0.365, [56, 56, 60]);
    solids.push(whole());
    block(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12);
  }

  return {
    solids: [...solids, ...walls],
    flats,
    blockers,
    chairs,
    area: [T(X0), T(0), T(X1), T(Y1)],
    // the glass on the room's south line (x from, to, y): the plan's glass items there are not drawn (they still keep
    // people out, the door lets them through)
    glassLine: [T(X0), T(X1 + 0.1), T(Y1)],
  };
}
