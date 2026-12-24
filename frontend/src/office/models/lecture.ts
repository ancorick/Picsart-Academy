// Ada Lovelace, the lecture room, floor 1: the numbers of the old v2/lecture.js, metres.
import { M } from "../../config/types";
import type { Rect, Rgb, Vec2 } from "../types";
import { glassBoard } from "./glassBoard";
import { lectureCooler } from "./lectureCooler";
import type { ModelBuilder, PlaceSpec, RoomDef } from "./kit";

const BLACK: Rgb = [28, 28, 31], WHITE: Rgb = [240, 240, 236], STEEL: Rgb = [70, 72, 76], MESH: Rgb = [44, 44, 47];
const BOARD: Rgb = [44, 50, 48], CHALK: Rgb = [236, 214, 224], CHALK_DIM: Rgb = [92, 98, 96], OAK: Rgb = [196, 132, 74];
const FOAM: Rgb = [24, 24, 27], FOAM_LINE: Rgb = [50, 50, 54], CREAM: Rgb = [236, 230, 214];
const TOP_EDGE = { edge: "rgba(170,170,166,.9)" }, PANEL_EDGE = { edge: "rgba(186,186,180,.9)" };
const X0 = 5.1, X1 = 16.4, Y0 = 10.1, Y1 = 19.6, FACE = 0.07; // FACE: half a wall's thickness
/** the doorway in the east wall, north to south: config/plan/rooms1.ts */
const DOOR = [10.63, 11.5] as const;
const PITCH = 1.3, STEP = 0.2, ROWS = 6, AISLE = 11.6; // rows front (1) to back (6); seats from y AISLE
const rowX = (k: number): number => X0 + (ROWS - k) * PITCH; // the back edge of row k's floor
const rowZ = (k: number): number => Math.max(0, k - 2) * STEP; // rows 1 and 2 on the floor
const SEATS = Array.from({ length: 10 }, (_, k) => 19.1 - k * 0.79); // the chairs along a row, south to north
const TABLE_H = 0.7;
const SOUTH_PILLAR = [7.66, 7.92] as const, SOUTH_PILLAR_OUT = 0.3, SOUTH_COLUMN = [11.6, 11.95] as const;
// (the owner had them widened from .45, the gaps between them kept: 1.47, 1.43 and 1.45; as wide as leaves .77 free between
// the pier and the east wall)
const PILLAR_W = 0.845, PILLAR = "#4d4844", PILLAR_OUT = 0.7, NORTH_PILLARS = [5.28, 7.595, 9.87, 12.165];
/** the hall's shelf set into the first one from the other side: where it ends, east and south */
const SHELF_END = [5.73, 10.45] as const;
const PILLAR_FRONT = Y0 + FACE + 0.015 + PILLAR_OUT; // where the pillars' faces stand
/** a thin pier, the pillars' colour, on the right of the cooler, from the north wall, where the owner drew it: from the cooler's west end to its own two sides, how far out */
const PIER = [0.68, 0.83, 0.44] as const;
const WEST_FACE = X0 + FACE + 0.05, SOUTH_FACE = Y1 - FACE - 0.07, NORTH_FACE = Y0 + FACE + 0.17, SOUTH_END = SOUTH_FACE - 0.1;
const EF = X1 - FACE, WF = X0 + FACE + 0.02, SF = Y1 - FACE - 0.02; // the faces of the east, west and south walls
const DESK = [rowX(1) + 1.28, rowX(1) + 1.28 + 1.4, 18.3, 18.9] as const; // the teacher's
const BOARD_Y = [12.75, 17.25] as const;
const GLYPH: Readonly<Record<string, readonly string[]>> = {
  P: ["111", "101", "111", "100", "100"], I: ["111", "010", "010", "010", "111"], C: ["111", "100", "100", "100", "111"],
  S: ["111", "100", "111", "001", "111"], A: ["010", "101", "111", "101", "101"], R: ["110", "101", "110", "101", "101"],
  T: ["111", "010", "010", "010", "010"], D: ["110", "101", "101", "101", "110"], E: ["111", "100", "110", "100", "111"],
  M: ["101", "111", "111", "101", "101"], Y: ["101", "101", "010", "010", "010"],
};

