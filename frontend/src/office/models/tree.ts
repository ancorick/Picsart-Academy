// The New Year tree in the hall, from two photos of the real one: a full dark fir on a thin trunk, balls of white, red and
// gold with a few toys among them, small warm lights, a golden star. It stands between the sofa's south end and the wall by
// the entrance, where the glass board stood (glassBoard.ts). One whole thing. Metres.
import type { Rgb, Vec2, Vec3 } from "../types";
import { HEIGHT_SCALE } from "../storeys";
import { seeded } from "../seeded";
import type { ModelBuilder } from "./kit";

/** its trunk on the plan */
const AT: Vec2 = [20.65, 18.7];
/** the lowest branches grow from `foot`, the top one ends at `top`; `wide`: how far the lowest reach; `star`: its middle */
const TREE = { foot: 0.5, top: 3.0, wide: 0.54, star: 3.2 } as const;
const TIERS = 17, BALLS = 84, LIGHTS = 150;
/** The map shows heights shorter than they are: what is to look round is made so much taller. */
const TALL = 1 / HEIGHT_SCALE;

const NEEDLES: readonly Rgb[] = [[34, 64, 36], [41, 74, 41], [48, 84, 46], [38, 69, 42]], TIPS: readonly Rgb[] = [[66, 106, 58], [76, 116, 64], [58, 96, 54]];
const INSIDE: Rgb = [22, 42, 27], TRUNK: Rgb = [58, 42, 30], STAND: Rgb = [34, 36, 38], GOLD: Rgb = [232, 190, 92], LAMP: Rgb = [255, 206, 84];
const WHITE: Rgb = [244, 243, 238], RED: Rgb = [196, 24, 32], STRIPE: Rgb = [214, 176, 92];
/** what hangs on it, as often as on the photos; a second colour goes in stripes: down the ball, or round it */
interface Ball { c: Rgb; c2?: Rgb; round?: boolean; often: number }
const HANGS: readonly Ball[] = [
  { c: WHITE, c2: [222, 221, 216], often: 30 },
  { c: RED, often: 24 },
  { c: [222, 168, 44], often: 18 },
  { c: [204, 172, 112], often: 9 },
  { c: [122, 22, 38], often: 6 },
  { c: [196, 202, 210], often: 5 },
  { c: [196, 134, 110], often: 4 },
  { c: WHITE, c2: STRIPE, often: 4 },
];

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k].map(Math.round) as unknown as Rgb;
/** How far the branches reach, t of the way up (0..1). */
const reach = (t: number): number => 0.05 + (TREE.wide - 0.05) * (1 - t) ** 0.92;
/** How much lower than where it grows from a branch ends. */
const droop = (t: number): number => 0.1 + 0.16 * (1 - t);
const heightAt = (t: number): number => TREE.foot + (TREE.top - 0.16 - TREE.foot) * t;
/** On the tree's outside, t of the way up, on the side phi; out: of its reach. */
const outside = (t: number, phi: number, out: number): Vec3 => [AT[0] + Math.cos(phi) * reach(t) * out, AT[1] + Math.sin(phi) * reach(t) * out, heightAt(t) - droop(t)];

/** A twig: a pointed blade with a ridge along it, w to either side. */
function twig(m: ModelBuilder, a: Vec3, b: Vec3, w: number, c: Rgb): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, at = 0.42;
  for (const s of [-1, 1]) {
    const p: Vec3 = [a[0] + dx * at - (dy / l) * w * s, a[1] + dy * at + (dx / l) * w * s, a[2] + (b[2] - a[2]) * at - w * 0.9];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]] as const;
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, up = n[2] < 0 ? -1 : 1;
    m.face([a, p, b], [n[0] * up, n[1] * up, n[2] * up], c);
  }
}
/** A ball, lighter at its top. */
function ball(m: ModelBuilder, [x, y, z]: Vec3, r: number, { c, c2, round }: Pick<Ball, "c" | "c2" | "round">): void {
  const cols = 10, rows = 6;
  m.sheet({
    cols, rows, closed: true,
    // (columns round it, rows upwards)
    at: (col, row) => {
      const a = (col / cols) * 2 * Math.PI, h = (Math.PI * Math.max(0.03, Math.min(rows - 0.03, row))) / rows;
      return [x + Math.cos(a) * Math.sin(h) * r, y + Math.sin(a) * Math.sin(h) * r, z - Math.cos(h) * r * TALL];
    },
    rgb: (col, row) => {
      const own = c2 && (round ? row : col) % 2 ? c2 : c;
      return row < rows - 2 ? own : mix(own, [255, 255, 255], row === rows - 2 ? 0.1 : 0.2);
    },
  });
}

