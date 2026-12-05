// @ts-nocheck  (not typed yet: 5 places the type checker cannot follow. To take it on: remove this line, npm run types)
// Аудитория William Shockley (the plan's Classroom 5 on the second floor) for v2, as in its photos
// (docs/william-shockley). Sizes in metres; the room is x 0..4.45, y 9.24..18.09; the way in is the door at the east end
// of the north wall (x 3.53..4.34).
// - a long room, the class looks south along it, at the white front wall; two columns of tables with the aisle between
//   them (the plan had them along the room, the photos across it), the teacher's table at the front of the east one;
// - the north wall (behind the class): the painting of the three men of the transistor, side by side, as busts: on the
//   left the younger one with dark hair combed back and round glasses, in a blue suit with a white shirt and a dark
//   tie; in the middle, a little behind them, the bald one with glasses, white hair at the sides, in a brown jacket over
//   an orange shirt; on the right the white-haired one with the white moustache, smiling, in a dark suit with a light
//   blue shirt; each one's name written small by him; the door at its east end, in a white frame;
// - the walls white plaster, a dark grey skirting, the black grilles of the air high up by the front, the sockets;
// - the tables white tops with a brown edge on black square frames (a loop at each end), two black office chairs behind
//   each (app.js draws them as every office chair), a laptop in front of each chair while someone sits there; on the
//   teacher's table the box of tissues, the blue glass cleaner, the orange plug, the power bank, a pen; the bin in the
//   corner by it;
// - the floor big dark tiles, a little mottled.
// The walls' linings rise and sink with the camera like the outer walls; what is on them shows while they stand up to it
// (decal.js). Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";

const TOP = [242, 242, 240],
  EDGE = [118, 70, 42],
  FRAME = [26, 26, 29],
  SKIRT = [96, 94, 92],
  PLASTER = [238, 236, 230];

// the room (the inner faces of its walls)
const X0 = 0,
  X1 = 4.45,
  Y0 = 9.24,
  Y1 = 18.09,
  FACE = 0.07,
  L = 0.015;
const WF = X0 + FACE,
  EF = X1 - FACE,
  NF = Y0 + FACE,
  SF = Y1 - FACE;
const DOOR = [3.53, 4.34];
const BANDS = [
  [0, 1.0],
  [1.0, 1.35],
  [1.35, 1.7],
  [1.7, 2.05],
  [2.05, 2.38],
];
// the tables (1.4 m across the room, 0.5 m deep), the rows' middles; the chairs 0.33 m north of a row's middle
const COLS = [0.98, 3.25],
  ROWS = [10.55, 11.8, 13.05, 14.3, 15.55, 16.8],
  TEACHER = [3.25, 17.2];
