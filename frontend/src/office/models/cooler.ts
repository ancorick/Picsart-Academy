// The water corner: a cooler, a tube of paper cups, a bin of used ones: the numbers of the old v2/cooler.js, metres.
import { NORMAL } from "../../config/types";
import { seeded } from "../seeded";
import type { Rgb, Side, Vec3 } from "../types";
import type { Look, ModelBuilder } from "./kit";

/** face: where its front looks; scale: all of it smaller; bottle false: the kind with a flat top */
export interface CoolerOpts { white?: boolean; face?: Side; scale?: number; bottle?: boolean }
/** dir: the face it hangs on looks to the plus or the minus side; axis: along x or along y; lift: higher than usual */
export interface HolderOpts { dir?: 1 | -1; lift?: number; axis?: "x" | "y" }
export interface BinOpts { white?: boolean; scale?: number }

type Profile = readonly (readonly [number, number])[];
const scaled = (p: Profile, k: number): [number, number][] => p.map(([h, r]) => [h * k, r * k]);
const BOTTLE: Profile = [[0, 0.04], [0.035, 0.05], [0.07, 0.11], [0.1, 0.133], [0.2, 0.136], [0.3, 0.133], [0.4, 0.136], [0.44, 0.124], [0.465, 0.1]];
/** The ridges round the bottle: how high, its radius there, the line's colour over the blue. */
const RIDGES: readonly (readonly [number, number, Rgb])[] = [[0.1, 0.133, [128, 179, 230]], [0.2, 0.136, [38, 99, 173]], [0.3, 0.133, [107, 163, 222]], [0.4, 0.136, [38, 99, 173]]];
const CUP: Rgb = [240, 241, 243];
/**
 * The colours of the round things here are the middle of what the old ones had painted across them; a round side is
 * shaded by .77 on the average, so it is given that much more light, and its cap, which is not shaded, as much less.
 */
const LIT = 1.3;
type Round = Omit<Parameters<ModelBuilder["lathe"]>[0], "rgb" | "cap"> & { rgb: Rgb; cap?: Rgb };
const round = (m: ModelBuilder, { cap, ...o }: Round): void => {
  m.lathe({ ...o, look: { glow: LIT }, ...(cap ? { cap: [cap[0] / LIT, cap[1] / LIT, cap[2] / LIT] } : {}) });
};
const LYING = Math.sqrt(1 + 0.15 * 0.15); // the length of a tipped cup's axis: a little up at its mouth

