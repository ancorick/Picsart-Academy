// @ts-nocheck  (not typed yet: 7 places the type checker cannot follow. To take it on: remove this line, npm run types)
// Аудитория Proxima (the plan's Meeting room 1 on the second floor) for v2, as in its photos (docs/proxima). Sizes in
// metres; the room is x 4.45..7.4, y 7.7..11.1; its front on the hallway (north) is the glass with the glass door.
// - the walls dark bottle green, a green box stepping out along their top (the ducts behind it), a grey skirting;
// - the big white column in the middle of the room, plastered, as high as the room's other columns;
// - the south side no wall but glass, clear all over (the void over Ada Lovelace beyond it), on a black rail, a black bar
//   up its middle (app.js leaves that stretch of the wall out);
// - "PROXIMA" in white on the glass of the front, the planet's ring round its O, read from left to right from either side;
// - the white table against the east wall on black square legs, the box of tissues and a pen on it, the white
//   cantilever chair and the grey mesh chair at it (chair.js), the key holder on the wall over it;
// - the bean bag in the south-east corner by the glass: a soft pear slumped against the wall, printed all over with
//   vintage labels: cream paper, red "EXCLUSIVE" plates with a cream band, teal and pale blue tags, navy and black
//   lettering ("Vintage", "TRADING", "No.1"), mustard and orange round stamps; the gathered top;
// - the floor big dark tiles, a little mottled.
// The walls' linings rise and sink with the camera like the outer walls; what is on them shows while they stand up to it
// (decal.js). Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";
import { pane, mark } from "./glass.js";

const GREEN = [30, 78, 56],
  GREEN_L = [38, 94, 68],
  SKIRT = [150, 148, 144],
  SKIRT_G = [36, 58, 47],
  FRAME = [26, 26, 29];
const X0 = 4.45,
  X1 = 7.4,
  Y0 = 7.7,
  Y1 = 11.1,
  FACE = 0.07,
  L = 0.015;
const WF = X0 + FACE,
  EF = X1 - FACE,
  NF = Y0 + 0.05,
  SF = Y1 - FACE;
const BANDS = [
  [0, 1.0],
  [1.0, 1.35],
  [1.35, 1.7],
  [1.7, 2.05],
  [2.05, 2.38],
];
// the column, the table (against the east wall), its chairs, the bean bag
// (as the user drew the room: the column in the west half, the table across the middle along the window, the second
// column standing out of the east wall, the bean bag in the recess between that column and the window)
// (moved by the user: the table against the window, the east column green, bigger and nearer the window)
// (and then: the white column standing out of the west wall right across from the green one, the table between the two)
// (as the user drew it again: the white column stands free, a passage between it and the west wall)
const EAST_COL = [6.8, 9.3, 10.25],
  COLUMN = [5.0, 5.57, 9.3, 10.25],
  TABLE = [5.68, 6.7, 9.53, 10.03],
  BAG = [6.95, 10.64];
// the glass on the south line (between the squares where the walls meet), the room's name on the front's glass
const GLASS = [X0 + FACE, X1 - FACE],
  G0 = 11.06,
  G1 = 11.12;

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// --- the bean bag's print: the colour at a point of its surface (a: round it, 0..1; h: up it, metres)
const CREAM = [234, 214, 168],
  NAVY = [38, 52, 84],
  RED = [196, 50, 42],
  TEAL = [104, 176, 182],
  SKY = [158, 204, 216],
  MUSTARD = [218, 172, 70],
  ORANGE = [224, 128, 50],
  INK = [30, 28, 28];
