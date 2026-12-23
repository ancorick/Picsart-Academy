// What compile() makes of a FloorModel: typed arrays for the meshes of one floor. No three.js here: scene/ wraps them.
//
// SPACE. Tiles of the floor's own plan, the axes of the world: x = i, y = height, z = j. NOT scaled: the building's group
// has the scale (1, HEIGHT_SCALE, 1). Normals (i, up, j) are those of the unscaled shape (the shades want them so);
// front faces wind counter-clockwise, so FrontSide is right everywhere.
//
// BLOCKS. An index is sorted [ A | B | C ]: A what only the whole floor 1 has, B what stands in its part under floor 2, C
// what is there only as that part. "one" and "both": 0 .. a+b. "two": a .. a+b+c (drawRange() below says both). Floor 2
// has only A. a, b, c count INDICES.

export interface Blocks {
  readonly a: number;
  readonly b: number;
  readonly c: number;
}
/** What to give to geometry.setDrawRange. part: floor 1 is seen as the part under floor 2 ("two"). */
export function drawRange(m: Blocks, part: boolean): { start: number; count: number } {
  return part ? { start: m.a, count: m.b + m.c } : { start: 0, count: m.a + m.b };
}

/** aLook.x: how the colour is shaded (01-solids.md 2.3). */
export const SHADE = {
  /** walls, columns, frames, round things: .78 + .14*(.55nu - .8nv)/|n| */
  plain: 0,
  /** the models' boxes and faces: .55 + .55*lit */
  thing: 1,
  /** the colour as it is (tops have their own factor in it already) */
  asis: 2,
  /** bean bag, puff in aLook.y */
  bag: 3,
  /** sofa, puff in aLook.y; aLook.y 0: no sheen and no puff (its lip, soil and plinth) */
  velvet: 4,
} as const;
/** aLook.z */
export const SURFACE = { none: 0, grain: 1, marble: 2 } as const;
/** aLook.w: the end of a shape a vertex belongs to, where heights change; screen: the lit one of laptopMesh() */
export const ROLE = { foot: 0, top: 1, screen: 2 } as const;
/** aRule.x (90-gaps-contradictions.md 4.4, 4.5) */
export const MODE = { none: 0, wall: 1, fold: 2, roof: 3, cut: 4, pane: 5 } as const;
/**
 * What each mode does to a vertex; foot, top = aZ, role = aLook.w, y = position.y. "gone": the whole shape collapses.
 *   wall   T = the wall's top now (RAISE); T <= foot + .01: gone; role top: y = T + (y - top)
 *   fold   F = foldTop(top), its front = frontness(aWallN.xy); F <= foot + .01: gone; role top: y = F + (y - top)
 *          (take max(front, .004) in it: folded parts keep their order and do not flicker in one plane)
 *   roof   alpha *= frontness(aWallN.xy), under .02: gone
 *   cut    T = max(rise(aWallN.xy), rise(aWallN.zw)); foot >= T - .006: gone; else y = min(y, T - .002)
 *          (.002: under the lining's own top, which may lie over the same spot)
 *   pane   zTop = min(rise(aWallN.xy), zMax), railed = topRail > 0 && zTop >= topFrom, by PANE_PART; top <= foot + 1e-4: gone
 */
/** aRule.y, only with MODE.pane; zMax, topRail, topFrom = FloorBuffers.panes[aRule.w]. */
export const PANE_PART = {
  /** foot .. min(top, zTop): glass, films, bottom rail, rails, handles */
  glass: 1,
  /** foot .. min(top, railed ? zTop - topRail : zTop) */
  post: 2,
  /** only when railed: zTop - topRail .. zTop */
  topRail: 3,
  /** as it stands, only while zTop >= top - 1e-4 */
  text: 4,
} as const;
/**
 * aRule.z, only with MODE.wall. own = aWallN.xy is 0, 0 ? top : rise(aWallN.xy).
 *   none    T = max(own, rise(aWallN.zw)) (a second normal: a corner, as high as the higher)
 *   rises   floor 1 seen as the part under floor 2 (uFit > .5): T = rise(aWallN.zw), its side round the void; else own
 *   always  in the part: BACK_H; else as none
 * (aWallN.zw 0, 0: rise() is WALL_H, which is never the higher.)
 */