/** (x0, y0): the smaller corner of its footprint. */
export function cooler(m: ModelBuilder, x0: number, y0: number, { white = false, face = "s", scale: k = 1, bottle = true }: CoolerOpts = {}): void {
  const [fx, fy] = NORMAL[face], sx = fy, sy = -fx; // forward; across the front, from its left to its right as one faces it
  const W = 0.31 * k, D = 0.33 * k, H = 0.98 * k;
  const ex = Math.abs(fx) * D + Math.abs(sx) * W, ey = Math.abs(fy) * D + Math.abs(sy) * W, cx = x0 + ex / 2, cy = y0 + ey / 2;
  const P = (f: number, s: number): [number, number] => [cx + fx * f + sx * s, cy + fy * f + sy * s];
  const B = (f0: number, f1: number, s0: number, s1: number, z0: number, z1: number, rgb: Rgb, look: Look = { shade: "plain" }): void => {
    const [xa, ya] = P(f0, s0), [xb, yb] = P(f1, s1);
    m.box(xa, xb, ya, yb, z0, z1, rgb, look);
  };
  // on the front: u from its left edge, z up (both unscaled), n: how many mm proud of the front; its colours are not shaded
  const F = (u0: number, u1: number, z0: number, z1: number, n: number, rgb: Rgb): void => B(D / 2, D / 2 + n * 0.001, u0 * k - W / 2, u1 * k - W / 2, z0 * k, z1 * k, rgb, { shade: "asis" });
  B(-D / 2, D / 2, -W / 2, W / 2, 0, H - 0.002, white ? [232, 233, 230] : [26, 26, 29], { shade: "plain", edge: white ? "rgba(120,124,130,.45)" : "rgba(0,0,0,.35)" });
  B(-D / 2, D / 2, -W / 2, W / 2, H - 0.002, H, white ? [244, 244, 241] : [34, 34, 38], { shade: "asis" });
  F(0.02, 0.29, 0.445, 0.45, 1, white ? [122, 125, 129] : [10, 10, 12]); // the lower door's seam
  F(0.037, 0.273, 0.481, 0.759, 1, white ? [108, 108, 112] : [70, 70, 75]);
  F(0.045, 0.265, 0.49, 0.75, 1.5, [12, 12, 14]); // the recess in its frame
  F(0.07, 0.24, 0.68, 0.73, 2, [217, 219, 222]); // the plate of the taps
  const taps: readonly (readonly [number, Rgb])[] = bottle ? [[0.105, [200, 69, 60]], [0.195, [63, 134, 200]]] : [[0.105, [230, 231, 233]], [0.195, [230, 231, 233]]];
  for (const [u, rgb] of taps) {
    F(u, u + 0.035, 0.64, 0.68, 3, rgb); // hot, cold
    F(u + 0.01, u + 0.025, 0.62, 0.64, 3, [157, 162, 168]);
  }
  F(0.06, 0.25, 0.495, 0.525, 2, [43, 43, 48]); // the drip tray
  for (let n = 0; n < 9; n++) F(0.07 + n * 0.02, 0.076 + n * 0.02, 0.497, 0.523, 3, [85, 85, 92]); // its grille
  F(0.08, 0.15, 0.57, 0.6, 2, [126, 126, 127]); // the sticker (.55 of 220 over the recess)
  F(0.05, 0.12, 0.925, 0.932, 1, [184, 50, 43]); // the brand
  // the lights: three dots of one size on any cooler, the two grey ones run together and lie over the yellow
  const du = 0.0167 / k, dz = 0.021 / k;
  F(0.275 - du, 0.275 + du, 0.93 - dz, 0.93 + dz, 1, [255, 210, 58]);
  F(0.275 - du, 0.275 + du, 0.88 - dz, 0.905 + dz, 2, [106, 106, 112]);
  if (bottle) {
    const [bx, by] = P(0.01 * k, 0), [hx, hy] = P(D / 2 - 0.045 * k, 0.05 * k - W / 2);
    round(m, { at: [bx, by, H], profile: scaled([[0, 0.07], [0.002, 0.07]], k), rgb: white ? [201, 203, 207] : [17, 17, 20], seg: 20 }); // the bottle's seat
    round(m, { at: [bx, by, H], profile: scaled(BOTTLE, k), rgb: [54, 112, 183], cap: [20, 60, 120], seg: 24 });
    round(m, { at: [bx, by, H + 0.465 * k], profile: scaled([[0, 0.094], [0.001, 0.094]], k), rgb: [20, 60, 120], cap: [88, 147, 212], seg: 24 }); // (its rim is dark)
    for (const [z, r, rgb] of RIDGES) round(m, { at: [bx, by, H + z * k - 0.005], profile: [[0, (r + 0.001) * k], [0.01, (r + 0.001) * k]], rgb, seg: 24 });
    // the handle on the bottle's left side (as one faces the front) and the two short bars that hold it (the old one hung in the air)
    const G = (s0: number, s1: number, z0: number, z1: number): void => B(0.01 * k - 0.035 * k, 0.01 * k + 0.035 * k, -s1 * k, -s0 * k, H + z0 * k, H + z1 * k, [30, 85, 165]);
    G(0.149, 0.161, 0.13, 0.33);
    G(0.125, 0.149, 0.13, 0.145);
    G(0.125, 0.149, 0.315, 0.33);
    round(m, { at: [hx, hy, H], profile: [[0, 0.026 * k], [0.085 * k, 0.036 * k]], rgb: CUP, cap: [233, 235, 238], seg: 12 }); // a paper cup on the front left corner
  }
  m.end();
}

