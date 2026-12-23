// Both floors at once: the building taken apart. The second floor is lifted off the first until the whole of each is
// seen, one over the other. Come from the second floor it rises off the first; come from the first it comes down from
// over the screen; each goes back the way it came. The state alone and its numbers: the scene moves floor 2 by gapNow,
// the commands (view/commands.ts) ask.
//
// Entering, in this order: enterBoth (with farOf by the zoom home of the floor still shown), then the camera to both.
// Leaving to floor n: gapPx; leaveBoth; the shown floor changed with the picture still (by that gap); for n = 1
// `both.far = farOf(…)`, by the zoom home of that one floor; then the camera to it.
import type { FloorNo } from "../config/types";
import { PX, ZPX } from "./camera/projection";

/** ms the floors take to part or to come together */
export const BOTH_MS = 760;
/** camera px between the first floor's top and the second's bottom on the screen */
export const BOTH_CLEAR = 26;
/** no frame counts for more ms */
const STEP_MAX = 100;

export interface BothState {
  /** asked for: the camera is fitted to the two */
  on: boolean;
  /** how far apart, 0 one floor .. 1, even in time */
  e: number;
  /** 2: the second rises off the first (and back so); 1: it comes from over the screen */
  from: FloorNo;
  /** (from 1) how far over its place the second floor starts, camera px */
  far: number;
  /** what is left over of the gap there was when they were turned round half-way (carryGap), camera px; and e then */
  rest: number;
  restE: number;
  /** the same of fitNow */
  restFit: number;
  /** the floor under the pointer, 0 none */
  over: 0 | FloorNo;
}
export const newBoth = (): BothState => ({ on: false, e: 0, from: 2, far: 0, rest: 0, restE: 0, restFit: 0, over: 0 });
/** the page's own */
export const both = newBoth();

/** The floors are apart, or still parting or coming together. */
export const bothShown = (s: BothState): boolean => s.on || s.e > 0;
/** gently in and out */
export const easeBoth = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

/** Entered from floor 1: where the second starts, over the screen's top. height2: of floor 2's box, camera px. */
export const farOf = (H: number, camZ: number, homeZ: number, height2: number): number =>
  (1.15 * H) / Math.min(camZ, homeZ) + 0.5 * height2;

/**
 * The two floors apart. shown: the floor shown now; far: farOf, used from floor 1 only.
 * Gives back whether the frame now on the screen is to fade out over the next ones: from floor 2 the first was only its
 * part, now it is the whole of it.
 */
export function enterBoth(s: BothState, shown: FloorNo, far: number, calm: boolean): boolean {
  if (s.on) return false;
  const fade = shown === 2 && s.e <= 0 && !calm;
  s.from = shown;
  if (shown === 1) s.far = far;
  s.on = true;
  if (calm) s.e = 1;
  return fade;
}
/** Back to one floor: n, or the one it was entered from. Gives back that floor. */
export function leaveBoth(s: BothState, calm: boolean, n: FloorNo = s.from): FloorNo {
  if (!s.on) return n;
  s.on = false;
  s.over = 0;
  s.from = n;
  if (calm) s.e = 0;
  return n;
}
/** At once, no way back shown (the floor is changed, a place is flown to, the editor opens). true: there was something
 * to end, and the frame now on the screen is to fade out. */
export function endBoth(s: BothState): boolean {
  if (!bothShown(s)) return false;
  s.on = false;
  s.e = s.rest = s.restFit = 0;
  s.over = 0;
  return true;
}

/**
 * Once a frame. "parting": on the way, there or back. "together": the frame they have come together in, once; back on
 * floor 2 (s.from) the first is only its part again, so the frame before fades out over it.
 */
export function tickBoth(s: BothState, dtMs: number): "settled" | "parting" | "together" {
  const step = Math.max(0, Math.min(STEP_MAX, dtMs)) / BOTH_MS;
  if (s.on) {
    if (s.e >= 1) return "settled";
    s.e = Math.min(1, s.e + step);
    return "parting";
  }
  if (s.e <= 0) return "settled";
  s.e = Math.max(0, s.e - step);
  return s.e <= 0 ? "together" : "parting";
}

/** The gap now over the storey's own height, camera px. full: the gap when they are apart (fullGap). */
export function gapPx(s: BothState, full: number): number {
  if (!bothShown(s)) return 0;
  const k = easeBoth(s.e),
    gap = s.from === 2 ? full * k : full + (1 - k) * s.far;
  return s.rest ? gap + s.rest * restNow(s) : gap;
}
/** 1 where they were turned round .. 0 where they come to */
function restNow(s: BothState): number {
  const left = Math.max(0, Math.min(1, s.on ? (1 - s.e) / (1 - s.restE) : s.e / s.restE));
  return left * left * (3 - 2 * left);
}
/**
 * How much the first floor is as it is seen under the second (stretched to its walls, office/storeys.ts fitX), 0 .. 1:
 * all of it where the second has come down on to it, nothing of it where they are apart. It goes with the gap, so the
 * two meet with nothing left to jump.
 */
