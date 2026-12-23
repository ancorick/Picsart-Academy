import type { Kind, Meta, Person, PersonInput } from "../../../events/api/types";

/** The form's fields; the floor as its select has it. */
export interface PersonDraft extends Omit<PersonInput, "floor"> {
  readonly floor: "" | "1" | "2";
}

/** A teacher of the Academy's schedule: the name and the kind are the schedule's, and they cannot be deleted (the service
 *  refuses it), only taken off their place. */
export const ofSchedule = (p: Person | null): boolean => p?.source === "classrooms";

/** A role's name, or the kind's for those who are no staff. */
export const roleName = (p: Person, meta: Meta): string =>
  p.kind === "staff" ? meta.roles[p.role] || p.role : meta.kinds[p.kind];

export const firstRole = (kind: Kind, meta: Meta): string =>
  kind === "staff" ? (Object.keys(meta.roles)[0] ?? "") : kind;

/** The roles to choose from: a role the service has no name for (a parent site may send any) is kept, not replaced. */
export function rolesFor(role: string, meta: Meta): readonly (readonly [key: string, name: string])[] {
  const known = Object.entries(meta.roles);
  return !role || role in meta.roles ? known : [...known, [role, role]];
}

export const draftOf = (p: Person | null, kind: Kind, meta: Meta): PersonDraft =>
  p
    ? {
        name: p.name,
        kind: p.kind,
        role: p.role || firstRole(p.kind, meta),
        floor: p.floor === null ? "" : p.floor === 1 ? "1" : "2",
        email: p.email,
        note: p.note,
        active: p.active,
      }
    : { name: "", kind, role: firstRole(kind, meta), floor: "", email: "", note: "", active: true };

export const inputOf = (d: PersonDraft): PersonInput => ({
  ...d,
  role: d.kind === "staff" ? d.role : d.kind,
  floor: d.floor === "" ? null : d.floor === "1" ? 1 : 2,
});
