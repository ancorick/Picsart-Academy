// Where the camera is taken: a room by its name, somebody to go with. Only sums and searches; the commands
// (view/commands.ts) change the floor, end "both floors", open the card and send the camera (CameraModel.flyTo).
import type { FloorNo, Vec2 } from "../../config/types";
import { nameKey } from "../../config/words";
import { FLOOR2_AT, WALL_H } from "../../office/storeys";
import type { FloorModel, Room } from "../../office/types";
import { POSE, type Body, type Person } from "../../sim/types";
import { floorHeight, placeOf, type BuildingPoint } from "../storeys";
import type { CameraModel } from "./model";
import { project, ROBOT_H, ZPX, type Turn } from "./projection";
import { HUD } from "./rules";

/** Come to at least this near: somebody tapped; somebody found by the search, a link, "my person". */
export const CLOSE_TAPPED = 1.8;
export const CLOSE_FOUND = 2.2;
/** a room is not looked at closer than this */
const ROOM_Z = 2.4;
/** On a screen this wide the card stands beside the room: so many px are kept free for it. */
const WIDE = 900;
const SIDE = 330;
export const cardSide = (W: number): number => (W >= WIDE ? SIDE : 0);
/** past the half of the flight somebody is on the second floor */
const FLIGHT_UPPER = 0.5;

// ---------------------------------------------------------------- any point
const at: BuildingPoint = [0, 0, 0];
/**
 * A point of floor n (0: the flight, given in floor 1's plan) as it is seen now, in the shown floor's camera space.
 * t: the turn round the shown floor's centre; fit: how much floor 1 is stretched under floor 2, 0 .. 1;
 * gap: tiles between the floors over a storey's height, 0 but in "both".
 */
export function pointOn(
  t: Turn,
  shown: FloorNo,
  n: 0 | FloorNo,
  i: number,
  j: number,
  h: number,
  fit: number,
  gap: number,
  out: Vec2,
): Vec2 {
  // (a point of the shown floor needs no way through the building: nothing is lost on it)
  if (n === shown) return project(t, i, j, h, out);
  placeOf(n, i, j, h, fit, gap, at);
  const k = shown === 2 ? 1 : 0;
  return project(t, at[0] - k * FLOOR2_AT[0], at[2] - k * FLOOR2_AT[1], at[1] - floorHeight(shown, gap), out);
}

// ---------------------------------------------------------------- a room
export interface RoomFound {
  floor: FloorNo;
  /** as the plan writes it */
  name: string;
}
/** The room of that name however it is typed: on the floor `first`, then on the other. null: none such. */
export function findRoom(
  floors: Readonly<Record<FloorNo, Pick<FloorModel, "rooms">>>,
  first: FloorNo,
  name: string,
): RoomFound | null {
  const key = nameKey(name);
  for (const floor of [first, first === 1 ? 2 : 1] as const)
    for (const r of floors[floor].rooms) if (r.name && nameKey(r.name) === key) return { floor, name: r.name };
  return null;
}

/** Where to fly: for CameraModel.flyTo. */
export interface Goal {
  x: number;
  y: number;
  z: number;
}
const p: Vec2 = [0, 0];
/**
 * The room (all its parts: every one of `rooms` with that name) in the screen's middle, or left of it where its card
 * stands beside. Its floor is the shown one already. false: no such room.
 */
export function roomGoal(
  model: Pick<CameraModel, "cam" | "env" | "covered" | "homeZ">,
  rooms: readonly Pick<Room, "name" | "i0" | "j0" | "w" | "d">[],
  name: string,
  out: Goal,
): boolean {
  const { cam, env } = model,
    key = nameKey(name),
    home = model.homeZ(); // (and env.turn is on the turn now)
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const r of rooms) {
    if (!r.name || nameKey(r.name) !== key) continue;
    for (let k = 0; k < 4; k++) {
      project(env.turn, k & 1 ? r.i0 + r.w : r.i0, k & 2 ? r.j0 + r.d : r.j0, 0, p);
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1] - WALL_H * ZPX);
      y1 = Math.max(y1, p[1]);
    }
  }
  if (x0 > x1) return false;
  const side = cardSide(env.W),
    foot = Math.max(HUD, model.covered),
    fit = Math.min(ROOM_Z, (env.W - 120 - side) / (x1 - x0), (env.H - foot - 170) / (y1 - y0));
  // (on a narrow screen a wide room fitted whole is very small: no further out than the camera stands, or than home)
  const z = Math.max(fit, Math.min(cam.z, home));
  out.x = (x0 + x1) / 2 + side / 2 / z;
  out.y = (y0 + y1) / 2;
  out.z = z;
  return true;
}

// ---------------------------------------------------------------- somebody
/** The floor to show for somebody: on the flight the nearer one; 0: not in the building. body: of view/sampled.ts. */
export function floorOfPerson(who: Pick<Person, "gone">, body: Pick<Body, "floor" | "s" | "pose">): 0 | FloorNo {
  if (who.gone || body.pose === POSE.out) return 0;
  return body.floor || (body.s > FLIGHT_UPPER ? 2 : 1);
}
/** The point the camera keeps in the middle: a little under the middle of their height. One floor is shown (never both). */
export function personPoint(t: Turn, shown: FloorNo, body: Pick<Body, "floor" | "i" | "j" | "z">, out: Vec2): Vec2 {
  pointOn(t, shown, body.floor, body.i, body.j, body.z, shown === 2 ? 1 : 0, 0, out);
  out[1] -= ROBOT_H * 0.45;
  return out;
}
/** The zoom to come to somebody at: no further out than the camera stands. */
export const personZoom = (z: number, close: number = CLOSE_FOUND): number => Math.max(z, close);
