// For parent sites, by their own ids: /import/... (header x-api-key: INTEGRATION_KEY; x-source names the site).
import express from "express";
import type { Request, RequestHandler, Router } from "express";
import type { PersonRow } from "../types.ts";
import type { Office } from "./context.ts";
import { Bad, bodyOf, clean, dayKey, int, listOf, run, stamp, str } from "./input.ts";
import type { Body } from "./input.ts";
import { readPerson } from "./person.ts";

export function importRoutes(r: Router, { db, q, people, countOf, integrationKey }: Office): void {
  const key: RequestHandler = (req, res, next) => {
    if (integrationKey && req.get("x-api-key") === integrationKey) next();
    else
      res
        .status(401)
        .json({ error: integrationKey ? "wrong x-api-key" : "set INTEGRATION_KEY to use the import addresses" });
  };
  const sourceOf = (req: Request): string => str(req.get("x-source") || "api", 40) || "api";
  const byExt = (source: string, ext: unknown): PersonRow => {
    const id = str(ext, 120),
      p = q.byExternal.get(source, id);
    if (!p) throw new Bad(`unknown person ${ext === null ? ext : id}`, 404);
    return p;
  };

  r.post(
    "/import/people",
    key,
    express.json({ limit: "5mb" }),
    run((req, res) => {
      const list = listOf(req.body) ?? listOf(bodyOf(req).people);
      if (!list) throw new Bad("send a list of people");
      const source = sourceOf(req);
      db.tx(() => {
        for (const b of list as (Body | null)[]) {
          const ext = str(b?.externalId, 120);
          if (!b || !ext) throw new Bad("every person needs externalId");
          const was = q.byExternal.get(source, ext);
          if (was) people.update(was.id, readPerson(b, was));
          else people.add(readPerson(b), source, ext);
        }
      });
      res.json({ ok: true, count: list.length });
    }),
  );
  r.post(
    "/import/enrollments",
    key,
    express.json({ limit: "5mb" }),
    run((req, res) => {
      const b = bodyOf(req),
        group = clean(b.group),
        students = listOf(b.students),
        source = sourceOf(req);
      if (!group || !students) throw new Bad("send {group, students: [externalId]}");
      db.tx(() => {
        if (b.replace) q.unenrollAll.run(group);
        for (const e of students) q.enroll.run(group, byExt(source, e).id);
      });
      res.json({ ok: true, group, enrolled: q.roster.all(group).length });
    }),
  );
  r.post(
    "/import/attendance",
    key,
    express.json(),
    run((req, res) => {
      const wrong = "send {group, date, absent | present}";
      const b = bodyOf(req),
        group = clean(b.group),
        source = sourceOf(req);
      if (!group) throw new Bad(wrong);
      const day = dayKey(b.date, wrong);
      const absent = (listOf(b.absent) ?? []).map(e => byExt(source, e).id);
      const present = b.present != null ? int(b.present, 0, 1000) : null;
      q.putMark.run(group, day, present, JSON.stringify(absent), source, stamp());
      res.json({ ok: true, group, date: day, ...countOf(group, day) });
    }),
  );
}