function ground(m: ModelBuilder): void {
  const fx0 = X0 + FACE, fx1 = X1 - FACE, fy0 = Y0 + FACE, fy1 = Y1 - FACE;
  m.flat(fx0, fy0, fx1, fy1, "#45464a");
  m.flat(fx1, DOOR[0], X1 + FACE, DOOR[1], "#45464a"); // through the doorway to the wall's outer face
  for (let x = fx0 + 0.6; x < fx1; x += 0.6) m.flat(x, fy0, x + 0.012, fy1, "#55565b");
  for (let y = fy0 + 0.6; y < fy1; y += 0.6) m.flat(fx0, y, fx1, y + 0.012, "#55565b");
  // the steps: each raised row a block of beige tiles, dark grey where it crosses the aisle, going round the pillars.
  // Every block is a thing of its own: in a lesson's wave each hops when the wave is at it, as the old ones.
  const step = (a: number, b: number, y0: number, y1: number, z: number, c: string): void => {
    m.box(a, b, y0, y1, 0, z, c, { shade: "plain" }).end();
  };
  for (let k = 3; k <= ROWS; k++) {
    const x0 = Math.max(rowX(k), WEST_FACE), x1 = rowX(k) + PITCH, z = rowZ(k);
    const [p0, p1] = SOUTH_PILLAR, pf = Y1 - FACE - SOUTH_PILLAR_OUT;
    for (const [a, b, y1] of [[x0, Math.min(x1, p0), SOUTH_FACE], [Math.max(x0, p0), Math.min(x1, p1), pf], [Math.max(x0, p1), x1, SOUTH_FACE]] as const)
      if (b > a + 0.01) step(a, b, AISLE - 0.2, y1, z, "#d4cbbb");
    let a = x0;
    for (const p of [...NORTH_PILLARS, Infinity]) {
      const b = Math.min(x1, p);
      if (b > a + 0.01) step(a, b, NORTH_FACE, AISLE - 0.2, z, "#505155");
      if (p === Infinity || p >= x1) break;
      const e = Math.min(x1, p + PILLAR_W);
      if (e > Math.max(a, p) + 0.01) step(Math.max(a, p), e, PILLAR_FRONT, AISLE - 0.2, z, "#505155");
      a = Math.max(a, e);
    }
  }
}

function rows(m: ModelBuilder): void {
  for (let k = 1; k <= ROWS; k++) {
    const xs = rowX(k), z = rowZ(k), tx0 = xs + 0.75, tx1 = xs + 1.22, top = z + TABLE_H; // (close to the chairs: the laptop under the sitter's hands)
    const ty0 = AISLE, ty1 = k === 1 ? 18.9 : SOUTH_END; // the front row ends at the teacher's desk
    const parts = 4, len = (ty1 - ty0) / parts;
    for (let p = 0; p < parts; p++) {
      const a = ty0 + p * len, b = a + len;
      m.box(tx0, tx1, a + 0.004, b - 0.004, top - 0.03, top, WHITE, TOP_EDGE);
      for (const y of p === 0 ? [a + 0.02, b - 0.06] : [b - 0.06]) {
        m.box(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, z, z + 0.035, BLACK);
        m.box(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, top - 0.065, top - 0.03, BLACK);
        m.box(tx0 + 0.02, tx0 + 0.06, y, y + 0.04, z + 0.035, top - 0.065, BLACK);
        m.box(tx1 - 0.06, tx1 - 0.02, y, y + 0.04, z + 0.035, top - 0.065, BLACK);
      }
    }
    if (k >= 2) {
      // the front: black wire mesh low down, over it on the raised rows a white panel
      const ya = ty0 + 0.06, yb = ty1 - 0.06;
      m.box(tx1 - 0.019, tx1 - 0.013, ya, yb, z + 0.04, z + 0.3, MESH);
      for (let y = ya + 0.12; y < yb; y += 0.12) m.box(tx1 - 0.013, tx1 - 0.01, y, y + 0.01, z + 0.04, z + 0.3, [70, 70, 74]);
      if (k >= 3) m.box(tx1 - 0.017, tx1 - 0.004, ya, yb, z + 0.3, top - 0.03, WHITE, PANEL_EDGE);
    }
    for (const y of k === 1 ? SEATS.filter(s => s < 18.6) : SEATS) {
      m.chair(xs + 0.45, y, { size: 0.38, z, face: "e" });
      m.place("desk", xs + 0.6, y, { flip: true, back: false });
      m.laptop(tx0 + 0.005 + 0.12, y, top, "e");
    }
    m.end();
    m.block(tx0, tx1, ty0, ty1);
  }
}