export function fitNow(s: BothState): number {
  const fit = s.from === 2 ? 1 - easeBoth(s.e) : 0;
  return s.restFit ? Math.max(0, Math.min(1, fit + s.restFit * restNow(s))) : fit;
}
/** How much of the first floor's rest is gone, all that is not seen under the second: it goes on the way, by fitNow. */
export function goneBy(fit: number): number {
  const k = Math.max(0, Math.min(1, (fit - GONE_FROM) / (GONE_TO - GONE_FROM)));
  return k * k * (3 - 2 * k);
}
const GONE_FROM = 0.1,
  GONE_TO = 0.9;
/**
 * Asked in again, or out, or to the other floor while they are still on the way: the second floor goes on from where it
 * is, with no jump to where the other way would have it. was, wasFit: gapPx and fitNow just before enterBoth or leaveBoth;
 * called after it and after `far` is set.
 */
export function carryGap(s: BothState, was: number, full: number, wasFit = fitNow(s)): void {
  s.rest = s.restFit = 0;
  if (s.e <= 0 || s.e >= 1) return;
  s.rest = was - gapPx(s, full);
  s.restFit = wasFit - fitNow(s);
  s.restE = s.e;
}
/** The same in tiles of height, full in tiles too (gapFull): what floor 2 is raised by. */
export const gapNow = (s: BothState, full: number): number => gapPx(s, full * ZPX) / ZPX;

/** Boxes in one camera space, floor 2 in its place a storey up (x0, y0, x1, y1; y down). Camera px. */
export const fullGap = (box1: ArrayLike<number>, box2: ArrayLike<number>): number =>
  Math.max(0, box2[3]! + BOTH_CLEAR - box1[1]!);

/**
 * The same from the floors' corners, tiles: pairs i, j in the building's frame (view/storeys.ts hullInBuilding), at
 * the turn's cosine and sine. It changes with the turn only.
 */
export function gapFull(hull1: ArrayLike<number>, hull2: ArrayLike<number>, cos: number, sin: number): number {
  const c = cos + sin,
    d = cos - sin;
  let top1 = Infinity,
    foot2 = -Infinity;
  for (let k = 0; k < hull1.length; k += 2) top1 = Math.min(top1, hull1[k]! * c + hull1[k + 1]! * d);
  for (let k = 0; k < hull2.length; k += 2) foot2 = Math.max(foot2, hull2[k]! * c + hull2[k + 1]! * d);
  // (the first floor's walls end where the second's floor begins: the storey falls out)
  return Math.max(0, ((foot2 - top1) * PX) / 2 / ZPX + BOTH_CLEAR / ZPX);
}

/** The floor at a point, all in one space (screen or camera px); the second is over the first where they meet. */
export function floorUnder(x: number, y: number, box1: ArrayLike<number>, box2: ArrayLike<number>): 0 | FloorNo {
  if (inside(x, y, box2)) return 2;
  return inside(x, y, box1) ? 1 : 0;
}
const inside = (x: number, y: number, b: ArrayLike<number>): boolean =>
  x >= b[0]! && x <= b[2]! && y >= b[1]! && y <= b[3]!;

/** how much the wheel is turned on out past the furthest zoom to come in, px; a pause longer than this begins anew, ms */
export const PULL_PX = 260;
export const PULL_PAUSE = 500;
/** ms the same turn of the wheel is not a zoom further out, once they part; and after every event of it */
export const HUSH_FIRST = 700;
export const HUSH_ON = 250;
/** the furthest zoom, near enough */
export const EDGE = 1.003;

/**
 * The wheel on out past the furthest zoom. dy: px (lines x 16, pages x the screen's height), more than 0: out; now: ms.
 * atEdge: the map is one floor at its furthest zoom (z <= minZ * EDGE), no ctrl held, the editor shut.
 */
export function makePull(): (dy: number, now: number, atEdge: boolean) => "enter" | "swallow" | "zoom" {
  let pull = 0,
    at = -Infinity,
    hush = -Infinity;
  return (dy, now, atEdge) => {
    if (atEdge && dy > 0) {
      pull = now - at > PULL_PAUSE ? dy : pull + dy;
      at = now;
      if (pull < PULL_PX) return "swallow";
      pull = 0;
      hush = now + HUSH_FIRST;
      return "enter";
    }
    pull = 0;
    if (dy > 0 && now < hush) {
      hush = now + HUSH_ON;
      return "swallow";
    }
    return "zoom";
  };
}
