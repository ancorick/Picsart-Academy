// The hall's sofa, floor 1: one long S of mustard velvet in ten modules, seats on both sides back to back, a narrow
// planter along the top of the backs full of silvery succulents, dusty miller and moss.
//
// Its spine is two arcs of one circle, cut into slices; each carries the same cross-section. Towards an end the seat
// narrows to a rounded point, a parabola, and the back inside it is a wedge with a small round nose; its planter and
// plants come to a point. Metres, but for sofaSeat and the places: tiles.
import type { Rect, Rgb, Vec2, Vec3 } from "../types";
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { ModelBuilder } from "./kit";

/** its middle on the plan */
const AT: Vec2 = [19.75, 14.65];
/** half its width */
const HALF = 0.72;
/** The S is two arcs of one circle, m, deg: how far each goes from the middle to its bulge, and on from there to its end. */
const ARC = { r: 1.3, toBulge: 56, toEnd: 66 } as const;
/** The spine on the plan, from the north end (by the pod) to the south one (by the tree). */
const SPINE: readonly Vec2[] = (() => {
  const { r } = ARC, rad = Math.PI / 180, n = 14, half: Vec2[] = [];
  for (let k = 1; k <= n; k++) {
    const a = (-ARC.toBulge + ((ARC.toBulge + ARC.toEnd) * k) / n) * rad;
    half.push([r * (Math.cos(a) - Math.cos(ARC.toBulge * rad)), r * (Math.sin(a) + Math.sin(ARC.toBulge * rad))]);
  }
  return [...half.map(([x, y]): Vec2 => [AT[0] + x, AT[1] - y]).reverse(), AT, ...half.map(([x, y]): Vec2 => [AT[0] - x, AT[1] + y])];
})();
/** how many modules it is made of */
const MODULES = 10;

type Stuff = "plinth" | "front" | "seat" | "back" | "top" | "lip" | "soil";
const VELVET: Rgb = [221, 145, 38], SEAM: Rgb = [120, 72, 14];
const COLOUR: Readonly<Record<Stuff, Rgb>> = { plinth: [70, 44, 14], front: VELVET, seat: VELVET, back: VELVET, top: VELVET, lip: [28, 30, 33], soil: [46, 36, 30] };
const isVelvet = (s: Stuff): boolean => s !== "plinth" && s !== "lip" && s !== "soil";

// ---------------------------------------------------------------- the cross-section
/** A point of it: across, up, and what the face from here to the next point is made of. */
type Rib = readonly [y: number, z: number, stuff: Stuff];
const arc = (y: number, z: number, r: number, from: number, to: number, stuff: Stuff, n: number): Rib[] =>
  Array.from({ length: n }, (_, k): Rib => {
    const a = from + ((to - from) * k) / n;
    return [y + r * Math.cos(a), z + r * Math.sin(a), stuff];
  });
/** The left half, from the outer foot to the middle. */
const PROFILE: readonly Rib[] = [
  [-HALF + 0.05, 0, "plinth"],
  [-HALF, 0.07, "front"],
  [-HALF, 0.31, "front"],
  ...arc(-HALF + 0.1, 0.31, 0.1, Math.PI, Math.PI / 2, "front", 4), // the round front of the seat
  [-HALF + 0.1, 0.41, "seat"],
  [(-HALF + 0.1 - 0.4) / 2, 0.428, "seat"],
  [-0.4, 0.425, "seat"],
  ...arc(-0.36, 0.465, 0.04, -Math.PI / 2, -0.2, "back", 5), // the crease (fine: where the back is thin its steps get steeper)
  [-0.315, 0.5, "back"],
  [-0.29, 0.7, "back"],
  ...arc(-0.21, 0.72, 0.08, Math.PI - 0.25, Math.PI / 2, "back", 6), // the round top of the back
  [-0.21, 0.8, "top"],
  [-0.105, 0.8, "lip"],
  [-0.085, 0.812, "lip"],
  [-0.072, 0.77, "soil"],
];
/** Both halves; the soil runs from the left lip to the right one. The last point has no face after it. */
const SECTION: readonly { y: number; z: number; stuff: Stuff | null }[] = [
  ...PROFILE.map(([y, z, stuff]) => ({ y, z, stuff })),
  ...PROFILE.map(([y, z], k) => ({ y: -y, z, stuff: PROFILE[k - 1]?.[2] ?? null })).reverse(),
];