/** The teacher's desk along the south wall, the cabinet in the corner, the black chair between the desk and the wall. */
function teacher(m: ModelBuilder): void {
  const [dx0, dx1, dy0, dy1] = DESK, ym = (dy0 + dy1) / 2;
  m.box(dx0, dx1, dy0, dy1, TABLE_H - 0.03, TABLE_H, WHITE, TOP_EDGE);
  for (const x of [dx0 + 0.08, dx1 - 0.14]) {
    m.box(x - 0.02, x + 0.08, dy0 + 0.03, dy1 - 0.03, 0, 0.04, BLACK); // the foot
    m.box(x, x + 0.06, ym - 0.04, ym + 0.04, 0.04, TABLE_H - 0.06, BLACK); // the leg
    m.box(x - 0.01, x + 0.07, dy0 + 0.06, dy1 - 0.06, TABLE_H - 0.06, TABLE_H - 0.03, BLACK); // the bracket
  }
  m.box(dx0 + 0.14, dx1 - 0.2, ym - 0.02, ym + 0.02, TABLE_H - 0.09, TABLE_H - 0.06, BLACK);
  m.box(dx0 + 0.12, dx0 + 0.34, dy0 + 0.1, dy0 + 0.3, TABLE_H, TABLE_H + 0.1, [236, 226, 200]); // tissues
  m.box(dx0 + 0.2, dx0 + 0.27, dy0 + 0.16, dy0 + 0.23, TABLE_H + 0.1, TABLE_H + 0.13, [252, 252, 252]);
  m.box(dx0 + 0.5, dx0 + 0.84, dy0 + 0.14, dy0 + 0.2, TABLE_H, TABLE_H + 0.012, [238, 238, 238]); // a power strip on it
  m.box(dx0 + 0.9, dx0 + 1.06, dy0 + 0.1, dy0 + 0.16, TABLE_H, TABLE_H + 0.02, [30, 30, 33]); // remotes
  m.box(dx0 + 1.0, dx0 + 1.16, dy0 + 0.24, dy0 + 0.3, TABLE_H, TABLE_H + 0.02, [236, 236, 236]);
  m.box(dx0 + 0.3, dx0 + 0.5, dy1 - 0.12, dy1 - 0.08, 0, 0.02, [236, 236, 236]); // a power strip below
  m.box(dx0 + 0.36, dx0 + 0.38, dy1 - 0.1, dy1 - 0.04, 0.02, TABLE_H - 0.03, [200, 200, 200]); // its cable
  m.end();
  m.block(dx0, dx1, dy0, dy1);
  {
    const x1 = X1 - FACE - 0.09, x0 = x1 - 0.42, y0 = SOUTH_END - 0.5, y1 = SOUTH_END;
    m.box(x0, x1, y0, y1, 0, 0.04, [40, 40, 44]);
    m.box(x0, x0 + 0.02, y0, y1, 0.04, 0.58, WHITE);
    m.box(x1 - 0.02, x1, y0, y1, 0.04, 0.58, WHITE);
    m.box(x0 + 0.02, x1 - 0.02, y1 - 0.02, y1, 0.04, 0.58, WHITE);
    m.box(x0, x1, y0, y1, 0.58, 0.61, WHITE, PANEL_EDGE);
    m.box(x0 + 0.05, x1 - 0.05, y0 + 0.06, y1 - 0.06, 0.04, 0.48, [24, 24, 27]); // the computer in it
    m.box(x0 + 0.04, x0 + 0.26, y0 + 0.08, y0 + 0.24, 0.61, 0.72, [96, 186, 90]); // a green box
    m.box(x0 + 0.2, x1 - 0.04, y0 + 0.28, y1 - 0.06, 0.61, 0.66, [120, 70, 40]); // a brown pouch
    m.end();
    m.block(x0, x1, y0, y1);
  }
  const cx = (dx0 + dx1) / 2, cy = 19.18, OB: Rgb = [30, 30, 33];
  m.box(cx - 0.27, cx - 0.03, cy - 0.02, cy + 0.02, 0.04, 0.07, OB); // the star base on its castors
  m.box(cx + 0.03, cx + 0.27, cy - 0.02, cy + 0.02, 0.04, 0.07, OB);
  m.box(cx - 0.02, cx + 0.02, cy - 0.27, cy - 0.03, 0.04, 0.07, OB);
  m.box(cx - 0.02, cx + 0.02, cy + 0.03, cy + 0.25, 0.04, 0.07, OB);
  m.box(cx - 0.03, cx + 0.03, cy - 0.03, cy + 0.03, 0.04, 0.07, OB);
  for (const [u, v] of [[-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.23]] as const) m.box(cx + u - 0.022, cx + u + 0.022, cy + v - 0.022, cy + v + 0.022, 0, 0.04, [20, 20, 22]);
  m.box(cx - 0.025, cx + 0.025, cy - 0.025, cy + 0.025, 0.07, 0.4, [90, 92, 96]); // the gas lift
  m.box(cx - 0.24, cx + 0.24, cy - 0.24, cy + 0.2, 0.4, 0.48, OB); // the seat
  m.box(cx - 0.22, cx + 0.22, cy + 0.2, cy + 0.25, 0.5, 1.0, [40, 40, 44]); // the mesh back
  m.box(cx - 0.24, cx + 0.24, cy + 0.2, cy + 0.26, 1.0, 1.04, OB);
  for (const u of [-0.27, 0.23]) {
    m.box(cx + u, cx + u + 0.04, cy - 0.02, cy + 0.02, 0.48, 0.66, OB); // the arms
    m.box(cx + u, cx + u + 0.04, cy - 0.2, cy + 0.12, 0.66, 0.69, OB);
  }
  m.end();
}

