// The plans' frame. Both floors are read from PDF drawings with the same outer walls: a point of the drawing becomes a
// metre of the plan, a metre becomes M tiles.
import { M } from "../types";

/** tiles per metre */
export const S = M;
/** PDF points in a metre (24.9 m between grid lines 1 and 6 = 706.8 pt), and the building's north-west corner */
export const PT = 28.39;
export const X0 = 157.9;
export const Y0 = 143.8;
/** PDF points -> metres */
export const X = (v: number): number => (v - X0) / PT;
export const Y = (v: number): number => (v - Y0) / PT;
/** metres -> tiles */
export const m = (v: number): number => v * S;

// The building's outer edges, PDF points. The south one is at 19.6 m: the plan said 661.7 pt = 18.24 m, the user drew the
// building 1.36 m deeper.
export const WEST = 157.9;
export const EAST = 1029.5;
export const NORTH = 143.8;
export const SOUTH = Y0 + 19.6 * PT;
