// People as the site's checks see them: plain copies with the old site's field names, and the way back, a list of such
// copies put onto the map (tools/parity.mjs: the old page's people stand on the new map). Loaded with app/testHook.ts only.
import type { FloorNo, Vec2 } from "../config/types";
import type { FloorModel, Place } from "../office/types";
import { POSE, type OfficeSim, type Person, type Pose } from "../sim/types";

/** A plain copy made when read. */
export interface PersonView {
  /** "1/student-12": the floor they began on and the plan's id. Unique; stays when they change floors. "me": the visitor's */
  key: string;
  id: string;
  /** 0: on the stairs, whose points are floor 1's */
  floor: 0 | FloorNo;
  i: number;
  j: number;
  z: number;
  moving: boolean;
  /** gone from the building, not drawn */
  out: boolean;
  /** sits, or slides along a bench: which way */
  seat: { flip: boolean; back: boolean; sofa: boolean } | null;
  cup: boolean;
  /** the way they look on the plan, radians; null (the old page's sitters): by the seat */
  way: number | null;
  /** tiles walked since they set off */
  gone: number;
  teacher: boolean;
  worker: boolean;
  staff: boolean;
  me: boolean;
  /** the name as shown */
  name: string;
  /** what they are to wear */
  wear: string[];
}
type Seat = NonNullable<PersonView["seat"]>;

export const keyOf = (p: Pick<Person, "born" | "id" | "me">): string => (p.me ? "me" : `${p.born}/${p.id}`);

function seatOf(p: Person, L: FloorModel | null): Seat | null {
  const pose = p.now.pose;
  if (pose === POSE.slide) {
    const b = L?.benches[p.bench];
    return b ? { flip: b.flip, back: b.back, sofa: false } : null;
  }
  if (pose !== POSE.sit && pose !== POSE.sofa) return null;
  const s = p.sitAt;
  return { flip: !!s?.flip, back: !!s?.back, sofa: pose === POSE.sofa };
}
/** L: the floor they are on; null: on the stairs. */
export function viewOf(p: Person, L: FloorModel | null): PersonView {
  const { floor, i, j, z, way, gone, pose } = p.now;
  return {
    key: keyOf(p),
    id: p.id,
    floor,
    i,
    j,
    z,
    moving: p.moving,
    out: p.gone || pose === POSE.out,
    seat: seatOf(p, L),
    cup: pose === POSE.cup,
    way,
    gone,
    teacher: p.teacher,
    worker: p.worker,
    staff: p.staff !== null,
    me: p.me,
    name: p.realName ?? p.person,
    wear: [...p.wear],
  };
}

/** The way a sitter looks, as the sim gives it: along +i or +j, or to the minus side. */
export const wayOfSeat = (s: Pick<Seat, "flip" | "back">): number => (s.flip ? (s.back ? Math.PI : 0) : s.back ? -Math.PI / 2 : Math.PI / 2);

function poseOf(v: PersonView): Pose {
  if (v.out) return POSE.out;
  if (v.seat) return v.moving ? POSE.slide : v.seat.sofa ? POSE.sofa : POSE.sit;
  return v.moving ? POSE.walk : v.cup ? POSE.cup : POSE.stand;
}
/** The place of the plan somebody sits at: the nearest one looking the same way, not over a tile off. */
function placeAt(L: FloorModel, v: PersonView, s: Seat): Place | null {
  let best: Place | null = null,
    far = 1;
  for (const p of L.places) {
    if (p.flip !== s.flip || p.back !== s.back) continue;
    const d = (p.i - v.i) ** 2 + (p.j - v.j) ** 2;
    if (d < far) [best, far] = [p, d];
  }
  return best;
}
function benchAt(L: FloorModel, v: PersonView): number {
  const dist = (r: readonly number[]): number =>
    Math.max(r[0]! - v.i, 0, v.i - r[2]!) + Math.max(r[1]! - v.j, 0, v.j - r[3]!);
  let best = -1,
    far = 1;
  L.benches.forEach((b, k) => {
    const d = dist(b.rect);
    if (d < far) [best, far] = [k, d];
  });
  return best;
}

/** What is drawn stands at the last step: the one before it is made the same, so nothing is between them. */
export function atLastStep(people: readonly Person[]): void {
  for (const p of people) Object.assign(p.was, p.now);
}
/**
 * These people, there and so; the others are hidden. Life has to stand (the hook's still()); it is not undone. Gives back
 * the keys nobody here answers to.
 */
export function give(sim: OfficeSim, list: readonly PersonView[]): string[] {
  const by = new Map(sim.people.map((p) => [keyOf(p), p])),
    given = new Map<Person, PersonView>(),
    unknown: string[] = [];
  for (const v of list) {
    const p = by.get(v.key);
    if (p) given.set(p, v);
    else unknown.push(v.key);
  }
  for (const p of sim.people) {
    const v = given.get(p);
    if (!v) {
      p.now.pose = POSE.out;
      continue;
    }
    const L = v.floor ? sim.floors[v.floor].L : null,
      pose = poseOf(v),
      sits = pose === POSE.sit || pose === POSE.sofa;
    Object.assign(p.now, { floor: v.floor, i: v.i, j: v.j, z: v.z, gone: v.gone, pose, way: v.way ?? (v.seat ? wayOfSeat(v.seat) : p.now.way) });
    p.gone = v.out;
    p.sitAt = p.place = L && v.seat && sits ? placeAt(L, v, v.seat) : null;
    p.bench = L && pose === POSE.slide ? benchAt(L, v) : -1;
    p.moving = v.moving;
    p.cup = v.cup;
    p.pathN = p.pathAt = 0;
    p.pathRev++;
    p.wait = Infinity;
    if (v.floor) p.room = sim.floors[v.floor].roomAt(v.i, v.j)?.id ?? "";
    if (v.wear.join() !== p.wear.join()) p.wear = [...v.wear];
  }
  atLastStep(sim.people);
  putOnFloors(sim);
  return unknown;
}
/** The lists of the floors after who is where was written by hand. (The sim's own lists, read-only to all but here.) */
function putOnFloors(sim: OfficeSim): void {
  const lists = { 1: sim.floors[1].robots as Person[], 2: sim.floors[2].robots as Person[] },
    flyers = sim.flyers as Person[];
  lists[1].length = lists[2].length = flyers.length = 0;
  for (const p of sim.people) {
    if (p.now.floor === 0) flyers.push(p);
    else lists[p.now.floor].push(p);
  }
}

/** The main door, tiles of floor 1. */
export const doorOf = (exits: Readonly<Record<number, readonly [number, number]>>, m: number): Vec2 | null => {
  const at = exits[1];
  return at ? [at[0] * m, at[1] * m] : null;
};
