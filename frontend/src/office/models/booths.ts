// The three felt booths along the Lecture hall's north wall and the coat racks: the steel one beside them, the wooden
// one on floor 2. The numbers of the old v2/booths.js, metres.
import { M } from "../../config/types";
import type { Rect } from "../types";
import type { Look, ModelBuilder } from "./kit";

const OLIVE = "#5d6a30", OLIVE_DARK = "#4f5a28", OLIVE_SEAT = "#6a7838", PINK = "#d9cdc8", CREAM = "#ebe3d1", SKIRT = "#b6b0a5";
const STEEL = "#3a3d42", BAG = "#8e9196", BAG_BLACK = "#202226", BAG_DARK = "#2a2c30";
const ROW = { x0: 9.65, x1: 14.75, back: 10.02, count: 3, depth: 1.05 } as const;
const FELT: Look = { grain: true };
/** the booths are shaded as the walls and the plan's tables are, the rack as the models */
const PLAIN: Look = { shade: "plain" }, LINED: Look = { ...FELT, ...PLAIN };

/** x0..x1 along the wall, back: the wall's face, depth: out of it to the open fronts (they look north). */
export interface BoothsSpec {
  x0?: number;
  x1?: number;
  back?: number;
  count?: number;
  depth?: number;
}
/**
 * base: the x of the face it stands against; dir: 1 its arms reach to the east, -1 to the west; y0..y1: how far its
 * four profiles are spread; t: their thickness; bags: what hangs on it.
 */
export interface RackSpec {
  base: number;
  dir?: 1 | -1;
  y0: number;
  y1: number;
  color?: string;
  bags?: "booths" | "backpack" | null;
  t?: number;
}
/** The rack beside the booths (floor 1). Metres, for coatRack(). */
export const RACK1: RackSpec = { base: ROW.x1 + 0.02, dir: 1, y0: ROW.back - ROW.depth, y1: ROW.back, bags: "booths" };
/** The wooden rack on the west side of floor 2's column (x 18.3..19, y 8.1..9.15). Metres, for coatRack(). */
export const RACK2: RackSpec = { base: 18.3 - 0.02, dir: -1, y0: 8.1, y1: 9.15, color: "#b8662f", bags: null, t: 0.03 };
/** The booths with their rack, TILES (x0, y0, x1, y1): the plan's armchairs, coffee tables and low walls in it give way. */
export const BOOTHS: { readonly area: Rect } = {
  area: [ROW.x0 * M - 0.2, (ROW.back - ROW.depth) * M - 0.2, (RACK1.base + 0.62) * M + 0.2, ROW.back * M + 0.3],
};

/** Without the rack. Its places: two on each seat, looking out. One whole thing. */
export function booths(m: ModelBuilder, { x0 = ROW.x0, x1 = ROW.x1, back = ROW.back, count = ROW.count, depth = ROW.depth }: BoothsSpec = {}): void {
  const front = back - depth, H = 2.1, facing = [0, -1] as const;
  // seen from behind they are cut low and the roof is gone, so whoever sits in them is seen
  const tall: Look = { ...LINED, fold: "tall", facing }, roof: Look = { ...LINED, fold: "roof", facing };
  m.box(x0, x1, back - 0.06, back, 0.18, H, OLIVE_DARK, tall);
  m.box(x0, x1, front, back, H - 0.12, H, OLIVE, roof);
  m.box(x0, x1, front, front + 0.08, H - 0.2, H - 0.12, OLIVE, roof); // the band hangs a little lower at the front
  const pitch = (x1 - x0) / count, posts: number[] = [];
  for (let k = 0; k <= count; k++) posts.push(k === 0 ? x0 + 0.05 : k === count ? x1 - 0.05 : x0 + k * pitch);
  for (const p of posts) {
    m.box(p - 0.05, p + 0.05, front, back - 0.06, 0.18, H - 0.12, OLIVE, tall); // the post
    m.box(p - 0.06, p + 0.06, front + 0.03, back - 0.06, 0, 0.18, CREAM, PLAIN); // its cream foot
  }
  for (let k = 0; k < count; k++) {
    const l = posts[k]! + 0.05, r = posts[k + 1]! - 0.05;
    m.box(l, r, front + 0.07, back - 0.06, 0.06, 0.4, CREAM, PLAIN); // the seat's plinth
    m.box(l, r, front + 0.11, back - 0.06, 0, 0.06, SKIRT, PLAIN); // its skirting
    m.box(l + 0.01, r - 0.01, front + 0.03, back - 0.12, 0.4, 0.49, OLIVE_SEAT, LINED); // the cushion
    for (const u of [0.3, 0.7]) m.place("desk", l + (r - l) * u, front + 0.42, { flip: false, back: true });
    // the back's lining: an olive band, two rows of pale panels over it; then the sides', on both posts
    m.box(l, r, back - 0.12, back - 0.06, 0.49, 0.92, OLIVE, LINED);
    m.box(l, r, back - 0.11, back - 0.06, 0.94, 1.43, PINK, tall);
    m.box(l, r, back - 0.11, back - 0.06, 1.45, H - 0.14, PINK, tall);
    for (const [a, b] of [[l, l + 0.05], [r - 0.05, r]] as const) {
      m.box(a, b, front + 0.1, back - 0.12, 0.49, 0.92, OLIVE, LINED);
      m.box(a, b, front + 0.1, back - 0.11, 0.94, 1.43, PINK, tall);
      m.box(a, b, front + 0.1, back - 0.11, 1.45, H - 0.22, PINK, tall);
    }
  }
  m.end();
  m.block(x0, x1, back - 0.2, back); // the back and the posts only: people walk in to sit down
  for (const p of posts) m.block(p - 0.06, p + 0.06, front, back);
}

