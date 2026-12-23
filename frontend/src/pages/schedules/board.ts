// The schedule page's numbers and words: where each lesson stands on the day's board and in the week. Pure: the moment
// is always given.
import { LOCALE, tr } from "../../config/lang";
import {
  addDays,
  hhmm,
  isDayKey,
  onDay,
  weekdayOf,
  type DayLesson,
  type Room,
  type ScheduleItem,
} from "../../config/schedule";
import { ru } from "../../config/words";

/** What a lesson is: its word and its colour, in the legend's order. */
export interface Kind {
  readonly label: string;
  readonly colour: string;
}
export const KINDS: Readonly<Record<string, Kind>> = {
  Lesson: { label: tr("Урок"), colour: "var(--lesson)" },
  Lecture: { label: tr("Лекция"), colour: "var(--lecture)" },
  Practice: { label: tr("Практика"), colour: "var(--practice)" },
  Exam: { label: tr("Экзамен"), colour: "var(--exam)" },
  Interview: { label: tr("Собеседование"), colour: "var(--interview)" },
  Other: { label: tr("Другое"), colour: "var(--other)" },
};
/** A kind the page does not know is shown by its own word. */
export const kindOf = (kind: string): Kind => KINDS[kind] ?? { label: kind || tr("Другое"), colour: "var(--other)" };

const ROOM_TYPES: Readonly<Record<string, string>> = { Classroom: tr("аудитория"), Meetingroom: tr("переговорная") };
export const roomTypeText = (type: string): string => ROOM_TYPES[type] ?? type;

export interface Slot extends DayLesson {
  /** lessons of one room that overlap in time lie under one another */
  readonly lane: number;
}
export interface BoardRow {
  readonly room: Room;
  readonly slots: readonly Slot[];
  /** at least one: an empty room has its row too */
  readonly lanes: number;
}
export interface Board {
  /** the hours shown, whole ones */
  readonly h0: number;
  readonly h1: number;
  readonly rows: readonly BoardRow[];
}

function rowOf(room: Room, lessons: readonly DayLesson[]): BoardRow {
  const ends: number[] = [],
    slots: Slot[] = [];
  for (const l of lessons) {
    if (l.room !== room.name) continue;
    const free = ends.findIndex(end => end <= l.from),
      lane = free < 0 ? ends.length : free;
    ends[lane] = l.to;
    slots.push({ ...l, lane }); // (a copy: onDay's lessons are shared)
  }
  return { room, slots, lanes: Math.max(1, ends.length) };
}
/** The day's board, 9:00 to 21:00 or wider where a lesson is outside; null: no lessons. */
export function boardOf(rooms: readonly Room[], lessons: readonly DayLesson[]): Board | null {
  if (!lessons.length) return null;
  return {
    h0: Math.min(9, Math.floor(Math.min(...lessons.map(l => l.from)) / 60)),
    h1: Math.max(21, Math.ceil(Math.max(...lessons.map(l => l.to)) / 60)),
    rows: rooms.map(room => rowOf(room, lessons)),
  };
}
/** A minute of the day on the board, % of its hours. */
export const place = ({ h0, h1 }: Pick<Board, "h0" | "h1">, minute: number): number =>
  ((minute - h0 * 60) / ((h1 - h0) * 60)) * 100;

const WEEK_FROM = 8 * 60,
  WEEK_SPAN = 15 * 60;
/** A minute of the day on a track of the week (8:00 to 23:00), %. */
export const weekPlace = (minute: number): number =>
  Math.max(0, Math.min(100, ((minute - WEEK_FROM) / WEEK_SPAN) * 100));

export interface WeekDay {
  readonly day: string;
  readonly lessons: readonly DayLesson[];
}
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Monday to Sunday of the week a day is in. */
export function weekOf(items: readonly ScheduleItem[], key: string): WeekDay[] {
  const monday = addDays(key, -WEEK.indexOf(weekdayOf(key)));
  return WEEK.map((_, k) => {
    const day = addDays(monday, k);
    return { day, lessons: onDay(items, day) };
  });
}

/** The day to show: a wrong ?date= is today. */
export const shownDay = (asked: string | null, today: string): string => (asked && isDayKey(asked) ? asked : today);

const dateText = (key: string, weekday: "long" | "short", month: "long" | "short"): string =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString(LOCALE, { timeZone: "UTC", weekday, day: "numeric", month });
/** "вт, 22 дек." */
export const shortDate = (key: string): string => dateText(key, "short", "short");

export const countText = (n: number): string => ru(n, "занятие", "занятия", "занятий");
export function headline(key: string, rooms: number, lessons: number): string {
  const date = dateText(key, "long", "long");
  return tr("{0}{1}. {2}, {3} за день.", date[0].toUpperCase(), date.slice(1), ru(rooms, "помещение", "помещения", "помещений"), countText(lessons));
}
/** The line by "Сегодня": what is on now, or what is next. */
export function nowText(now: number, lessons: readonly DayLesson[], rooms: number): { time: string; rest: string } {
  const live = lessons.filter(l => l.from <= now && now < l.to),
    next = lessons.find(l => l.from > now);
  let rest = tr(", на сегодня занятия закончились");
  if (live.length)
    rest = `, ${tr("{0} {1} в {2} из {3} помещений", live.length % 10 === 1 && live.length % 100 !== 11 ? tr("идёт##занятие") : tr("идут"), countText(live.length), new Set(live.map(l => l.room)).size, rooms)}`;
  else if (next) rest = `, ${tr("сейчас свободно, следующее в {0} ({1})", hhmm(next.from), next.room)}`;
  return { time: hhmm(now), rest };
}

const hours = (l: DayLesson): string => `${hhmm(l.from)}–${hhmm(l.to)}`;
export const slotText = (l: DayLesson): string => `${hours(l)}, ${l.teacher}`;
export const slotHint = (l: DayLesson): string =>
  `${l.group}\n${l.teacher}\n${kindOf(l.kind).label}, ${hours(l)}${l.once ? tr(", разово") : ""}`;
export const weekHint = (l: DayLesson): string => `${l.group}, ${hours(l)}\n${l.teacher}\n${kindOf(l.kind).label}`;
