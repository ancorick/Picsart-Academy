// The hall's sofa, floor 1: one long S of dark amber velvet, wide flat seats on both sides back to back, few seams, a narrow
// black planter along the top of the backs full of staghorn ferns, dusty miller and small greens.
//
// Its length, width and seams are measured on a photo of it from the stairs, made level by the floor's 60 cm tiles; the S
// itself is drawn rounder and wavier than the real one, as the owner asked: the map looks from low down, which flattens it.
// The spine is cut into slices; each carries the same cross-section, narrower towards the ends, and at an end the section
// turns round the spine's last point: so the seat goes round the back's round end. Metres, but for sofaSeat and the places:
// tiles.
import type { Rect, Rgb, Vec2, Vec3 } from "../types";
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { ModelBuilder } from "./kit";

/** its middle on the plan */
const AT: Vec2 = [19.9, 14.6];
/** half its width */
const HALF = 0.79;
/** The S is two arcs of one circle, m, deg: how far each goes from the middle to its bulge, and on from there to its end. */
const ARC = { r: 1.5, toBulge: 46, toEnd: 78 } as const;
/** The spine on the plan, from the north end (by the pod) to the south one (by the entrance). */
const SPINE: readonly Vec2[] = (() => {
  const { r } = ARC, rad = Math.PI / 180, n = 14, half: Vec2[] = [];
  for (let k = 1; k <= n; k++) {
    const a = (-ARC.toBulge + ((ARC.toBulge + ARC.toEnd) * k) / n) * rad;
    half.push([r * (Math.cos(a) - Math.cos(ARC.toBulge * rad)), r * (Math.sin(a) + Math.sin(ARC.toBulge * rad))]);
  }
  return [...half.map(([x, y]): Vec2 => [AT[0] + x, AT[1] - y]).reverse(), AT, ...half.map(([x, y]): Vec2 => [AT[0] - x, AT[1] + y])];
})();
/** where the seams are, parts of the way along: on both sides, on the east one, on the west one */
const SEAMS = { both: [0.035, 0.5, 0.965], east: [0.235], west: [0.765] } as const;

