// The schedule's groups and who is in them: /courses (admin: all of them, a teacher: their own).
import express from "express";
import type { Router } from "express";
import { dayOf } from "../schedule.ts";
import type { Office } from "./context.ts";
import { groupsOf } from "./groups.ts";
import type { Group } from "./groups.ts";
import { Bad, bodyOf, int, param, run, stamp, str, textOf } from "./input.ts";
import { personOut, readPerson } from "./person.ts";

export function coursesRoutes(r: Router, { q, items, people, countsOf, rights }: Office): void {
  const { who, ownGroup, managed } = rights;
  r.get(
    "/courses",
    who,
    run(async (req, res) => {
      const today = dayOf(new Date()),
        all = !!req.query.all;
      const [list, courses, countOf, mine] = await Promise.all([
        items(),
        q.courses.all(),
        countsOf(today),
        managed(req.account),
      ]);
      const known = new Map(courses.map(c => [c.group_key, c]));
      const courseOut = (g: Group) => {
        const c = known.get(g.key),
          count = countOf(g.key);
        return {
          key: g.key,
          teachers: [...g.teachers],
          rooms: [...g.rooms],
          kinds: [...g.kinds],
          last: g.last,
          active: g.last >= today,
          expected: c?.expected ?? null,
          note: c?.note || "",
          enrolled: count.enrolled,
          today: count,
        };
      };
      res.json(
        [...groupsOf(list).values()]
          .filter(g => mine(g.key) && (all || g.last >= today))
          .map(courseOut)
          .sort((a, b) => a.key.localeCompare(b.key)),
      );
    }),
  );
  r.patch(
    "/courses/:group",
    who,
    ownGroup,
    express.json(),
    run(async (req, res) => {
      const was = await q.course.get(req.group),
        b = bodyOf(req);
      const expected = b.expected !== undefined ? int(b.expected, 0, 1000) : (was?.expected ?? null);
      const note = b.note !== undefined ? str(b.note, 500) : was?.note || "";
      await q.putCourse.run(req.group, expected, note, stamp());
      res.json({ key: req.group, expected, note });
    }),
  );
  r.get(
    "/courses/:group/students",
    who,
    ownGroup,
    run(async (req, res) => {
      res.json((await q.roster.all(req.group)).map(personOut));
    }),
  );
  r.post(
    "/courses/:group/students",
    who,
    ownGroup,
    express.json(),
    run(async (req, res) => {
      const b = bodyOf(req);
      let p = b.personId ? await q.person.get(textOf(b.personId)) : undefined;
      if (b.personId && p?.kind !== "student") throw new Bad("Нет такого студента", 404);
      if (!p) p = await people.add(readPerson({ name: b.name, kind: "student", email: b.email }));
      await q.enroll.run(req.group, p.id);
      res.status(201).json(personOut(p));
    }),
  );
  r.delete(
    "/courses/:group/students/:id",
    who,
    ownGroup,
    run(async (req, res) => {
      await q.unenroll.run(req.group, param(req, "id"));
      res.json({ ok: true });
    }),
  );
}
