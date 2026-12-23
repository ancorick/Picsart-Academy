// The flight between the floors, against Ada Lovelace's east wall: pale stone steps on a sloped waist, a dark steel
// stringer with a glass balustrade and a black handrail on the open side; under its high end a counter of grey marble
// with an old monitor and two computers behind it; a steel column at the top. Metres.
//
// It is drawn three times, because the two floors' plans do not lie exactly over one another (storeys.ts): floor 1's own
// (flight + counter), the one seen from floor 2 (flightUp) and the bit of it that stands over floor 2 (flightTop).
import type { Layer, Rect, Rgb, Vec3 } from "../types";
import { FLIGHT, LANDING, UNDER, fitX } from "../storeys";
import type { Look, ModelBuilder } from "./kit";

const TREAD = [217, 211, 202] as const, RISER = [196, 189, 180] as const, WAIST = [176, 170, 164] as const, STRINGER = [62, 60, 62] as const;
const RAIL = [30, 30, 33] as const, STEEL = [56, 56, 60] as const, GLASS = [205, 232, 240] as const, MARBLE = [214, 214, 210] as const;
const CAP = [242, 241, 237] as const, WORK = [233, 231, 226] as const, CREAM = [231, 225, 210] as const, SCREEN = [28, 33, 38] as const, BLACK = [26, 27, 30] as const;
const MARBLED: Look = { surface: "marble", edge: "rgba(80,82,84,.35)" };

/** Where a flight stands: its two long sides and its upper end; it goes down to the south. */
interface Place {
  x0: number;
  x1: number;
  top: number;
}
const OWN: Place = { x0: 16.475, x1: 17.575, top: 12.25 };
// (in floor 1's plan, the stretch of the part under floor 2 undone: drawn, it comes to its place)
const back = (x: number): number => fitX(x - UNDER[0], 1, 0);
const LOWER: Place = { x0: back(FLIGHT.x0), x1: back(FLIGHT.x1), top: FLIGHT.top - UNDER[1] };
const UPPER: Place = { x0: FLIGHT.x0, x1: FLIGHT.x1, top: FLIGHT.top };
const STOREY_M = FLIGHT.rise;

/** What people walk round, [x0, y0, x1, y1]; the models put it themselves. */
const blockOf = (p: Place, run: number): Rect => [p.x0, p.top - 0.05, p.x1 + 0.06, p.top + run + 0.05];
export const FLIGHT_BLOCK: Rect = blockOf(OWN, FLIGHT.run);
/** On floor 2, of the same flight: it reaches further down than the opening. */
export const FLIGHT_TOP_BLOCK: Rect = blockOf(UPPER, FLIGHT.run);
/** Places inside this one go too: the longer flight the plan was made for. Not a blocker. */
export const FLIGHT_CLEARS: Rect = blockOf(OWN, 5.3);
export const LANDING_BLOCK: Rect = [LANDING.x1 - 0.06, LANDING.y0, LANDING.x1, LANDING.y1];

// ---------------------------------------------------------------- the flight
export interface StairFace {
  pts: Vec3[];
  n: Vec3;
  c: Rgb;
  look?: Look & { both?: boolean };
}
const DOWN: Vec3 = [0, -0.45, -1], UP: Vec3 = [0, 0.45, 1], EAST: Vec3 = [1, 0, 0];