/** Four flat profiles, every other one a little lower: a spine, arms at four heights, a foot. One whole thing. */
export function coatRack(m: ModelBuilder, { base, dir = 1, y0, y1, color = STEEL, bags = null, t = 0.014 }: RackSpec): void {
  const fins = Array.from({ length: 4 }, (_, k) => y1 - 0.05 - (k * (y1 - y0 - 0.1)) / 3);
  // u: out from the wall
  const put = (u0: number, u1: number, ya: number, yb: number, z0: number, z1: number, c: string, look?: Look): void => {
    m.box(base + dir * u0, base + dir * u1, ya, yb, z0, z1, c, look);
  };
  fins.forEach((y, f) => {
    const st = (f % 2) * 0.04;
    const bar = (u0: number, u1: number, z0: number, z1: number): void => put(u0, u1, y - t / 2, y + t / 2, z0, z1, color);
    bar(0, 0.06, 0.04, 1.88 - st); // the spine (on the foot)
    bar(0.06, 0.62, 1.6 - st, 1.66 - st); // the top arm
    bar(0.58, 0.62, 1.66 - st, 1.74 - st); // and its turned-up tip
    bar(0.06, 0.55, 0.98 - st, 1.03 - st); // the middle arm
    bar(0.51, 0.55, 1.03 - st, 1.09 - st);
    bar(0.06, 0.45, 0.62 - st, 0.66 - st); // the lower arms
    bar(0.41, 0.45, 0.66 - st, 0.71 - st);
    bar(0.06, 0.38, 0.4 - st, 0.44 - st);
    bar(-0.02, 0.56, 0, 0.04); // the foot
    bar(0.52, 0.56, 0.04, 0.08);
  });
  if (bags === "booths") {
    // a grey laptop bag on the middle arm, a black one on the lower arm, both on the front profile
    const y = fins[3]!;
    put(0.13, 0.47, y - 0.1, y - 0.018, 0.6, 0.9, BAG, FELT);
    for (const u of [0.18, 0.42]) put(u, u + 0.02, y - 0.03, y - 0.018, 0.9, 0.99, BAG_DARK);
    put(0.14, 0.4, y - 0.13, y - 0.025, 0.36, 0.58, BAG_BLACK, FELT);
    for (const u of [0.17, 0.35]) put(u, u + 0.018, y - 0.03, y - 0.018, 0.58, 0.6, BAG_BLACK);
  } else if (bags === "backpack") {
    // a black backpack on the second profile's middle arm: its front pocket, the loop over the arm
    const y = fins[1]! + t / 2 + 0.004;
    put(0.24, 0.5, y, y + 0.25, 0.45, 0.93, BAG_BLACK, FELT);
    put(0.28, 0.46, y + 0.25, y + 0.28, 0.5, 0.76, BAG_DARK, FELT);
    put(0.33, 0.41, y, y + 0.04, 0.93, 1.0, BAG_BLACK);
  }
  m.end();
  m.block(base + dir * -0.02, base + dir * 0.62, y0, y1);
}
