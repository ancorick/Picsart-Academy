// The words everybody uses: floors, points, colours, sides. No other file of the project is asked for here.

/** 1 the first floor, 2 the second */
export type FloorNo = 1 | 2;
export const FLOORS: readonly FloorNo[] = [1, 2];
export type Vec2 = [number, number];
/** a point of the plan with its height: (i, j, height) */
export type Vec3 = [number, number, number];
/** a colour, 0..255 each, as CSS has it (never linear) */
export type Rgb = readonly [number, number, number];
/** a rectangle of the plan */
export type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
/** a box of the plan */
export type Box6 = readonly [x0: number, y0: number, x1: number, y1: number, z0: number, z1: number];
/** the outward normal of a wall, on the plan */
export type Normal = readonly [number, number];
/** a side by its outward normal */
export type Side = "n" | "e" | "s" | "w";
export const SIDES: readonly Side[] = ["n", "e", "s", "w"];
export const NORMAL: Readonly<Record<Side, Normal>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

/** tiles per metre: the plan's data and the models are in metres, everything after them in tiles */
export const M = 1.6;

/** "#rrggbb" or the three numbers -> the three numbers */
export function rgbOf(c: Rgb | string): Rgb {
  if (typeof c !== "string") return c;
  const n = parseInt(c.slice(1, 7), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