function chalkboard(m: ModelBuilder): void {
  const [by0, by1] = BOARD_Y, col = (by1 - by0) / 3, bf = EF - 0.06; // bf: the boards' face
  const posts = [by0 - 0.05, by0 + col - 0.02, by0 + 2 * col - 0.02, by1 + 0.01];
  for (const y of posts) m.box(bf - 0.02, EF - 0.005, y, y + 0.04, 0, 0.98, STEEL);
  m.box(bf - 0.07, bf - 0.02, by0, by1, 0.8, 0.83, [150, 152, 156]); // the chalk ledge
  m.box(bf - 0.06, bf - 0.03, by0 + 0.5, by0 + 0.62, 0.83, 0.85, [250, 250, 250]); // a piece of chalk
  m.box(bf - 0.06, bf - 0.02, by0 + 2.3, by0 + 2.5, 0.83, 0.88, [120, 84, 52]); // a sponge
  m.end({ wall: "e" });
  for (const y of posts) for (const [z0, z1] of [[0.98, 1.555], [1.585, 2.3]] as const) m.box(bf - 0.02, EF - 0.005, y, y + 0.04, z0, z1, STEEL);
  m.box(bf - 0.02, EF - 0.005, by0 - 0.05, by1 + 0.05, 2.3, 2.38, STEEL); // the top rail
  m.box(bf - 0.02, EF - 0.005, by0 - 0.05, by1 + 0.05, 1.555, 1.585, STEEL); // between the two tiers
  for (let c = 0; c < 3; c++)
    for (const [z0, z1] of [[0.85, 1.55], [1.59, 2.29]] as const) {
      const a = by0 + c * col + 0.02, b = by0 + (c + 1) * col - 0.02;
      m.box(bf, EF - 0.01, a, b, z0, z1, BOARD);
      if (c === 1 && z0 > 1.5) continue; // (the name is written there)
      for (const [u, v, w, h] of [[0.2, 0.25, 0.5, 0.03], [0.7, 0.45, 0.35, 0.02], [0.35, 0.55, 0.6, 0.025]] as const)
        m.box(bf - 0.002, bf, a + u, a + u + w, z0 + v * (z1 - z0), z0 + v * (z1 - z0) + h, CHALK_DIM); // old chalk, rubbed out
    }
  m.end({ wall: "e" });
  const p = 0.042, mid = by0 + col + col / 2;
  ["PICSART", "ACADEMY"].forEach((word, line) => {
    const w = (word.length * 4 - 1) * p, ya = mid - w / 2, zt = 2.17 - line * 0.3;
    [...word].forEach((ch, n) =>
      GLYPH[ch]!.forEach((row, r) =>
        [...row].forEach((on, c) => {
          if (on === "1") m.box(bf - 0.005, bf - 0.002, ya + (n * 4 + c) * p, ya + (n * 4 + c + 1) * p - 0.006, zt - (r + 1) * p + 0.006, zt - r * p, CHALK);
        }),
      ),
    );
  });
  m.end({ wall: "e" });
}

