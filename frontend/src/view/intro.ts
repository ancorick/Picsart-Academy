// The clock of the first moments, and of a floor built when the floors change (the same, faster and from a later
// moment). What grows when is in view/timeline.ts; who draws asks `intro.clock` once a frame.
import { FEATURES } from "../config/features";
import type { FloorNo } from "../config/types";
import { inPart } from "./storeys";
import { AT_ONCE, INTRO_END, introStart, PLAN, type FloorReach } from "./timeline";

export interface IntroHow {
  /** how much faster than the first moments, and from which ms of the clock */
  readonly rate: number;
  readonly from: number;
  /** these grow too; false: as they are */
  readonly floor: boolean;
  /** the part of floor 1 seen from floor 2 */
  readonly lower: boolean;
  readonly snow: boolean;
  /** what stands in that part is there at once */
  readonly standPart: boolean;
}
/** The first moments: all of it. */
export const FIRST: IntroHow = { rate: 1, from: 0, floor: true, lower: true, snow: true, standPart: false };
/** Up to floor 2: built over the first, which stays. */
export const UP: IntroHow = { rate: 1.5, from: 300, floor: true, lower: false, snow: false, standPart: false };
/** Down to floor 1: what of it was seen from above stays, the rest is built round it. */
export const DOWN: IntroHow = { rate: 1.5, from: 640, floor: false, lower: true, snow: false, standPart: true };
export const buildOf = (to: FloorNo): IntroHow => (to === 2 ? UP : DOWN);

/** no frame counts for more: the first ones after the loading card take 300 to 500 ms, the floor would jump in */
const STEP_MAX = 100;

export interface Intro {
  /** ms of its clock; -1: not going, everything stands */
  readonly clock: number;
  readonly how: IntroHow;
  start(how?: IntroHow): void;
  /** once a frame, real ms */
  tick(dtMs: number): void;
  /** the first moments going and nobody of the floor there yet: who is put elsewhere now is not seen to jump */
  nobodyYet(): boolean;
}
export function createIntro(): Intro {
  let clock = -1,
    how = FIRST;
  return {
    get clock() {
      return clock;
    },
    get how() {
      return how;
    },
    start(as = FIRST) {
      how = as;
      clock = as.from;
    },
    tick(dtMs) {
      if (clock < 0) return;
      clock += Math.max(0, Math.min(STEP_MAX, dtMs)) * how.rate;
      if (clock > INTRO_END) clock = -1;
    },
    nobodyYet: () => clock >= 0 && clock < PLAN.person.at,
  };
}
/** the page's own */
export const intro = createIntro();

/**
 * Do things come piece by piece, in the first moments ("intro") or as the floors change ("floorBuild"; if not, one frame
 * fades into the other)? Not for the site's checks (?test), which look at the map as it stands; ?intro asks for it there.
 */
export const byPieces = (what: "intro" | "floorBuild", query: URLSearchParams, calm: boolean): boolean =>
  FEATURES[what] && !calm && (!query.has("test") || query.has("intro"));

/** When a wall, a thing or a person at (i, j) begins, by how the intro goes this time. Kept by who asks: people walk. */
export const startAt = (how: IntroHow, kind: "wall" | "thing" | "person", i: number, j: number, floor: FloorReach): number =>
  how.standPart && inPart(i, j) ? AT_ONCE : introStart(kind, i, j, floor);
/** (i, j): where the flake lands */
export const snowStartAt = (how: IntroHow, i: number, j: number, floor: FloorReach): number =>
  how.snow ? introStart("snow", i, j, floor) : AT_ONCE;
