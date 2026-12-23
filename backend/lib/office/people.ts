// The people of the office: /people (admin; a teacher may read and add students).
import express from "express";
import type { Router } from "express";
import type { Office } from "./context.ts";
import { Bad, bodyOf, clean, param, run, str } from "./input.ts";
import { roleLabel } from "./names.ts";
import { ofSchedule, personOut, readPerson } from "./person.ts";

export function peopleRoutes(r: Router, { q, people, rights: { who, admin } }: Office): void {
  r.get(
    "/people",
    who,
    run(async (req, res) => {
      const kind = str(req.query.kind, 20),
        text = clean(str(req.query.q, 80)).toLowerCase();
      if (req.account.role !== "admin" && kind !== "student")
        throw new Bad("Учителю доступен только список студентов", 403);
      let list = await (kind ? q.ofKind.all(kind) : q.everybody.all());
      if (!req.query.all) list = list.filter(p => p.active);
      if (text)
        list = list.filter(p => [p.name, p.role, roleLabel(p.role), p.email].some(s => s.toLowerCase().includes(text)));
      res.json(list.slice(0, 2000).map(personOut));
    }),
  );
  r.post(
    "/people",
    who,
    express.json(),
    run(async (req, res) => {
      const p = readPerson(bodyOf(req));
      if (req.account.role !== "admin" && p.kind !== "student")
        throw new Bad("Учитель может добавлять только студентов", 403);
      res.status(201).json(personOut(await people.add(p)));
    }),
  );
  r.patch(
    "/people/:id",
    who,
    admin,
    express.json(),
    run(async (req, res) => {
      const was = await q.person.get(param(req, "id"));
      if (!was) throw new Bad("Нет такого человека", 404);
      const p = readPerson(bodyOf(req), was);
      if (ofSchedule(was) && ((p.name !== was.name && p.name !== was.external_id) || p.kind !== was.kind))
        throw new Bad("Учитель из расписания Академии: имя и тип меняются только там");
      res.json(personOut(await people.update(was.id, p)));
    }),
  );
  r.delete(
    "/people/:id",
    who,
    admin,
    run(async (req, res) => {
      const was = await q.person.get(param(req, "id"));
      if (!was) throw new Bad("Нет такого человека", 404);
      if (ofSchedule(was)) throw new Bad("Учителя из расписания Академии нельзя удалить, можно только убрать с места");
      await q.dropPerson.run(was.id);
      res.json({ ok: true });
    }),
  );
}
