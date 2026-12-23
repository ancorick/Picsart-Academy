// The rule of Auto, by itself: what half a second of frames took goes in, the level to be at comes out.
import type { QualityLevel } from "../../view/quality";
import { higherLevel, lowerLevel } from "./levels";

export const AUTO = {
  /** the work on a frame longer than this is too much; for so long in a row: a level down */
  lowerAboveMs: 22,
  lowerAfterMs: 3000,
  /** shorter than this there is room for more; for so long in a row: a level up */
  raiseBelowMs: 12,
  raiseAfterMs: 10_000,
  /** no two changes within this */
  cooldownMs: 10_000,
  /** down again so soon after going up: going up was a mistake, and is not tried again for a while,
   * twice as long after each such mistake: else a screen left on would go up and down every two minutes for ever */
  failedRaiseWithinMs: 30_000,
  raiseBlockMs: 120_000,
} as const;

/** One window of the meter, averages. */
export interface AutoSample {
  /** the longer of the page's own work and the graphics card's */
  workMs: number;
  /** from frame to frame */
  intervalMs: number;
  /** false: the graphics card's time is not known, a card too slow shows by the interval alone */
  gpuTimed: boolean;
}
export interface AutoState {
  overMs: number;
  underMs: number;
  cooldownMs: number;
  raiseBlockMs: number;
  sinceRaiseMs: number;
  failedRaises: number;
}
export const createAutoState = (): AutoState => ({
  overMs: 0,
  underMs: 0,
  cooldownMs: 0,
  raiseBlockMs: 0,
  sinceRaiseMs: Infinity,
  failedRaises: 0,
});
/** The frames stopped, or were not the usual ones: "in a row" begins anew. */
export function autoBreak(state: AutoState): void {
  state.overMs = 0;
  state.underMs = 0;
}

/** Counts one window of dtMs in; gives the level to be at from now on: the same or one step off. */
export function autoStep(state: AutoState, level: QualityLevel, sample: AutoSample, dtMs: number): QualityLevel {
  state.cooldownMs = Math.max(0, state.cooldownMs - dtMs);
  state.raiseBlockMs = Math.max(0, state.raiseBlockMs - dtMs);
  state.sinceRaiseMs += dtMs;

  // Too much is when the frames do come late. The graphics card's time alone will not do: it has other pages' and
  // programs' work in it too, 10-15 ms with frames that come every 5-7.
  const late = sample.intervalMs > AUTO.lowerAboveMs,
    over = late && (!sample.gpuTimed || sample.workMs > AUTO.lowerAboveMs),
    under = !over && sample.workMs < AUTO.raiseBelowMs;
  state.overMs = over ? state.overMs + dtMs : 0;
  state.underMs = under ? state.underMs + dtMs : 0;
  if (state.cooldownMs > 0) return level;

  if (state.overMs >= AUTO.lowerAfterMs && level !== "low") {
    if (state.sinceRaiseMs < AUTO.failedRaiseWithinMs) state.raiseBlockMs = AUTO.raiseBlockMs * 2 ** state.failedRaises++;
    autoBreak(state);
    state.cooldownMs = AUTO.cooldownMs;
    state.sinceRaiseMs = Infinity;
    return lowerLevel(level);
  }
  if (state.underMs >= AUTO.raiseAfterMs && level !== "high" && state.raiseBlockMs === 0) {
    autoBreak(state);
    state.cooldownMs = AUTO.cooldownMs;
    state.sinceRaiseMs = 0;
    return higherLevel(level);
  }
  return level;
}
