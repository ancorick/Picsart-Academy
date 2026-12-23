// The white robot's own pictures: 88 of them, public/piecesV2/master3d-<side>-<pose>.webp, rendered from its 3D model
// (robots/master3d) from eight sides. A picture is known by its number everywhere: in the scene's textures it is a layer.

/** The sides it is seen from, by eighths of a turn from "to the camera" towards the right of the screen. */
export const ROBOT_SIDES = ["front", "front-right", "right", "back-right", "back", "back-left", "left", "front-left"] as const;
export type RobotSide = (typeof ROBOT_SIDES)[number];
/** moments of a walk's cycle, which is two steps */
export const WALK_FRAMES = 8;
/** a number: that moment of the walk */
export type RobotPose = "stand" | "coffee" | "sit" | "sofa" | number;
/**
 * side * 10 + (0 standing, 1..8 the walk, 9 with a cup) for 0..79; from 80 sitting, from 84 on a sofa, each from the four
 * slanting sides only: front-right, back-right, back-left, front-left.
 */
export type FrameNo = number;
export const FRAME_COUNT = 88;
export const FIRST_SEATED = 80;
const FIRST_SOFA = 84;

export interface RobotFrame {
  /** the file's name without ".webp" */
  readonly name: string;
  readonly side: number;
  /** "stand", "walk3", "coffee", "sit", "sofa": with the side the key in the clothes' lists of places */
  readonly pose: string;
  /** the picture's size, its own px */
  readonly w: number;
  readonly h: number;
  /** its point that stands on the person's point of the floor, from the top left */
  readonly ax: number;
  readonly ay: number;
}
type Size = readonly [ax: number, ay: number, w: number, h: number];
// (one place and one size for all of a side's walk and its standing: nothing jumps when a step is taken)
const UPRIGHT: readonly (readonly [walk: Size, coffee: Size])[] = [
  [[158, 459.3, 316, 482], [149, 458.3, 298, 471]],
  [[160.4, 459.1, 304, 481], [153.4, 458.1, 289, 473]],
  [[124.3, 460.5, 239, 474], [122.3, 458.5, 234, 472]],
  [[142.9, 460.8, 280, 478], [138.9, 458.8, 300, 470]],
  [[155.7, 460.7, 312, 474], [146.7, 459.7, 294, 468]],
  [[137.1, 460.8, 280, 478], [123.1, 458.8, 262, 470]],
  [[114.6, 460.7, 238, 473], [110.6, 457.7, 233, 470]],
  [[143.6, 459.1, 304, 481], [161.6, 458.1, 315, 473]],
];
const SEATED: readonly (readonly [sit: Size, sofa: Size])[] = [
  [[150.4, 460, 290, 461], [156.4, 419, 292, 420]],
  [[133.9, 449, 266, 450], [145.9, 413, 287, 414]],
  [[132.1, 449, 266, 450], [141.1, 413, 287, 414]],
  [[139.6, 460, 290, 461], [135.6, 419, 292, 420]],
];
const frame = (side: number, pose: string, [ax, ay, w, h]: Size): RobotFrame => ({
  name: `master3d-${ROBOT_SIDES[side]}-${pose}`,
  side,
  pose,
  w,
  h,
  ax,
  ay,
});
export const FRAMES: readonly RobotFrame[] = [
  ...UPRIGHT.flatMap(([walk, coffee], side) => [
    frame(side, "stand", walk),
    ...Array.from({ length: WALK_FRAMES }, (_, k) => frame(side, `walk${k}`, walk)),
    frame(side, "coffee", coffee),
  ]),
  ...SEATED.map(([sit], k) => frame(2 * k + 1, "sit", sit)),
  ...SEATED.map(([, sofa], k) => frame(2 * k + 1, "sofa", sofa)),
];

/** The number of a picture. Seated there are the four slanting sides only: another is taken as the next one round. */
export function frameNo(side: number, pose: RobotPose): FrameNo {
  if (pose === "sit" || pose === "sofa") return (pose === "sit" ? FIRST_SEATED : FIRST_SOFA) + (side >> 1);
  return side * 10 + (pose === "stand" ? 0 : pose === "coffee" ? 9 : 1 + (pose % WALK_FRAMES));
}
const BY_NAME: ReadonlyMap<string, FrameNo> = new Map(FRAMES.map((f, k) => [f.name, k]));
/** "master3d-front-stand" -> its number; -1: no such picture. */
export const frameNamed = (name: string): FrameNo => BY_NAME.get(name) ?? -1;
export const isSeatedFrame = (f: FrameNo): boolean => f >= FIRST_SEATED;
/** Is the robot's back to the camera: then a chain goes in under a hood (view/robots/dress.ts). */
export const isBehind = (f: FrameNo): boolean => {
  const side = FRAMES[f]!.side;
  return side >= 3 && side <= 5;
};

// ---------- the pictures' scale ----------
/** the robot itself, in its pictures' px, whatever room a picture has round it for a leg or an arm put out */
export const ROBOT_TALL = 465;
/** and on the map, camera px at zoom 1 */
export const ROBOT_PX = (86 * 30) / 32;
/** sitting: smaller, and lifted onto the seat by so many camera px (24 of them are a tile of height) */
export const SEATED_SCALE = 0.84;
export const SEATED_LIFT_PX = 9;
