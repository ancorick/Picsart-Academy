// How the robot is put on a canvas: its whole height, or a small thing from nearer. Numbers only, no canvas here.
import type { WearPlace } from "../../config/wear";

/** So many times larger, about this point of the robot: from the middle to the right and up from its feet, in its heights. */
export interface Close {
  readonly zoom: number;
  readonly dx: number;
  readonly up: number;
}
const near = (zoom: number, dx: number, up: number): Close => ({ zoom, dx, up });
export const CLOSE: Readonly<Record<WearPlace, Close>> = {
  top: near(1.75, 0, 0.2),
  bottom: near(2.1, 0, 0.15),
  feet: near(2.4, 0, 0.09),
  bag: near(1.6, 0, 0.27),
  back: near(1.4, 0, 0.3),
  necklace: near(2.1, 0, 0.33),
  tie: near(2, 0, 0.3),
  eyes: near(2, 0, 0.59),
  head: near(1.45, 0, 0.7),
  ears: near(1.5, 0, 0.62),
  earrings: near(1.5, 0, 0.54),
  above: near(1.8, 0, 0.84),
  hands: near(2.2, 0.2, 0.2),
  wrists: near(2.3, 0.2, 0.24),
  bracelets: near(2.3, -0.2, 0.24),
};
/** a whole look: all of it, with room for a hat */
export const WHOLE: Close = near(0.86, 0, 0.5);

/** the pictures' height; the feet stand at their anchor */
export const TALL = 482;

export interface Shot {
  /** the canvas, its own pixels */
  w: number;
  h: number;
  /** its pixels for one of the picture's */
  s: number;
  /** where the feet stand on it */
  x: number;
  y: number;
}
/**
 * The robot on a canvas of w by h CSS px, k device px each; feet: how far under the picture's top they are, foot: how many
 * CSS px over the canvas's edge they stand.
 */
export function shotOf(w: number, h: number, k: number, feet: number, foot: number, close: Close | null): Shot {
  const cw = Math.round(w * k),
    ch = Math.round(h * k),
    s = (((h - foot) * k) / feet) * (close?.zoom ?? 1);
  return {
    w: cw,
    h: ch,
    s,
    x: cw / 2 - (close ? close.dx * TALL * s : 0),
    y: close ? ch / 2 + close.up * TALL * s : ch - foot * k,
  };
}