/** The faces of the flight in lengths of four steps, the lowest first. */
export function flightFaces({ x0, x1, top }: Place): StairFace[][] {
  const { run, rise, steps } = FLIGHT, foot = top + run, go = run / steps, up = rise / steps, x2 = x1 + 0.04, xg = x1 + 0.02;
  const nosing = (y: number): number => (rise * (foot - y)) / run; // the height of the line of the nosings
  const out: StairFace[][] = [];
  for (let k = 0; k < steps; k++) {
    if (k % 4 === 0) out.push([]);
    const list = out[out.length - 1]!, a = foot - k * go, b = a - go, z0 = k * up, z1 = z0 + up; // riser at a, tread from a to b
    const put = (pts: Vec3[], n: Vec3, c: Rgb, look?: StairFace["look"]): void => {
      list.push(look ? { pts, n, c, look } : { pts, n, c });
    };
    /** a strip going up with the steps, from height za at a to zb at b, x from u0 to u1 */
    const slope = (u0: number, u1: number, za: number, zb: number, n: Vec3, c: Rgb): void => put([[u0, a, za], [u1, a, za], [u1, b, zb], [u0, b, zb]], n, c);
    /** an upright strip along the flight */
    const side = (x: number, a0: number, b0: number, b1: number, a1: number, n: Vec3, c: Rgb, look?: StairFace["look"]): void => put([[x, a, a0], [x, b, b0], [x, b, b1], [x, a, a1]], n, c, look);
    slope(x0, x1, z1, z1, [0, 0, 1], TREAD);
    put([[x0, a, z0], [x1, a, z0], [x1, a, z1], [x0, a, z1]], [0, 1, 0], RISER);
    const ha = nosing(a), hb = nosing(b);
    if (hb - 0.32 > 0.000625) slope(x0, x1, Math.max(0, ha - 0.32), hb - 0.32, DOWN, WAIST);
    // the stringer, from under the waist to a little over the nosings: its face, top and underside; the one at the wall
    const la = Math.max(0, ha - 0.38), lb = Math.max(0, hb - 0.38), ta = ha + 0.1, tb = hb + 0.1;
    side(x2, la, lb, tb, ta, EAST, STRINGER);
    slope(x1, x2, ta, tb, UP, STRINGER);
    slope(x1, x2, la, lb, DOWN, STRINGER);
    side(x0 - 0.03, la, lb, tb, ta, [-1, 0, 0], STRINGER);
    const ga = ha + 0.95, gb = hb + 0.95;
    side(xg, ta, tb, gb, ga, EAST, GLASS, { shade: "asis", a: 0.22, both: true, edge: "rgba(150,190,205,.198)" });
    slope(xg - 0.025, xg + 0.025, ga, gb, UP, RAIL);
    side(xg + 0.025, ga - 0.05, gb - 0.05, gb, ga, EAST, RAIL);
  }
  return out;
}
const EPS = 1e-6;
/** A convex polygon cut at height h, the part over it or under it; null: nothing of it (a mere line is nothing). */
export function cutAt(pts: readonly Vec3[], h: number, over: boolean): Vec3[] | null {
  const way = over ? 1 : -1, high = (p: Vec3): number => (Math.abs(p[2] - h) < EPS ? 0 : (p[2] - h) * way), out: Vec3[] = [];
  pts.forEach((p, k) => {
    const q = pts[(k + 1) % pts.length]!, a = high(p), b = high(q);
    if (a >= 0) out.push(p);
    if ((a > 0 && b < 0) || (a < 0 && b > 0)) {
      const t = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, h]);
    }
  });
  return out.length > 2 ? out : null;
}
const putFaces = (m: ModelBuilder, faces: readonly StairFace[]): void => {
  for (const f of faces) m.face(f.pts, f.n, f.c, f.look);
};
/** The column at the head of the flight. */
function column(m: ModelBuilder, p: Place, top: number, layer: Layer): void {
  m.box(p.x1 - 0.02, p.x1 + 0.12, p.top - 0.02, p.top + 0.12, 0, top, STEEL).end({ hop: false, layer });
}

/** Floor 1's own flight with its column. A thing for every four steps: they are built from the bottom up. */
export function flight(m: ModelBuilder): void {
  for (const faces of flightFaces(OWN)) {
    putFaces(m, faces);
    m.end({ hop: false, layer: "own" });
  }
  column(m, OWN, STOREY_M, "own");
  const [x0, y0, x1, y1] = FLIGHT_BLOCK;
  m.block(x0, x1, y0, y1);
}
/** The counter under floor 1's own flight. */
export function counter(m: ModelBuilder): void {
  counterAt(m, OWN, "own");
}
/**
 * The flight, its column and its counter as floor 2 sees them, in floor 1's plan. It ends at floor 2's floor: over that,
 * flightTop draws it; the last tread, lying in it, is flightTop's too.
 */