/** x0: the face it hangs on; y: the middle of the tube along it. axis "y": the face looks along y, so x0 is a y and y an x. */
export function cupHolder(m: ModelBuilder, x0: number, y: number, { dir = 1, lift = 0, axis = "x" }: HolderOpts = {}): void {
  const r = 0.038, c = x0 + 0.05 * dir, BEIGE: Rgb = [239, 226, 191];
  const XY = (p: number, q: number): [number, number] => (axis === "y" ? [q, p] : [p, q]);
  const tube = (z: number, profile: Profile, rgb: Rgb, cap?: Rgb, alpha?: number): void => {
    const at: Vec3 = [...XY(c, y), z + lift], o = { at, profile, rgb, seg: 14 };
    if (alpha === undefined) round(m, { ...o, ...(cap ? { cap } : {}) });
    else m.lathe({ ...o, alpha });
  };
  const [xa, ya] = XY(x0, y - 0.03), [xb, yb] = XY(x0 + 0.015 * dir, y + 0.03);
  m.box(xa, xb, ya, yb, 0.92 + lift, 1.04 + lift, [216, 201, 162]); // the bracket
  tube(0.865, [[0, 0.022], [0.055, 0.03]], [242, 243, 245]); // the cup sticking out below
  tube(0.92, [[0, r + 0.004], [0.07, r + 0.004]], BEIGE, [230, 216, 178]);
  tube(0.99, [[0, r - 0.006], [0.27, r - 0.006]], [244, 245, 246], [246, 247, 248]); // the cups inside
  tube(0.99, [[0, r], [0.36, r]], [225, 235, 242], undefined, 0.35); // the clear tube
  tube(1.35, [[0, r + 0.004], [0.04, r + 0.004], [0.065, r - 0.01]], BEIGE, [239, 227, 195]); // the cap
  m.end();
}

/** x, y: its middle. */
export function cupBin(m: ModelBuilder, x: number, y: number, { white = false, scale: k = 1 }: BinOpts = {}): void {
  const H = 0.36 * k, r0 = 0.12 * k, r1 = 0.145 * k, rnd = seeded(white ? 977 : 4242);
  round(m, { at: [x, y, 0], profile: [[0, r0], [H, r1]], rgb: white ? [236, 238, 240] : [30, 30, 34], cap: white ? [141, 145, 151] : [11, 11, 13], seg: 20 });
  const bag: Profile = [[0, r1 + 0.004 * k], [0.04 * k, r1 + 0.006 * k]]; // over the rim
  round(m, { at: [x, y, H - 0.035 * k], profile: bag, rgb: white ? [195, 198, 203] : [44, 44, 49], cap: white ? [124, 128, 135] : [21, 21, 24], seg: 20 });
  for (let n = 0; n < (white ? 7 : 16); n++) {
    // the used cups: how far round, how far out, how high, tipped or not, which way
    const a = rnd() * Math.PI * 2, s = Math.sqrt(rnd()) * 0.105 * k, z = H - 0.02 * k + (0.105 * k - s) * 0.55 + rnd() * 0.03 * k, tip = rnd() < 0.55, ang = rnd() * Math.PI * 2;
    round(m, {
      at: [x + Math.cos(a) * s, y + Math.sin(a) * s, tip ? z + 0.025 * k : z],
      ...(tip ? { axis: [Math.cos(ang) / LYING, Math.sin(ang) / LYING, 0.15 / LYING] as const } : {}),
      profile: [[0, 0.024 * k], [0.07 * k, 0.033 * k]],
      rgb: CUP,
      cap: [231, 233, 236],
      seg: 10,
    });
  }
  m.end();
}