// ---------------------------------------------------------------- the spine
interface Knot {
  p: Vec2;
  /** how far along it was before the smoothing: what everything along the sofa is measured by */
  s: number;
}
const far = (a: Vec2, b: Vec2): number => Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
/** Catmull-Rom through the points, a knot every `step` metres of the way. */
function curve(points: readonly Vec2[], step: number): Knot[] {
  const dense: Vec2[] = [], last = points[points.length - 1]!;
  // (a point more at each end, where the bend would have it: else the last piece comes out straighter)
  const next3 = (a: Vec2, b: Vec2, c: Vec2): Vec2 => [a[0] - 3 * b[0] + 3 * c[0], a[1] - 3 * b[1] + 3 * c[1]];
  for (let k = 0; k + 1 < points.length; k++) {
    const p1 = points[k]!, p2 = points[k + 1]!, p0 = points[k - 1] ?? next3(points[2]!, p2, p1), p3 = points[k + 2] ?? next3(points[k - 1]!, p1, p2);
    for (let n = 0; n < 24; n++) {
      const t = n / 24, t2 = t * t, t3 = t2 * t;
      const on = (i: 0 | 1): number => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3);
      dense.push([on(0), on(1)]);
    }
  }
  dense.push(last);
  const out: Knot[] = [{ p: dense[0]!, s: 0 }];
  let s = 0, next = step;
  for (let k = 1; k < dense.length; k++) {
    const a = dense[k - 1]!, b = dense[k]!, seg = far(a, b);
    for (; s + seg >= next; next += step) {
      const f = (next - s) / seg;
      out.push({ p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], s: next });
    }
    s += seg;
  }
  out.push({ p: last, s });
  return out;
}
/** The radius of the tightest bend. */
function tightest(line: readonly Knot[]): number {
  let r = Infinity;
  for (let k = 3; k < line.length - 3; k++) {
    const a = line[Math.max(0, k - 6)]!.p, b = line[k]!.p, c = line[Math.min(line.length - 1, k + 6)]!.p;
    const area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    if (area2 > 1e-9) r = Math.min(r, (far(a, b) * far(b, c) * far(c, a)) / (2 * area2));
  }
  return r;
}
/** Averaged over seven neighbours until no bend is tighter than the sofa is wide: else its inner side would fold. */
function smooth(raw: Knot[]): Knot[] {
  let line = raw;
  // (past its ends the line runs straight on, so they straighten and do not stay hooked)
  const beyond = (k: number): Vec2 => {
    const end = line.length - 1;
    if (k >= 0 && k <= end) return line[k]!.p;
    const a = line[k < 0 ? 0 : end]!.p, b = line[k < 0 ? 1 : end - 1]!.p, n = k < 0 ? -k : k - end;
    return [a[0] + (a[0] - b[0]) * n, a[1] + (a[1] - b[1]) * n];
  };
  for (let pass = 0; pass < 80 && tightest(line) < HALF * 1.1; pass++)
    line = line.map((l, k): Knot => {
      if (k === 0 || k === line.length - 1) return l;
      let x = 0, y = 0;
      for (let d = -3; d <= 3; d++) {
        const p = beyond(k + d);
        x += p[0];
        y += p[1];
      }
      return { p: [x / 7, y / 7], s: l.s };
    });
  return line;
}
const LINE: readonly Knot[] = smooth(curve(SPINE.map(([x, y]): Vec2 => [x - AT[0], y - AT[1]]), 0.045));
const LONG = LINE[LINE.length - 1]!.s;
const onLine = (s: number): number => Math.max(0, Math.min(LONG, s));

