// What is at a point of the screen: a plate or an open card, a person, one of both floors, an item of the editor. By
// rectangles, circles and a ray against boxes, no Raycaster: so somebody behind a desk is still found, as on the old map.
// Points: CSS px.
import { M, type FloorNo, type Vec2 } from "../../config/types";
import { pickItem, type FlatRay } from "../../office/items";
import { HEIGHT_SCALE } from "../../office/storeys";
import { POSE, type Person } from "../../sim/types";
import { both, floorUnder, gapPx } from "../../view/both";
import { groundAt, nearness, project, ROBOT_H, setTurn, type Turn } from "../../view/camera/projection";
import { cardSlots } from "../../view/cards";
import type { EditorPoint } from "../../view/editor";
import { bodies } from "../../view/sampled";
import { sessionNow } from "../../view/session";
import { office } from "../../view/store";
import { cam, camera, floorsBoxes } from "../camera/mapCamera";
import { plateHitAt } from "../labels/hits";

/** a sitting one's height, of a standing one's */
const SEATED = 0.84;
/** tiles over the floor the editor's ray begins at: over everything that stands */
const OVER = 8;

/** The turn as it is now: an event may come after the camera has been turned and before the frame. */
function turnNow(): Turn {
  const { env } = camera;
  setTurn(env.turn, cam.a, env.centre);
  return env.turn;
}

export interface PlatePicked {
  /** the room's name */
  key: string;
  /** its open card, not the plate */
  card: boolean;
}
const picked: PlatePicked = { key: "", card: false };
/** open: the room whose card was drawn as the open one. The answer is good till the next call. */
export function plateAt(sx: number, sy: number, open: string | null = office().openRoom): PlatePicked | null {
  for (const c of cardSlots)
    if (c.on && c.room === open && c.w > 0 && sx >= c.x && sx <= c.x + c.w && sy >= c.y && sy <= c.y + c.h) {
      picked.key = c.room;
      picked.card = true;
      return picked;
    }
  const plate = plateHitAt(sx, sy);
  if (!plate) return null;
  picked.key = plate.key;
  picked.card = false;
  return picked;
}

const at: Vec2 = [0, 0],
  p: Vec2 = [0, 0];
/** Of those of the shown floor at that point the one nearest to the eye; nobody on the flight. */
export function personAt(sx: number, sy: number): Person | null {
  const session = sessionNow();
  if (!session) return null;
  const shown = office().floor,
    t = turnNow();
  camera.toCamera(sx, sy, at);
  let found: Person | null = null,
    near = -Infinity;
  for (const who of session.sim.people) {
    const b = bodies[who.uid];
    if (!b || who.gone || b.pose === POSE.out || b.floor !== shown) continue;
    project(t, b.i, b.j, b.z, p);
    const r = (ROBOT_H * (b.pose >= POSE.sit ? SEATED : 1)) / 2,
      dx = p[0] - at[0],
      dy = p[1] - r - at[1];
    if (dx * dx + dy * dy >= r * r) continue;
    const d = nearness(t, b.i, b.j);
    if (d > near) {
      near = d;
      found = who;
    }
  }
  return found;
}

/** Both floors at once: the one at that point; 0: none, or one floor is asked for. */
export function floorAt(sx: number, sy: number): 0 | FloorNo {
  if (!both.on) return 0;
  turnNow();
  const full = floorsBoxes(null)?.full;
  if (full === undefined) return 0;
  const boxes = floorsBoxes(gapPx(both, full));
  if (!boxes) return 0;
  camera.toCamera(sx, sy, at);
  return floorUnder(at[0], at[1], boxes.b1, boxes.b2);
}

const ray: FlatRay = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0 };
/** The editor's item at that point, its id. */
export function itemAt(sx: number, sy: number): string | null {
  const session = sessionNow();
  if (!session) return null;
  const t = turnNow();
  camera.toCamera(sx, sy, at);
  const [X, Y] = at;
  groundAt(t, X, Y, OVER, p);
  ray.ox = p[0];
  ray.oy = OVER * HEIGHT_SCALE;
  ray.oz = p[1];
  groundAt(t, X, Y, 0, p);
  ray.dx = p[0] - ray.ox;
  ray.dy = -ray.oy;
  ray.dz = p[1] - ray.oz;
  return pickItem(ray, session.floors[office().floor].objects);
}
const point: EditorPoint = { x: 0, y: 0, hit: null };
/** The point of the plan under the pointer, for the editor: metres. hit: is the item there asked for. */
export function planPoint(sx: number, sy: number, hit: boolean): EditorPoint {
  camera.toCamera(sx, sy, at);
  groundAt(turnNow(), at[0], at[1], 0, p);
  point.x = p[0] / M;
  point.y = p[1] / M;
  point.hit = hit ? itemAt(sx, sy) : null;
  return point;
}
