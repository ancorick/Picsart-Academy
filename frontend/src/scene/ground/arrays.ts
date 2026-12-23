// The ground's meshes as typed arrays, no three.js: the quads of office/ground with all that the shader mixes a floor
// from, the light line round the house. Tiles, the axes of the world (x = i, y = height,
// z = j). Every rectangle has corners of its own: what is said of it is the same at all four.
import type { FloorNo, Rect, Vec2 } from "../../config/types";
import { SHADE_DEEP } from "../../office/ground/shade";
import { PART } from "../../office/ground/surfaces";
import type { RimPieces } from "../../office/ground/rim";
import type { GroundBlocks, GroundQuad } from "../../office/ground/types";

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

/**
 * The light line: a quad a piece of the house, spread by the shader round what is seen of it. aSize: from the piece's
 * foot (its corner of the least x and z) to its opposite top; aCorner: of the quad; aGoes: RIM_KIND, RAISE, no higher than.
 */
export function rimArrays({ pieces, a, b }: RimPieces): Arrays {
  const N = pieces.length * 4,
    position = new Float32Array(N * 3),
    size = new Float32Array(N * 3),
    corner = new Float32Array(N * 2),
    wallN = new Float32Array(N * 4),
    goes = new Float32Array(N * 3),
    thing = new Float32Array(N);
  pieces.forEach((p, k) => {
    const [x0, y0, x1, y1, z0, z1] = p.b;
    CORNERS.forEach((c, q) => {
      const v = k * 4 + q;
      position.set([x0, z0, y0], v * 3);
      size.set([x1 - x0, z1 - z0, y1 - y0], v * 3);
      corner.set(c, v * 2);
      wallN.set(p.n, v * 4);
      goes.set([p.kind, p.raise, p.most], v * 3);
      thing[v] = p.thing;
    });
  });
  return {
    attributes: {
      position: [3, position, false],
      aSize: [3, size, false],
      aCorner: [2, corner, false],
      aWallN: [4, wallN, false],
      aGoes: [3, goes, false],
      aThing: [1, thing, false],
    },
    index: quadIndex(pieces.length),
    a: a * 6,
    b: b * 6,
  };
}
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