export function label(a, h) {
  const U = a * 2.7,
    V = h; // metres round it, metres up
  // labels in rows, every other row shifted half a label: big enough to read as plates, cream paper between them
  const row = Math.floor(V / 0.17),
    sh = (row % 2) * 0.12,
    col = Math.floor((U + sh) / 0.24);
  const lu = (U + sh) / 0.24 - col,
    lv = V / 0.17 - row,
    kind = (((col * 7 + row * 11) % 10) + 10) % 10;
  const round = Math.hypot((lu - 0.5) * 1.4, lv - 0.5);
  switch (kind) {
    case 0:
      return lv > 0.38 && lv < 0.58 && lu > 0.12 && lu < 0.88 && Math.floor(lu * 9) % 3 ? NAVY : CREAM; // "Vintage" in navy
    case 1:
      return lv > 0.42 && lv < 0.56 && lu > 0.1 && lu < 0.9 ? INK : CREAM; // a line of print
    case 2:
    case 7:
      return lv < 0.3 || lv > 0.7 ? RED : lu > 0.12 && lu < 0.88 && Math.floor(lu * 8) % 2 ? INK : CREAM; // "EXCLUSIVE": red, a cream band, lettered
    case 3:
      return lv > 0.15 && lv < 0.85 ? (Math.abs(lv - 0.5) < 0.1 && lu > 0.2 && lu < 0.8 ? NAVY : TEAL) : CREAM; // a teal tag
    case 4:
      return lv > 0.1 && lv < 0.9 && lu > 0.08 && lu < 0.92
        ? Math.abs(lv - 0.5) < 0.1 && lu > 0.2 && lu < 0.8
          ? RED
          : SKY
        : CREAM; // a pale blue tag
    case 5:
      return round < 0.42 ? (round < 0.22 ? CREAM : MUSTARD) : CREAM; // a round stamp
    case 6:
      return lv > 0.2 && lv < 0.8 ? (lu < 0.3 ? RED : NAVY) : CREAM; // a navy banner, a red end
    case 8:
      return round < 0.4 ? ORANGE : CREAM; // an orange stamp
    default:
      return lv > 0.3 && lv < 0.7 ? (lu > 0.15 && lu < 0.85 && Math.floor(lu * 7) % 2 ? CREAM : INK) : CREAM; // "TRADING": a black bar
  }
}

// --- the bean bag: a soft pear drawn in code (a body of turning, its quads lit one by one and printed with the labels
// as they lie round it and up it); its top leans back into the corner (south-east), the hollow in front of it (north-
// west) where one sits, the folds gathered at the top into a little red knot; a shadow on the floor under it. Its
// faces turned from the camera are left out, so the rest never overlap and are filled a colour at a time; painted once
// at each quarter turn. (x, y in metres; a custom shape, see app.js; the sitter on it is drawn after it: seatPiece)
const BAG_H = 0.86,
  BAG_LEAN = [0.09, 0.075],
  BAG_FRONT = Math.atan2(-0.6, -0.8);
