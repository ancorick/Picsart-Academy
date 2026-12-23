// What the sim keeps while it runs, and the few words all its parts use. Only sim/ sees this: everybody else reads
// types.ts.
import type { FloorNo } from "../config/types";
import { teacherLook } from "../config/wear";
import type { FloorModel, Place } from "../office/types";
import { STEP_MS } from "./clock";
import type { PathFinder } from "./path";
import type { FloorPlaces } from "./places";
import type { Rng } from "./rng";
import type { Body, Guest, Lesson, LessonOn, LifeEvent, Own, Person, SimFloor, StaffMember } from "./types";
import { POSE } from "./types";

/** seconds in a step */
export const DT = STEP_MS / 1000;
/** tiles a second, and how many times that: hurrying, the teacher in front of the class */
export const SPEED = 1.3,
  RUSH = 2.6,
  PACE = 0.6;
/** how long one stays, seconds: long enough that only a few of the floor's people are on their way at any moment */
export const SIT = [45, 150] as const,
  STAND = [10, 30] as const,
  WORK = [4, 12] as const,
  PAUSE = [3, 8] as const,
  AT_DESK = [10, 25] as const;
/** of those standing somewhere, about so many have a cup */
export const CUP = 0.3;
/** a group nobody gave the number of */
export const STUDENTS = 10;
/** people standing at a lesson, and workers, keep this far apart (tiles) */
export const APART = 0.9;
/** ways looked for on a floor in a step: who comes after them waits a step */
export const MAX_STARTS = 8;

/** A place as the sim has it: of the plan, of a room's open floor, the main door, the stairs' end, a resident's own. */
export interface Spot extends Place {
  /** the room's name: a room of the plan may be several rectangles */
  readonly name: string;
  /** the cell one walks to it by, -1: none near */
  readonly cell: number;
  /** who sits there or walks to it, by uid; -1: nobody */
  by: number;
  /** cut off from the floor one can walk all over */
  shut: boolean;
  /** before a class; the main door and the stairs' end are never held */
  readonly front: boolean;
  readonly exit: boolean;
  readonly stairs: boolean;
  /** a resident's for good */
  readonly stay: boolean;
}
/** A person with what only the sim needs of them. */
export interface Soul extends Person {
  place: Spot | null;
  sitAt: Spot | null;
  post: Spot | null;
  /** the name they have when nobody named them: the plan's, or the trade */
  plain: string;
  /** what the visitor whose they are made of them: of a teacher or one of the staff only their clothes (visitors.ts) */
  own: Own | null;
  /** the colour they have when they are nobody's */
  hue: string;
  /** the page's address (?wear=) dressed them: they stay so */
  dressed: boolean;
  /** the lesson's teacher's name they bear while they give it */
  lead: string;
  /** a change of lists that waits, so no list changes while it is gone over: on to the flight and off it as the next step
   * begins (the way there is drawn to its end), out of the main door or in at it as this one ends */
  next: "" | "board" | "land" | "away" | "in";
  /** on the flight: up or down, how fast (of the way a second), hurrying, and whether they become the other floor's */
  dir: 1 | -1;
  rate: number;
  hurry: boolean;
  moves: boolean;
}
/** A lesson with those at it, as the sim knows them. */
export interface Taught extends LessonOn {
  students: readonly Soul[];
  absent: readonly Soul[];
  teacher: Soul | null;
}
export interface FloorState extends SimFloor {
  L: FloorModel;
  robots: Soul[];
  live: Map<string, Taught>;
  places: FloorPlaces;
  /** the lessons as given, by room name: `live` is made of them */
  wanted: Map<string, Lesson>;
  /** how many it began with: the trips keep near it */
  began: number;
  /** who is asked first: goes round, so nobody waits for good */
  turn: number;
}
export interface World {
  time: number;
  version: number;
  readonly rng: Rng;
  readonly finder: PathFinder;
  readonly floors: Readonly<Record<FloorNo, FloorState>>;
  readonly people: Soul[];
  readonly flyers: Soul[];
  /** people are visible: from now on every change of place is walked */
  seen: boolean;
  /** the lessons are to be dealt anew */
  dirty: boolean;
  /** ways that may still be looked for on this floor in this step */
  starts: number;
  /** the office's own list, as given */
  staff: readonly StaffMember[];
  /** not all the staff found a free person */
  staffShort: boolean;
  /** the other visitors' people yet to come in at the door, and from when the next may */
  coming: Guest[];
  doorAt: number;
  /** said after the step, when everybody is where they are */
  readonly said: { floor: FloorNo; e: LifeEvent }[];
}

