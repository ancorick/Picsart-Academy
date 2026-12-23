// Which of the 88 pictures of the white robot somebody is seen on now: the side by the way they look as the camera is
// turned, the moment of a step by how far they have gone (a foot put down stays at its point of the floor).
import { POSE, type Pose } from "../../sim/types";

const EIGHTH = Math.PI / 4;
/** a side is kept until the way is this far from its middle: at half an eighth it would flicker between two */
const HOLD = 0.72 * EIGHTH;
/** ms: one who stands turns round side by side, one in so long */
const TURN_MS = 70;
/** pictures of a walk, and the tiles gone in them: two steps, .8 of the helmet's height (181.3 of the picture's px) */
const MOMENTS = 8;
export const STRIDE = (0.8 * 181.3 * 80.625) / 465 / (30 * Math.SQRT2);

/** the same angle, -PI..PI */
const near = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** A way on the plan as the camera is turned: 0 to the camera, growing towards the right of the screen. */
export const onScreen = (way: number, turn: number): number => near(EIGHTH - way - turn);

/** frames: side * 10 + 0 standing, 1..8 the walk, 9 with a cup; from 80 sitting, from 84 on a sofa, of the four slanting sides */
export const SIT = 80;
export const SOFA = 84;
export const isSeated = (pose: Pose): boolean => pose >= POSE.sit;
/** the side of a frame, 0 to the camera .. 7, to the right of the screen */
export const sideOf = (frame: number): number => (frame < SIT ? Math.floor(frame / 10) : ((frame - SIT) % 4) * 2 + 1);

/** The sides people are seen from, by Person.uid; all else of a picture follows from where they are. */
export class Sides {
  private side = new Int8Array(0);
  private since = new Float64Array(0);
  private grow(uid: number): void {
    const n = Math.max(128, (uid + 1) * 2),
      side = new Int8Array(n).fill(-1),
      since = new Float64Array(n);
    side.set(this.side);
    since.set(this.since);
    this.side = side;
    this.since = since;
  }
  /** The frame of somebody now. turn: the camera's, radians; now: ms. Asked once a frame for everybody, seen or not. */
  frame(uid: number, pose: Pose, way: number, gone: number, turn: number, now: number): number {
    if (uid >= this.side.length) this.grow(uid);
    const a = onScreen(way, turn);
    let side = this.side[uid]!;
    if (isSeated(pose)) {
      // (chairs look along the tiles: always one of the four slanting sides)
      side = (2 * Math.round((a / EIGHTH - 1) / 2) + 9) % 8;
      this.side[uid] = side;
      return (pose === POSE.sofa ? SOFA : SIT) + (side - 1) / 2;
    }
    const walking = pose === POSE.walk;
    if (side < 0 || Math.abs(near(a - side * EIGHTH)) > HOLD) {
      const to = (Math.round(a / EIGHTH) + 8) % 8;
      if (walking || side < 0) side = to;
      else if (now - this.since[uid]! > TURN_MS) {
        side = (side + (near((to - side) * EIGHTH) > 0 ? 1 : 7)) % 8;
        this.since[uid] = now;
      }
      this.side[uid] = side;
    }
    if (walking) return side * 10 + 1 + (Math.floor((gone / STRIDE) * MOMENTS + 0.5) % MOMENTS);
    return side * 10 + (pose === POSE.cup ? 9 : 0);
  }
}
