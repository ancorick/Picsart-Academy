// The visitor's own person: a name, a surname and what their robot has on. What is right and what is not is here; it is
// kept in this browser and sent to the office's service by view/profile.ts.
import { tr } from "./lang";
import { asWorn } from "./wear";

export interface Profile {
  readonly first: string;
  readonly last: string;
  readonly wear: readonly string[];
}
export const NAME_MAX = 24;

/** A name as written, its spaces tidied, cut to NAME_MAX. */
export const tidy = (s: unknown): string =>
  String(s ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ")
    .slice(0, NAME_MAX)
    .trim();
/** Is it a name: letters of any alphabet, two at least, and what stands between them. */
export const isName = (s: string): boolean => /^[\p{L}\p{M}'’ʼ. -]+$/u.test(s) && (s.match(/\p{L}/gu) ?? []).length > 1;

const EMPTY = { first: tr("Напишите имя"), last: tr("Напишите фамилию") } as const;
/** What is wrong with a name as it was typed into its field, to be said over it; "": nothing is. */
export function nameError(typed: string, field: keyof typeof EMPTY): string {
  const v = tidy(typed);
  if (!v) return EMPTY[field];
  if (isName(v)) return "";
  return /[^\p{L}\p{M}'’ʼ. -]/u.test(v) ? tr("Только буквы") : tr("Хотя бы две буквы");
}
export const fullName = (p: Pick<Profile, "first" | "last">): string => `${p.first} ${p.last}`;

/** The profile as the browser kept it (JSON); null: none, or not one. */
export function parseProfile(kept: string | null): Profile | null {
  try {
    const p = JSON.parse(kept || "null") as Partial<Record<keyof Profile, unknown>> | null,
      first = tidy(p?.first),
      last = tidy(p?.last);
    if (!isName(first) || !isName(last)) return null;
    return { first, last, wear: asWorn(Array.isArray(p?.wear) ? p.wear.map(String) : []) };
  } catch {
    return null;
  }
}
