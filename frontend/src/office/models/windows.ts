// The windows of the north walls: the numbers of the old v2/windows.js, metres.
import type { Rgb } from "../types";
import type { Colour, ModelBuilder } from "./kit";

const FACE = 0.11, SILL = 0, HEAD = 2.38;
const FRAME: Rgb = [24, 24, 27], GLASS: Rgb = [150, 176, 190], BLIND: Rgb = [172, 174, 178], CASSETTE: Rgb = [214, 216, 220];

/** from x to x */
export type Span = readonly [number, number];
export const WINDOWS2: readonly Span[] = [[7.65, 12.53], [13.13, 17.6]];
export const WINDOWS1: readonly Span[] = [[1.2, 4.6], [8.2, 9.15], [9.5, 11.6], [14.3, 17.5], [20.3, 23.6], [25.6, 29.6]];

/** Puts a box on a wall: u along it, z up, d out of its face into the room (WallFrame.at is one). */
export type OnWall = (u0: number, u1: number, z0: number, z1: number, d0: number, d1: number, c: Colour) => void;

/** One window from a to b, floor to ceiling, its grey blinds down. d: how far out the glass begins (over a wall's own paint). */
export function windowParts(at: OnWall, a: number, b: number, d = 0): void {
  const fr = 0.05, n = Math.max(1, Math.round((b - a) / 1.1)), w = (b - a) / n;
  const A: OnWall = (x0, x1, z0, z1, d0, d1, c) => at(x0, x1, z0, z1, d + d0, d + d1, c);
  A(a, b, SILL, HEAD, 0, 0.002, GLASS); // the glass
  A(a + fr, b - fr, SILL + fr + 0.12, HEAD - fr - 0.1, 0.002, 0.006, BLIND); // the blinds, down to just over the sill
  for (let z = HEAD - fr - 0.2; z > SILL + fr + 0.2; z -= 0.12) A(a + fr, b - fr, z, z + 0.006, 0.006, 0.007, [188, 190, 194]); // their slats
  A(a + fr, b - fr, SILL + fr + 0.12, SILL + fr + 0.15, 0.006, 0.012, [128, 130, 134]); // the bar at their foot
  A(a + fr, b - fr, HEAD - fr - 0.1, HEAD - fr, 0.002, 0.05, CASSETTE); // the cassette the blinds roll into
  A(a, b, SILL, SILL + fr, 0.002, 0.04, FRAME);
  A(a, b, HEAD - fr, HEAD, 0.002, 0.04, FRAME);
  A(a, a + fr, SILL + fr, HEAD - fr, 0.002, 0.04, FRAME);
  A(b - fr, b, SILL + fr, HEAD - fr, 0.002, 0.04, FRAME);
  for (let k = 1; k < n; k++) {
    const x = a + k * w;
    A(x - 0.02, x + 0.02, SILL + fr, HEAD - fr - 0.1, 0.012, 0.03, FRAME); // the uprights between the panes
  }
}

/** The windows of a north wall whose face to the rooms is at y = face, each a thing of its own. */
export function windows(m: ModelBuilder, spans: readonly Span[], face = FACE): void {
  for (const [a, b] of spans) {
    windowParts(m.wall("n", face).at, a, b);
    m.end({ wall: "n" });
  }
}
