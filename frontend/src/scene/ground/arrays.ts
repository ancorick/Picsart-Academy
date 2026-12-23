// The ground's meshes as typed arrays, no three.js: the quads of office/ground with all that the shader mixes a floor
// from, the light line round the house. Tiles, the axes of the world (x = i, y = height,
// z = j). Every rectangle has corners of its own: what is said of it is the same at all four.
import type { FloorNo, Rect, Vec2 } from "../../config/types";
import { SHADE_DEEP } from "../../office/ground/shade";
import { PART } from "../../office/ground/surfaces";
import type { GroundBlocks, GroundQuad, RimLines, RimSeg, RimSet } from "../../office/ground/types";
import { STOREY } from "../../office/storeys";

/** attribute name -> [numbers a vertex, the array, normalized] */
export type Attributes = Record<string, readonly [size: number, data: Float32Array | Uint8Array, normalized: boolean]>;
export interface Arrays {
  attributes: Attributes;
  index: Uint16Array;
  /** counts of the index's blocks: outside the part under floor 2, in it */
  a: number;
  b: number;
}

/** further than any shade reaches: that side throws none here */
const NO_SHADE = 9;
/**
 * A quad is wider than it is by this much (tiles) on each side: neighbours cut at different places along one line leave
 * pin-holes in it else. They lie in one plane and look the same at the seam.
 */
const GROW = 0.002;

const isInPart = (r: Rect): boolean => {
  const x = (r[0] + r[2]) / 2,
    z = (r[1] + r[3]) / 2;
  return x > PART[0] && x < PART[2] && z > PART[1] && z < PART[3];
};
/** Two triangles a quad, corners in the order NW, SW, SE, NE: it looks up. */
export function quadIndex(quads: number): Uint16Array {
  const index = new Uint16Array(quads * 6);
  for (let q = 0; q < quads; q++) {
    const v = q * 4;
    index.set([v, v + 1, v + 2, v, v + 2, v + 3], q * 6);
  }
  return index;
}
/** t = distance / SHADE_DEEP from each side of the room, n e s w: straight over the quad, so a vertex carries it. */
function wallAt(q: GroundQuad, x: number, z: number, out: Float32Array, at: number): void {
  const [x0, z0, x1, z1] = q.room;
  out[at] = q.shade[0] ? (z - z0) / SHADE_DEEP : NO_SHADE;
  out[at + 1] = q.shade[1] ? (x1 - x) / SHADE_DEEP : NO_SHADE;
  out[at + 2] = q.shade[2] ? (z1 - z) / SHADE_DEEP : NO_SHADE;
  out[at + 3] = q.shade[3] ? (x - x0) / SHADE_DEEP : NO_SHADE;
}

/** How far along each wall from the middle of its piece, / SHADE_DEEP: the old shade leaned by it (groundMaterial.ts). */
function alongAt(q: GroundQuad, x: number, z: number, out: Float32Array, at: number): void {
  for (let k = 0; k < 4; k++) if (q.shade[k]) out[at + k] = ((k % 2 ? z : x) - q.shadeMid[k]!) / SHADE_DEEP;
}

