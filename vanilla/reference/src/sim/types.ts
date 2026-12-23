// The life of the building, as data: the people, the lessons, a floor with those on it.
import type { FloorModel, FloorNo, FloorPlan, Laptop, Seat, Spot, Vec2 } from "../office/types";

/** A lesson on at a moment, as the schedule and the office's numbers give it. Minutes of the day, Yerevan time. */
export interface Lesson {
  room: string;
  roomType?: string;
  kind?: string;
  group: string;
  teacher: string;
  from: number;
  to: number;
  once?: boolean;
  /** how many students the group has, how many came: the office's numbers, if it has them */
  expected?: number;
  present?: number;
}
/** A place somebody can take: a seat or a spot of the plan, a cell of a room's floor, the way out. */
export interface Place extends Omit<Spot, "kind"> {
  kind: "desk" | "stand";
  coffee?: boolean;
  /** nobody can walk there (a room shut whole) */
  shut?: boolean;
  floor?: boolean;
  /** in front of a class: its teacher's */
  front?: boolean;
  exit?: boolean;
  stairs?: boolean;
  from?: Vec2;
}
export interface StaffCard {
  id: string;
  name: string;
  role: string;
}
/**
 * A person. The scene reads them each frame and keeps a few things of its own on them (at, hit, lap, was: marked
 * below); only sim/ moves them. The names are the old site's: the tools compare the two by them.
 */
export interface Person {
  id: string;
  /** a number of their own, for the logs */
  no?: number;
  person: string;
  sprite: string;
  backSprite: string | null;
  color: string;
  tag: string;
  desk: Seat["desk"] | { id: string; role: string; state: string };
  look: string;
  /** what they have on: "thing:colour" (config/wear.ts) */
  wear?: string[];
  room: string;
  i: number;
  j: number;
  z?: number;
  flip: boolean;
  back: boolean;
  seat: Seat | null;
  place?: Place | null;
  sitAt?: Place | null;
  moving?: boolean;
  path?: Vec2[] | null;
  pathAt?: number;
  speed?: number;
  wait?: number;
  rest: number;
  cup?: boolean;
  start?: boolean;
  teacher: boolean;
  /** the teacher's name of the schedule, the floor it belongs to */
  realName?: string;
  base?: FloorNo;
  worker?: boolean;
  /** the visitor's own person */
  me?: boolean;
  staff?: StaffCard | null;
  staffWas?: string;
  post?: Place | null;
  personWas?: string;
  lesson?: string | null;
  lessonTeacher?: boolean;
  /** marked absent: walks out; gone: is out of the building; out: not to be drawn; coming: on the way back in */
  absent?: boolean;
  gone?: boolean;
  out?: boolean;
  coming?: boolean;
  leaving?: boolean;
  trip?: boolean;
  called?: boolean;
  turnBack?: boolean;
  onFlight?: boolean;
  /** a stand-in walking the stairs for somebody of the second floor */
  ghost?: boolean;
  ghostOf?: Person;
  // the scene's own
  at?: Vec2;
  hit?: { x: number; y: number; r: number } | null;
  lap?: Laptop | null;
  scoot?: unknown;
  was?: unknown;
  [more: string]: unknown;
}
/** What the people do, for the logs. */
export interface LifeEvent {
  type: "move" | "out" | "in";
  rb: Person;
  from?: string;
  to?: string;
  why?: string;
}
/** The people of a floor and what they are told (crowd.ts). */
export interface Crowd {
  step(dt: number): void;
  setLessons(live: Map<string, Lesson>, atOnce?: boolean): void;
  setTeachers(names: string[], homes: Map<string, string>): void;
  setStaff(list: { id: string; name: string; role?: string; roleLabel?: string; stay?: Partial<Place> | null }[]): void;
  lessons(): Map<string, { lesson: Lesson; students: Set<Person>; absent: Set<Person>; teacher: Person | null }>;
  take(rb: Person): void;
  give(rb: Person, i: number, j: number, hurry?: boolean): void;
  join(rb: Person, door: boolean): void;
  call(n: number): void;
  send(rb: Person): boolean;
  door(): Place | null;
  short(): number;
  spare(): number;
}
/** A floor with its life on it. */
export interface World extends FloorModel {
  L: FloorPlan;
  robots: Person[];
  crowd: Crowd;
  /** the lessons on now, by room */
  live?: Map<string, Lesson>;
  lapsAt?: number;
  [more: string]: unknown;
}
/** Somebody on the flight between the floors: s from 0, its foot, to 1, its top. */
export interface Flyer {
  rb: Person;
  s: number;
  dir: 1 | -1;
  speed: number;
  hurry: boolean;
}