/** The point s metres along the spine, from the sofa's middle; past its ends it goes on by the same arc. */
function at(s: number): Vec2 {
  const end = onLine(s);
  if (s !== end) {
    const p = at(end), t = tangent((s + end) / 2);
    return [p[0] + t[0] * (s - end), p[1] + t[1] * (s - end)];
  }
  let k = 1;
  while (k < LINE.length - 1 && LINE[k]!.s < s) k++;
  const a = LINE[k - 1]!, b = LINE[k]!, f = (s - a.s) / (b.s - a.s || 1);
  return [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f];
}
function tangent(s: number): Vec2 {
  const on = Math.max(0.05, Math.min(LONG - 0.05, s)), a = at(on - 0.05), b = at(on + 0.05), d = far(a, b) || 1;
  const x = (b[0] - a[0]) / d, y = (b[1] - a[1]) / d, more = ((s - on) * (s > on ? -1 : 1)) / ARC.r, c = Math.cos(more), sn = Math.sin(more);
  return [x * c - y * sn, x * sn + y * c];
}
/** How much it bends at s, 1/m; more than 0: towards the normal. */
function bend(s: number): number {
  const a = tangent(s - 0.08), b = tangent(s + 0.08);
  return (a[0] * b[1] - a[1] * b[0]) / 0.16;
}

// ---------------------------------------------------------------- the slices
interface Slice {
  p: Vec2;
  /** across it, to the right half of the section */
  n: Vec2;
  /** how far past the spine's last point it is: 0, at the very tip 1 */
  turn: number;
  s: number;
  /** the side the bend is on (-1, 1, 0) and how much room there is on it */
  inner: number;
  room: number;
}
function slice(s: number, turn = 0): Slice {
  const t = tangent(s), k = turn ? 0 : bend(s);
  return { p: at(s), n: [-t[1], t[0]], turn, s, inner: Math.sign(k), room: Math.abs(k) > 1e-3 ? 0.92 / Math.abs(k) : Infinity };
}
/** The joints of the modules. */
const JOINTS = Array.from({ length: MODULES - 1 }, (_, k) => ((k + 1) / MODULES) * LONG);
const CAPS = 14;
const SLICES: readonly Slice[] = (() => {
  const caps = Array.from({ length: CAPS }, (_, k) => (k + 1) / CAPS);
  const marks = [...LINE.map(l => l.s), ...JOINTS.flatMap(j => [j - 0.012, j + 0.012])].sort((a, b) => a - b);
  return [
    ...caps.map(a => slice(0, a)).reverse(),
    ...marks.map(s => slice(s)),
    ...caps.map(a => slice(LONG, a)),
  ];
})();
const toEnd = (s: number): number => Math.max(0, Math.min(s, LONG - s));
type Side = -1 | 1;
/**
 * The ends, by the owner's red lines over the map: how wide a side is d metres from its tip, 0..1. A round tip, then straighter
 * and straighter till it is `whole` metres away. The two sides differ: where the S bends in the seat stays wider. The power is
 * over 2: so the edge's bend changes evenly there, with no bulge or dent where the narrowing starts.
 */
const narrowing = (d: number, [whole, p]: readonly [number, number]): number => Math.sqrt(1 - Math.max(0, 1 - d / whole) ** p);
const SEAT_ENDS = { in: [1.5, 3], out: [1.7, 2.4] } as const, BACK_ENDS = { in: [1.5, 2.2], out: [2.2, 2.2] } as const;
/** how far past the spine's last point the seat's tip and the back's nose are, metres */
const SEAT_TIP = 0.33, BACK_TIP = 0.09;
/** Is this side the one the end's bend goes to? (f of the way along; the side as in the section) */
const bends = (f: number, side: number): "in" | "out" => (f > 0.5 === side < 0 ? "in" : "out");
/** How wide one side of it is f of the way along: less and less towards the ends. */
export const sofaWidth = (f: number, side: Side): number => narrowing(toEnd(f * LONG) + SEAT_TIP, SEAT_ENDS[bends(f, side)]);
/** Past the spine's last point (f: 0 or 1), `turn` 0..1 of the way to the tip: how far past and how wide a side is, halves of the width. */
export function sofaTip(f: number, side: Side, turn: number): { past: number; wide: number } {
  const gone = Math.sin((turn * Math.PI) / 2);
  return { past: (SEAT_TIP * gone) / HALF, wide: narrowing(SEAT_TIP * (1 - gone), SEAT_ENDS[bends(f, side)]) };
}
/** The planter comes to a point there (never quite: its triangles keep a size). */
const taper = (s: number): number => Math.max(0.03, 1 - Math.max(0, 1 - toEnd(s) / 0.9) ** 2.2);
/** half the planter's width, its rims too */
const PLANTER = 0.106;
/** how far past the spine's end the middle of the square is that keeps people off there, halves of the width */
export const SOFA_PAST = 0.2;
/** half the back's thickness at its foot */
const BACK_FOOT = 0.4;
/** Past the back's nose the planter is shut. */
const shut = (sl: Slice): boolean => sl.turn > 0;

