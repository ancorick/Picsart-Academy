// What the labels of one frame have in common, worked out once before they are placed.
import type { FloorNo, Vec2 } from "../../config/types";
import type { FloorModel } from "../../office/types";
import type { SimFloor } from "../../sim/types";
import { isCalm } from "../../view/calm";
import { intro } from "../../view/intro";
import { screen } from "../../view/screen";
import type { Session } from "../../view/session";
import { plateGrown } from "../../view/timeline";
import { seenAt } from "../camera/placeNow";
import { hopClock } from "../effects/clock";
import type { Painting } from "./label";
import { plateCame, TIGHT } from "./layout";
import type { LabelQuads } from "./quads";

export interface LabelFrame {
  readonly painting: Painting;
  readonly quads: LabelQuads;
  floor: FloorNo;
  model: FloorModel;
  sim: SimFloor;
  /** ms, seconds of this frame */
  now: number;
  dt: number;
  calm: boolean;
  tight: boolean;
}
const middle: Vec2 = [0, 0],
  at: Vec2 = [0, 0];

export function makeFrame(painting: Painting, quads: LabelQuads, { sim, floors }: Session): LabelFrame {
  const f = { painting, quads, floor: 1 as FloorNo, model: floors[1], sim: sim.floors[1], now: 0, dt: 0, calm: false, tight: false };
  return f;
}
export function beginFrame(f: LabelFrame, { sim, floors }: Session, dt: number): void {
  f.floor = screen.floor;
  f.model = floors[f.floor];
  f.sim = sim.floors[f.floor];
  f.now = hopClock();
  f.dt = dt;
  f.calm = isCalm();
  f.tight = screen.z < TIGHT;
  if (intro.clock >= 0) seenAt(f.floor, f.model.centre[0], f.model.centre[1], 0, middle);
}
/** px from the floor's middle, camera px */
const farFrom = (p: Vec2): number => Math.sqrt((p[0] - middle[0]) ** 2 + (p[1] - middle[1]) ** 2);

/** A label over a point of the shown floor, and how much of it has come in the first moments: 0 nothing, 1 all. */
export const place = { sx: 0, sy: 0, grown: 1, came: true };
export function placeOver(f: LabelFrame, i: number, j: number, h: number): void {
  seenAt(f.floor, i, j, h, at);
  const { clock } = intro;
  place.grown = 1;
  place.came = true;
  if (clock >= 0) {
    const px = farFrom(at);
    place.grown = plateGrown(clock, px);
    place.came = plateCame(clock, px);
  }
  place.sx = screen.W / 2 + (at[0] - screen.x) * screen.z;
  place.sy = screen.H / 2 + (at[1] - screen.y) * screen.z;
}