// the painting: from x MX, 2.6 m wide, its bottom MZ over the floor
const MX = 0.62,
  MZ = 1.0;

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// --- the painting, as colours over its box: u to the right as seen (east), v up, metres; null where the wall shows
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
const pick = (n, list) => list[Math.max(0, Math.min(list.length - 1, Math.floor(((n + 1.2) / 2.4) * list.length)))];
// one face: hair (how much: "back" combed back dark, "sides" bald with hair round the sides, "full" white), glasses,
// the moustache, the smile; skin tones
function face(u, v, h, n) {
  const [cu, cv, ru, rv] = h.head;
  const inHead = inEll(u, v, cu, cv, ru, rv);
  const hairBox = inEll(u, v, cu, cv + rv * 0.12, ru * 1.1, rv * 1.02);
  if (!inHead && !hairBox) {
    if (
      inEll(u, v, cu - ru * 0.98, cv - rv * 0.05, ru * 0.16, rv * 0.2) ||
      inEll(u, v, cu + ru * 0.98, cv - rv * 0.05, ru * 0.16, rv * 0.2)
    )
      return h.skinD; // ears
    return undefined;
  }
  const du = (u - cu) / ru,
    dv = (v - cv) / rv;
  // the hair
  if (h.hair === "back" && (dv > 0.42 || (dv > 0.05 && Math.abs(du) > 0.86)))
    return n > 0.5 ? [72, 60, 52] : [38, 32, 30];
  if (h.hair === "sides" && ((dv > 0.0 && dv < 0.6 && Math.abs(du) > 0.82) || !inHead))
    return inHead || dv < 0.65 ? (n > 0 ? [226, 224, 216] : [196, 194, 188]) : undefined;
  if (h.hair === "full" && (dv > 0.5 || (dv > 0.0 && Math.abs(du) > 0.84) || !inHead))
    return n > 0.1 ? [244, 244, 240] : [212, 212, 208];
  if (!inHead) return undefined;
  // the glasses' round rims, the eyes in them
  for (const s of [-1, 1]) {
    const eu = s * 0.38,
      ev = 0.12,
      r = Math.hypot(du - eu, (dv - ev) * 1.3);
    if (h.glasses && r > 0.24 && r < 0.33) return [46, 40, 38];
    if (r < 0.09) return [56, 46, 40];
  }
  if (h.glasses && Math.abs(dv - 0.12) < 0.05 && Math.abs(du) < 0.1) return [46, 40, 38]; // the bridge
  // the brows, the nose's shade, the moustache, the mouth
  if (Math.abs(dv - 0.38) < 0.05 && Math.abs(Math.abs(du) - 0.38) < 0.2) return h.brow;
  if (Math.abs(du + 0.08) < 0.06 && dv < 0.05 && dv > -0.3) return h.skinD;
  if (h.moustache && dv < -0.34 && dv > -0.5 && Math.abs(du) < 0.42) return [246, 246, 242];
  if (dv < -0.5 && dv > -0.6 && Math.abs(du) < (h.smile ? 0.34 : 0.24)) return [150, 82, 74];
  // the cheeks' shade at the sides, the light on the forehead
  if (Math.abs(du) > 0.72) return h.skinD;
  if (dv > 0.5 && n > 0) return h.skinL;
  return n > 0.6 ? h.skinL : h.skin;
}
const SHOCKLEY = {
  head: [0.55, 0.92, 0.17, 0.24],
  hair: "back",
  glasses: true,
  brow: [52, 42, 36],
  skin: [214, 172, 144],
  skinD: [184, 140, 114],
  skinL: [230, 192, 166],
};
const BARDEEN = {
  head: [1.3, 1.0, 0.15, 0.21],
  hair: "sides",
  glasses: true,
  brow: [150, 140, 130],
  skin: [218, 170, 136],
  skinD: [186, 136, 104],
  skinL: [234, 192, 160],
};
const BRATTAIN = {
  head: [1.98, 0.86, 0.175, 0.23],
  hair: "full",
  glasses: false,
  moustache: true,
  smile: true,
  brow: [220, 220, 214],
  skin: [226, 168, 128],
  skinD: [192, 130, 96],
  skinL: [240, 190, 152],
};
const BODY_A = [
  [0.02, 0.0],
  [1.06, 0.0],
  [1.02, 0.3],
  [0.86, 0.5],
  [0.66, 0.62],
  [0.44, 0.62],
  [0.24, 0.5],
  [0.08, 0.3],
];
const BODY_B = [
  [0.96, 0.18],
  [1.68, 0.18],
  [1.66, 0.42],
  [1.52, 0.66],
  [1.38, 0.74],
  [1.22, 0.74],
  [1.08, 0.66],
  [0.98, 0.42],
];
const BODY_C = [
  [1.42, 0.0],
  [2.56, 0.0],
  [2.5, 0.28],
  [2.32, 0.46],
  [2.1, 0.56],
  [1.86, 0.56],
  [1.64, 0.46],
  [1.48, 0.28],
];
function painting(u, v) {
  const n = Math.sin(u * 41 + v * 13) * Math.sin(u * 17 - v * 31) + Math.sin((u - v) * 57) * 0.5;
  // in front: the left one and the right one; the middle one behind them
  for (const [h, body, suit, shirt, tie] of [
    [
      SHOCKLEY,
      BODY_A,
      [
        [30, 46, 96],
        [46, 72, 142],
        [64, 98, 170],
        [38, 58, 118],
      ],
      [236, 236, 232],
      [28, 30, 40],
    ],
    [
      BRATTAIN,
      BODY_C,
      [
        [34, 34, 42],
        [50, 50, 60],
        [70, 70, 80],
        [28, 28, 34],
      ],
      [172, 202, 222],
      null,
    ],
  ]) {
    const f = face(u, v, h, n);
    if (f) return f;
    if (inPoly(u, v, body)) {
      const cu = h.head[0],
        du = u - cu;
      const vw = (v - 0.34) * 0.36; // the shirt's V
      if (v > 0.34 && v < 0.64 && Math.abs(du) < vw + 0.012) {
        if (Math.abs(du) > vw - 0.012) return suit[0]; // the lapels' edge
        if (tie && Math.abs(du) < 0.03 && v < 0.6) return tie;
        return shirt.map(c => c - (n > 0.4 ? 14 : 0));
      }
      if (v < 0.03 && Math.sin(u * 37) + Math.sin(u * 11) > 1.2) return null; // its painted bottom
      return pick(n + Math.sin(u * 29 - v * 23) * 0.6, suit);
    }
    if (u > cu0(h) - 0.07 && u < cu0(h) + 0.07 && v > 0.56 && v < h.head[1] - h.head[3] * 0.7) return h.skinD; // the neck
  }
  const f = face(u, v, BARDEEN, n);
  if (f) return f;
  if (u > 1.25 && u < 1.36 && v > 0.7 && v < 0.82) return BARDEEN.skinD;
  if (inPoly(u, v, BODY_B)) {
    if (v > 0.44 && Math.abs(u - 1.3) < (v - 0.44) * 0.42 + 0.02) return n > 0.3 ? [244, 182, 64] : [226, 150, 44]; // the orange shirt
    if (v < 0.21 && Math.sin(u * 37) + Math.sin(u * 11) > 1.2) return null;
    return pick(n, [
      [78, 42, 30],
      [104, 58, 38],
      [128, 74, 46],
      [92, 50, 34],
    ]);
  }
  return null;
}
const cu0 = h => h.head[0];