/** A point of the sofa on the plan: of slice `sl`, of the section's point k. */
function point(sl: Slice, k: number): Vec3 {
  const c = SECTION[k]!, over = c.stuff === "soil" || c.stuff === "lip" || (c.stuff === null && c.z > 0.7) || (c.y > 0 && c.y < 0.11);
  const gone = Math.sin((sl.turn * Math.PI) / 2), end = toEnd(sl.s), off = Math.abs(c.y);
  const f = sl.s / LONG, side = c.y < 0 ? -1 : 1, tip = sofaTip(f, side, sl.turn), ends = BACK_ENDS[bends(f, side)];
  const thick = narrowing(end + BACK_TIP, ends), left = narrowing(end + BACK_TIP * (1 - gone), ends) / thick, foot = BACK_FOOT * thick * left;
  const wide = HALF * (sl.turn ? tip.wide : sofaWidth(f, side)), ledge = Math.max(0, (off - BACK_FOOT) / (HALF - BACK_FOOT));
  const inBack = off < PLANTER ? off * taper(sl.s) : off * thick;
  let y = Math.sign(c.y) * (off <= BACK_FOOT ? inBack * left : foot + ledge * (wide - foot));
  // on the inside of a tight bend the section is squeezed so it does not fold over itself
  const half = sl.room * 0.5, d = Math.abs(y);
  if (sl.inner && y * sl.inner > 0 && d > half) y = Math.sign(y) * (half + (d - half) * Math.max(0.2, Math.min(1, half / Math.max(1e-6, HALF - half))));
  const nose = BACK_TIP * gone, past = off <= BACK_FOOT ? (nose * inBack) / (BACK_FOOT * thick) : nose + ledge * (tip.past * HALF - nose);
  const on = sl.s + (f > 0.5 ? past : -past), p = past ? at(on) : sl.p, t = past ? tangent(on) : null, n = t ? [-t[1], t[0]] as const : sl.n;
  return [AT[0] + p[0] + n[0] * y, AT[1] + p[1] + n[1] * y, shut(sl) && over ? 0.8 : c.z];
}
/** What the face between slices k and k + 1, points c and c + 1 of the section, is made of; null: nothing there. */
function cell(c: number, k: number): { stuff: Stuff; rgb: Rgb; puff: number } | null {
  const a = SLICES[k]!, b = SLICES[k + 1]!;
  let stuff = SECTION[c]!.stuff;
  if (!stuff) return null;
  if ((stuff === "lip" || stuff === "soil") && shut(a) && shut(b)) stuff = "top";
  const [p, q, r, s] = [point(a, c), point(a, c + 1), point(b, c + 1), point(b, c)];
  const u = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const, v = [s[0] - q[0], s[1] - q[1], s[2] - q[2]] as const;
  // (at the very ends, and where the lid lies flat, a face can have no size at all)
  if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 4e-10) return null;
  const mid = (a.s + b.s) / 2;
  if (isVelvet(SECTION[c]!.stuff ?? stuff) && JOINTS.some(j => Math.abs(mid - j) < 0.004)) return { stuff, rgb: SEAM, puff: 1 };
  // each module a little darker towards its joints
  const puff = stuff === "seat" || stuff === "back" || stuff === "top" ? 1 - 0.08 * Math.cos((mid * Math.PI * MODULES) / LONG) ** 2 : 1;
  return { stuff, rgb: COLOUR[stuff], puff };
}

