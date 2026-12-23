// The schedule's groups and who is in them: /courses (admin: all of them, a teacher: their own).
import express from "express";
import type { Router } from "express";
import { dayOf } from "../schedule.ts";
import type { Office } from "./context.ts";
import { rosterCounts } from "./count.ts";
import { groupsOf } from "./groups.ts";
import type { Group } from "./groups.ts";
import { Bad, bodyOf, int, param, run, stamp, str, textOf } from "./input.ts";
import { personOut, readPerson } from "./person.ts";

export function coursesRoutes(r: Router, { q, items, people, countOf, rights }: Office): void {
  const { who, ownGroup, mayManage } = rights;
  r.get(
    "/courses",
    who,
    run((req, res) => {
      const today = dayOf(new Date()),
        all = !!req.query.all,
        counts = rosterCounts(q);
      const courseOut = (g: Group) => {
        const c = q.course.get(g.key);
        return {
          key: g.key,
          teachers: [...g.teachers],
          rooms: [...g.rooms],
          kinds: [...g.kinds],
          last: g.last,
          active: g.last >= today,
          expected: c?.expected ?? null,
          note: c?.note || "",
          enrolled: counts.get(g.key) || 0,
          today: countOf(g.key, today, counts),
        };
      };
      res.json(
        [...groupsOf(items()).values()]
          .filter(g => mayManage(req.account, g.key) && (all || g.last >= today))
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
    run((req, res) => {
      const was = q.course.get(req.group),
        b = bodyOf(req);
      const expected = b.expected !== undefined ? int(b.expected, 0, 1000) : (was?.expected ?? null);
      const note = b.note !== undefined ? str(b.note, 500) : was?.note || "";
      q.putCourse.run(req.group, expected, note, stamp());
      res.json({ key: req.group, expected, note: q.course.get(req.group)?.note });
    }),
  );
  r.get("/courses/:group/students", who, ownGroup, (req, res) => {
    res.json(q.roster.all(req.group).map(personOut));
  });
  r.post(
    "/courses/:group/students",
    who,
    ownGroup,
    express.json(),
    run((req, res) => {
      const b = bodyOf(req);
      let p = b.personId ? q.person.get(textOf(b.personId)) : undefined;
      if (b.personId && p?.kind !== "student") throw new Bad("Нет такого студента", 404);
      if (!p) p = people.add(readPerson({ name: b.name, kind: "student", email: b.email }));
      q.enroll.run(req.group, p.id);
      res.status(201).json(personOut(p));
    }),
  );
  r.delete(
    "/courses/:group/students/:id",
    who,
    ownGroup,
    run((req, res) => {
      q.unenroll.run(req.group, param(req, "id"));
      res.json({ ok: true });
    }),
  );
}
