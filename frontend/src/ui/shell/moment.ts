// The time box's words and sums: a day and a minute of Yerevan to a moment and back.
import { dayOf, hhmm, minutesOf, weekdayOf } from "../../config/schedule";

/** the slider's ends: 6:00 and 23:00 */
export const SLIDER = { from: 360, to: 1380, step: 5 } as const;
const DAY_RU: Readonly<Record<string, string>> = { Sun: "Вс", Mon: "Пн", Tue: "Вт", Wed: "Ср", Thu: "Чт", Fri: "Пт", Sat: "Сб" };

/** null: not a moment (the day's field half typed). Yerevan is UTC+4 all year. */
export function momentAt(day: string, minutes: number): Date | null {
  if (!day || !Number.isFinite(minutes)) return null;
  const at = new Date(`${day}T${hhmm(Math.max(0, Math.min(1439, minutes)))}:00+04:00`);
  return Number.isNaN(at.getTime()) ? null : at;
}
export const sliderAt = (at: Date): number => Math.max(SLIDER.from, Math.min(SLIDER.to, minutesOf(at)));
/** What the time box's button says: "Сб 09:46". */
export const momentLabel = (moment: Date | null): string =>
  moment ? `${DAY_RU[weekdayOf(dayOf(moment))]} ${hhmm(minutesOf(moment))}` : "Сейчас";

/** rooms: those with a lesson on the floor shown; null: no schedule yet */
export function lessonsNote(rooms: readonly string[] | null): string {
  if (!rooms) return "Расписание ещё загружается…";
  return rooms.length
    ? `В это время идут занятия в комнатах: ${rooms.join(", ")}.`
    : "В это время на этом этаже занятий нет.";
}