// ---------------------------------------------------------------- what grows in it
const SOIL = 0.77;
/** Over every leaf's tip: a leaf sways by its height over the rim, and the sofa's stand still. */
const NO_SWAY = 1.3;
const mix = (a: Rgb, b: Rgb, c: Rgb): Rgb => {
  const of = (i: 0 | 1 | 2): number => Math.round(a[i] * 0.25 + b[i] * 0.5 + c[i] * 0.25);
  return [of(0), of(1), of(2)];
};
// (their colours ran from the foot by the middle to the tip; a leaf has one colour here: the three by their share of it)
const SPIKY_DARK = [mix([63, 90, 82], [127, 154, 146], [188, 203, 198]), mix([63, 90, 82], [127, 154, 146], [169, 189, 181])] as const;
const SPIKY_PALE = mix([77, 102, 92], [138, 163, 154], [169, 189, 181]);
const DUSTY = [mix([95, 113, 107], [143, 161, 155], [188, 200, 196]), mix([95, 113, 107], [154, 171, 165], [188, 200, 196])] as const;
const MOSS = ["#3f5730", "#557040", "#6b8a4c"] as const;

/** Rosettes, dusty miller and moss all along the planter. The order of the calls of `rnd` is data. */
function plants(m: ModelBuilder): void {
  const rnd = seeded(7031);
  let seed = 0;
  for (let s = 0.03; s < LONG - 0.03; s += (0.04 + rnd() * 0.035) * (0.5 + 0.5 * taper(s))) {
    const c = at(s), t = tangent(s), thin = taper(s), side = (rnd() - 0.5) * 0.09 * thin, x = AT[0] + c[0] - t[1] * side, y = AT[1] + c[1] + t[0] * side;
    const r = rnd(), kind = r < 0.55 ? "spiky" : r < 0.78 ? "dusty" : "moss";
    const n = kind === "spiky" ? 11 + Math.floor(rnd() * 7) : kind === "dusty" ? 7 + Math.floor(rnd() * 5) : 18;
    // (smaller and smaller towards the nose)
    const size = (0.75 + rnd() * 0.5) * (0.3 + 0.7 * thin);
    seed++;
    for (let k = 0; k < n; k++) {
      const phi = (k / n) * Math.PI * 2 + rnd() * 0.7;
      const [lift, turn, grow, more, wide, wider] = kind === "spiky" ? [0.2, 1.15, 0.12, 0.16, 0.011, 0.007] : kind === "dusty" ? [0.15, 0.7, 0.07, 0.07, 0.026, 0.014] : [0.1, 1, 0.02, 0.04, 0.011, 0.006];
      const up = lift + rnd() * turn, len = (grow + rnd() * more) * size, wid = (wide + rnd() * wider) * (0.5 + 0.5 * thin);
      const curl = kind === "spiky" ? (rnd() - 0.5) * 0.8 : 0;
      if (kind === "dusty") rnd(); // (its bend: rolled and never drawn)
      const tone = rnd(), flat = Math.cos(up) * len, dx = Math.cos(phi), dy = Math.sin(phi);
      const base: Vec3 = [x, y, SOIL], tip: Vec3 = [x + dx * flat, y + dy * flat, SOIL + Math.sin(up) * len];
      // widths: an oval is .354 w wide on the floor (09-models-b.md 2.2); 1.8, 3.08 and 3.5 give what these were drawn with
      if (kind === "moss") {
        // a round tuft at the tip: an upright oval as high as it is wide
        const h = 1.1 * wid;
        m.leaf({ shape: "oval", base: [tip[0], tip[1], tip[2] - h], tip: [tip[0], tip[1], tip[2] + h], w: 3.5 * wid, c: MOSS[tone < 0.33 ? 0 : tone < 0.66 ? 1 : 2], seed, rim: NO_SWAY });
      } else if (kind === "dusty") m.leaf({ shape: "oval", base, tip, w: 3.08 * wid, c: DUSTY[tone < 0.5 ? 0 : 1], seed, rim: NO_SWAY });
      else {
        const off = curl * 0.3 * len, mid: Vec3 = [x + dx * flat * 0.45 - dy * off, y + dy * flat * 0.45 + dx * off, SOIL + Math.sin(up) * len * 0.45];
        m.leaf({ shape: "oval", base, mid, tip, w: 1.8 * wid, c: tone < 0.4 ? SPIKY_DARK[0] : tone < 0.5 ? SPIKY_DARK[1] : SPIKY_PALE, seed, rim: NO_SWAY });
      }
    }
  }
}

