// The lessons of the day shown in the map's rooms: which are on at the moment shown, which come next. For the lessons'
// panel, the logs and a room's card. The moment and the clock are given: nothing here looks at them.
import { dayOf, minutesOf, onDay, type DayLesson, type ScheduleItem } from "../config/schedule";
import { FLOORS, type FloorNo } from "../config/types";
import { groupKey } from "../config/words";
import type { FloorModel } from "../office/types";

/** How many a group has, how many came: null: not known. */
export interface Count {
  readonly expected: number | null;
  readonly present: number | null;
}
/** The office's numbers of one day. */
export interface DayNumbers {
  readonly day: string;
  readonly groups: Readonly<Record<string, Count>>;
}
/** A group's count that day; numbers of another day are no answer. */
export const countOf = (numbers: DayNumbers | null, day: string, group: string): Count | null =>
  (numbers?.day === day && numbers.groups[groupKey(group)]) || null;

/** The floor each room name is on; a name on both (Work Space): the first floor's, or `first`'s if asked so. */
export function floorOfRooms(
  floors: Readonly<Record<FloorNo, Pick<FloorModel, "rooms">>>,
  first: FloorNo = 1,
): Map<string, FloorNo> {
  const floorOf = new Map<string, FloorNo>();
  for (const n of first === 1 ? FLOORS : [...FLOORS].reverse()) for (const { name } of floors[n].rooms) if (name && !floorOf.has(name)) floorOf.set(name, n);
  return floorOf;
}

/** A lesson of the day with its place on the map. The schedule's own lessons are shared and stay as they are. */
export interface MapLesson extends DayLesson {
  readonly floor: FloorNo;
  readonly numbers: Count | null;
}
export interface LessonsNow {
  readonly day: string;
  readonly minutes: number;
  /** the moment was picked in the time box: it is not now */
  readonly picked: boolean;
  /** the whole day, by the beginning */
  readonly list: readonly MapLesson[];
}
/** null: the schedule has not come yet. */
export function lessonsNow(
  items: readonly ScheduleItem[] | null,
  moment: Date | null,
  now: Date,
  floorOf: ReadonlyMap<string, FloorNo>,
  numbers: DayNumbers | null,
): LessonsNow | null {
  if (!items) return null;
  const at = moment ?? now,
    day = dayOf(at),
    list: MapLesson[] = [];
  for (const l of onDay(items, day)) {
    const floor = floorOf.get(l.room);
    if (floor) list.push({ ...l, floor, numbers: countOf(numbers, day, l.group) });
  }
  return { day, minutes: minutesOf(at), picked: moment !== null, list };
}

/** minutes ahead the panel looks for the next lessons, and how many of them it shows */
export const SOON = 120;
const SOON_MOST = 5;
/** On now, the one that ends first first; then the first to come in each room that is free now. */
export function onAndSoon({ list, minutes }: Pick<LessonsNow, "list" | "minutes">): { now: MapLesson[]; next: MapLesson[] } {
  const now = list
    .filter((l) => l.from <= minutes && minutes < l.to)
    .sort((a, b) => a.to - b.to || a.room.localeCompare(b.room));
  const taken = new Set(now.map((l) => l.room)),
    next: MapLesson[] = [];
  for (const l of list) {
    if (next.length === SOON_MOST) break;
    if (l.from <= minutes || l.from - minutes > SOON || taken.has(l.room)) continue;
    taken.add(l.room);
    next.push(l);
  }
  return { now, next };
}

/** The room's next lesson of that day. */
export function nextLessonOf(items: readonly ScheduleItem[] | null, room: string, at: Date): DayLesson | null {
  if (!items) return null;
  const minutes = minutesOf(at);
  return onDay(items, dayOf(at)).find((l) => l.room === room && l.from > minutes) ?? null;
}
