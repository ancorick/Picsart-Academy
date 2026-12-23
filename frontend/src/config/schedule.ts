// The rooms' schedule as data: what is on where and when. The service's items hold UTC times; every day and minute here is
// Yerevan's. It is loaded by events/schedule.ts. Nothing here looks at the clock: the moment is always given.

/** One entry of the schedule, as the classrooms service gives it (what the pages use of it). */
export interface ScheduleItem {
  readonly _id: string;
  /** "Classroom" or "Meetingroom" */
  readonly roomType: string;
  readonly roomName: string;
  /** ISO, UTC: the first day with the hour a lesson begins, the last day with the hour it ends */
  readonly startDate: string;
  readonly endDate: string;
  /** Lesson, Practice, Lecture, Interview, Exam, Meeting, Other */
  readonly studentEmployment: string;
  /** "" when there is none; may have doubled spaces: compare by groupKey() */
  readonly group: string;
  readonly teacher: string;
  /** "Mon".. */
  readonly repeatDays?: readonly string[];
  readonly isOneTime?: boolean;
  readonly title?: string;
  readonly description?: string;
}
/** A lesson of one day; from, to: minutes of the day. */
export interface DayLesson {
  readonly room: string;
  readonly roomType: string;
  readonly kind: string;
  readonly group: string;
  readonly teacher: string;
  readonly from: number;
  readonly to: number;
  readonly once: boolean;
}
/** A room of the schedule (not of the plan: that is office/types.ts). */
export interface Room {
  readonly name: string;
  readonly type: string;
}

export const TZ = "Asia/Yerevan";
/** Yerevan is four hours ahead of UTC all the year (no summer time since 2012), so its day and minute are plain sums. */
const AHEAD_MS = 4 * 3600_000;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** The day of a moment: "2026-12-22". A wrong date throws, as Date does. */
export const dayOf = (d: Date): string => new Date(d.getTime() + AHEAD_MS).toISOString().slice(0, 10);
/** The minute of the day of a moment, 0..1439. */
export const minutesOf = (d: Date): number => {
  const there = new Date(d.getTime() + AHEAD_MS);
  return there.getUTCHours() * 60 + there.getUTCMinutes();
};
const noonOf = (key: string): Date => new Date(`${key}T12:00:00Z`);
/** "2026-12-22" -> "Tue" */
export const weekdayOf = (key: string): string => DAYS[noonOf(key).getUTCDay()];
export const addDays = (key: string, n: number): string => {
  const d = noonOf(key);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** Is it a day there is? "2026-13-45" looks like one. */
export const isDayKey = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(noonOf(s).getTime()) && addDays(s, 0) === s;
/** 545 -> "09:05" */
export const hhmm = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

type Items = readonly ScheduleItem[];
const KEPT_DAYS = 40,
  days = new WeakMap<Items, Map<string, readonly DayLesson[]>>();
/**
 * The lessons of a day, by their beginning. Asked many times a minute, so each day is worked out once per copy of the
 * schedule. The list and the lessons are shared: whoever adds something of their own (numbers, a lane) makes copies.
 */
export function onDay(items: Items, key: string): readonly DayLesson[] {
  let kept = days.get(items);
  if (!kept) days.set(items, (kept = new Map()));
  let list = kept.get(key);
  if (!list) {
    if (kept.size > KEPT_DAYS) kept.clear();
    kept.set(key, (list = dayList(items, key)));
  }
  return list;
}
function dayList(items: Items, key: string): DayLesson[] {
  const weekday = weekdayOf(key),
    out: DayLesson[] = [];
  for (const s of items) {
    const a = new Date(s.startDate),
      b = new Date(s.endDate);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) continue;
    const first = dayOf(a);
    const on = s.isOneTime ? first === key : first <= key && key <= dayOf(b) && !!s.repeatDays?.includes(weekday);
    if (!on) continue;
    const from = minutesOf(a),
      to = minutesOf(b);
    if (to <= from) continue;
    out.push({
      room: s.roomName,
      roomType: s.roomType,
      kind: s.studentEmployment,
      group: s.group,
      teacher: s.teacher,
      from,
      to,
      once: !!s.isOneTime,
    });
  }
  return out.sort((p, q) => p.from - q.from);
}

/** The rooms of the schedule: classrooms first, then the others, each by name. */
export function roomsOf(items: Items): Room[] {
  const type = new Map<string, string>();
  for (const s of items) if (s.roomName && !type.has(s.roomName)) type.set(s.roomName, s.roomType);
  return [...type]
    .map(([name, t]) => ({ name, type: t }))
    .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "Classroom" ? -1 : 1));
}

/** What is on in each room at a moment: the room's name -> its lesson (of two at once, the one begun earlier). */
export function liveLessons(items: Items, at: Date): Map<string, DayLesson> {
  const now = minutesOf(at),
    live = new Map<string, DayLesson>();
  for (const l of onDay(items, dayOf(at))) if (l.from <= now && now < l.to && !live.has(l.room)) live.set(l.room, l);
  return live;
}