export const RAISE = { none: 0, rises: 1, always: 2 } as const;

/** A merged mesh. Everything is per vertex; a face has corners of its own. */
export interface MeshBuffers extends Blocks {
  readonly vertices: number;
  /** x3, tiles. Walls' tops stand at WALL_H, folding parts and what hangs at their full height. */
  readonly position: Float32Array;
  /** x4, normalized: x, up, z, 0 */
  readonly normal: Int8Array;
  /** x4, normalized: the plain sRGB colour, UNSHADED (tops: with their factor), and alpha */
  readonly color: Uint8Array;
  /** x4, NOT normalized: SHADE, puff (0..255 = 0..1) for bag and velvet, else glow: gain = 1 + y / 64, SURFACE, ROLE */
  readonly aLook: Uint8Array;
  /** x1, NOT normalized: index in FloorBuffers.things (0: stands still, never comes in) */
  readonly aThing: Uint16Array;
  readonly index: Uint32Array;
}
/** A mesh of which some vertices follow the camera's turn. */
export interface RisingBuffers extends MeshBuffers {
  /** x4, NOT normalized, -1, 0, 1: outward normal (i, j) and the second one's; fold and roof: `facing` in xy */
  readonly aWallN: Int8Array;
  /** x4, NOT normalized: MODE, PANE_PART, RAISE, pane's row in FloorBuffers.panes */
  readonly aRule: Uint8Array;
  /** x2, tiles: the foot and the top of the vertex's own shape as its position has them */
  readonly aZ: Float32Array;
}
/**
 * Glass, frosted films, roofs that fade. Triangles sorted far to near, one index for each quarter turn: orders[k] for the
 * camera's turn nearest to k * 90 degrees (VC = cos, VS = sin of it); `index` is orders[0]. The same drawRange() holds
 * for all four, but here a = all of the whole floor, b = 0, c = all of the part: what is in both stands twice, so that
 * each of the two is sorted as a whole.
 */
export interface GlassBuffers extends RisingBuffers {
  readonly orders: readonly [Uint32Array, Uint32Array, Uint32Array, Uint32Array];
}
/**
 * Thin lines as strips turned to the camera, 1 CSS pixel wide at any zoom: four vertices a line. A vertex stands at its
 * own end (position) and knows
 * the other one (aTo). On the screen, d = the way from its end to the other: it moves aSide.x * width / 2 along
 * (-d.y, d.x) and back by aSide.y * width / 2 (square ends).
 * normal: of the face it goes round: not drawn while that looks away from the camera; 0, 0, 0: always drawn.
 * aLook.w and aSide.z: the ROLE of this end and of the other one (both go through the same rule, aZ and aWallN).
 * MODE.wall lines: the edge of a wall's top; hidden by a neighbour, see aNb.
 */
export interface LineBuffers extends RisingBuffers {
  /** x3, tiles */
  readonly aTo: Float32Array;
  /** x4, NOT normalized: side -1 / 1, 1: square end 0: none, ROLE of the other end, 0 */
  readonly aSide: Int8Array;
  /** x4, NOT normalized, -1, 0, 1: the neighbour's normals, as aWallN */
  readonly aNbN: Int8Array;
  /**
   * x4, NOT normalized: 1: a wall stands along this edge, 1: it is of another colour, its RAISE, 0. nb = its top now, as
   * MODE.wall has it from aNbN and aNbTop; me = this wall's. The line is hidden when nb >= me - .01, by a wall of
   * another colour only when nb >= me + .01.
   */
  readonly aNb: Uint8Array;
  /** x1, tiles */
  readonly aNbTop: Float32Array;
}