function walls(m: ModelBuilder): void {
  m.lining(EF - 0.02, EF, DOOR[1] + 0.02, 17.45, "#ece6d6", "e");
  m.lining(EF - 0.02, EF, 17.45, Y1 - FACE, "#4c4c50", "e");
  m.lining(X0 + FACE, X0 + FACE + 0.02, Y0 + FACE, Y1 - FACE, "#3a291c", "w");
  m.lining(X0 + FACE + 0.02, EF - 0.02, Y1 - FACE - 0.02, Y1 - FACE, "#4c4c50", "s");
  m.lining(SOUTH_PILLAR[0], SOUTH_PILLAR[1], Y1 - FACE - SOUTH_PILLAR_OUT, Y1 - FACE, "#47474b", "s");
  m.lining(SOUTH_COLUMN[0], SOUTH_COLUMN[1], Y1 - FACE - 0.32, Y1 - FACE, "#47474b", "s");
  m.block(SOUTH_PILLAR[0], SOUTH_PILLAR[1], Y1 - FACE - SOUTH_PILLAR_OUT, Y1 - FACE);
  m.block(SOUTH_COLUMN[0], SOUTH_COLUMN[1], Y1 - FACE - 0.32, Y1 - FACE);
  // the back wall: vertical oak slats
  for (let y = Y0 + FACE + 0.03; y + 0.05 < Y1 - FACE; y += 0.09) m.box(WF, WF + 0.03, y, y + 0.05, 0, 2.38, OAK);
  m.end({ wall: "w" });
  // the south wall, west to east: the back wall's slats round the corner; the cream stretch between the two columns; the
  // black foam in three stretches; two speakers; horizontal slats at the top of the front stretch
  for (let x = WF + 0.06; x < 6.6; x += 0.09) m.box(x, x + 0.05, SF - 0.03, SF, 0, 2.38, OAK);
  for (const [a, b] of [[0, 1.2], [1.9, 2.38]] as const) m.box(SOUTH_PILLAR[1], SOUTH_COLUMN[0], SF - 0.004, SF, a, b, CREAM);
  for (const [a, b] of [[6.7, SOUTH_PILLAR[0]], [SOUTH_PILLAR[1], SOUTH_COLUMN[0]], [SOUTH_COLUMN[1], EF - 0.6]] as const) {
    m.box(a, b, SF - 0.05, SF, 1.2, 1.9, FOAM);
    for (let x = a + 0.12; x < b - 0.02; x += 0.12) m.box(x, x + 0.012, SF - 0.052, SF - 0.05, 1.2, 1.9, FOAM_LINE);
    for (let z = 1.32; z < 1.9; z += 0.12) m.box(a, b, SF - 0.054, SF - 0.052, z, z + 0.012, FOAM_LINE); // 5 lines
  }
  for (const x of [8.5, 9.6]) m.box(x, x + 0.16, SF - 0.09, SF - 0.05, 1.92, 2.04, [236, 236, 232]);
  for (let z = 2.08; z + 0.04 < 2.38; z += 0.07) m.box(SOUTH_COLUMN[1] + 0.02, EF - 0.02, SF - 0.03, SF, z, z + 0.045, OAK); // 4 slats
  m.end({ wall: "s" });
  // the east wall south of the board: the foam and the horizontal slats round the corner
  m.box(EF - 0.07, EF - 0.02, 17.6, SF - 0.05, 1.2, 1.9, FOAM);
  for (let y = 17.72; y < SF - 0.07; y += 0.12) m.box(EF - 0.072, EF - 0.07, y, y + 0.012, 1.2, 1.9, FOAM_LINE);
  for (let z = 2.08; z + 0.04 < 2.38; z += 0.07) m.box(EF - 0.05, EF - 0.02, 17.6, SF - 0.05, z, z + 0.045, OAK);
  m.end({ wall: "e" });
  // the north side (a low inner wall here): dark pillars on the cream
  const NF = Y0 + FACE;
  m.box(X0 + FACE + 0.05, NORTH_PILLARS[0]!, NF, NF + 0.015, 0, 1.0, CREAM);
  m.box(NORTH_PILLARS[0]! + PILLAR_W, X1 + FACE - 0.002, NF, NF + 0.015, 0, 1.0, CREAM);
  m.end({ wall: "n" });
  for (const x of NORTH_PILLARS) {
    // (the first begins behind the hall's shelf, set into it from the other side)
    const first = x === NORTH_PILLARS[0];
    m.lining(x, x + PILLAR_W, first ? SHELF_END[1] : Y0 + FACE + 0.015, PILLAR_FRONT, PILLAR, "n");
    if (first) m.lining(SHELF_END[0], x + PILLAR_W, Y0 + FACE + 0.015, SHELF_END[1], PILLAR, "n"); // beside the shelf
    m.block(x, x + PILLAR_W, Y0 + FACE, PILLAR_FRONT);
  }
  for (const x of NORTH_PILLARS) {
    // the foam on each pillar's face
    m.box(x + 0.03, x + PILLAR_W - 0.03, PILLAR_FRONT, PILLAR_FRONT + 0.04, 1.2, 1.9, FOAM);
    for (let u = x + 0.12; u < x + PILLAR_W - 0.05; u += 0.1) m.box(u, u + 0.012, PILLAR_FRONT + 0.04, PILLAR_FRONT + 0.042, 1.2, 1.9, FOAM_LINE);
    for (let z = 1.3; z < 1.85; z += 0.1) m.box(x + 0.03, x + PILLAR_W - 0.03, PILLAR_FRONT + 0.042, PILLAR_FRONT + 0.044, z, z + 0.012, FOAM_LINE); // 6 lines
    m.end({ wall: "n" });
  }
}

