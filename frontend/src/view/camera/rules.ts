// What the camera is told (its state, its surroundings) and the rules it moves by that need nothing else.
import type { Vec2 } from "../../config/types";
import type { Turn } from "./projection";

/** px of the screen's foot taken by the buttons */
export const HUD = 76;
export const Z_MAX = 5;
export const QUARTER = Math.PI / 2;
export const nearestQuarter = (a: number): number => Math.round(a / QUARTER) * QUARTER;
/** The next quarter that way: from between two of them it is the nearer end of a quarter, not a quarter on. */
export const nextQuarter = (a: number, k: -1 | 1): number => {
  const q = a / QUARTER;
  return (k > 0 ? Math.floor(q + 1e-3) + 1 : Math.ceil(q - 1e-3) - 1) * QUARTER;
};

/** One object for the whole life of the page; written by the model, read by everybody. */
export interface Cam {
  /** what the screen's middle looks at, camera space (projection.ts) */
  x: number;
  y: number;
  /** screen px for one of camera space */
  z: number;
  /** the turn, radians, never wrapped, and the one it is going to */
  a: number;
  aTo: number;
}
export interface CameraEnv {
  /** CSS px of the picture; changed by CameraModel.resize only */
  W: number;
  H: number;
  /**
   * The box (camera space: x0, y0, x1, y1) of what is shown at the turn `a`, into `out`: the floor's, or both floors'
   * while both are asked for. false: there is no floor yet. `turn` below stands on `a` when this is asked.
   */
  box(a: number, out: Float64Array): boolean;
  /** all of the box is to be seen even on an upright phone: both floors */
  readonly whole: boolean;
  /** the visitor asked for less motion: the edge is a wall, nothing glides */
  readonly calm: boolean;
  /** the hand may leave the map at any angle (view/freeTurn.ts); not given: by quarters only */
  readonly free?: boolean;
  /** the turn now, of the shown floor: the model keeps it on cam.a */
  readonly turn: Turn;
  readonly centre: readonly [number, number];
}
/** Where somebody is now, in camera space; false: gone, the camera lets go. */
export type TrackPoint = (out: Vec2) => boolean;
export type PanKey = "left" | "right" | "up" | "down";

/** a flight begins and ends gently */
export const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** how far v is past lo..hi, with its sign */
export const past = (v: number, lo: number, hi: number): number => (v < lo ? v - lo : v > hi ? v - hi : 0);

/** the floor's edge gives this much of the hand at first */
const GIVE = 0.55;
/**
 * The rubber edge along one axis: where v comes to when the hand moves it by d. Inside lo..hi all of d; past an edge a
 * part of it, the smaller the further out it is, never more than `span` in all. Back in by the same way, so the hand's
 * place on the floor is the one it left.
 */
export function give(v: number, d: number, lo: number, hi: number, span: number): number {
  const out = past(v, lo, hi);
  if (!out) {
    const room = d > 0 ? hi - v : lo - v;
    return Math.abs(d) <= Math.abs(room) ? v + d : v + room + (d - room) * GIVE;
  }
  const k = Math.max(1e-6, GIVE * (1 - Math.min(1, Math.abs(out) / span)) ** 2);
  if (out * d > 0) return v + d * k;
  // as stiff as it was on the way out, as far as the edge; what is left of the move is inside
  const need = -out / k;
  return Math.abs(d) <= Math.abs(need) ? v + d * k : give(v - out, d - need, lo, hi, span);
}