type Stuff = "plinth" | "gap" | "front" | "seat" | "back" | "top" | "lip" | "soil";
// (the map darkens what stands upright by half; velvet does not: the backs and fronts are lighter to begin with)
const VELVET: Rgb = [182, 115, 10], BACK: Rgb = [208, 133, 18], SEAM: Rgb = [84, 50, 6];
const COLOUR: Readonly<Record<Stuff, Rgb>> = { plinth: [70, 44, 14], gap: SEAM, front: BACK, seat: VELVET, back: BACK, top: VELVET, lip: [52, 56, 64], soil: [50, 58, 38] };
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
  [-HALF + 0.03, 0.04, "front"], // the base, a little under the cushion
  [-HALF + 0.03, 0.235, "gap"],
  [-HALF + 0.012, 0.25, "front"],
  [-HALF, 0.265, "front"],
  [-HALF, 0.325, "front"],
  ...arc(-HALF + 0.09, 0.325, 0.09, Math.PI, Math.PI / 2, "front", 7), // the cushion's edge
  [-HALF + 0.09, 0.415, "seat"],
  [-0.5, 0.424, "seat"],
  [-0.29, 0.42, "seat"],
  ...arc(-0.268, 0.442, 0.022, -Math.PI / 2, -0.3, "back", 2), // the crease
  [-0.243, 0.46, "back"],
  [-0.178, 0.845, "back"], // the back leans to the planter's very rim
  [-0.168, 0.874, "back"],
  [-0.153, 0.893, "back"],
  [-0.137, 0.902, "top"],
  [-0.122, 0.9, "lip"],
  [-0.108, 0.906, "lip"],
  [-0.1, 0.875, "soil"],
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
  for (let k = 0; k + 1 < points.length; k++) {
    const p0 = points[Math.max(0, k - 1)]!, p1 = points[k]!, p2 = points[k + 1]!, p3 = points[Math.min(points.length - 1, k + 2)]!;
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

/** The point s metres along the spine, from the sofa's middle. */
function at(s: number): Vec2 {
  let k = 1;
  while (k < LINE.length - 1 && LINE[k]!.s < s) k++;
  const a = LINE[k - 1]!, b = LINE[k]!, f = (s - a.s) / (b.s - a.s || 1);
  return [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f];
}
function tangent(s: number): Vec2 {
  const a = at(onLine(s - 0.05)), b = at(onLine(s + 0.05)), d = far(a, b) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
}
/** How much it bends at s, 1/m; more than 0: towards the normal. */
function bend(s: number): number {
  const a = tangent(onLine(s - 0.08)), b = tangent(onLine(s + 0.08));
  return (a[0] * b[1] - a[1] * b[0]) / 0.16;
}

// ---------------------------------------------------------------- the slices
interface Slice {
  p: Vec2;
  /** across it, to the right half of the section */
  n: Vec2;
  /** along it, out past the end; and how far the section has turned round that end: 0 along the whole sofa, 1 at the tip */
  out: Vec2;
  turn: number;
  /** how wide */
  w: number;
  s: number;
  /** the side the bend is on (-1, 1, 0) and how much room there is on it */
  inner: number;
  room: number;
}
const soft = (x: number): number => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
/** How wide it is f of the way along: less at the ends, a little less where the S crosses over. */
export function sofaWidth(f: number): number {
  const end = Math.min(f, 1 - f) * LONG;
  return 0.62 + 0.38 * soft(end / 1.6) - 0.08 * Math.exp(-(((f - 0.5) * LONG) ** 2) / 0.8);
}
function slice(s: number, turn = 0): Slice {
  const t = tangent(s), k = turn ? 0 : bend(s), way = s > 0 ? 1 : -1;
  return { p: at(s), n: [-t[1], t[0]], out: [t[0] * way, t[1] * way], turn, w: sofaWidth(s / LONG), s, inner: Math.sign(k), room: Math.abs(k) > 1e-3 ? 0.92 / Math.abs(k) : Infinity };
}
/** The seams on a side of it (-1: east, 1: west), metres along. */
const seamsOf = (side: number): number[] => [...SEAMS.both, ...(side < 0 ? SEAMS.east : SEAMS.west)].map(f => f * LONG);
const EAST = seamsOf(-1), WEST = seamsOf(1);
const CAPS = 12;
const SLICES: readonly Slice[] = (() => {
  const caps = Array.from({ length: CAPS }, (_, k) => (k + 1) / CAPS);
  const marks = [...LINE.map(l => l.s), ...[...EAST, ...SEAMS.west.map(f => f * LONG)].flatMap(j => [j - 0.006, j + 0.006])].sort((a, b) => a - b);
  return [...caps.map(a => slice(0, a)).reverse(), ...marks.map(s => slice(s)), ...caps.map(a => slice(LONG, a))];
})();
/** The planter's soil stops short of the ends: there it is a blade of metal, narrower and narrower. */
const toEnd = (sl: Slice): number => Math.min(sl.s, LONG - sl.s);
const shut = (sl: Slice): boolean => toEnd(sl) < 0.26;
/** half the planter's width, its rims too */
const PLANTER = 0.123;

/** A point of the sofa on the plan: of slice `sl`, of the section's point k. */
function point(sl: Slice, k: number): Vec3 {
  const c = SECTION[k]!, planter = Math.abs(c.y) < PLANTER;
  // the back's own end is a low round bolster: thicker at the top, not so high
  const bolster = 1 - soft(toEnd(sl) / 0.45), high = soft((c.z - 0.42) / 0.46);
  let y = c.y * sl.w * (planter ? 1 : 1 + 0.35 * bolster * high);
  if (planter) y *= Math.max(0.03, Math.min(1, toEnd(sl) / 0.6)); // (never quite a point: its triangles keep a size)
  // on the inside of a tight bend the section is squeezed so it does not fold over itself
  const half = sl.room * 0.5, d = Math.abs(y);
  if (sl.inner && y * sl.inner > 0 && d > half) y = Math.sign(y) * (half + (d - half) * Math.max(0.2, Math.min(1, half / Math.max(1e-6, HALF - half))));
  const a = (sl.turn * Math.PI) / 2, over = y * Math.cos(a), back = 0.27 * sl.w, wide = Math.abs(y);
  // (round the bolster the seat is a narrower ledge)
  const past = (wide > back ? back + (wide - back) * (1 - 0.12 * Math.sin(a)) : wide) * Math.sin(a);
  return [AT[0] + sl.p[0] + sl.n[0] * over + sl.out[0] * past, AT[1] + sl.p[1] + sl.n[1] * over + sl.out[1] * past, (planter && shut(sl) ? 0.903 : c.z) - 0.1 * bolster * high];
}
/** What the face between slices k and k + 1, points c and c + 1 of the section, is made of; null: nothing there. */
function cell(c: number, k: number): { stuff: Stuff; rgb: Rgb; puff: number } | null {
  const a = SLICES[k]!, b = SLICES[k + 1]!;
  let stuff = SECTION[c]!.stuff;
  if (!stuff) return null;
  if (stuff === "soil" && shut(a) && shut(b)) stuff = "lip";
  const [p, q, r, s] = [point(a, c), point(a, c + 1), point(b, c + 1), point(b, c)];
  const u = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const, v = [s[0] - q[0], s[1] - q[1], s[2] - q[2]] as const;
  // (at the very ends, and where the lid lies flat, a face can have no size at all)
  if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 4e-10) return null;
  const mid = (a.s + b.s) / 2, seams = SECTION[c]!.y + SECTION[c + 1]!.y < 0 ? EAST : WEST;
  const near = a.turn || b.turn ? Infinity : Math.min(...seams.map(j => Math.abs(mid - j)));
  if (isVelvet(stuff) && seams.some(j => a.s > j - 0.0065 && b.s < j + 0.0065)) return { stuff, rgb: SEAM, puff: 1 };
  // the cushions round off towards a seam: a little darker there
  const puff = stuff === "seat" || stuff === "back" || stuff === "top" ? 1 - 0.12 * Math.exp(-((near / 0.07) ** 2)) : 1;
  return { stuff, rgb: COLOUR[stuff], puff };
}