function branches(m: ModelBuilder, rnd: () => number): void {
  const one = <T>(of: readonly T[]): T => of[Math.floor(rnd() * of.length)]!;
  for (let k = 0; k < TIERS; k++) {
    const t = k / (TIERS - 1), n = Math.round(6 + 13 * (1 - t));
    for (let i = 0; i < n; i++) {
      const phi = ((i + (k % 2) / 2 + (rnd() - 0.5) * 0.5) / n) * 2 * Math.PI, long = reach(t) * (0.86 + rnd() * 0.26), z = heightAt(t) + (rnd() - 0.5) * 0.06;
      const on = (f: number): Vec3 => [AT[0] + Math.cos(phi) * long * f, AT[1] + Math.sin(phi) * long * f, z - droop(t) * (f * 1.5 - 0.5 * f * f)];
      const w = 0.03 + 0.022 * (1 - t);
      twig(m, on(0.25), on(1), w, one(NEEDLES));
      // the side twigs, shorter towards its end, their tips younger and lighter
      for (const [f, l] of [[0.5, 0.42], [0.72, 0.3]] as const)
        for (const s of [-1, 1]) {
          const a = phi + s * (0.75 + rnd() * 0.25), from = on(f), far = long * l;
          twig(m, from, [from[0] + Math.cos(a) * far, from[1] + Math.sin(a) * far, from[2] - 0.02 - rnd() * 0.05], w * 0.85, one(NEEDLES));
        }
      twig(m, on(0.78), on(1.1), w * 0.6, one(TIPS));
    }
  }
  // the top shoot, needles all round it
  for (let k = 0; k < 10; k++) {
    const phi = k * 2.4, z = TREE.top - 0.3 + k * 0.022;
    twig(m, [AT[0], AT[1], z + 0.1], [AT[0] + Math.cos(phi) * 0.06, AT[1] + Math.sin(phi) * 0.06, z], 0.018, one(NEEDLES));
  }
}

function star(m: ModelBuilder): void {
  // (its face to the hall, away from the wall)
  const way = -Math.PI / 2 + 0.25, n: Vec2 = [Math.cos(way), Math.sin(way)], side: Vec2 = [-n[1], n[0]], r = 0.13, thick = 0.035;
  const p = (k: number): Vec3 => {
    const a = (k / 10) * 2 * Math.PI, l = k % 2 ? r * 0.42 : r;
    return [AT[0] + side[0] * Math.sin(a) * l, AT[1] + side[1] * Math.sin(a) * l, TREE.star + Math.cos(a) * l * 1.6];
  };
  for (const s of [-1, 1])
    for (let k = 0; k < 10; k++) {
      const c: Vec3 = [AT[0] + n[0] * thick * s, AT[1] + n[1] * thick * s, TREE.star], a = p(k), b = p(k + 1);
      const u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]] as const, v = [b[0] - c[0], b[1] - c[1], b[2] - c[2]] as const;
      const q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, out = (q[0] * n[0] + q[1] * n[1]) * s < 0 ? -1 : 1;
      m.face([c, a, b], [q[0] * out, q[1] * out, q[2] * out], k % 2 ? GOLD : [250, 214, 122]);
    }
}

