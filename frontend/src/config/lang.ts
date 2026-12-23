// The site's language. The words are written in the code in Russian, each is the key of its English in en.ts: `tr` gives
// the one of the two that is wanted; a word with no English does not pass the types. The choice is made once, before any
// module is read (the pages' own first script, app/../index.html): another language is the page loaded anew.
import { EN, PLURALS } from "./en";

export type Lang = "en" | "ru";
/** Kept in the browser under this name; the pages' first scripts read it by themselves. */
export const LANG_KEY = "office-lang";
export const LANGS: readonly { readonly id: Lang; readonly name: string }[] = [
  { id: "en", name: "English" },
  { id: "ru", name: "Русский" },
];
export const lang: Lang = (globalThis as { officeLang?: unknown }).officeLang === "ru" ? "ru" : "en";
/** for dates and times */
export const LOCALE = lang === "ru" ? "ru-RU" : "en-GB";

export type Words = keyof typeof EN;
type Part = string | number;
const filled = (text: string, parts: readonly Part[]): string =>
  parts.length ? text.replace(/\{(\d)\}/g, (_, k: string) => String(parts[Number(k)] ?? "")) : text;

/** A text in the site's language; {0}, {1} in it are the parts given. What is after "##" in a key only tells apart two
 *  English words that are one in Russian. */
export const tr = (words: Words, ...parts: readonly Part[]): string =>
  filled(lang === "en" ? EN[words] : words.replace(/##.*$/, ""), parts);

/** A text that came from elsewhere, the service's errors and roles: in English if it is known (its numbers any), else as it is. */
export function trAny(text: string): string {
  if (lang === "ru") return text;
  const known = EN as Readonly<Record<string, string>>;
  if (Object.hasOwn(known, text)) return known[text]!;
  const parts: string[] = [],
    key = text.replace(/\d+/g, (n) => `{${parts.push(n) - 1}}`);
  return parts.length && Object.hasOwn(known, key) ? filled(known[key]!, parts) : text;
}
/** A number with its noun: ru() of words.ts, by the noun's first form. */
export function trCount(n: number, one: string): string {
  const [single, many] = PLURALS[one] ?? [one, one];
  return `${n} ${n === 1 ? single : many}`;
}
