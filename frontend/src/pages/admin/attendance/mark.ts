import { tr } from "../../../config/lang";
import type { DayLesson } from "../../../config/schedule";
import { groupKey } from "../../../config/words";
import type { Count, Course, Mark } from "../../../events/api/types";

/** One's groups with a lesson that day, each with its first one, in the day's order. */
export function groupsOfDay(mine: readonly Course[], lessons: readonly DayLesson[]): Map<string, DayLesson> {
  const own = new Set(mine.map(c => c.key)),
    found = new Map<string, DayLesson>();
  for (const l of lessons) {
    const key = groupKey(l.group);
    if (own.has(key) && !found.has(key)) found.set(key, l);
  }
  return found;
}

export const countText = (m: Count): string =>
  m.expected === null
    ? tr("Число студентов группы не задано (вкладка «Курсы»)")
    : tr("Присутствуют {0} из {1}{2}", m.present ?? 0, m.expected, m.marked ? "" : ` ${tr("(не отмечено: считаются все)")}`);

/** The number typed instead of the ticks, "" when it says only what the list does: put in the field it would be sent
 *  back with the next save and win over the ticks changed since. */
export function presentField(m: Mark): string {
  if (!m.marked || m.present === null) return "";
  const byList = m.expected === null ? null : Math.max(0, m.expected - m.absent.length);
  return m.roster.length && m.present === byList ? "" : String(m.present);
}
