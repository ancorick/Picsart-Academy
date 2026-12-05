// Аудитория Darth Vader (the plan's Meeting room 2 on the second floor) for v2, as in its photos (docs/darth-vader).
// Sizes in metres; the room is x 7.4..12.7, y 7.7..11.1; its front on the hallway (north) is the clear glass with the
// glass door at its east end.
// - the east wall dark bottle green, the column on its line green on this side; the west wall (to Proxima) the room's
//   board, white paint the markers write on with wiped smudges;
// - on the east wall the TV hung from the ceiling on its black pole, a folded tripod leaning by it, the black holder of
//   pens and keys; the bean bag in the south-east corner, charcoal printed with an ice-cream parlour's chalk menu
//   ("Sweet things", "Banana split", "Ice Cream" in cream script, prices, cones and scoops in pink, yellow and teal);
// - the south side no wall but glass: frosted mint up to 1.3 m on a black rail, clear over it (the void over Ada
//   Lovelace beyond), thin seams between the panes (app.js leaves that stretch of the wall out);
// - "DARTH VADER" on the front's glass, read from left to right from either side;
// - the long white table (two pushed together, the seam between them) on slim white legs, the box of tissues and the
//   remote on it, five white cantilever chairs (chair.js) along each long side, a laptop in front of each while
//   someone sits there;
// - the floor big dark tiles, a little mottled; a dark thin skirting.
// The walls' linings rise and sink with the camera like the outer walls; what is on them shows while they stand up to it
// (decal.js). Every piece of furniture is one whole object (boxMesh, stairs.js), its boxes never cutting into one another.
import { macbook } from "./laptop.js";
import { boxMesh } from "./stairs.js";
import { decal } from "./decal.js";
import { pane, mark } from "./glass.js";
import { beanBag } from "./proxima.js";

const GREEN = "#1e4e38",
  SKIRT_G = [36, 58, 47],
  FRAME = [26, 26, 29];
const X0 = 7.4,
  X1 = 12.7,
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
// the glass on the south line (between the squares where the walls meet), the table, the chairs (the plan's), the bag
const GLASS = [X0 + FACE, X1 - FACE],
  G0 = 11.06,
  G1 = 11.12;
const TABLE = [8.4, 11.42, 8.7, 9.9],
  CHAIR_X = [8.68, 9.29, 9.9, 10.51, 11.12],
  CHAIR_Y = [8.35, 10.24],
  BAG = [12.24, 10.66];
// the column on the line of the east wall (an item of the plan): its west face, its ends
const COL = [12.25, 8.8, 9.8];

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// --- the bean bag's print: a chalk menu of an ice-cream parlour on charcoal (round it 0..1, up it in metres)
const CHAR = [46, 48, 52],
  CHALK = [228, 224, 210],
  PINK = [232, 128, 156],
  YELLOW = [238, 202, 84],
  TEAL = [96, 176, 172],
  BROWN = [150, 96, 60];
function iceCream(a, h) {
  const U = a * 2.7,
    V = h;
  const row = Math.floor(V / 0.15),
    sh = (row % 2) * 0.13,
    col = Math.floor((U + sh) / 0.26);
  const lu = (U + sh) / 0.26 - col,
    lv = V / 0.15 - row,
    kind = (((col * 5 + row * 7) % 8) + 8) % 8;
  switch (kind) {
    case 0:
    case 4:
      return lv > 0.35 && lv < 0.62 && lu > 0.1 && lu < 0.9 && Math.floor(lu * 11) % 3 ? CHALK : CHAR; // a line in script
    case 1:
      return lv > 0.25 && lv < 0.75 && Math.floor(lu * 9) % 2 && Math.floor(lv * 6) % 2 ? CHALK : CHAR; // a list with prices
    case 2: {
      // a cone: a scoop on it
      const sc = Math.hypot((lu - 0.5) * 1.3, lv - 0.68);
      if (sc < 0.2) return PINK;
      if (lv < 0.5 && lv > 0.1 && Math.abs(lu - 0.5) < (lv - 0.1) * 0.5) return YELLOW;
      return CHAR;
    }
    case 3:
      return lv > 0.3 && lv < 0.7 && lu > 0.15 && lu < 0.85 ? (Math.floor(lu * 8) % 2 ? YELLOW : CHAR) : CHAR; // a title in yellow
    case 5:
      return Math.hypot((lu - 0.5) * 1.3, lv - 0.5) < 0.28 ? (lv > 0.5 ? TEAL : BROWN) : CHAR; // a sundae
    case 6:
      return lv > 0.4 && lv < 0.6 && lu > 0.05 && lu < 0.95
        ? CHALK
        : lv > 0.62 && lv < 0.7 && lu > 0.3 && lu < 0.7
          ? CHALK
          : CHAR; // "Ice Cream", underlined
    default:
      return Math.hypot((lu - 0.3) * 1.3, lv - 0.5) < 0.16
        ? PINK
        : Math.hypot((lu - 0.7) * 1.3, lv - 0.5) < 0.16
          ? TEAL
          : CHAR; // scoops
  }
}