export function makeShockley(M) {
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
    chairs = [],
    desks = [];
  const block = (x0, x1, y0, y1) =>
    blockers.push({ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) });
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
  // a picture as colours over cells, runs of one colour along a row merged into one box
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

  // --- the floor: big dark tiles (60 cm), mottled a little, their seams darker
  flats.push({ b: [T(WF), T(NF), T(EF), T(SF)], c: "#57514d" });
  const fr = seeded(5);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < SF - 0.05; y += 0.6) {
      if (fr() < 0.45)
        flats.push({
          b: [
            T(x + 0.1 + fr() * 0.2),
            T(y + 0.08 + fr() * 0.2),
            T(Math.min(EF, x + 0.35 + fr() * 0.2)),
            T(Math.min(SF, y + 0.3 + fr() * 0.2)),
          ],
          c: fr() < 0.5 ? "#5d5752" : "#514b47",
        });
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(SF)], c: "#48433f" });
  for (let y = NF + 0.6; y < SF; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#48433f" });

  // --- the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  walls.push(
    box(WF, WF + L, NF, SF, 0, 1, "#eeece6", { wall: true, n: [-1, 0] }),
    box(EF - L, EF, NF, SF, 0, 1, "#eeece6", { wall: true, n: [1, 0] }),
    box(WF + L, DOOR[0], NF, NF + L, 0, 1, "#eeece6", { wall: true, n: [0, -1] }),
    box(DOOR[1], EF - L, NF, NF + L, 0, 1, "#eeece6", { wall: true, n: [0, -1] }),
    box(WF + L, EF - L, SF - L, SF, 0, 1, "#f2f1ec", { wall: true, n: [0, 1] }),
  );

  // --- the north wall: the painting; its names; the door's white frame; the skirting
  {
    const f = NF + L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(u0, u1, f + d0, f + d1, z0, z1, c);
    at(WF + L, DOOR[0], 0, 2.38, 0, 0.001, PLASTER);
    at(WF + L, DOOR[0] - 0.07, 0, 0.08, 0.001, 0.008, SKIRT);
    paint(Math.round(2.6 / 0.02), Math.round(1.3 / 0.02), 0.02, painting, (u0, u1, z0, z1, c) =>
      at(MX + u0, MX + u1, MZ + z0, MZ + z1, 0.001, 0.0025, c),
    );
    // the names, written small by each one (a slanting line of strokes)
    const r = seeded(17);
    for (const [u, v] of [
      [0.2, 0.8],
      [1.02, 0.9],
      [2.22, 0.68],
    ]) {
      for (let k = 0, uu = u; k < 11; k++) {
        const h = 0.012 + r() * 0.02;
        at(MX + uu, MX + uu + 0.008, MZ + v + k * 0.006, MZ + v + k * 0.006 + h, 0.001, 0.0025, [60, 56, 54]);
        uu += 0.011 + (k === 4 ? 0.02 : 0);
      }
    }
    at(DOOR[0] - 0.07, DOOR[0], 0, 2.12, 0.001, 0.025, [246, 246, 244]); // the door's frame
    onWall([0, -1]);
    at(DOOR[1], DOOR[1] + 0.07, 0, 2.12, 0.001, 0.025, [246, 246, 244]);
    at(DOOR[1] + 0.07, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    onWall([0, -1]);
  }
  // --- the long walls: plaster, the skirting, the sockets, the black grilles of the air high up by the front; by the
  // teacher's table the row of three sockets on the east wall; the dome camera over the front
  {
    const w = WF + L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(w + d0, w + d1, u0, u1, z0, z1, c);
    at(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
    at(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    for (const y of [12.6, 16.2]) {
      at(y, y + 0.08, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(y + 0.025, y + 0.055, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    }
    at(17.0, 17.3, 2.05, 2.3, 0.001, 0.02, [30, 30, 33]); // the grille
    for (let z = 2.08; z < 2.28; z += 0.04) at(17.02, 17.28, z, z + 0.012, 0.02, 0.022, [60, 60, 64]);
    onWall([-1, 0]);
    const e = EF - L,
      at2 = (u0, u1, z0, z1, d0, d1, c) => B(e - d1, e - d0, u0, u1, z0, z1, c);
    at2(NF, SF, 0, 2.38, 0, 0.001, PLASTER);
    at2(NF, SF, 0, 0.08, 0.001, 0.008, SKIRT);
    at2(16.55, 16.85, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // three sockets
    for (const y of [16.58, 16.68, 16.78]) at2(y, y + 0.04, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    at2(12.1, 12.18, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
    at2(16.3, 16.6, 2.05, 2.3, 0.001, 0.02, [30, 30, 33]); // the grille
    for (let z = 2.08; z < 2.28; z += 0.04) at2(16.32, 16.58, z, z + 0.012, 0.02, 0.022, [60, 60, 64]);
    onWall([1, 0]);
  }
  // --- the front wall: white, the projector's picture falls on it; the small black holder by the east corner, the
  // sockets low, the dome camera in the west corner
  {
    const f = SF - L,
      at = (x0, x1, z0, z1, d0, d1, c) => B(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, [242, 241, 236]);
    at(WF + L, EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    at(3.6, 3.7, 1.0, 1.16, 0.001, 0.05, [28, 28, 31]);
    for (const x of [1.4, 3.0]) {
      at(x, x + 0.08, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(x + 0.025, x + 0.055, 0.32, 0.36, 0.015, 0.016, [150, 150, 154]);
    }
    at(0.25, 0.37, 2.24, 2.34, 0.001, 0.1, [244, 244, 242]);
    at(0.28, 0.34, 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    onWall([0, 1]);
  }

  // --- the tables: a white top with a brown edge on two black square loops (the foot along the depth on the floor, two
  // uprights, the bar under the top), a laptop in front of each chair (the sitter north of it, the lid on its south side)
  const table = (x0, x1, y0, y1, h = 0.74) => {
    B(x0, x1, y0, y1, h - 0.026, h - 0.005, EDGE);
    B(x0, x1, y0, y1, h - 0.005, h, TOP, { edge: "rgba(110,66,40,.8)" });
    for (const x of [x0 + 0.05, x1 - 0.075]) {
      B(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME);
      B(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.052, h - 0.026, FRAME);
      for (const y of [y0 + 0.03, y1 - 0.055]) B(x, x + 0.025, y, y + 0.025, 0.025, h - 0.052, FRAME);
    }
  };
  const laptop = (lx, ly, face, h = 0.74) => {
    // face -1: the sitter north of it (the lid on the south side), +1 south
    const lap = { at: [T(lx), T(ly)], user: [T(lx), T(ly) + face * 0.6], on: false },
      s = -face;
    macbook(B, lx, ly, h, s > 0 ? "s" : "n", { lap }); // a MacBook (laptop.js)
    return lap;
  };
  for (const tx of COLS)
    for (const ty of ROWS) {
      if (tx === TEACHER[0] && ty === ROWS[ROWS.length - 1]) continue; // (the teacher's table there)
      const y0 = ty - 0.12,
        y1 = ty + 0.38,
        laps = [];
      table(tx - 0.7, tx + 0.7, y0, y1);
      for (const dx of [-0.35, 0.35]) {
        laps.push(laptop(tx + dx, y0 + 0.14, -1));
        chairs.push({ ci: T(tx + dx), cj: T(ty - 0.33), L: T(0.38), D: T(0.38) });
        desks.push({ i: T(tx + dx), j: T(ty - 0.2), flip: false, back: false });
      }
      solids.push(whole({ laps }));
      block(tx - 0.7, tx + 0.7, y0, y1);
    }
  // the teacher's table at the front of the east column, the teacher's chair south of it looking at the class; on it the
  // box of tissues (beige, a pattern on it, a tissue sticking out), the blue glass cleaner with its white trigger, the
  // orange plug, the grey power bank, a pen, the laptop; the bin in the corner
  const teacherSeat = { i: T(TEACHER[0] + 0.2), j: T(TEACHER[1] + 0.51), flip: false, back: true, teacher: true };
  {
    const [tx, ty] = TEACHER,
      y0 = ty - 0.25,
      y1 = ty + 0.25,
      h = 0.74;
    table(tx - 0.7, tx + 0.7, y0, y1);
    B(tx + 0.36, tx + 0.6, y0 + 0.04, y0 + 0.18, h, h + 0.1, [232, 222, 200]); // the tissues
    B(tx + 0.4, tx + 0.56, y0 + 0.07, y0 + 0.15, h + 0.1, h + 0.112, [196, 176, 140]);
    B(tx + 0.44, tx + 0.52, y0 + 0.09, y0 + 0.13, h + 0.112, h + 0.17, [252, 252, 252]);
    B(tx + 0.12, tx + 0.22, y0 + 0.04, y0 + 0.1, h, h + 0.18, [70, 140, 220]); // the glass cleaner
    B(tx + 0.15, tx + 0.19, y0 + 0.05, y0 + 0.09, h + 0.18, h + 0.24, [246, 246, 246]);
    B(tx + 0.19, tx + 0.25, y0 + 0.055, y0 + 0.085, h + 0.21, h + 0.235, [246, 246, 246]);
    B(tx + 0.62, tx + 0.68, y0 + 0.06, y0 + 0.12, h, h + 0.05, [240, 100, 30]); // the plug
    B(tx - 0.3, tx - 0.18, y0 + 0.28, y0 + 0.36, h, h + 0.02, [90, 92, 98]); // the power bank
    B(tx + 0.46, tx + 0.58, y0 + 0.4, y0 + 0.41, h, h + 0.01, [30, 30, 34]); // the pen
    const lx = tx + 0.2,
      ly = y1 - 0.14,
      lap = laptop(lx, ly, 1);
    solids.push(whole({ laps: [lap] }));
    block(tx - 0.7, tx + 0.7, y0, y1);
    chairs.push({ ci: T(lx), cj: T(ty + 0.55), L: T(0.38), D: T(0.38) }); // (its back reaches 0.225 m behind: clear of the wall)
    const bx = EF - 0.17,
      by = SF - 0.17;
    B(bx - 0.13, bx + 0.13, by - 0.13, by + 0.13, 0, 0.38, [24, 24, 27]);
    B(bx - 0.11, bx + 0.11, by - 0.11, by + 0.11, 0.38, 0.385, [56, 56, 60]);
    solids.push(whole());
    block(bx - 0.13, bx + 0.13, by - 0.13, by + 0.13);
  }

  return {
    solids: [...solids, ...walls],
    flats,
    blockers,
    chairs,
    desks,
    teacherSeat,
    area: [T(X0), T(Y0), T(X1), T(Y1)],
  };
}