// ---------------------------------------------------------------- people by it
/**
 * A place by the sofa, in TILES: f of the way along (0..1), side -1 (east) or 1 (west), d metres out from its middle (about .5:
 * on the seat, past 1.1: on the floor before it); face: a unit vector, out from the back.
 */
export function sofaSeat(f: number, side: -1 | 1, d = 0.5 * sofaWidth(f, side)): { i: number; j: number; face: Vec2 } {
  const s = Math.max(0.3, Math.min(LONG - 0.3, f * LONG)), c = at(s), t = tangent(s), n: Vec2 = [-t[1] * side, t[0] * side];
  return { i: (AT[0] + c[0] + n[0] * d) * M, j: (AT[1] + c[1] + n[1] * d) * M, face: n };
}
/** A resident's own place: standing by the middle of the S (FloorModel.bySofa), tiles. */
export const SOFA_RESIDENT = sofaSeat(0.55, -1, 1.3);
/** Where people sit on it, tiles: along both sides a body's width apart, none just behind the resident. */
export const SOFA_SEATS: readonly { i: number; j: number; flip: boolean; back: boolean }[] = (() => {
  const out: { i: number; j: number; flip: boolean; back: boolean }[] = [];
  for (const side of [-1, 1] as const)
    for (let s = 0.3; s < LONG - 0.2; s += 0.39) {
      const f = s / LONG;
      if (side === -1 && Math.abs(f - 0.55) * LONG < 0.22) continue;
      // (where the S crosses over they look as those next to them do, along x, though it slants there by 56 degrees)
      const { i, j, face } = sofaSeat(f, side), flip = Math.abs(face[0]) > 0.6 * Math.abs(face[1]);
      if (!out.some(q => far([q.i, q.j], [i, j]) < 0.55)) out.push({ i, j, flip, back: (flip ? face[0] : face[1]) < 0 });
    }
  return out;
})();
/** What people walk round, metres, [x0, y0, x1, y1]: squares along the way and one at each end. The model puts them. */
export const SOFA_BLOCKS: readonly Rect[] = (() => {
  const square = (p: Vec2, half: number): Rect => [AT[0] + p[0] - half, AT[1] + p[1] - half, AT[0] + p[0] + half, AT[1] + p[1] + half], out: Rect[] = [];
  for (let s = 0; s <= LONG + 0.01; s += 0.35) out.push(square(at(Math.min(LONG, s)), HALF * 0.72));
  for (const [s, way] of [[0, -1], [LONG, 1]] as const) {
    const c = at(s), t = tangent(s);
    out.push(square([c[0] + t[0] * way * HALF * SOFA_PAST, c[1] + t[1] * way * HALF * SOFA_PAST], HALF * 0.5));
  }
  return out;
})();

/** The sofa, one whole thing with what grows in it. */
export function hallSofa(m: ModelBuilder): void {
  // (across it the points go from the right half to the left: so a sheet's outer side is columns x rows, as a bag's is)
  const cols = SECTION.length - 1, rows = SLICES.length - 1, grid = SLICES.map(sl => SECTION.map((_, k) => point(sl, k)));
  const cells = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => cell(cols - 1 - c, r)));
  const sheet = (velvet: boolean): void => {
    const of = (c: number, r: number) => {
      const q = cells[r]![c]!;
      return q && isVelvet(q.stuff) === velvet ? q : null;
    };
    m.sheet({ cols, rows, at: (c, r) => grid[r]![cols - c]!, rgb: (c, r) => of(c, r)?.rgb ?? null, puff: (c, r) => of(c, r)?.puff ?? 0, look: { shade: velvet ? "velvet" : "thing" } });
  };
  sheet(true);
  sheet(false); // the plinth, the planter's lips and soil: no sheen, no quilting
  plants(m);
  m.end();
  for (const [x0, y0, x1, y1] of SOFA_BLOCKS) m.block(x0, x1, y0, y1);
  for (const { i, j, flip, back } of SOFA_SEATS) m.place("desk", i / M, j / M, { flip, back, sofa: true });
}
