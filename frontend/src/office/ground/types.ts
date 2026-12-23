// What the ground of a floor is, as data (02-ground.md). Tiles of the floor's own plan; colours are plain sRGB bytes,
// alphas those of the old canvas. scene/ground makes one mesh of the quads, one of the marks, one of the rim.
import type { Rect, Rgb, Vec2 } from "../../config/types";

/** Heights over the floor, tiles: what lies on what (90-gaps-contradictions.md 4.9). */
export const Y = { room: 0, nested: 0.002, covering: 0.004, mottle: 0.006, mat: 0.008, rug: 0.01, mark: 0.012, blot: 0.014, way: 0.02 } as const;

/** A flat rectangle of the floor. Its colour is made in this order: base, tint, seams, shade, sun, over. */
export interface GroundQuad {
  rect: Rect;
  y: number;
  /** oak boards; base stands in for them until the picture is here */
  oak: boolean;
  base: Rgb;
  /** the room's colour, at TINT_A over the boards */
  tint: Rgb | null;
  /** laid over everything else, the shade too: r, g, b, alpha 0..1 (Study Place's platform) */
  over: readonly [number, number, number, number] | null;
  /** seams of 0.6 m tiles, SEAM_W wide, at seamAt + k * SEAM_STEP for k >= 1, both ways */
  seam: Rgb | null;
  seamAt: Vec2;
  /** n, e, s, w: that side's wall shades ALL of this quad; how much, by the distance from that side of `room` */
  shade: readonly [boolean, boolean, boolean, boolean];
  /** the middle of the piece of wall that shades, along that side (i for n and s, j for e and w); 0 where none does */
  shadeMid: readonly [number, number, number, number];
  room: Rect;
  /** the windows' light may fall here (windows.ts) */
  sun: boolean;
}
/** Quads of one floor for one mesh: [ A: `a` quads outside the part under floor 2 | B: `b` quads in it ], none across its edge. */
export interface GroundBlocks {
  quads: readonly GroundQuad[];
  a: number;
  b: number;
}

/**
 * A dark spot under a thing, only where no shadow map is: its outline, closed, fading to nothing `soft` tiles out of it.
 * An even number of points n: point k looks at point n - 1 - k across it.
 */
export interface Contact {
  kind: "sofa" | "bag" | "thing";
  outline: readonly Vec2[];
  c: Rgb;
  alpha: number;
  soft: number;
}
/** The light strip on the floor along x = `x`, from z y0 to y1: strokes laid one over another, w wide on the floor. */
export interface LedStrip {
  x: number;
  y0: number;
  y1: number;
  layers: readonly { w: number; c: Rgb; a: number }[];
}
/**
 * Triangles lying on the floor at Y.mark, a colour a vertex, facing up or down (draw both sides), blended in the order of
 * the index. a, b: indices outside the part under floor 2 and in it.
 */
export interface MarksMesh {
  /** x3, tiles: i, height, j */
  position: Float32Array;
  /** x4: r, g, b, alpha */
  color: Uint8Array;
  /** 1: a spot under a thing, it comes in with it; 0: the strip of light, there with the floor */
  spot: Uint8Array;
  /** tiles east of the strip's middle: its width on the screen is kept at every turn (0 in a spot) */
  across: Float32Array;
  index: Uint16Array;
  a: number;
  b: number;
}

/** A piece of the light line round the house, on the floor. up0, up1: at that end a line goes up by STOREY. */
export interface RimSeg {
  a: Vec2;
  b: Vec2;
  up0: boolean;
  up1: boolean;
}
export interface RimSet {
  from: number;
  count: number;
}
/**
 * All the lines a floor may need, one after another. own: the floor by itself (floor 2: over floor 1's part), by the
 * nearest quarter of the camera's turn; part: floor 1 as the part under floor 2 (null for floor 2), the same way;
 * both: with both floors shown, whole. Points of the part are in floor 1's plan: stretched where they are drawn.
 */
export interface RimLines {
  segs: readonly RimSeg[];
  own: readonly RimSet[];
  part: readonly RimSet[] | null;
  both: RimSet;
}