// ---------------------------------------------------------------- what grows in it
const SOIL = 0.87;
/** Over every leaf's tip: a leaf sways by its height over the rim, and the sofa's stand still. */
const NO_SWAY = 1.4;
const STAG = ["#808a72", "#969f88", "#69745e"] as const, DUSTY = ["#a8b4ac", "#bcc6be", "#93a199"] as const;
const FERN = ["#838f42", "#6e7e38", "#98a450"] as const, SPRIG = ["#6d7c4a", "#5b6c40", "#808e5c"] as const;
type Kind = "stag" | "dusty" | "fern" | "sprig";
/** What stands in the planter, from the north end to the south one, as on the photo. */
const ROW: readonly Kind[] = ["sprig", "sprig", "fern", "stag", "stag", "dusty", "sprig", "sprig", "dusty", "dusty", "stag", "dusty", "dusty", "sprig", "stag", "stag", "fern", "sprig", "stag", "dusty", "dusty", "stag", "stag", "sprig", "fern", "stag", "stag", "sprig", "fern"];

/** The plants all along the planter, their leaves hanging over its rims. The order of the calls of `rnd` is data. */
function plants(m: ModelBuilder): void {
  const rnd = seeded(7031), from = 0.36, step = (LONG - 2 * from) / (ROW.length - 1);
  const between: Kind[] = ["sprig", "dusty", "sprig", "fern"], all = ROW.flatMap((kind, i): [Kind, number][] => (i + 1 < ROW.length ? [[between[i % 4]!, i + 0.5], [kind, i]] : [[kind, i]]));
  const one = <T>(of: readonly T[]): T => of[Math.floor(rnd() * of.length)]!;
  all.forEach(([kind, i], k0) => {
    const s = from + i * step + (rnd() - 0.5) * 0.06, c = at(s), t = tangent(s), side = (rnd() - 0.5) * 0.09, seed = k0 + 1;
    const x = AT[0] + c[0] - t[1] * side, y = AT[1] + c[1] + t[0] * side;
    const leaf = (base: Vec3, tip: Vec3, w: number, colour: string, mid?: Vec3): unknown => m.leaf({ shape: "oval", base, tip, w, c: colour, seed, rim: NO_SWAY, ...(mid && { mid }) });
    // (smaller towards the ends, where the planter is narrow)
    const n = { stag: 10, dusty: 17, fern: 18, sprig: 22 }[kind], size = (0.95 + rnd() * 0.3) * (0.7 + 0.3 * soft((Math.min(s, LONG - s) - 0.25) / 0.6));
    for (let k = 0; k < n; k++) {
      const phi = (k / n) * Math.PI * 2 + rnd() * 0.6, dx = Math.cos(phi), dy = Math.sin(phi);
      // (an oval is .354 w wide on the floor: 09-models-b.md 2.2)
      if (kind === "stag") {
        // an antler: a broad stem that rises, then parts into fingers that arch over the rim
        const colour = one(STAG), out = (0.09 + rnd() * 0.08) * size, high = (0.08 + rnd() * 0.14) * size;
        const fork: Vec3 = [x + dx * out, y + dy * out, SOIL + high];
        leaf([x, y, SOIL], fork, 0.13, colour);
        for (const turn of [-0.75, -0.2, 0.4]) {
          const a = phi + turn + (rnd() - 0.5) * 0.3, l = (0.1 + rnd() * 0.07) * size;
          const tip: Vec3 = [fork[0] + Math.cos(a) * l, fork[1] + Math.sin(a) * l, fork[2] + (rnd() - 0.55) * 0.07];
          leaf([fork[0] - dx * 0.03, fork[1] - dy * 0.03, fork[2] - 0.01], tip, 0.075, colour, [(fork[0] + tip[0]) / 2, (fork[1] + tip[1]) / 2, fork[2] + 0.025]);
        }
      } else if (kind === "dusty") {
        const up = 0.15 + rnd() * 1.1, len = (0.1 + rnd() * 0.07) * size;
        leaf([x + dx * 0.02, y + dy * 0.02, SOIL + 0.03], [x + dx * Math.cos(up) * len, y + dy * Math.cos(up) * len, SOIL + 0.03 + Math.sin(up) * len], 0.16, one(DUSTY));
      } else {
        const fern = kind === "fern", up = 0.3 + rnd() * 1.1, len = (fern ? 0.12 + rnd() * 0.09 : 0.1 + rnd() * 0.1) * size, off = (rnd() - 0.5) * 0.12;
        const bx = x + t[0] * off, by = y + t[1] * off;
        leaf([bx, by, SOIL], [bx + dx * Math.cos(up) * len, by + dy * Math.cos(up) * len, SOIL + Math.sin(up) * len], fern ? 0.045 : 0.065, one(fern ? FERN : SPRIG));
      }
    }
  });
}

// ---------------------------------------------------------------- people by it
/**
 * A place by the sofa, in TILES: f of the way along (0..1), side -1 (east) or 1 (west), d metres out from its middle (about .5:
 * on the seat, past 1.1: on the floor before it); face: a unit vector, out from the back.
 */
export function sofaSeat(f: number, side: -1 | 1, d = 0.27 * sofaWidth(f) + 0.26): { i: number; j: number; face: Vec2 } {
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
      const { i, j, face } = sofaSeat(f, side), flip = Math.abs(face[0]) > Math.abs(face[1]);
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
    out.push(square([c[0] + t[0] * way * HALF * 0.6, c[1] + t[1] * way * HALF * 0.6], HALF * 0.7));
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
