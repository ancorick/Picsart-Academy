// The words of the logs, and the order of their rooms.
import { LOCALE, tr } from "../../config/lang";
import { hhmm, type DayLesson } from "../../config/schedule";
import type { FloorNo } from "../../config/types";
import { ru } from "../../config/words";
import type { Count, MapLesson } from "../../sim/lessonsNow";
import type { RoomStat } from "../../sim/roomStats";
import type { LogEntry } from "../../view/lifeLog";

export const people = (n: number): string => ru(n, "человек", "человека", "человек");
export const span = (l: Pick<DayLesson, "from" | "to">): string => `${hhmm(l.from)}–${hhmm(l.to)}`;
/** Who is in a room; "": nobody. */
export function whoText(r: Pick<RoomStat, "teacher" | "student" | "staff">): string {
  const parts: string[] = [];
  if (r.teacher) parts.push(ru(r.teacher, "учитель", "учителя", "учителей"));
  if (r.student) parts.push(ru(r.student, "студент", "студента", "студентов"));
  if (r.staff) parts.push(ru(r.staff, "сотрудник", "сотрудника", "сотрудников"));
  return parts.join(" · ");
}
/** Those with a lesson first, then the fuller, then by name. */
export const byLife = (a: RoomStat, b: RoomStat): number =>
  +!!b.lesson - +!!a.lesson || b.n - a.n || a.name.localeCompare(b.name);

export type LessonState = "past" | "now" | "next";
export const stateOf = (l: Pick<DayLesson, "from" | "to">, minutes: number): LessonState =>
  l.to <= minutes ? "past" : l.from <= minutes ? "now" : "next";
/** How many of the group; how many came: only while the lesson is on. */
export function countText(count: Count | null, state: LessonState): string {
  if (count === null || count.expected === null) return "";
  return ` · ${tr("{0}{1} студ.", state === "now" && count.present !== null ? `${count.present}/` : "", count.expected)}`;
}
export interface RoomDay {
  readonly room: string;
  readonly floor: FloorNo;
  readonly busy: boolean;
  readonly lessons: readonly MapLesson[];
}
/** The day's lessons room by room: by the floor, then by name. */
export function byRoom(list: readonly MapLesson[], minutes: number): RoomDay[] {
  const by = new Map<string, MapLesson[]>();
  for (const l of list) {
    const those = by.get(l.room);
    if (those) those.push(l);
    else by.set(l.room, [l]);
  }
  return [...by]
    .map(([room, lessons]) => ({
      room,
      floor: lessons[0]!.floor,
      busy: lessons.some((l) => stateOf(l, minutes) === "now"),
      lessons,
    }))
    .sort((a, b) => a.floor - b.floor || a.room.localeCompare(b.room));
}

const WHY: Readonly<Record<string, string>> = {
  lesson: tr("на урок"),
  "lesson-end": tr("урок кончился"),
  clear: tr("в комнате начался урок"),
  absent: tr("отсутствует на уроке"),
};
export const whyText = (why: string): string => (WHY[why] ? ` · ${WHY[why]}` : "");
/** The way out of the building from a floor. */
export const EXITS: Readonly<Record<FloorNo, string>> = { 1: tr("главный вход"), 2: tr("лестницу") };
/** The visitor's own time: when they saw it (all else is Yerevan's). */
export const clockText = (at: LogEntry["at"]): string =>
  new Date(at).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
