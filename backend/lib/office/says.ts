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
export const sayUntil = (s: SayRow): string => new Date(Date.parse(s.updated_at) + SAY_MS).toISOString();
const sayOut = (name: string, s: SayRow | null) => ({
  name,
  text: s ? s.text : "",
  until: s ? sayUntil(s) : null,
  max: SAY_MAX,
  hours: SAY_HOURS,
});

// (the letters' case makes no other person, in any alphabet; the database may know the Latin one only)
const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

export function saysRoutes(r: Router, { db, q, rights: { who, teacherName } }: Office): void {
  // whose line a request is about; "" when an admin names nobody and is nobody on the map
  const sayName = async (req: Request, name: unknown): Promise<string> => {
    const own = await teacherName(req.account),
      asked = clean(str(name, 120));
    if (req.account.role !== "admin") return own;
    return asked || (req.account.person_id ? own : "");
  };
  const named = async (req: Request, asked: unknown): Promise<string> => {
    const name = await sayName(req, asked);
    if (!name) throw new Bad("Чья надпись: укажите имя");
    return name;
  };
  // (the newest first; two written at one moment may have left a name in more than one case)
  const saysOf = async (name: string): Promise<SayRow[]> => (await q.says.all()).filter(s => sameName(s.name, name));
  const liveSay = async (name: string): Promise<SayRow | null> => (await saysOf(name)).find(sayLive) ?? null;
  const dropSays = async (name: string): Promise<void> => {
    for (const s of await saysOf(name)) await q.dropSay.run(s.name);
  };

  r.get(
    "/say",
    who,
    run(async (req, res) => {
      const name = await sayName(req, req.query.name);
      res.json(sayOut(name, await liveSay(name)));
    }),
  );
  r.get(
    "/says",
    who,
    run(async (req, res) => {
      const own = await teacherName(req.account),
        all = req.account.role === "admin";
      res.json(
        (await q.says.all())
          .filter(s => sayLive(s) && (all || sameName(s.name, own)))
          .map(s => ({ name: s.name, text: s.text, until: sayUntil(s), by: s.by })),
      );
    }),
  );
  r.delete(
    "/say",
    who,
    run(async (req, res) => {
      const name = await named(req, req.query.name);
      await dropSays(name);
      res.json(sayOut(name, null));
    }),
  );
  r.put(
    "/say",
    who,
    express.json(),
    run(async (req, res) => {
      const b = bodyOf(req),
        name = await named(req, b.name),
        text = clean(str(b.text, 400));
      if ([...text].length > SAY_MAX) throw new Bad(`Не длиннее ${SAY_MAX} знаков`);
      await db.tx(async () => {
        await q.oldSays.run(new Date(Date.now() - SAY_MS).toISOString());
        // (a line already there keeps its name as it was written first)
        const kept = (await saysOf(name))[0]?.name ?? name;
        await dropSays(name);
        if (text) await q.putSay.run(kept, text, req.account.login, stamp());
      });
      res.json(sayOut(name, await liveSay(name)));
    }),
  );
}
