// The Academy's teachers, by name: a table filled from the classrooms schedule. In it is everyone who has a group's lesson
// today or on any day ahead, be it for two weeks more only; how long they have taught does not matter. Who taught before
// and has nothing ahead does not come in. Once in it one stays (a status must not go between two courses); `fits` says whether the
// schedule still says so, and an admin may delete who does not fit any more.
// Who is a teacher on the map is told by this table and nothing else: an account whose name is in it is a teacher's
// (queries.ts, TEACHER_KEY). It is looked up each time it is asked, so nothing is checked or written as an account is
// made, and a name that comes to the table later makes a teacher of the account that is there.
import type { Router } from "express";
import { randomUUID } from "node:crypto";
import type { Db } from "../db.ts";
import { addDays, dayOf, minutesOf, weekdayOf } from "../schedule.ts";
import type { CharacterRow, MemberRow, ScheduleItem } from "../types.ts";
import type { Office } from "./context.ts";
import { NOT_TEACHERS } from "./groups.ts";
import { Bad, clean, param, run, stamp } from "./input.ts";
import { createQueries } from "./queries.ts";
import type { Queries } from "./queries.ts";

/** Two names are the same one whatever the case, the spaces and the dots over ё. */
export const nameKey = (name: string): string => clean(name).normalize("NFC").toLowerCase().replaceAll("ё", "е");

/** Is it a teacher: the account's name is in the table, and they go by that name (not another of its people). */
export const isTeacher = (c: Pick<CharacterRow, "first" | "last" | "teacher_key">): boolean =>
  c.teacher_key !== null && c.teacher_key === nameKey(`${c.first} ${c.last}`);
/** The account's person of its own name on the map: let in if it waits, made if there is none; what it wears stays. */
export async function putOnMap(q: Queries, m: Pick<MemberRow, "id" | "first" | "last">): Promise<void> {
  const own = nameKey(`${m.first} ${m.last}`),
    all = (await q.charactersOf.all(m.id)).filter(c => c.status !== "removed" && nameKey(`${c.first} ${c.last}`) === own),
    t = stamp();
  if (all.some(c => c.status === "approved")) return;
  const [c] = all;
  if (c) await q.setCharacter.run(c.first, c.last, c.wear, "approved", t, c.id);
  else await q.addCharacter.run(randomUUID(), m.id, m.first, m.last, "[]", "approved", t, t);
}

/** Has it a lesson from one day to another, both counted? */
function meets(days: readonly string[], from: string, to: string): boolean {
  for (let day = from, k = 0; day <= to && k < 7; day = addDays(day, 1), k++)
    if (days.includes(weekdayOf(day) ?? "")) return true;
  return false;
}
export interface Fitting {
  key: string;
  name: string;
  /** the courses they have lessons of ahead, by name */
  courses: string[];
}
/** Those who fit, on this day ("2026-12-23"): a group's lesson then or later. (Interviews and meetings have no group.) */
export function fitting(items: readonly ScheduleItem[], today: string): Fitting[] {
  const all = new Map<string, { name: string; courses: Set<string> }>();
  for (const s of items) {
    const name = clean(s.teacher),
      group = clean(s.group),
      a = new Date(s.startDate),
      b = new Date(s.endDate);
    if (!group || NOT_TEACHERS.has(name) || Number.isNaN(+a) || Number.isNaN(+b)) continue;
    if (minutesOf(b) <= minutesOf(a)) continue;
    const first = dayOf(a),
      key = nameKey(name);
    if (!(s.isOneTime ? first >= today : meets(s.repeatDays ?? [], first > today ? first : today, dayOf(b)))) continue;
    const t = all.get(key) ?? { name, courses: new Set() };
    t.courses.add(group);
    all.set(key, t);
  }
  return [...all].map(([key, t]) => ({ key, name: t.name, courses: [...t.courses].sort() }));
}

/** The table as the schedule says today: at each taking of it. Written only where something changed; was anything? */
export async function syncTeachers(db: Db, items: readonly ScheduleItem[], today: string): Promise<boolean> {
  const q = createQueries(db),
    there = new Map((await q.teachers.all()).map(t => [t.name_key, t])),
    fit = fitting(items, today),
    keys = new Set(fit.map(t => t.key));
  const changed = fit.filter(t => {
      const was = there.get(t.key);
      return !was?.fits || was.name !== t.name || was.courses !== JSON.stringify(t.courses);
    }),
    over = [...there.values()].filter(t => t.fits && !keys.has(t.name_key));
  if (!changed.length && !over.length) return false;
  await db.tx(async () => {
    const t = stamp();
    for (const { key, name, courses } of changed) await q.putTeacher.run(key, name, JSON.stringify(courses), t, t);
    for (const { name_key } of over) await q.unfitTeacher.run(t, name_key);
  });
  console.log(`teachers: ${fit.length} fit, ${changed.length} written, ${over.length} fit no more`);
  return true;
}

export function teachersRoutes(r: Router, { db, q, items, rights: { who, admin } }: Office): void {
  r.get(
    "/teachers",
    who,
    admin,
    run(async (_req, res) => {
      await items(); // (the schedule taken, if it is time: the table is filled by it)
      const [table, people] = await Promise.all([q.teachers.all(), q.characters.all()]),
        there = new Set(people.filter(c => c.status === "approved" && isTeacher(c)).map(c => c.teacher_key));
      res.json(
        table.map(t => ({
          key: t.name_key,
          name: t.name,
          courses: JSON.parse(t.courses) as string[],
          fits: !!t.fits,
          /** an account of this name is there; its person is on the map */
          account: t.account,
          onMap: there.has(t.name_key),
          addedAt: t.added_at,
        })),
      );
    }),
  );
  // a teacher with an account and nobody on the map
  r.post(
    "/teachers/:key/map",
    who,
    admin,
    run(async (req, res) => {
      const key = param(req, "key");
      if (!(await q.teachers.all()).some(t => t.name_key === key)) throw new Bad("Нет такого учителя", 404);
      const m = await q.memberByName.get(key);
      if (!m) throw new Bad("У учителя ещё нет аккаунта: добавьте его с паролем", 409);
      await db.tx(() => putOnMap(q, m));
      res.json({ ok: true });
    }),
  );
  r.delete(
    "/teachers/:key",
    who,
    admin,
    run(async (req, res) => {
      const t = (await q.teachers.all()).find(x => x.name_key === param(req, "key"));
      if (!t) throw new Bad("Нет такого учителя", 404);
      if (t.fits) throw new Bad("Учитель ведёт курсы по расписанию: он вернётся в список сам");
      await q.dropTeacher.run(t.name_key);
      res.json({ ok: true });
    }),
  );
}
