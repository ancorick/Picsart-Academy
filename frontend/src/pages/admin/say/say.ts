import { tr } from "../../../config/lang";
import type { Say } from "../../../events/api/types";

/** How long a line still stays: "1 ч 59 мин". */
export function left(until: string, now = Date.now()): string {
  const m = Math.max(1, Math.round((Date.parse(until) - now) / 60_000));
  return m >= 60 ? tr("{0} ч {1}", Math.floor(m / 60), m % 60 ? tr("{0} мин", m % 60) : "").trim() : tr("{0} мин", m);
}

/** The words under the form; `done`: what has just been done, instead of what is on the map. */
export function sayNote(s: Say, done?: string): string {
  if (!s.name) return tr("Выберите, чья это надпись.");
  const state = done ?? (s.text && s.until ? tr("Сейчас на карте, ещё {0}", left(s.until)) : tr("Сейчас надписи нет"));
  return tr("{0} · {1}. До {2} знаков, держится {3} часа; на карте появится в течение минуты.", state, s.name, s.max, s.hours);
}

export const lower = (s: string): string => s.trim().toLowerCase();

/** Whose line it may be: one of the staff, or a teacher out of their table (no role: null). */
export interface Named {
  readonly id: string;
  readonly name: string;
  readonly role: string | null;
}
/** What is typed narrows the list; somebody's whole name leaves it whole, to pick another. */
export function matches(people: readonly Named[], typed: string): readonly Named[] {
  const t = lower(typed);
  if (!t || people.some(p => p.name.toLowerCase() === t)) return people;
  return people.filter(p => p.name.toLowerCase().includes(t));
}

/** The marked row after an arrow, round the ends; -1: none. */
export function stepMark(at: number, key: "ArrowDown" | "ArrowUp", length: number): number {
  if (!length) return -1;
  if (key === "ArrowDown") return (at + 1) % length;
  return at < 0 ? length - 1 : (at - 1 + length) % length;
}
