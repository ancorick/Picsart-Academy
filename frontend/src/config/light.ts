// The light of an hour of the day (Yerevan time): how bright the windows' light lies on the floor, and the tint over the
// whole picture.
import type { Rgb } from "./types";

export interface HourLight {
  /** the strength of the windows' light on the floor, 0..1 */
  readonly sun: number;
  /** multiplied over the picture; 255, 255, 255: none */
  readonly tint: Rgb;
}
const WHITE: Rgb = [255, 255, 255],
  NIGHT: Rgb = [190, 200, 236];
/** straight between the rows */
const HOURS: readonly (readonly [minute: number, tint: Rgb, sun: number])[] = [
  [0, NIGHT, 0],
  [330, NIGHT, 0],
  [420, [234, 236, 241], 0.55],
  [540, WHITE, 1],
  [960, WHITE, 1],
  [1080, WHITE, 0.85],
  [1170, [240, 242, 247], 0.35],
  [1230, [216, 221, 239], 0.08],
  [1290, NIGHT, 0],
  [1440, NIGHT, 0],
];

/** `minute` of the day, 0..1440. Makes an object: ask when the minute has changed, not in every frame. */
export function lightAt(minute: number): HourLight {
  let k = 1;
  while (k < HOURS.length - 1 && HOURS[k][0] <= minute) k++;
  const [m0, c0, s0] = HOURS[k - 1],
    [m1, c1, s1] = HOURS[k],
    t = Math.max(0, Math.min(1, (minute - m0) / (m1 - m0))),
    mix = (n: 0 | 1 | 2): number => Math.round(c0[n] + (c1[n] - c0[n]) * t),
    r = mix(0),
    g = mix(1),
    b = mix(2);
  // (nearly white: not worth a tint)
  return { sun: s0 + (s1 - s0) * t, tint: Math.min(r, g, b) >= 252 ? WHITE : [r, g, b] };
}
