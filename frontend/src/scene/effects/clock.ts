// The scene's own time. It stands while the page is hidden. Two readings of one clock: hopClock for whoever counts in
// JS (doubles, never wrapped), SHARED.uTime for the shaders, begun anew every WRAP seconds: their numbers are 32 bits,
// after five days open a step of them would be 31 ms and the plants would go by jerks.
import { FLOORS } from "../../config/types";
import { SHARED } from "../shared";
import { thingsOf } from "./things";

/**
 * Seconds. Every wave of the shaders is whole in it: their speeds are hundredths of a radian a second (2 pi / .01 s),
 * and the steam's puffs go PUFFS times. A new wave: its speed so too, else it jumps every ten minutes.
 */
export const WRAP = 200 * Math.PI;
/** rises of a puff of steam in WRAP: .3 a second */
export const PUFFS = 189;

let seconds = 0;
/** The clock hops go by, ms: who starts one (a lesson beginning, a tap) and who draws it (things, people, plates) ask
 * here, so that a room moves as one. */
export const hopClock = (): number => seconds * 1000;
/** A moment of hopClock (seconds) as the shaders have it: it may be ahead of the wrap. */
export const forShader = (at: number): number => at - seconds + SHARED.uTime.value;

/** Once a frame, by FrameDriver; the checks put it on by days. */
export function passTime(dt: number): void {
  seconds += dt;
  const to = SHARED.uTime.value + dt,
    turns = Math.floor(to / WRAP);
  SHARED.uTime.value = to - turns * WRAP;
  // (a hop going on goes on, one long over does not come again)
  if (turns > 0) for (const n of FLOORS) thingsOf(n)?.live.back(turns * WRAP);
}