/** Along the north wall from the last pillar to the corner: the glass board, the water corner, the pier, the lectern. */
function northEast(m: ModelBuilder): void {
  const half = 0.8, stand = 0.05; // half the glass; its stand beyond it, right up against the pillar
  const boardX = NORTH_PILLARS[3]! + PILLAR_W + stand + half;
  glassBoard(m, { x: boardX, y: Y0 + FACE + 0.31, half });
  const cx = boardX + half + stand + 0.02, px0 = cx + PIER[0], px1 = cx + PIER[1];
  lectureCooler(m, { x: cx, y: Y0 + FACE + 0.015 });
  m.lining(px0, px1, Y0 + FACE + 0.015, Y0 + FACE + PIER[2], PILLAR, "n");
  m.block(px0, px1, Y0 + FACE, Y0 + FACE + PIER[2]);
  // the lectern: in the middle between the pier and the east wall, its back to the north one, it looks into the room
  const mid = (px1 + X1 - FACE) / 2, x0 = mid - 0.25, x1 = mid + 0.25, y0 = Y0 + FACE + 0.04, y1 = y0 + 0.4;
  m.box(x0 - 0.03, x1 + 0.03, y0 - 0.02, y1 + 0.04, 0, 0.04, WHITE);
  m.box(x0, x1, y0, y1, 0.04, 1.02, WHITE, PANEL_EDGE);
  m.box(x0 - 0.04, x1 + 0.04, y0 - 0.02, y1 + 0.08, 1.02, 1.08, [250, 250, 248], PANEL_EDGE);
  m.box(x0 - 0.04, x1 + 0.04, y1 + 0.05, y1 + 0.08, 1.08, 1.1, [210, 210, 206]); // the lip
  m.end();
  m.block(x0 - 0.04, x1 + 0.04, y0 - 0.02, y1 + 0.08);
}

export function lecture(m: ModelBuilder): void {
  ground(m);
  rows(m);
  teacher(m);
  chalkboard(m);
  walls(m);
  northEast(m);
}

const stand = ([x, y]: readonly [number, number]): PlaceSpec => ({ kind: "stand", i: x * M, j: y * M, flip: false, back: false, teacher: false, sofa: false, bag: false });
const STEPS = [3, 4, 5, 6].map(k => [rowX(k) * M, (rowX(k) + PITCH) * M, rowZ(k) * M] as const);

/** Tiles. */
export interface LectureExtra {
  /** the plan's furniture in it goes */
  area: Rect;
  /** behind the desk by the south wall, looking north */
  teacherSeat: PlaceSpec;
  /** where the teacher stands at a lesson: before the board's middle */
  front: Vec2;
  /** where one may stand */
  stands: readonly PlaceSpec[];
  /** how high the floor is at a point: the raised rows, 0 elsewhere */
  heightAt(i: number, j: number): number;
}
export const lectureRoom: RoomDef<LectureExtra> = {
  id: "lecture",
  floor: 1,
  build: lecture,
  extra: {
    area: [X0 * M, Y0 * M, X1 * M, Y1 * M],
    teacherSeat: { kind: "desk", i: ((DESK[0] + DESK[1]) / 2) * M, j: 19.14 * M, flip: false, back: true, teacher: true, sofa: false, bag: false },
    front: [15.2 * M, ((BOARD_Y[0] + BOARD_Y[1]) / 2) * M],
    stands: ([[14.2, 13.2], [14.2, 16.9], [15.0, 11.6], [13.6, 11.2]] as const).map(stand),
    heightAt(i, j) {
      if (j < Y0 * M || j > Y1 * M) return 0;
      for (const [a, b, z] of STEPS) if (i >= a && i < b) return z;
      return 0;
    },
  },
};
