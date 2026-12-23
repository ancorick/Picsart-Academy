// The life of the building, as data. sim/ alone writes it (sim/office.ts); everybody else reads.
import type { FloorNo } from "../config/types";
import type { FloorModel, Place, Room } from "../office/types";

/** A lesson on at a moment, as the schedule and the office's numbers give it. Minutes of the day, Yerevan time. */
export interface Lesson {
  room: string;
  roomType: string;
  kind: string;
  group: string;
  teacher: string;
  from: number;
  to: number;
  once: boolean;
  /** how many students the group has, how many came: the office's numbers of that day; undefined: not known */
  expected?: number;
  present?: number;
}
/** A lesson with those at it. */
export interface LessonOn {
  lesson: Lesson;
  students: readonly Person[];
  absent: readonly Person[];
  teacher: Person | null;
}
export interface StaffMember {
  id: string;
  name: string;
  role: string;
  /** where they work; not said: dealt by the id */
  floor?: FloorNo | null;
}
export const POSE = { out: 0, stand: 1, cup: 2, walk: 3, sit: 4, sofa: 5, slide: 6 } as const;
export type Pose = (typeof POSE)[keyof typeof POSE];
/** Where somebody is and how: one is written in place at every step, the picture goes between the last two. */
export interface Body {
  /** 0: on the flight between the floors (i, j, z in floor 1's plan, s its height 0..1) */
  floor: 0 | FloorNo;
  i: number;
  j: number;
  z: number;
  s: number;
  /** the way they look, radians on the plan */
  way: number;
  /** tiles walked since they set off: the step's phase; never wrapped */
  gone: number;
  pose: Pose;
}
export type Why = "" | "lesson" | "coffee" | "walk" | "home" | "stairs" | "exit" | "work" | (string & {});
export interface Person {
  /** unique in the building, 0..: the instance's number, React's key */
  readonly uid: number;
  /** the plan's id: only for the look and the dice; not unique */
  readonly id: string;
  /** the floor they began on: with id the key outside the sim: `${born}/${id}`, "me" for the visitor's own */
  readonly born: FloorNo;
  /** a number of their own, for the logs */
  no: number;
  person: string;
  color: string;
  /** "thing:colour"; a new array when it changes */
  wear: readonly string[];
  teacher: boolean;
  worker: boolean;
  /** the visitor's own */
  me: boolean;
  /** made by a visitor, this one or another: the office's service's id of them; "" for all else, and one's own not sent */
  guest: string;
  /** whose people they are now (lessons, trips) */
  of: FloorNo;
  /** a named teacher's own floor, 0: none */
  base: FloorNo | 0;
  realName: string | null;
  staff: StaffMember | null;
  post: Place | null;
  readonly was: Body;
  readonly now: Body;
  /** the room's id they are in now, "" on the flight and outside */
  room: string;
  place: Place | null;
  /** sits here now */
  sitAt: Place | null;
  /** index in FloorModel.benches while they slide along one, else -1 */
  bench: number;
  moving: boolean;
  /** pairs i, j; pathN points; pathAt the next one. pathRev: +1 with every new way */
  path: Float64Array;
  pathN: number;
  pathAt: number;
  pathRev: number;
  speed: number;
  why: Why;
  wait: number;
  cup: boolean;
  lesson: string | null;
  lessonId: string;
  lessonTeacher: boolean;
  /** marked absent: walks out; gone: out of the building (now.pose is out) */
  absent: boolean;
  gone: boolean;
  /** one of the nameless who left their place to a real one: absent for good, sim/giveWay.ts */
  yields: boolean;
  leaving: boolean;
  trip: boolean;
  called: boolean;
  turnBack: boolean;
  fresh: boolean;
}
/** What the people do, for the logs. */
export interface LifeEvent {
  type: "move" | "out" | "in";
  who: Person;
  from: string;
  to: string;
  why: string;
}
export interface SimFloor {
  readonly n: FloorNo;
  /** the plan people live by */
  readonly L: FloorModel;
  /** who is on it now; somebody gone: on the floor they belong to */
  readonly robots: readonly Person[];
  readonly live: ReadonlyMap<string, LessonOn>;
  roomAt(i: number, j: number): Room | null;
}
/** Somebody made by a visitor. id: the office's service's; none: not sent to it. */
export interface Own {
  readonly id?: string;
  readonly person: string;
  readonly wear: readonly string[];
}
export type Guest = Own & { readonly id: string };
export interface OfficeSim {
  /** ms lived, a multiple of STEP_MS */
  readonly time: number;
  /** all; the visitors' own are the last */
  readonly people: readonly Person[];
  readonly floors: Readonly<Record<FloorNo, SimFloor>>;
  /** on the flight now */
  readonly flyers: readonly Person[];
  /** +1 when lessons, names, staff or who is where by floor change */
  readonly version: number;
  /** 100 ms of life */
  step(): void;
  /** people are visible from now on: nobody is put anywhere any more */
  seen(): void;
  setFloor(model: FloorModel): void;
  /** by room name, of both floors, at the moment shown */
  setLessons(live: ReadonlyMap<string, Lesson>): void;
  setTeachers(t: Readonly<Record<FloorNo, { names: readonly string[]; homes: readonly string[] }>>): void;
  /** the office's own list; the residents are added inside */
  setStaff(list: readonly StaffMember[]): void;
  me(): Person | null;
  /** there already, they are dressed; with an id one of the guests may be the visitor's own from now on */
  putMe(own: Own, atDoor: boolean): Person;
  removeMe(): void;
  /** the visitor's own is a guest as the others from now on */
  freeMe(): void;
  /** all the others' own: the new come in at the door one by one, those not among them any more are gone */
  setGuests(list: readonly Guest[]): void;
  onEvent(fn: (floor: FloorNo, e: LifeEvent) => void): () => void;
}
export interface SimOptions {
  floors: Readonly<Record<FloorNo, FloorModel>>;
  seed: number;
  /** everybody dressed so (?wear=): null: the teachers in their own looks, the others in nothing; []: all in nothing */
  wearAll?: readonly string[] | null;
  /** the crowd this many times over (?stress=N), 1 */
  times?: number;
}
