// The line over one's character on the map: one short line per person, by name (the map knows the teachers by the
// schedule's names). A teacher writes their own; an admin anybody's (`name`), or their own person's.
import express from "express";
import type { Request, Router } from "express";
import type { SayRow } from "../types.ts";
import type { Office } from "./context.ts";
import { Bad, bodyOf, clean, run, stamp, str } from "./input.ts";
import { SAY_HOURS, SAY_MAX } from "./names.ts";

// (a line lives SAY_HOURS from when it was written: an old one is not shown, and is swept out at the next writing)
const SAY_MS = SAY_HOURS * 3600_000;
export const sayLive = (s: SayRow): boolean => Date.now() - Date.parse(s.updated_at) < SAY_MS;
const sayUntil = (s: SayRow): string => new Date(Date.parse(s.updated_at) + SAY_MS).toISOString();
const sayOut = (name: string, s: SayRow | null) => ({
  name,
  text: s ? s.text : "",
  until: s ? sayUntil(s) : null,
  max: SAY_MAX,
  hours: SAY_HOURS,
});

// (the letters' case makes no other person, in any alphabet; the table's NOCASE knows the Latin one only)
const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

export function saysRoutes(r: Router, { db, q, rights: { who, teacherName } }: Office): void {
  // whose line a request is about; "" when an admin names nobody and is nobody on the map
  const sayName = (req: Request, name: unknown): string => {
    const own = teacherName(req.account),
      asked = clean(str(name, 120));
    if (req.account.role !== "admin") return own;
    return asked || (req.account.person_id ? own : "");
  };
  const named = (req: Request, asked: unknown): string => {
    const name = sayName(req, asked);
    if (!name) throw new Bad("Чья надпись: укажите имя");
    return name;
  };
  // (the newest first; an older database may have a name in more than one case)
  const saysOf = (name: string): SayRow[] => q.says.all().filter(s => sameName(s.name, name));
  const liveSay = (name: string): SayRow | null => saysOf(name).find(sayLive) ?? null;
  const dropSays = (name: string): void => saysOf(name).forEach(s => q.dropSay.run(s.name));

  r.get(
    "/say",
    who,
    run((req, res) => {
      const name = sayName(req, req.query.name);
      res.json(sayOut(name, liveSay(name)));
    }),
  );
  r.get(
    "/says",
    who,
    run((req, res) => {
      const own = teacherName(req.account),
        all = req.account.role === "admin";
      res.json(
        q.says
          .all()
          .filter(s => sayLive(s) && (all || sameName(s.name, own)))
          .map(s => ({ name: s.name, text: s.text, until: sayUntil(s), by: s.by })),
      );
    }),
  );
  r.delete(
    "/say",
    who,
    run((req, res) => {
      const name = named(req, req.query.name);
      dropSays(name);
      res.json(sayOut(name, null));
    }),
  );
  r.put(
    "/say",
    who,
    express.json(),
    run((req, res) => {
      const b = bodyOf(req),
        name = named(req, b.name),
        text = clean(str(b.text, 400));
      if ([...text].length > SAY_MAX) throw new Bad(`Не длиннее ${SAY_MAX} знаков`);
      db.tx(() => {
        q.oldSays.run(new Date(Date.now() - SAY_MS).toISOString());
        // (a line already there keeps its name as it was written first)
        const kept = saysOf(name)[0]?.name ?? name;
        dropSays(name);
        if (text) q.putSay.run(kept, text, req.account.login, stamp());
      });
      res.json(sayOut(name, liveSay(name)));
    }),
  );
}
