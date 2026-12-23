// What a lesson's row in the panel says.
import { tr } from "../../config/lang";
import { hhmm } from "../../config/schedule";
import { groupKey } from "../../config/words";
import type { MapLesson } from "../../sim/lessonsNow";

type Times = Pick<MapLesson, "from" | "to">;

/**
 * Each row's own key. The schedule may have the same lesson twice (put in once more, or two bookings of a room with no
 * group): of rows with one key React leaves some behind, and they stay in the list after their lesson is over.
 */
export function rowKeys(list: readonly Pick<MapLesson, "room" | "from" | "group">[]): string[] {
  const seen = new Map<string, number>();
  return list.map(({ room, from, group }) => {
    const key = `${room}|${from}|${group}`,
      n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    return `${key}|${n}`;
  });
}

/** live: on now, else to come (then `from` is ahead) */
export function whenText({ from, to }: Times, live: boolean, minutes: number): string {
  if (live) return tr("до {0}", hhmm(to));
  const left = from - minutes;
  return left < 60 ? tr("через {0} мин", left) : tr("в {0}", hhmm(from));
}
/** The teacher to be looked for; "" for none, and for the schedule's own word for "no teacher". */
export function teacherOf(l: Pick<MapLesson, "teacher">): string {
  const name = groupKey(l.teacher);
  return name === "Students" ? "" : name;
}
/** The group, and of a lesson on now how many came. */
export function groupText(l: Pick<MapLesson, "group" | "numbers" | "teacher">, live: boolean): string {
  const group = groupKey(l.group),
    expected = l.numbers?.expected ?? null,
    came = live && expected !== null ? ` · ${l.numbers?.present ?? "?"}/${expected}` : "";
  return `${teacherOf(l) && group ? " · " : ""}${group}${came}`;
}
/** How much of it has passed, whole %. */
export const passed = ({ from, to }: Times, minutes: number): number =>
  Math.round(100 * Math.min(1, Math.max(0, (minutes - from) / Math.max(1, to - from))));