/** How a leaf is drawn, LeafBuffers.shape's codes. */
export const LEAF = { oval: 0, heart: 1, arrow: 2, blade: 3, sword: 4, stem: 5 } as const;
/** Instances. The first `inPart` of them stand in the part under floor 2: draw count = part ? inPart : count. */
export interface LeafBuffers {
  readonly count: number;
  readonly inPart: number;
  /** x3 each, tiles, world axes; mid = the middle of base and tip where the leaf has none */
  readonly base: Float32Array;
  readonly mid: Float32Array;
  readonly tip: Float32Array;
  /** x4: width (tiles), seed, rim (height, tiles), 1: has a mid of its own */
  readonly size: Float32Array;
  /** x4, normalized: sRGB, 1 */
  readonly color: Uint8Array;
  /** x4, normalized: the line's sRGB; alpha 0: no line */
  readonly line: Uint8Array;
  /** x2, NOT normalized: LEAF, 1: gloss */
  readonly shape: Uint8Array;
  readonly aThing: Uint16Array;
}

/** Where a laptop stands; index = FloorModel.laptops' (Place.laptops). Its shape: laptopMesh(), its lid towards +x. */
export interface LaptopPlace {
  /** the middle of its base, world axes, tiles */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** quarter turns about y that bring the lid from +x to its side: rotation.y = turn * PI / 2 */
  readonly turn: 0 | 1 | 2 | 3;
  /** phase of its glow (01-solids.md 2.7) */
  readonly phase: number;
  readonly always: boolean;
  /** index in FloorBuffers.things, 0: none */
  readonly thing: number;
  readonly inPart: boolean;
}

/** How a thing comes in: never (always there), a wall (grows upwards), a thing (from its foot's middle). */
export const GROW = { never: 0, wall: 1, thing: 2 } as const;
/** One whole object, a row of the scene's texture of things. */
export interface ThingRecord {
  /** the point it grows from, world axes, tiles */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly grow: 0 | 1 | 2;
  /** stands in the part of floor 1 under floor 2 */
  readonly inPart: boolean;
  /** hops when a lesson begins */
  readonly hops: boolean;
  /** footprint's half sizes and height, tiles (the first moments' order, picking) */
  readonly hx: number;
  readonly hz: number;
  readonly h: number;
  readonly room: string | null;
  readonly itemId: string | null;
}

export type MeshName = "still" | "rising" | "glass" | "lines" | "glassLines";
/** A piece of a mesh: vertices, and indices in its `index` (glass: count 0, its triangles are sorted by depth). */
export interface Span {
  readonly mesh: MeshName;
  readonly vertex: number;
  readonly vertices: number;
  readonly start: number;
  readonly count: number;
}
/** All that one item of the editor became. */
export interface ItemRange {
  readonly things: readonly number[];
  readonly spans: readonly Span[];
}

export interface FloorBuffers {
  /** what never changes its height: furniture, chairs, sofa, bean bags. The only one that casts a shadow. */
  readonly still: MeshBuffers;
  /** walls, linings, what hangs on them, what folds, the frames and letters of glass in walls that rise */
  readonly rising: RisingBuffers;
  readonly glass: GlassBuffers;
  readonly lines: LineBuffers;
  readonly glassLines: LineBuffers;
  readonly leaves: LeafBuffers;
  readonly laptops: readonly LaptopPlace[];
  /** aThing's rows. [0] is nobody. FloorModel.things[k] is [thingAt + k], FloorModel.walls[k] is [wallAt + k] */
  readonly things: readonly ThingRecord[];
  readonly thingAt: number;
  readonly wallAt: number;
  /** x4 a row: zMax, topRail, topFrom, 0 (tiles) of the panes whose height follows a wall; at most PANE_ROWS */
  readonly panes: Float32Array;
  readonly items: ReadonlyMap<string, ItemRange>;
  readonly counts: Counts;
}
export const PANE_ROWS = 8;
export interface Counts {
  readonly things: number;
  readonly vertices: number;
  readonly triangles: Readonly<Record<MeshName, number>>;
  /** faces nobody can see (against another of the same thing, or in one plane under another), left out */
  readonly hidden: number;
  /** faces moved a hair out of a plane shared with another colour */
  readonly moved: number;
}