/** The toys among the balls: owls and a bear of white fur, a stocking, a present. t: of the way up, phi: the side. */
function toys(m: ModelBuilder): void {
  const DARK: Rgb = [30, 28, 28];
  const beast = (t: number, phi: number, ears: "sharp" | "round"): void => {
    const [x, y, z] = outside(t, phi, 1.02), dx = Math.cos(phi), dy = Math.sin(phi);
    ball(m, [x, y, z - 0.04], 0.046, { c: WHITE });
    ball(m, [x, y, z + 0.055], 0.036, { c: WHITE });
    for (const s of [-1, 1]) {
      const ex = x - dy * s * 0.022, ey = y + dx * s * 0.022;
      m.cylinder(ex, ey, z + 0.09, z + 0.13, 0.013, WHITE, { r1: ears === "sharp" ? 0.002 : 0.011, seg: 6 });
      m.sphere(x + dx * 0.032 - dy * s * 0.013, y + dy * 0.032 + dx * s * 0.013, z + 0.065, 0.007, DARK);
    }
  };
  beast(0.52, 3.5, "sharp");
  beast(0.44, 0.9, "sharp");
  beast(0.4, 5.2, "round");
  const [sx, sy, sz] = outside(0.36, 4.2, 1.04);
  m.box(sx - 0.02, sx + 0.02, sy - 0.02, sy + 0.02, sz - 0.07, sz + 0.05, RED).box(sx - 0.05, sx + 0.02, sy - 0.02, sy + 0.02, sz - 0.1, sz - 0.06, RED);
  m.box(sx - 0.025, sx + 0.025, sy - 0.025, sy + 0.025, sz + 0.04, sz + 0.08, WHITE);
  for (const [t, phi] of [[0.08, 2.75], [0.2, 0.2]] as const) {
    const [x, y, z] = outside(t, phi, 1.04);
    m.box(x - 0.04, x + 0.04, y - 0.04, y + 0.04, z - 0.06, z + 0.05, [30, 112, 70]).box(x - 0.042, x + 0.042, y - 0.01, y + 0.01, z - 0.061, z + 0.052, RED).box(x - 0.01, x + 0.01, y - 0.042, y + 0.042, z - 0.061, z + 0.052, RED);
  }
}

export function newYearTree(m: ModelBuilder): void {
  const rnd = seeded(2027), [x, y] = AT;
  m.object({ pivot: AT });
  for (const [a, b] of [[0.24, 0.018], [0.018, 0.24]] as const) m.box(x - a, x + a, y - b, y + b, 0, 0.04, STAND);
  m.cylinder(x, y, 0.04, TREE.foot + 0.1, 0.03, TRUNK, { seg: 10 });
  // (dark between the branches, so the floor does not show through)
  m.lathe({ at: [x, y, TREE.foot - 0.08], profile: [[0, 0.06], [0.02, TREE.wide * 0.6], [TREE.top - TREE.foot - 0.1, 0.012]], rgb: INSIDE, seg: 16 });
  branches(m, rnd);

  const all = HANGS.reduce((n, h) => n + h.often, 0);
  const pick = (): Ball => {
    let k = rnd() * all;
    return HANGS.find(h => (k -= h.often) < 0) ?? HANGS[0]!;
  };
  // (as many on a stretch as it is wide; each a golden angle on from the last, so none gather)
  const spread = (k: number, n: number): number => 0.97 * (1 - Math.sqrt(1 - (k + 0.5) / n));
  for (let k = 0; k < BALLS; k++) {
    const t = spread(k, BALLS), at = outside(t, k * 2.39996 + (rnd() - 0.5) * 0.5, 0.98 + rnd() * 0.12);
    ball(m, [at[0], at[1], at[2] - 0.03 - rnd() * 0.05], (0.034 + rnd() * 0.018) * (1 - 0.25 * t), pick());
  }
  // the one that hangs lowest: red and white, wound round
  const low = outside(0, 3.75, 0.96);
  ball(m, [low[0], low[1], low[2] - 0.13], 0.05, { c: RED, c2: WHITE, round: true });
  toys(m);
  for (let k = 0; k < LIGHTS; k++) {
    const at = outside(spread(k, LIGHTS), k * 2.39996 + 1.1 + (rnd() - 0.5) * 0.4, 0.86 + rnd() * 0.2), r = 0.0125;
    m.lathe({ at: [at[0], at[1], at[2] + 0.05 + rnd() * 0.05], profile: [[-r * TALL, 0], [0, r], [r * TALL, 0]], rgb: LAMP, seg: 5, look: { shade: "asis", glow: 1.4 } });
  }
  star(m);
  m.end();
  const keep = 0.44;
  m.block(x - keep, x + keep, y - keep, y + keep);
}