function bagPoint(cx, cy, th, t, rot = 0) {
  // the radius up it: tucked in at the floor, widest low down, narrowing to the gathered top
  // (a pear closing to a round top: no hole there)
  let r =
    t < 0.14 ? 0.31 + (t / 0.14) * 0.07 : 0.38 * Math.sqrt(Math.max(0, 1 - ((t - 0.14) / 0.86) ** 2)) * (1 - 0.22 * t);
  // the hollow in front, a little below the middle
  const front = Math.max(0, Math.cos(th - BAG_FRONT - rot)),
    cr = Math.cos(rot),
    sr = Math.sin(rot);
  r *= 1 - 0.2 * Math.exp(-(((t - 0.55) / 0.2) ** 2)) * front * front;
  const lean = Math.pow(t, 1.5);
  return [
    cx + (BAG_LEAN[0] * cr - BAG_LEAN[1] * sr) * lean + Math.cos(th) * r,
    cy + (BAG_LEAN[0] * sr + BAG_LEAN[1] * cr) * lean + Math.sin(th) * r * 0.95,
    t * BAG_H * (1 - 0.1 * front * t),
  ];
}
// (print: the colour at a point of it, round it 0..1 and up it in metres; Proxima's vintage labels unless given;
// rot: turned round by so much, radians: 0 leans to the south-east, its hollow to the north-west)
export function beanBag(cx, cy, M, print = label, rot = 0) {
  const T = v => v * M,
    NA = 56,
    NT = 24,
    R = 0.4;
  const fp = [T(cx - R), T(cx + R), T(cy - R), T(cy + R), 0, T(BAG_H + 0.06)];
  // the surface: points round (k) and up (j), each quad's print
  const P = [];
  for (let j = 0; j <= NT; j++) {
    const row = [];
    for (let k = 0; k < NA; k++) row.push(bagPoint(cx, cy, (k / NA) * Math.PI * 2, j / NT, rot));
    P.push(row);
  }
  const cols = [];
  for (let j = 0; j < NT; j++) {
    const row = [];
    for (let k = 0; k < NA; k++) row.push(print((k + 0.5) / NA, ((j + 0.5) / NT) * BAG_H * 1.15));
    cols.push(row);
  }
  const top = bagPoint(cx, cy, 0, 1, rot);
  return {
    kind: "custom",
    fp,
    at: [T(cx), T(cy)],
    seatPiece: true,
    build(V) {
      const { px, depth, VC, VS, PX, ZPX } = V,
        Lx = 0.45,
        Ly = -0.55,
        Lz = 1.0,
        LN = Math.hypot(Lx, Ly, Lz),
        up = PX / ZPX;
      const S = P.map(row => row.map(([x, y, z]) => px(T(x), T(y), T(z))));
      const bb = [Infinity, Infinity, -Infinity, -Infinity];
      for (const row of S)
        for (const [sx, sy] of row) {
          if (sx < bb[0]) bb[0] = sx;
          if (sy < bb[1]) bb[1] = sy;
          if (sx > bb[2]) bb[2] = sx;
          if (sy > bb[3]) bb[3] = sy;
        }
      const sh = [
        px(T(cx - 0.44), T(cy), 0),
        px(T(cx + 0.44), T(cy), 0),
        px(T(cx), T(cy - 0.42), 0),
        px(T(cx), T(cy + 0.42), 0),
      ];
      for (const [sx, sy] of sh) {
        if (sx < bb[0]) bb[0] = sx;
        if (sx > bb[2]) bb[2] = sx;
        if (sy > bb[3]) bb[3] = sy;
      }
      // the quads turned to the camera, by colour (shaded in steps)
      const batch = new Map();
      for (let j = 0; j < NT; j++)
        for (let k = 0; k < NA; k++) {
          const k2 = (k + 1) % NA,
            a = P[j][k],
            b = P[j][k2],
            c = P[j + 1][k2],
            d = P[j + 1][k];
          // the normal: across the two diagonals
          const e1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
            e2 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
          let nx = e1[1] * e2[2] - e1[2] * e2[1],
            ny = e1[2] * e2[0] - e1[0] * e2[2],
            nz = e1[0] * e2[1] - e1[1] * e2[0];
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl;
          ny /= nl;
          nz /= nl;
          const nu = nx * VC - ny * VS,
            nv = nx * VS + ny * VC;
          if (nu + nv + nz * up <= 0) continue;
          let k0 = 0.58 + 0.5 * Math.max(0, (nu * Lx + nv * Ly + nz * Lz) / LN);
          if (j < 2) k0 *= 0.82; // the shade at the floor
          const tt = j / NT;
          if (tt > 0.7) k0 *= 1 - ((0.18 * (tt - 0.7)) / 0.3) * Math.abs(Math.sin((k * Math.PI * 7) / NA)); // the folds at the top
          k0 = Math.round(k0 * 12) / 12;
          const rgb = cols[j][k],
            key = `rgb(${Math.min(255, rgb[0] * k0) | 0},${Math.min(255, rgb[1] * k0) | 0},${Math.min(255, rgb[2] * k0) | 0})`;
          let p = batch.get(key);
          if (!p) batch.set(key, (p = new Path2D()));
          const q = [S[j][k], S[j][k2], S[j + 1][k2], S[j + 1][k]];
          p.moveTo(q[0][0], q[0][1]);
          for (let m = 1; m < 4; m++) p.lineTo(q[m][0], q[m][1]);
          p.closePath();
        }
      // the knot on top
      const [kx, ky] = px(T(top[0]), T(top[1]), T(top[2] + 0.03)),
        kr = 0.035 * M * PX;
      const draw = g => {
        g.fillStyle = "rgba(0,0,0,.22)"; // the shadow on the floor
        g.beginPath();
        g.moveTo(sh[0][0], sh[0][1]);
        g.lineTo(sh[2][0], sh[2][1]);
        g.lineTo(sh[1][0], sh[1][1]);
        g.lineTo(sh[3][0], sh[3][1]);
        g.closePath();
        g.fill();
        for (const [c, p] of batch) {
          g.fillStyle = c;
          g.fill(p);
          g.strokeStyle = c;
          g.lineWidth = 0.6;
          g.stroke(p);
        }
        g.fillStyle = "#a8352c";
        g.beginPath();
        g.ellipse(kx, ky, kr, kr * 0.6, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#c4473c";
        g.beginPath();
        g.ellipse(kx, ky - kr * 0.25, kr * 0.6, kr * 0.35, 0, 0, Math.PI * 2);
        g.fill();
      };
      const exact = Math.abs(Math.abs(VC) - 1) < 1e-9 || Math.abs(Math.abs(VS) - 1) < 1e-9;
      return { d: depth(T(cx), T(cy)), bb, fp, parts: [{ draw }], bake: exact };
    },
  };
}

export function makeProxima(M) {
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

  // --- the floor: big dark tiles, mottled a little
  flats.push({ b: [T(WF), T(NF), T(EF), T(SF)], c: "#57514d" });
  const fr = seeded(77);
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

  // --- the walls' linings: green (the glass on the south line is a pane, below)
  walls.push(
    box(WF, WF + L, NF, SF, 0, 1, "#1e4e38", { wall: true, n: [-1, 0] }),
    box(EF - L, EF, NF, SF, 0, 1, "#1e4e38", { wall: true, n: [1, 0] }),
  );
  // the second column, standing out of the east wall (green as the walls, rising and sinking with the wall), its skirting
  {
    const [x0, y0, y1] = EAST_COL;
    walls.push(box(x0, EF - L, y0, y1, 0, 1, "#1e4e38", { wall: true, n: [1, 0] }));
    block(x0, EF, y0, y1);
  }
  // the white column across from the green one, standing free (a passage between it and the west wall), up to the
  // ceiling, its grey skirting round it
  {
    const [a, b, c, d] = COLUMN,
      h = 2.38;
    B(a + 0.012, b - 0.012, c + 0.012, d - 0.012, 0, h, [236, 233, 224]);
    B(a, b, c, c + 0.012, 0, 0.08, SKIRT);
    B(a, b, d - 0.012, d, 0, 0.08, SKIRT);
    B(a, a + 0.012, c + 0.012, d - 0.012, 0, 0.08, SKIRT);
    B(b - 0.012, b, c + 0.012, d - 0.012, 0, 0.08, SKIRT);
    solids.push(whole());
    block(a, b, c, d);
  }

  // --- the long walls: green, the box along the top, the skirting; on the east wall the key holder over the bean bag
  for (const [side, n] of [
    [-1, [-1, 0]],
    [1, [1, 0]],
  ]) {
    const f = side < 0 ? WF + L : EF - L,
      at = (u0, u1, z0, z1, d0, d1, c) => B(side < 0 ? f + d0 : f - d1, side < 0 ? f + d1 : f - d0, u0, u1, z0, z1, c);
    // (no skin of green over the lining here: the lining box itself is the wall's face, lit as the column standing out
    // of the east wall is, so the two read as one wall and no seam shows between them)
    // the skirting: dark, thin (a light one stood out on the green); on the east wall it stops at the column
    if (side < 0) at(NF, SF - L, 0, 0.06, 0.001, 0.005, SKIRT_G);
    else {
      at(NF, EAST_COL[1], 0, 0.06, 0.001, 0.005, SKIRT_G);
      at(EAST_COL[2], SF - L, 0, 0.06, 0.001, 0.005, SKIRT_G);
    }
    // the box along the top (on the east wall it stops at the column standing out of it)
    // (on the east wall it stops at the column standing out of it)
    // (only on the west wall: on the east one it ran into the column)
    if (side < 0) at(NF, SF - L, 2.12, 2.38, 0.001, 0.26, GREEN_L);
    if (side < 0) at(NF + 1.2, NF + 1.5, 1.9, 2.12, 0.001, 0.14, GREEN_L); // a step down of it
    if (side > 0) {
      at(10.42, 10.52, 1.28, 1.42, 0.001, 0.06, [22, 22, 24]); // the key holder
      at(10.44, 10.5, 1.2, 1.28, 0.02, 0.05, [120, 80, 52]);
      at(9.15, 9.3, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]); // a socket
    }
    onWall(n);
  }
  // --- the south glass (glass.js, the same from both sides): clear all over, the void over Ada Lovelace beyond it, on a
  // black rail at the floor, the black bar up its middle
  {
    const [a, b] = GLASS,
      m = (a + b) / 2;
    solids.push(
      pane(M, {
        ax: 1,
        c: (G0 + G1) / 2,
        lo: a,
        hi: b,
        t: G1 - G0,
        n: [0, 1],
        bottom: 0.05,
        posts: [[m - 0.025, m + 0.025]],
      }),
    );
  }
  // "PROXIMA" on the front's glass (the plan's), white, the planet's ring round the O: read from left to right from either
  // side
  const q = 0.03,
    top = 1.16,
    ring = [];
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * Math.PI * 2;
    ring.push([14.5 + (Math.cos(t) * 0.12) / q, top - 3.5 * q + Math.sin(t) * 0.05, 0.016]);
  }
  const marks = [
    mark(M, {
      ax: 1,
      c: Y0,
      u: 5.3,
      texts: [{ text: "PROXIMA", u0: 4.75, u1: 4.75 + 41 * q, top, q, c: [246, 248, 248], dots: ring }],
    }),
  ];

  // --- the table between the two columns: a white top on two black square loops (one at each end); the tissues and a pen;
  // the white cantilever chair and the grey mesh chair on its north side (looking at the window), a laptop in front
  // of each while someone sits there
  {
    const [x0, x1, y0, y1] = TABLE,
      h = 0.74,
      laps = [];
    B(x0, x1, y0, y1, h - 0.025, h, [244, 244, 242], { edge: "rgba(170,170,166,.9)" });
    for (const x of [x0 + 0.05, x1 - 0.075]) {
      B(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME);
      B(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.05, h - 0.025, FRAME);
      for (const y of [y0 + 0.03, y1 - 0.055]) B(x, x + 0.025, y, y + 0.025, 0.025, h - 0.05, FRAME);
    }
    B(x1 - 0.3, x1 - 0.12, y1 - 0.2, y1 - 0.06, h, h + 0.1, [238, 232, 216]); // the tissues (by the window)
    B(x1 - 0.24, x1 - 0.18, y1 - 0.17, y1 - 0.09, h + 0.1, h + 0.16, [252, 252, 252]);
    B(x0 + 0.12, x0 + 0.26, y1 - 0.12, y1 - 0.11, h, h + 0.01, [30, 30, 34]); // the pen
    for (const [lx, face] of [
      [5.94, -1],
      [6.44, -1],
    ]) {
      // face -1: the sitter north of it (the lid on its south side), +1 south
      const ly = face < 0 ? y0 + 0.14 : y1 - 0.14,
        s = -face,
        lap = { at: [T(lx), T(ly)], user: [T(lx), T(ly) + face * 0.6], on: false };
      macbook(B, lx, ly, h, s > 0 ? "s" : "n", { lap }); // a MacBook (laptop.js)
      laps.push(lap);
    }
    solids.push(whole({ laps }));
    block(x0, x1, y0, y1);
    chairs.push({ ci: T(5.94), cj: T(y0 - 0.21), L: T(0.38), D: T(0.38), style: "cantilever" });
    chairs.push({ ci: T(6.44), cj: T(y0 - 0.21), L: T(0.38), D: T(0.38), tint: [126, 128, 134] });
    for (const x of [5.94, 6.44]) desks.push({ i: T(x), j: T(y0 - 0.06), flip: false, back: false });
  }

  // --- the bean bag (beanBag below), the sitter on it looking west
  {
    const [cx, cy] = BAG,
      R = 0.38;
    solids.push(beanBag(cx, cy, M));
    block(cx - R, cx + R, cy - R, cy + R);
    desks.push({ i: T(cx - 0.12), j: T(cy - 0.1), flip: true, back: true, bag: true });
  }

  return {
    solids: [...solids, ...walls],
    flats,
    blockers,
    chairs,
    desks,
    marks,
    area: [T(X0), T(Y0), T(X1), T(Y1)],
    // the south line's stretch that is glass, not wall (x from, to, y)
    glassLine: [T(GLASS[0]), T(GLASS[1]), T(Y1)],
  };
}
