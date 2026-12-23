// The Work Space's rows of tables, floor 2, and what stands on them: the numbers of the old v2/workrow.js, metres.
// A row runs north to south, two tables long, people on both sides. Each half of it with all that stands on it and under
// it is one thing. A place of a thing: cx the row's middle line, s the side, d how far from the line, y along the row.
import type { Rgb, Vec2 } from "../types";
import type { ModelBuilder } from "./kit";
import { MACBOOK } from "./laptop";
import type { PlantSpec } from "./plants";

/** the tables' height; the row from y to y; the join of its halves; the four seats of a side */
export const TOP = 0.75, ROW_Y: Vec2 = [2.1, 6.0], MID = 4.05, SEAT_Y = [2.5875, 3.5625, 4.5375, 5.5125] as const;
export const WHITE: Rgb = [244, 244, 241], STEEL: Rgb = [26, 26, 29], FELT: Rgb = [122, 126, 131], FELT_D: Rgb = [40, 41, 45], CAB: Rgb = [240, 240, 237];
const BLACK: Rgb = [24, 24, 27], PANEL: Rgb = [30, 31, 35], OFF: Rgb = [14, 15, 19], LOGO: Rgb = [150, 152, 158], ALU: Rgb = [196, 200, 207];

/** -1 the row's west side, 1 the east */
export type RowSide = 1 | -1;
/** A part of a lit screen, 0..1 along it and up it. */
export type ScreenArt = readonly [u0: number, u1: number, v0: number, v1: number, c: Rgb];
export interface MonitorOpts {
  /** standing on end */
  v?: boolean;
  w?: number;
  h?: number;
  /** a riser under its foot, so high; a tall stand, so much higher */
  lift?: number;
  rise?: number;
  stand?: Rgb;
  /** the lit screen's colour, dark unless given, and what is on it */
  screen?: Rgb;
  art?: readonly ScreenArt[];
  /** a wide curved one: its outer thirds so much nearer the person */
  curve?: number;
}
/** What parts the two sides: one screen of felt (cap: in a black frame), or panels from y to y, a frame round each. */
export interface RowScreen {
  h: number;
  rgb: Rgb;
  cap?: boolean;
  panels?: readonly Vec2[];
}
/** What stands at a place: k from the north, 0 and 1 on the north half; y: another middle than the seat's. */
export interface RowPlace {
  k: 0 | 1 | 2 | 3;
  s: RowSide;
  y?: number;
  put(cx: number, s: RowSide, y: number): void;
}
export type RowKit = ReturnType<typeof rowKit>;

