// A person: read from a request, written to the database, told to the outside.
import { randomUUID } from "node:crypto";
import type { PersonKind, PersonRow } from "../types.ts";
import { Bad, clean, int, stamp, str } from "./input.ts";
import type { Body } from "./input.ts";
import { KINDS } from "./names.ts";
import type { Queries } from "./queries.ts";

export const personOut = (p: PersonRow) => ({
  id: p.id,
  name: p.name,
  kind: p.kind,
  role: p.role,
  floor: p.floor,
  email: p.email,
  note: p.note,
  active: !!p.active,
  source: p.source,
  externalId: p.external_id,
  updatedAt: p.updated_at,
});

/** A teacher the schedule names: their groups are found by that name, and a deleted one would come back with the next copy. */
export const ofSchedule = (p: PersonRow): boolean => p.source === "classrooms";

export type PersonData = Pick<PersonRow, "name" | "kind" | "role" | "floor" | "email" | "note" | "active">;
const isKind = (v: unknown): v is PersonKind => typeof v === "string" && Object.hasOwn(KINDS, v);
/** A person out of a request; what it does not say stays as it was. */
export function readPerson(b: Body, was: Partial<PersonRow> = {}): PersonData {
  const kind = b.kind ?? was.kind;
  if (!isKind(kind)) throw new Bad("Тип: staff, teacher или student");
  const name = clean(str(b.name ?? was.name, 120));
  if (!name) throw new Bad("Нужно имя");
  // (those who are no staff have their kind for a role: it is no role for the staff)
  const role = str(b.role ?? was.role, 60),
    staffRole = role === "student" || role === "teacher" ? "" : role;
  return {
    name,
    kind,
    role: kind === "staff" ? staffRole || "other" : kind,
    floor: b.floor !== undefined ? int(b.floor, 1, 2) : (was.floor ?? null),
    email: str(b.email ?? was.email ?? "", 120),
    note: str(b.note ?? was.note ?? "", 500),
    active: b.active !== undefined ? (b.active ? 1 : 0) : (was.active ?? 1),
  };
}

export function createPeople(q: Queries) {
  const written = (p: PersonRow | undefined): PersonRow => {
    if (!p) throw new Bad("Нет такого человека", 404); // (deleted meanwhile)
    return p;
  };
  return {
    async add(p: PersonData, source = "manual", externalId: string | null = null): Promise<PersonRow> {
      const t = stamp();
      return written(
        await q.addPerson.get(
          randomUUID(),
          p.name,
          p.kind,
          p.role,
          p.floor,
          p.email,
          p.note,
          p.active,
          source,
          externalId,
          t,
          t,
        ),
      );
    },
    async update(id: string, p: PersonData): Promise<PersonRow> {
      return written(await q.setPerson.get(p.name, p.kind, p.role, p.floor, p.email, p.note, p.active, stamp(), id));
    },
  };
}
export type People = ReturnType<typeof createPeople>;
