// The wall between Green Space and Work Space: on its west face, towards Green Space, the green mural with the letter G
// as it is in the building (from the owner's photograph, laid straight). It rises as the outer walls do (walls.ts, fitWalls).
import type { Rgb } from "../types";
import type { ModelBuilder } from "./kit";
import type { Point, Polygon } from "./paint";

/** the editor's item it is */
export const GREEN_WALL = "d52";

const CREAM = "#eee8da", GREEN: Rgb = [100, 190, 78];
/** the photograph laid straight: the whole wall, its left end (north) and its top at 0 */
const W = 1640, H = 960, HIGH = 2.4;
/** metres: a wall going up or down cuts what hangs on it by the corners, so no piece may be higher than this */
const BAND = 0.1;

/** Each shape is its rings; what lies in two of them is not painted. */
const SHAPES: readonly (readonly Polygon[])[] = [
  // the letter: a band round it
  [
    [[659, 203], [923, 131], [970, 225], [888, 262], [865, 222], [778, 251], [861, 425], [969, 385], [961, 367], [925, 382], [890, 322], [1046, 266], [1072, 322], [1033, 339], [1077, 424], [814, 528]],
    [[676, 211], [915, 147], [950, 221], [895, 244], [874, 205], [750, 242], [851, 443], [987, 390], [968, 355], [930, 367], [912, 330], [1036, 284], [1051, 316], [1017, 333], [1060, 415], [823, 513]],
  ],
  [[[317, 0], [882, 0], [782, 170], [750, 180], [790, 118], [340, 232], [347, 215]]], // over the letter, down to it
  [[[0, 284], [347, 215], [340, 232], [310, 237], [0, 294]]],
  [[[310, 237], [340, 232], [742, 547], [728, 560]]],
  [[[790, 477], [800, 490], [520, 848], [505, 834]]],
  [[[0, 397], [651, 960], [630, 960], [250, 630], [0, 783]]], // on the left, its line down to the floor
  [[[975, 464], [990, 457], [1496, 960], [1475, 960]]],
  [[[1325, 434], [1640, 260], [1640, 744], [1224, 507], [1107, 572], [1096, 562], [1311, 441]]], // on the right
  [[[1013, 0], [1556, 0], [1222, 283], [1325, 434], [1311, 441]]], // top right
];

/** The painted parts of a shape between two heights with no corner between them, left to right: pairs of edges' x at the top and at the bottom. */
function across(rings: readonly Polygon[], top: number, bottom: number): [number, number][] {
  const mid = (top + bottom) / 2, out: { at: number; x: [number, number] }[] = [];
  for (const ring of rings)
    ring.forEach((a, k) => {
      const b: Point = ring[(k + 1) % ring.length]!;
      if (a[1] > mid === b[1] > mid) return;
      const x = (y: number): number => a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
      out.push({ at: x(mid), x: [x(top), x(bottom)] });
    });
  return out.sort((p, q) => p.at - q.at).map(e => e.x);
}

/** x: the wall's west face; y0, y1: its ends. Metres. */
export function greenWall(m: ModelBuilder, x: number, y0: number, y1: number): void {
  const face = x - 0.02, out = face - 0.003, step = (BAND / HIGH) * H;
  m.lining(face, x, y0, y1, CREAM, "e");
  const p = (u: number, v: number): [number, number, number] => [out, y0 + ((y1 - y0) * u) / W, HIGH * (1 - v / H)];
  for (const rings of SHAPES) {
    const corners = rings.flat().map(q => q[1]), low = Math.max(...corners);
    const cuts = [...new Set([...corners, ...Array.from({ length: Math.ceil(H / step) }, (_, k) => k * step).filter(v => v > Math.min(...corners) && v < low)])].sort((a, b) => a - b);
    for (let k = 0; k + 1 < cuts.length; k++) {
      const a = cuts[k]!, b = cuts[k + 1]!, xs = across(rings, a, b);
      for (let e = 0; e + 1 < xs.length; e += 2) {
        const [l, r] = [xs[e]!, xs[e + 1]!];
        // (where its two edges meet it is a triangle)
        const points = [...(r[1] - l[1] > 0.01 ? [p(l[1], b), p(r[1], b)] : [p(l[1], b)]), ...(r[0] - l[0] > 0.01 ? [p(r[0], a), p(l[0], a)] : [p(l[0], a)])];
        m.face(points, [-1, 0, 0], GREEN, { wall: "e" });
      }
    }
  }
  m.end({ wall: "e" });
}
