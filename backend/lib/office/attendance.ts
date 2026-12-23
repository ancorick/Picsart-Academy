// Who is here: /attendance/:group/:date (admin, or the group's teacher).
import express from "express";
import type { Router } from "express";
import type { Office } from "./context.ts";
import { bodyOf, dayKey, int, listOf, param, run, stamp, textOf } from "./input.ts";
import { personOut } from "./person.ts";

export function attendanceRoutes(r: Router, { q, countsOf, rights: { who, ownGroup } }: Office): void {
  r.get(
    "/attendance/:group/:date",
    who,
    ownGroup,
    run(async (req, res) => {
      const day = dayKey(param(req, "date"));
      res.json({
        group: req.group,
        date: day,
        ...(await countsOf(day, req.group))(req.group),
        roster: (await q.roster.all(req.group)).filter(p => p.active).map(personOut),
      });
    }),
  );
  r.put(
    "/attendance/:group/:date",
    who,
    ownGroup,
    express.json(),
    run(async (req, res) => {
      const day = dayKey(param(req, "date")),
        b = bodyOf(req),
        ids = new Set((await q.roster.all(req.group)).map(p => p.id));
      const absent = [...new Set((listOf(b.absent) ?? []).map(textOf))].filter(id => ids.has(id));
      const present = b.present != null ? int(b.present, 0, 1000) : null;
      await q.putMark.run(req.group, day, present, JSON.stringify(absent), req.account.login, stamp());
      res.json({ group: req.group, date: day, ...(await countsOf(day, req.group))(req.group) });
    }),
  );
  r.delete(
    "/attendance/:group/:date",
    who,
    ownGroup,
    run(async (req, res) => {
      await q.dropMark.run(req.group, dayKey(param(req, "date")));
      res.json({ ok: true });
    }),
  );
}
