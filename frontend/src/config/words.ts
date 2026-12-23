// Words: a number with its noun, and names made alike to be compared.
import { lang, trCount } from "./lang";

/** A number with the noun in the form Russian wants after it: ru(3, "урок", "урока", "уроков") -> "3 урока"; in English "3 lessons" (lang.ts). */
export function ru(n: number, one: string, few: string, many: string): string {
  if (lang === "en") return trCount(n, one);
  const a = n % 10,
    b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`;
}
/** A group's (or anyone's) name with its spaces made single: the key it is kept and looked up by. */
export const groupKey = (g: string | null | undefined): string => (g ? String(g).split(/\s+/).filter(Boolean).join(" ") : "");
/** The same in small letters: for names typed by hand. */
export const nameKey = (s: string | null | undefined): string => groupKey(s).toLowerCase();