/** The pieces the rows are laid out with. */
export function rowKit(m: ModelBuilder) {
  const X = (cx: number, s: RowSide, d0: number, d1: number): Vec2 => (s > 0 ? [cx + d0, cx + d1] : [cx - d1, cx - d0]);
  const put = (cx: number, s: RowSide, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number, rgb: Rgb): void => {
    const [a, b] = X(cx, s, d0, d1);
    m.box(a, b, y0, y1, z0, z1, rgb);
  };
  /** On its stand by the middle line, the screen to the side s. */
  const monitor = (cx: number, s: RowSide, y: number, o: MonitorOpts = {}): void => {
    const v = !!o.v, w = o.w || (v ? 0.31 : 0.54), h = o.h || (v ? 0.54 : w * 0.6), z0 = TOP + (o.lift || 0), zb = z0 + (v ? 0.07 : 0.1) + (o.rise || 0), st = o.stand || BLACK;
    if (o.lift) put(cx, s, 0.04, 0.26, y - 0.16, y + 0.16, TOP, z0, [238, 238, 235]); // the riser
    put(cx, s, 0.05, 0.23, y - 0.11, y + 0.11, z0, z0 + 0.012, st); // the foot
    put(cx, s, 0.085, 0.115, y - 0.025, y + 0.025, z0 + 0.012, zb + h * 0.6, st); // the neck
    const a = y - w / 2 + 0.012, b = y + w / 2 - 0.012, c = zb + 0.022, d = zb + h - 0.012;
    if (o.curve) {
      const q = o.curve, t = w / 6;
      put(cx, s, 0.115, 0.137, y - t, y + t, zb, zb + h, PANEL); // the panel: its middle,
      put(cx, s, 0.115 + q, 0.137 + q, y - w / 2, y - t, zb, zb + h, PANEL);
      put(cx, s, 0.115 + q, 0.137 + q, y + t, y + w / 2, zb, zb + h, PANEL); // its wings
      put(cx, s, 0.137, 0.139, y - t, y + t, c, d, o.screen || OFF); // the screen on each
      put(cx, s, 0.137 + q, 0.139 + q, a, y - t, c, d, o.screen || OFF);
      put(cx, s, 0.137 + q, 0.139 + q, y + t, b, c, d, o.screen || OFF);
    } else {
      put(cx, s, 0.115, 0.137, y - w / 2, y + w / 2, zb, zb + h, PANEL); // the panel
      put(cx, s, 0.137, 0.139, a, b, c, d, o.screen || OFF); // the screen
      for (const [u0, u1, v0, v1, rgb] of o.art || [])
        put(cx, s, 0.139, 0.1396, a + (b - a) * u0, a + (b - a) * u1, c + (d - c) * v0, c + (d - c) * v1, rgb);
    }
    put(cx, s, 0.113, 0.115, y - 0.022, y + 0.022, zb + h * 0.72, zb + h * 0.72 + 0.03, LOGO); // the maker's badge on its back
  };
  const mat = (cx: number, s: RowSide, y: number, half: number, rgb: Rgb = [28, 28, 31]): void => put(cx, s, 0.27, 0.53, y - half, y + half, TOP, TOP + 0.003, rgb);
  /** A keyboard (on: on a mat) and the mouse beside it, so far off; false: none. */
  const keys = (cx: number, s: RowSide, y: number, o: { on?: boolean; white?: boolean; mouse?: number | false } = {}): void => {
    const z = TOP + (o.on ? 0.003 : 0), base: Rgb = o.white ? [228, 230, 232] : [30, 30, 33], cap: Rgb = o.white ? [248, 248, 248] : [56, 58, 62];
    put(cx, s, 0.36, 0.49, y - 0.2, y + 0.2, z, z + 0.012, base);
    put(cx, s, 0.368, 0.482, y - 0.192, y + 0.192, z + 0.012, z + 0.014, cap);
    if (o.mouse !== false)
      put(cx, s, 0.39, 0.45, y + (o.mouse || 0.26), y + (o.mouse || 0.26) + 0.04, z, z + 0.02, o.white ? [236, 236, 236] : [34, 34, 38]);
  };
  /** A MacBook shut, the logo on its lid. */
  const shut = (cx: number, s: RowSide, y: number): void => {
    put(cx, s, 0.28, 0.28 + MACBOOK.D, y - MACBOOK.W / 2, y + MACBOOK.W / 2, TOP, TOP + 0.016, ALU);
    put(cx, s, 0.375, 0.401, y - 0.013, y + 0.013, TOP + 0.016, TOP + 0.0165, [238, 239, 242]);
  };
  /** One open for good, with nobody at it, on a stand when lifted: its screen never glows. */
  const open = (cx: number, s: RowSide, y: number, lift = 0): void => {
    if (lift) put(cx, s, 0.3, 0.46, y - 0.11, y + 0.11, TOP, TOP + lift, [172, 176, 182]);
    m.laptop(cx + s * 0.38, y, TOP + lift, s > 0 ? "w" : "e", { always: true });
  };
  /** The one of whoever sits there, z over the top. */
  const lap = (cx: number, s: RowSide, y: number, z = 0): unknown => m.laptop(cx + s * 0.38, y, TOP + z, s > 0 ? "w" : "e");
  /** Headphones. */
  const phones = (cx: number, s: RowSide, y: number, d: number, rgb: Rgb = [34, 34, 38], z = TOP): void => {
    put(cx, s, d, d + 0.07, y - 0.075, y - 0.03, z, z + 0.035, rgb);
    put(cx, s, d, d + 0.07, y + 0.03, y + 0.075, z, z + 0.035, rgb);
    put(cx, s, d + 0.025, d + 0.045, y - 0.03, y + 0.03, z + 0.02, z + 0.035, rgb);
  };
  const thing = (cx: number, s: RowSide, d0: number, d1: number, y0: number, y1: number, h: number, rgb: Rgb, z = TOP): void => put(cx, s, d0, d1, y0, y1, z, z + h, rgb);
  /** A pot with its plant, z over the top; tag: the shop's white tag still on it. */
  const pot = (
    cx: number, s: RowSide, d0: number, d1: number, y0: number, y1: number, h: number, rgb: Rgb,
    plant: Pick<PlantSpec, "kind" | "seed" | "size">, o: { z?: number; tag?: boolean } = {},
  ): void => {
    const z = TOP + (o.z || 0), ym = (y0 + y1) / 2;
    put(cx, s, d0, d1, y0, y1, z, z + h, rgb);
    put(cx, s, d0 + 0.012, d1 - 0.012, y0 + 0.012, y1 - 0.012, z + h, z + h + 0.003, [52, 40, 30]); // the soil
    if (o.tag) put(cx, s, d1, d1 + 0.002, ym - 0.022, ym + 0.022, z + h * 0.3, z + h * 0.8, [244, 244, 240]);
    const [a, b] = X(cx, s, d0, d1);
    m.foliage({ x: (a + b) / 2, y: ym, z: z + h + 0.003, r: (d1 - d0) / 2 - 0.012, ...plant });
  };
  /** A computer under the top; glow: its lit strip, trooper: the white helmet on its side. */
  const tower = (cx: number, s: RowSide, y: number, o: { glow?: boolean; trooper?: boolean } = {}): void => {
    put(cx, s, 0.08, 0.3, y - 0.22, y + 0.22, 0, 0.44, [22, 22, 25]);
    if (o.glow) put(cx, s, 0.3, 0.302, y - 0.16, y + 0.16, 0.08, 0.1, [214, 40, 48]);
    if (o.trooper) {
      put(cx, s, 0.3, 0.302, y - 0.08, y + 0.08, 0.12, 0.3, [240, 240, 238]);
      put(cx, s, 0.302, 0.3035, y - 0.06, y - 0.015, 0.2, 0.24, [20, 20, 22]);
      put(cx, s, 0.302, 0.3035, y + 0.015, y + 0.06, 0.2, 0.24, [20, 20, 22]);
      put(cx, s, 0.302, 0.3035, y - 0.03, y + 0.03, 0.13, 0.16, [20, 20, 22]);
    }
  };
  const bin = (cx: number, s: RowSide, y: number): void => put(cx, s, 0.1, 0.34, y - 0.12, y + 0.12, 0, 0.3, [44, 45, 49]);
  /** Half a row, y a..b: the steel loops at its ends and the rails under the top, the two tops, the screen between them. */
  const table = (cx: number, a: number, b: number, screen: RowScreen, north: boolean): void => {
    for (const ly of [a + 0.02, b - 0.06]) {
      m.box(cx - 0.5, cx + 0.5, ly, ly + 0.04, 0, 0.04, STEEL);
      m.box(cx - 0.5, cx + 0.5, ly, ly + 0.04, 0.68, 0.72, STEEL);
      m.box(cx - 0.5, cx - 0.46, ly, ly + 0.04, 0.04, 0.68, STEEL);
      m.box(cx + 0.46, cx + 0.5, ly, ly + 0.04, 0.04, 0.68, STEEL);
    }
    m.box(cx - 0.5, cx - 0.46, a + 0.06, b - 0.06, 0.68, 0.72, STEEL);
    m.box(cx + 0.46, cx + 0.5, a + 0.06, b - 0.06, 0.68, 0.72, STEEL);
    const edge = { edge: "rgba(168,170,174,.9)" };
    m.box(cx - 0.55, cx - 0.015, a, b, 0.72, TOP, WHITE, edge);
    m.box(cx + 0.015, cx + 0.55, a, b, 0.72, TOP, WHITE, edge);
    const zt = TOP + screen.h;
    if (screen.panels) {
      for (const [p0, p1] of screen.panels) {
        const c0 = Math.max(p0, a), c1 = Math.min(p1, b);
        if (c1 - c0 < 0.05) continue;
        const f0 = p0 >= a ? c0 + 0.02 : c0, f1 = p1 <= b ? c1 - 0.02 : c1; // the felt between its posts
        if (p0 >= a) m.box(cx - 0.015, cx + 0.015, c0, f0, 0.72, zt, STEEL);
        if (p1 <= b) m.box(cx - 0.015, cx + 0.015, f1, c1, 0.72, zt, STEEL);
        m.box(cx - 0.012, cx + 0.012, f0, f1, 0.72, zt - 0.015, screen.rgb);
        m.box(cx - 0.015, cx + 0.015, f0, f1, zt - 0.015, zt, STEEL);
      }
      return;
    }
    const s0 = north ? a + 0.05 : a, s1 = north ? b : b - 0.05;
    if (screen.cap) {
      m.box(cx - 0.015, cx + 0.015, north ? s0 : s1 - 0.02, north ? s0 + 0.02 : s1, 0.72, zt, STEEL); // the post at the row's end
      m.box(cx - 0.012, cx + 0.012, north ? s0 + 0.02 : s0, north ? s1 : s1 - 0.02, 0.72, zt - 0.015, screen.rgb);
      m.box(cx - 0.015, cx + 0.015, north ? s0 + 0.02 : s0, north ? s1 : s1 - 0.02, zt - 0.015, zt, STEEL); // the rail along its top
    } else m.box(cx - 0.015, cx + 0.015, s0, s1, 0.72, zt, screen.rgb);
  };
  /** extras: more on a half, before it is closed. */
  const rowOf = (cx: number, screen: RowScreen, places: readonly RowPlace[], extras?: (cx: number, north: boolean) => void): void => {
    for (const north of [true, false]) {
      const [a, b] = north ? [ROW_Y[0], MID] : [MID, ROW_Y[1]];
      table(cx, a, b, screen, north);
      for (const p of places) if (p.k < 2 === north) p.put(cx, p.s, p.y ?? SEAT_Y[p.k]);
      if (extras) extras(cx, north);
      m.end();
    }
    m.block(cx - 0.55, cx + 0.55, ROW_Y[0], ROW_Y[1]);
  };
  /** A white one of three drawers, its front on the side s. */
  const pedestal = (x0: number, x1: number, y0: number, y1: number, s: RowSide): void => {
    m.box(x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, 0, 0.03, [60, 60, 64]);
    m.box(x0, x1, y0, y1, 0.03, 0.6, CAB, { edge: "rgba(170,170,166,.9)" });
    const f = s > 0 ? x1 : x0;
    for (const z of [0.22, 0.41]) m.box(f, f + s * 0.003, y0 + 0.01, y1 - 0.01, z - 0.004, z + 0.004, [198, 198, 194]);
    for (const z of [0.13, 0.32, 0.51])
      m.box(f + s * 0.003, f + s * 0.02, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, z - 0.02, z + 0.02, [36, 36, 40]);
  };
  return { put, monitor, mat, keys, shut, open, lap, phones, thing, pot, tower, bin, rowOf, pedestal };
}
