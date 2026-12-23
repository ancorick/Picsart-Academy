// The schedule's teachers as people of the office (source `classrooms`, their name as their id there): added when they
// first appear; nobody is removed (a teacher with no lessons left stays, an admin may switch them off).
import { randomUUID } from "node:crypto";
import { command, query } from "../db.ts";
import type { Db } from "../db.ts";
import type { ScheduleItem } from "../types.ts";
import { NOT_TEACHERS } from "./groups.ts";
import { clean, stamp } from "./input.ts";

/** Gives back how many were added. */
export async function syncTeachers(db: Db, items: ScheduleItem[]): Promise<number> {
  const there = query<{ name: string }>(db, "SELECT external_id AS name FROM people WHERE source = 'classrooms'");
  const add = command(
    db,
    "INSERT INTO people (id, name, kind, role, floor, email, note, active, source, external_id, created_at, updated_at) VALUES (?, ?, 'teacher', 'teacher', NULL, '', '', 1, 'classrooms', ?, ?, ?) ON CONFLICT DO NOTHING",
  );
  const known = new Set((await there.all()).map(p => p.name)),
    names = new Set(items.map(s => clean(s.teacher)).filter(t => !NOT_TEACHERS.has(t) && !known.has(t)));
  if (!names.size) return 0;
  await db.tx(async () => {
    for (const name of names) {
      const t = stamp();
      await add.run(randomUUID(), name, name, t, t);
    }
  });
  return names.size;
}