/** The floors. aGrid: tiles from where the seams are counted. aLies: 1 the windows' light may fall here, 1 in the part. */
export function groundArrays({ quads, a, b }: GroundBlocks, n: FloorNo): Arrays {
  const N = quads.length * 4;
  const position = new Float32Array(N * 3),
    base = new Uint8Array(N * 4),
    tint = new Uint8Array(N * 4),
    over = new Uint8Array(N * 4),
    seam = new Uint8Array(N * 4),
    grid = new Float32Array(N * 2),
    wall = new Float32Array(N * 4),
    along = new Float32Array(N * 4),
    lies = new Uint8Array(N * 2);
  quads.forEach((q, k) => {
    const [x0, z0, x1, z1] = q.rect,
      part = n === 1 && isInPart(q.rect) ? 1 : 0;
    const corners: readonly Vec2[] = [
      [x0 - GROW, z0 - GROW],
      [x0 - GROW, z1 + GROW],
      [x1 + GROW, z1 + GROW],
      [x1 + GROW, z0 - GROW],
    ];
    corners.forEach(([x, z], c) => {
      const v = k * 4 + c;
      position.set([x, q.y, z], v * 3);
      base.set([...q.base, q.oak ? 255 : 0], v * 4);
      if (q.tint) tint.set([...q.tint, TINT_BYTE], v * 4);
      if (q.over) over.set([q.over[0], q.over[1], q.over[2], Math.round(q.over[3] * 255)], v * 4);
      if (q.seam) seam.set([...q.seam, 255], v * 4);
      grid.set([x - q.seamAt[0], z - q.seamAt[1]], v * 2);
      wallAt(q, x, z, wall, v * 4);
      alongAt(q, x, z, along, v * 4);
      lies.set([q.sun ? 1 : 0, part], v * 2);
    });
  });
  return {
    attributes: {
      position: [3, position, false],
      aBase: [4, base, true],
      aTint: [4, tint, true],
      aOver: [4, over, true],
      aSeam: [4, seam, true],
      aGrid: [2, grid, false],
      aWall: [4, wall, false],
      aAlong: [4, along, false],
      aLies: [2, lies, false],
    },
    index: quadIndex(quads.length),
    a: a * 6,
    b: b * 6,
  };
}
/** the room's colour over its boards: the old "1c" at the end of its css colour */
const TINT_BYTE = 0x1c;

/** Ranges of the index for each of RimLines' sets. */
export interface RimArrays {
  attributes: Attributes;
  index: Uint16Array;
  own: readonly RimSet[];
  part: readonly RimSet[] | null;
  both: RimSet;
}
/**
 * The light line: a quad a stroke, spread by the shader round the line from aFrom to aTo. aCorner: along it (0 from, 1
 * to), across it (-1, 1). aJoin: 1 at an end where another stroke goes on another way (round there, else cut straight).
 */
export function rimArrays(lines: RimLines): RimArrays {
  type Stroke = { from: readonly number[]; to: readonly number[]; join: readonly [number, number] };
  const strokes: Stroke[] = [];
  const of = (s: RimSeg): Stroke[] => {
    const a = [s.a[0], 0, s.a[1]],
      b = [s.b[0], 0, s.b[1]],
      up = (p: readonly number[]) => [p[0]!, STOREY, p[2]!];
    return [
      ...(s.up0 ? [{ from: a, to: up(a), join: [1, 0] as const }] : []),
      { from: a, to: b, join: [s.up0 ? 1 : 0, s.up1 ? 1 : 0] },
      ...(s.up1 ? [{ from: b, to: up(b), join: [1, 0] as const }] : []),
    ];
  };
  // (a set may stand in more than one place: its strokes once)
  const made = new Map<number, RimSet>();
  const set = (r: RimSet): RimSet => {
    const kept = made.get(r.from);
    if (kept) return kept;
    const at = strokes.length;
    for (let k = 0; k < r.count; k++) strokes.push(...of(lines.segs[r.from + k]!));
    const out = { from: at * 6, count: (strokes.length - at) * 6 };
    made.set(r.from, out);
    return out;
  };
  const both = set(lines.both),
    own = lines.own.map(set),
    part = lines.part?.map(set) ?? null;
  const N = strokes.length * 4,
    from = new Float32Array(N * 3),
    to = new Float32Array(N * 3),
    corner = new Float32Array(N * 2),
    join = new Uint8Array(N * 2);
  strokes.forEach((s, k) => {
    (
      [
        [0, -1],
        [0, 1],
        [1, 1],
        [1, -1],
      ] as const
    ).forEach((c, q) => {
      const v = k * 4 + q;
      from.set(s.from, v * 3);
      to.set(s.to, v * 3);
      corner.set(c, v * 2);
      join.set(s.join, v * 2);
    });
  });
  return {
    attributes: {
      // (three asks for one: the count of points comes from it)
      position: [3, from, false],
      aTo: [3, to, false],
      aCorner: [2, corner, false],
      aJoin: [2, join, false],
    },
    index: quadIndex(strokes.length),
    own,
    part,
    both,
  };
}
