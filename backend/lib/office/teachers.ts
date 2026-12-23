// The schedule's teachers as people of the office (source `classrooms`, their name as their id there): added when they
// first appear; nobody is removed (a teacher with no lessons left stays, an admin may switch them off).
import { randomUUID } from "node:crypto";
import type { Db, ScheduleItem } from "../types.ts";
import { NOT_TEACHERS } from "./groups.ts";
import { clean, stamp } from "./input.ts";

/** Gives back how many were added. */
export function syncTeachers(db: Db, items: ScheduleItem[]): number {
  const names = new Set<string>();
  for (const s of items) {
    const t = clean(s.teacher);
    if (!NOT_TEACHERS.has(t)) names.add(t);
  }
  const has = db.prepare("SELECT 1 FROM people WHERE source = 'classrooms' AND external_id = ?");
  const add = db.prepare(
    "INSERT INTO people (id, name, kind, role, floor, email, note, active, source, external_id, created_at, updated_at) VALUES (?, ?, 'teacher', 'teacher', NULL, '', '', 1, 'classrooms', ?, ?, ?)",
  );
  let n = 0;
  db.tx(() => {
    for (const name of names)
      if (!has.get(name)) {
        const t = stamp();
        add.run(randomUUID(), name, name, t, t);
        n++;
      }
  });
  return n;
}