export function makeDarthVader(M) {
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
  flats.push({ b: [T(WF), T(NF), T(EF), T(G0)], c: "#57514d" });
  const fr = seeded(303);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < G0 - 0.05; y += 0.6) {
      if (fr() < 0.45)
        flats.push({
          b: [
            T(x + 0.1 + fr() * 0.2),
            T(y + 0.08 + fr() * 0.2),
            T(Math.min(EF, x + 0.35 + fr() * 0.2)),
            T(Math.min(G0, y + 0.3 + fr() * 0.2)),
          ],
          c: fr() < 0.5 ? "#5d5752" : "#514b47",
        });
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) flats.push({ b: [T(x), T(NF), T(x + 0.012), T(G0)], c: "#48433f" });
  for (let y = NF + 0.6; y < G0; y += 0.6) flats.push({ b: [T(WF), T(y), T(EF), T(y + 0.012)], c: "#48433f" });

  // --- the linings: green on the west wall and the east one (cut round the column: app.js paints the column green and
  // has it rise and sink with this wall); the glass on the south line
  const [cx0, cy0, cy1] = COL;
  walls.push(
    box(WF, WF + L, NF, G0, 0, 1, "#f3f3f0", { wall: true, n: [-1, 0] }), // the board
    box(EF - L, EF, NF, cy0, 0, 1, GREEN, { wall: true, n: [1, 0] }),
    box(EF - L, EF, cy1, G0, 0, 1, GREEN, { wall: true, n: [1, 0] }),
  );

  // the skirtings: dark and thin
  {
    // (the west wall, the board: its white skin, a grey skirting, the wiped smudges)
    const f = WF + L,
      wat = (u0, u1, z0, z1, d0, d1, c) => B(f + d0, f + d1, u0, u1, z0, z1, c);
    wat(NF, G0, 0, 2.38, 0, 0.001, [244, 244, 241]);
    wat(NF, G0, 0, 0.06, 0.001, 0.006, [108, 102, 96]);
    const r = seeded(91),
      marks = [];
    for (let k = 0; k < 26; k++) {
      const y0 = NF + 0.2 + r() * (G0 - NF - 0.6),
        z0 = 0.7 + r() * 1.25,
        w = 0.08 + r() * 0.35,
        h = 0.03 + r() * 0.09;
      const m = [y0, y0 + w, z0, z0 + h];
      if (marks.some(q => q[0] < m[1] && m[0] < q[1] && q[2] < m[3] && m[2] < q[3])) continue;
      marks.push(m);
      wat(m[0], m[1], m[2], m[3], 0.001, 0.0015, r() < 0.6 ? [237, 237, 234] : [230, 230, 226]);
    }
    onWall([-1, 0]);
    const e = EF - L;
    B(e - 0.005, e, NF, cy0, 0, 0.06, SKIRT_G);
    B(e - 0.005, e, cy1, G0, 0, 0.06, SKIRT_G);
    // --- the east wall: the TV on its pole from the ceiling, the tripod folded by it, the holder of pens and keys
    const at = (u0, u1, z0, z1, d0, d1, c) => B(e - d1, e - d0, u0, u1, z0, z1, c);
    // (clear of the column, y 8.8 m on: the TV stood 6 cm from it and 10 cm off the wall, so seen along the wall its end
    // lay over the column's corner; the tripod's foot ran into the column)
    const ty0 = 7.8,
      ty1 = 8.62;
    at(ty0, ty1, 1.28, 1.86, 0.02, 0.07, [22, 22, 25]); // the TV
    at(ty0 + 0.03, ty1 - 0.03, 1.31, 1.83, 0.07, 0.073, [40, 42, 48]); // its screen
    at(ty0 + 0.1, ty0 + 0.36, 1.62, 1.76, 0.073, 0.075, [62, 64, 72]); // the light on it
    at((ty0 + ty1) / 2 - 0.02, (ty0 + ty1) / 2 + 0.02, 1.86, 2.38, 0.03, 0.07, [30, 30, 33]); // the pole
    at(8.69, 8.72, 0.05, 1.5, 0.02, 0.05, [34, 34, 38]); // the tripod, folded
    at(8.67, 8.74, 0, 0.05, 0.01, 0.08, [34, 34, 38]);
    at(cy1 + 0.25, cy1 + 0.37, 1.1, 1.22, 0.001, 0.08, [24, 24, 27]); // the holder
    at(cy1 + 0.27, cy1 + 0.3, 1.22, 1.34, 0.02, 0.05, [210, 210, 210]);
    at(cy1 + 0.31, cy1 + 0.35, 1.18, 1.3, 0.02, 0.06, [150, 106, 70]);
    onWall([1, 0]);
  }
  // --- the south glass (glass.js, the same from both sides): the black rail at the floor, the frosted mint panes to
  // 1.3 m with a darker edge on top, clear over it, thin seams between the panes
  {
    const [a, b] = GLASS,
      seams = [];
    for (let x = a + 1.0; x < b - 0.2; x += 1.03) seams.push([x - 0.006, x + 0.006, [150, 168, 164]]);
    solids.push(
      pane(M, {
        ax: 1,
        c: (G0 + G1) / 2,
        lo: a,
        hi: b,
        t: G1 - G0,
        n: [0, 1],
        tint: "#cfe7df",
        bands: [
          { z0: 0.05, z1: 1.3, c: [208, 228, 220] },
          { z0: 1.3, z1: 1.32, c: [180, 196, 190], a: 0.8 },
        ],
        bottom: 0.05,
        posts: seams,
      }),
    );
  }
  // "DARTH VADER" on the front's glass (the plan's), by the door: read from left to right from either side
  const q = 0.03,
    name = (text, top) => ({ text, u0: 10.0, u1: 10.0 + 29 * q, top, q, c: [240, 244, 242] });
  const marks = [mark(M, { ax: 1, c: Y0, u: 10.4, texts: [name("DARTH", 1.22), name("VADER", 0.98)] })];

  // --- the table: two white tables pushed together (the seam between them), slim white legs at the corners; the tissues
  // and the remote; a laptop in front of each chair while someone sits there
  {
    const [x0, x1, y0, y1] = TABLE,
      h = 0.74,
      xm = (x0 + x1) / 2,
      laps = [];
    for (const [a, b] of [
      [x0, xm - 0.002],
      [xm + 0.002, x1],
    ]) {
      B(a, b, y0, y1, h - 0.03, h, [244, 244, 241], { edge: "rgba(170,170,166,.9)" });
      for (const x of [a + 0.04, b - 0.08])
        for (const y of [y0 + 0.04, y1 - 0.08]) B(x, x + 0.04, y, y + 0.04, 0, h - 0.03, [226, 226, 224]);
    }
    B(9.6, 9.84, 9.2, 9.34, h, h + 0.1, [236, 230, 212]); // the tissues
    B(9.68, 9.76, 9.24, 9.3, h + 0.1, h + 0.15, [252, 252, 252]);
    B(10.2, 10.36, 9.45, 9.49, h, h + 0.02, [24, 24, 27]); // the remote
    for (const x of CHAIR_X)
      for (const [cy, face] of [
        [CHAIR_Y[0], -1],
        [CHAIR_Y[1], 1],
      ]) {
        const ly = face < 0 ? y0 + 0.14 : y1 - 0.14,
          s = -face,
          lx = x;
        if (Math.abs(lx - 9.72) < 0.3 && Math.abs(ly - 9.27) < 0.3) continue; // (not over the tissues)
        const lap = { at: [T(lx), T(ly)], user: [T(lx), T(ly) + face * 0.6], on: false };
        macbook(B, lx, ly, h, s > 0 ? "s" : "n", { lap }); // a MacBook (laptop.js)
        laps.push(lap);
      }
    solids.push(whole({ laps }));
    block(x0, x1, y0, y1);
    for (const x of CHAIR_X)
      for (const y of CHAIR_Y) chairs.push({ ci: T(x), cj: T(y), L: T(0.38), D: T(0.38), style: "cantilever" });
  }
  // --- the bean bag in the south-east corner, its ice-cream print
  {
    const [cx, cy] = BAG,
      R = 0.38;
    solids.push(beanBag(cx, cy, M, iceCream));
    block(cx - R, cx + R, cy - R, cy + R);
  }

  return {
    solids: [...solids, ...walls],
    flats,
    blockers,
    chairs,
    marks,
    area: [T(X0), T(Y0), T(X1), T(Y1)],
    // the south line's stretch that is glass, not wall (x from, to, y)
    glassLine: [T(GLASS[0]), T(GLASS[1]), T(Y1)],
    column: [T(cx0), T(cy0), T(cy1)],
  };
}
