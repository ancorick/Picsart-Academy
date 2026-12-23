// The kinds of people, the staff's roles, and the limits of the line over a character.
import type { PersonKind } from "../types.ts";

export const KINDS: Record<PersonKind, string> = { staff: "Персонал", teacher: "Учитель", student: "Студент" };
export const ROLES: Record<string, string> = {
  director: "Директор",
  manager: "Менеджер",
  hr: "HR",
  office: "Офис-менеджер",
  reception: "Ресепшн",
  cleaner: "Уборщик",
  video: "Монтажёр",
  smm: "SMM",
  designer: "Дизайнер",
  it: "IT",
  security: "Охрана",
  other: "Другое",
};
/** A role's name; a role of a parent site's own is its own name. */
export const roleLabel = (role: string): string => (Object.hasOwn(ROLES, role) && ROLES[role]) || role;
export const SAY_MAX = 80; // the line over a character: how long it may be
export const SAY_HOURS = 2; // and how long it stays, at most, from when it was written
