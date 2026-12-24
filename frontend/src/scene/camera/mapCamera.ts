// The map's one camera (view/camera/model.ts) joined to the page: which floor's box it keeps to, how large the screen is.
// Everybody who moves it or asks it takes it from here: the commands, the hand (scene/input), the frame, the checks.
import type { FloorNo } from "../../config/types";
import { BACK_H } from "../../office/storeys";
import type { FloorModel } from "../../office/types";
import { both, gapFull } from "../../view/both";
import { bothBoxes, floorHull, hullBox, makeBothBoxes, roundBoth, type BothBoxes } from "../../view/camera/bounds";
import { CameraModel, type Cam, type CameraEnv } from "../../view/camera/model";
import { makeTurn, ZPX } from "../../view/camera/projection";
import { isCalm } from "../../view/calm";
import { turnsFreely } from "../../view/freeTurn";
import { sessionNow } from "../../view/session";
import { office } from "../../view/store";
import { hullInBuilding } from "../../view/storeys";

interface Hulls {
  /** the model they are made of: another one, and they are made anew (the editor) */
  of: FloorModel | null;
  /** its own plan's corners, and the same moved to the building's frame */
  own: Float64Array;
  building: Float64Array;
}
const NONE = new Float64Array(0);
const hulls: Record<FloorNo, Hulls> = {
  1: { of: null, own: NONE, building: NONE },
  2: { of: null, own: NONE, building: NONE },
};
/** The corners of a floor's rooms and walls; null: the building is not made yet. */
export function hullsOf(n: FloorNo): Hulls | null {
  const model = sessionNow()?.floors[n],
    h = hulls[n];
  if (!model) return null;
  if (h.of !== model) {
    h.of = model;
    h.own = floorHull(model);
    h.building = hullInBuilding(n, h.own);
  }
  return h;
}

const ORIGIN = [0, 0] as const;
const boxes = makeBothBoxes();
/** Both floors' boxes in the shown one's camera space, `lift` camera px apart over a storey (null: wholly apart). */
export function floorsBoxes(lift: number | null, out: BothBoxes = boxes): BothBoxes | null {
  const one = hullsOf(1),
    two = hullsOf(2);
  return one && two && bothBoxes(env.turn, office().floor, one.own, two.own, lift, out);
}
/** The shown floor's own box at the turn `env.turn` stands on. false: no floor. */
export function shownBox(out: Float64Array): boolean {
  const h = hullsOf(office().floor);
  if (!h) return false;
  hullBox(env.turn, h.own, BACK_H, out);
  return true;
}
/** How far the floors go apart, tiles over the storey's height, at the turn env.turn stands on. */
export function gapWhole(): number {
  const one = hullsOf(1),
    two = hullsOf(2);
  return one && two ? gapFull(one.building, two.building, env.turn.c, env.turn.s) : 0;
}
export const pxOfGap = (gap: number): number => gap * ZPX;

const env: CameraEnv = {
  W: 1,
  H: 1,
  turn: makeTurn(),
  get centre() {
    return sessionNow()?.floors[office().floor].centre ?? ORIGIN;
  },
  get whole() {
    return both.on;
  },
  get calm() {
    return isCalm();
  },
  get free() {
    return turnsFreely(office());
  },
  box(_a, out) {
    if (!both.on) return shownBox(out);
    const two = floorsBoxes(null);
    if (two) roundBoth(two, out);
    return two !== null;
  },
};
export const cam: Cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 };
export const camera = new CameraModel(cam, env);