export const newBody = (): Body => ({ floor: 1, i: 0, j: 0, z: 0, s: 0, way: 0, gone: 0, pose: POSE.stand });
export function copyBody(from: Body, to: Body): void {
  to.floor = from.floor;
  to.i = from.i;
  to.j = from.j;
  to.z = from.z;
  to.s = from.s;
  to.way = from.way;
  to.gone = from.gone;
  to.pose = from.pose;
}
/** Put there, not walked: nothing is drawn between. */
export const snap = (p: Person): void => copyBody(p.now, p.was);

/** the same angle, -PI..PI */
export const near = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** the way one looks at a place */
export const facing = (p: { readonly flip: boolean; readonly back: boolean }): number =>
  p.flip ? (p.back ? Math.PI : 0) : p.back ? -Math.PI / 2 : Math.PI / 2;

export const between = (rng: Rng, [a, b]: readonly [number, number]): number => a + rng() * (b - a);
export const apart = (a: { i: number; j: number }, b: { i: number; j: number }): number => {
  const i = a.i - b.i,
    j = a.j - b.j;
  return Math.sqrt(i * i + j * j);
};
export const otherFloor = (n: FloorNo): FloorNo => (n === 1 ? 2 : 1);
export const roomName = (L: FloorModel, id: string): string => L.byId.get(id)?.name ?? "";

/** made by a visitor of the site: nobody of the office's own takes them for a lesson or a post. (A teacher or one of the
 * staff who dressed themselves is the office's all the same.) */
export const isVisitors = (p: Pick<Person, "me" | "guest" | "teacher" | "staff">): boolean => (p.me || !!p.guest) && !p.teacher && !p.staff;
/** free to go to the other floor */
export const mayTravel = (p: Person): boolean =>
  !p.staff && !p.worker && !p.absent && !p.gone && p.lesson === null && p.now.floor === p.of;

const NOTHING: readonly string[] = [];
/**
 * The name they are shown by now, and what goes by it: clothes are the teachers' only, whoever gives a lesson among them,
 * and fit the name. Those the visitors made keep theirs.
 */
export function rename(p: Soul): void {
  if (isVisitors(p)) return;
  p.person = (p.lessonTeacher && p.lead) || p.staff?.name || p.realName || p.plain;
  if (p.own) p.wear = p.own.wear;
  else if (!p.dressed) p.wear = p.teacher || p.lessonTeacher ? teacherLook(p.born, p.id, p.person) : NOTHING;
}

/** Nothing of what they were at holds any more (the place is let go apart, places.ts). */
export function stop(p: Soul): void {
  p.moving = false;
  p.pathN = p.pathAt = 0;
  p.sitAt = null;
  p.bench = -1;
  p.cup = false;
  p.trip = p.called = p.turnBack = p.leaving = false;
}

/** From one floor's people to another's, or to and from the flight (0). Never while a floor's people are gone over. */
export function shift(w: World, p: Soul, from: FloorNo | 0, to: FloorNo | 0): void {
  const a = from ? w.floors[from].robots : w.flyers,
    k = a.indexOf(p);
  if (k >= 0) a.splice(k, 1);
  const b = to ? w.floors[to].robots : w.flyers;
  if (!b.includes(p)) b.push(p);
  w.version++;
}
export function say(w: World, floor: FloorNo, type: LifeEvent["type"], who: Soul, from: string, to: string, why: string): void {
  w.said.push({ floor, e: { type, who, from, to, why } });
}