export function flightUp(m: ModelBuilder): void {
  for (const faces of flightFaces(LOWER)) {
    putFaces(m, faces.flatMap(f => {
      const pts = f.pts.every(p => p[2] >= STOREY_M - 0.001) ? null : cutAt(f.pts, STOREY_M, false);
      return pts ? [{ ...f, pts }] : [];
    }));
    m.end({ hop: false, layer: "lower" });
  }
  // (a hair under floor 2's floor: in one plane with it, its head would flicker)
  column(m, LOWER, STOREY_M - 0.005, "lower");
  counterAt(m, LOWER, "lower");
}
/** What of the flight stands over floor 2's floor: the last tread, the stringer's end, glass and handrail. */
export function flightTop(m: ModelBuilder): void {
  for (const f of flightFaces(UPPER).flat()) {
    const pts = cutAt(f.pts.map(([x, y, z]): Vec3 => [x, y, z - STOREY_M]), 0, true);
    if (pts) putFaces(m, [{ ...f, pts }]);
  }
  m.end({ hop: false });
  const [x0, y0, x1, y1] = FLIGHT_TOP_BLOCK;
  m.block(x0, x1, y0, y1);
}

// ---------------------------------------------------------------- the counter
/** A polygon in the (y, z) plane, counter-clockwise, pushed out from x0 to x1; each side is one face, so its line is whole. */
function prismX(m: ModelBuilder, poly: readonly (readonly [number, number])[], x0: number, x1: number, c: Rgb, look: Look): void {
  m.face(poly.map(([y, z]): Vec3 => [x1, y, z]), EAST, c, look);
  m.face(poly.map(([y, z]): Vec3 => [x0, y, z]), [-1, 0, 0], c, look);
  poly.forEach(([ya, za], k) => {
    const [yb, zb] = poly[(k + 1) % poly.length]!;
    m.face([[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]], [0, zb - za, ya - yb], c, look);
  });
}
function counterAt(m: ModelBuilder, { x0: wall, top }: Place, layer: Layer): void {
  // (drawn shorter along the flight than in the photos, as the flight is)
  const fit = FLIGHT.run / 5.3, front = wall + 0.82, h = 1.05, y0 = top + 0.15, y1 = y0 + 2 * fit, foot = y1 + 0.9 * fit;
  m.box(wall, front - 0.035, y0, y1 - 0.1, 0.72, 0.75, WORK);
  const crt = y0 + 0.9 * fit, cream = y0 + 1.42 * fit, black = y0 + 1.7 * fit;
  m.box(wall + 0.3, wall + 0.68, crt, crt + 0.4, 0.75, 1.14, CREAM);
  const glass = wall + 0.3 - 0.00625; // its screen looks at the wall
  m.face([[glass, crt + 0.35, 0.8], [glass, crt + 0.05, 0.8], [glass, crt + 0.05, 1.09], [glass, crt + 0.35, 1.09]], [-1, 0, 0], SCREEN);
  m.box(wall + 0.42, wall + 0.78, cream, cream + 0.2, 0.75, 1.17, CREAM);
  m.box(wall + 0.08, wall + 0.5, black, black + 0.22, 0.75, 1.03, BLACK);
  prismX(m, [[y0, 0], [foot, 0], [y1, h], [y0, h]], front, front + 0.045, MARBLE, MARBLED); // its low end slants
  m.box(wall, front, y0 - 0.045, y0, 0, h, MARBLE, MARBLED);
  m.box(front - 0.03, front + 0.065, y0 - 0.05, y1, h, h + 0.035, CAP);
  m.end({ hop: false, layer });
}

/** Floor 2: the pane on the landing's east side, of the make of the bay's railing. */
export function landingGlass(m: ModelBuilder): void {
  const { x1, y0, y1 } = LANDING, [bx0, by0, bx1, by1] = LANDING_BLOCK;
  m.pane({
    ax: 0, c: x1 - 0.01, lo: y0, hi: y1, t: 0.02, z1: 1.03, tint: "#b9bcc2", alpha: 0.3,
    bands: [{ z0: 0.05, z1: 0.98, c: [185, 188, 194], a: 0.55, grain: true }], bottom: 0.05, topRail: 0.05, topFrom: 0.5, topW: 0.015,
  });
  m.block(bx0, bx1, by0, by1);
}
