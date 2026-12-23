// The students' own characters: made in the map's wardrobe, sent here, looked at by an admin on the page "Управление".
// With the approval on, a new one waits (pending) till an admin lets it in or declines it; off, it is in at once.
// Nobody signs in to make one: the browser is given a key once, kept here only as its digest, and is its character's
// owner by it; a browser may have several. Those let in are on every visitor's map, in turn when they are many. One an
// admin deleted leaves its key's digest and nothing else, so that its browser is told so (410) and does not take it for
// one a new database never knew (404), which it sends again.
import { randomBytes, randomUUID } from "node:crypto";
import express from "express";
import type { Request, Router } from "express";
import { bearerOf, digest } from "../auth.ts";
import { forAll } from "../forAll.ts";
import { dayOf } from "../schedule.ts";
import type { CharacterRow, CharacterStatus } from "../types.ts";
import type { Office } from "./context.ts";
import { Bad, bodyOf, clean, listOf, param, run, stamp, textOf } from "./input.ts";
import type { Body } from "./input.ts";

const NAME_MAX = 24,
  /** things on at once: more places than there are (frontend/src/config/wear.ts, WearPlace) */
  WEAR_MAX = 20,
  /** new ones from one address in so long: the whole Academy stands behind its one */
  MANY = 600,
  MANY_MS = 10 * 60_000,
  /** kept in all */
  MOST = 5000,
  /** on everybody's map at once: the building has some hundred people of its own */
  ON_MAP = 60,
  DAY_MS = 86_400_000,
  /** how long that list may be given without asking the database: a change of it is told of at once (app.ts) */
  KEPT_S = 900;
const json = express.json({ limit: "8kb" });

interface Made {
  first: string;
  last: string;
  /** a JSON list, "hoodie:red" each: which things there are only the site knows, and it leaves out what it does not */
  wear: string;
}
// (the same rule as the wardrobe's: frontend/src/config/profile.ts)
function nameOf(v: unknown, what: string): string {
  const s = clean(v);
  if (s.length > NAME_MAX || !/^[\p{L}\p{M}'’ʼ. -]+$/u.test(s) || (s.match(/\p{L}/gu) ?? []).length < 2)
    throw new Bad(`${what}: от 2 до ${NAME_MAX} букв`);
  return s;
}
function wearOf(v: unknown): string {
  const list = listOf(v)?.map(textOf);
  if (!list || list.length > WEAR_MAX || !list.every(w => /^[a-z0-9-]{1,30}:[a-z]{1,20}$/.test(w)))
    throw new Bad("wear: список вещей, «hoodie:red» каждая");
  return JSON.stringify(list);
}
const madeOf = (b: Body): Made => ({
  first: nameOf(b.first, "Имя"),
  last: nameOf(b.last, "Фамилия"),
  wear: wearOf(b.wear),
});

const out = (c: CharacterRow) => ({
  id: c.id,
  first: c.first,
  last: c.last,
  wear: JSON.parse(c.wear) as string[],
  status: c.status,
  createdAt: c.created_at,
  updatedAt: c.updated_at,
});
/** What any visitor of the map is told: the site is open to all, so the surname is its first letter only. */
const seenByAll = ({ id, first, last, wear }: Pick<CharacterRow, "id" | "first" | "last" | "wear">) => ({
  id,
  name: `${first} ${[...last][0] ?? ""}.`,
  wear: JSON.parse(wear) as string[],
});
const isDecision = (v: unknown): v is CharacterStatus => v === "approved" || v === "declined";

export function charactersRoutes(r: Router, { db, q, rights: { who, admin } }: Office): void {
  // (on till an admin turns it off)
  const approval = async (): Promise<boolean> => (await q.setting.get("characters_approval"))?.value !== "0";
  const written = async (id: string): Promise<CharacterRow> => {
    const c = await q.character.get(id);
    if (!c) throw new Bad("Нет такого персонажа", 404);
    return c;
  };
  const mine = async (req: Request): Promise<CharacterRow> => {
    const key = bearerOf(req),
      c = key ? await q.characterByKey.get(digest(key)) : undefined;
    if (!c) throw new Bad("Нет такого персонажа", 404);
    if (c.status === "removed") throw new Bad("Администратор удалил персонажа", 410);
    return c;
  };
  const came = new Map<string, { n: number; until: number }>();
  /** false: too many of them from there */
  function mayCome(ip: string): boolean {
    const now = Date.now(),
      was = came.get(ip),
      t = was && was.until > now ? was : { n: 0, until: now + MANY_MS };
    came.set(ip, t);
    if (came.size > 5000) for (const [k, v] of came) if (v.until <= now) came.delete(k);
    return ++t.n <= MANY;
  }

  // ---------- everybody's map ----------
  r.get(
    "/character/all",
    run(async (_req, res) => {
      const lately = new Date(Date.now() - DAY_MS).toISOString();
      const list = await q.charactersIn.all(lately, lately, dayOf(new Date()), ON_MAP);
      forAll(res, KEPT_S);
      res.json({ characters: list.map(seenByAll) });
    }),
  );

  // ---------- the student's browser ----------
  r.get(
    "/character/mode",
    run(async (_req, res) => {
      const on = await approval();
      forAll(res, KEPT_S);
      res.json({ approval: on });
    }),
  );
  r.post(
    "/character",
    json,
    run(async (req, res) => {
      const c = madeOf(bodyOf(req));
      if (!mayCome(req.ip ?? "") || ((await q.charactersCount.get())?.n ?? 0) >= MOST)
        throw new Bad("Слишком много новых персонажей, попробуйте через несколько минут", 429);
      const id = randomUUID(),
        key = randomBytes(24).toString("base64url"),
        t = stamp();
      await q.addCharacter.run(
        id,
        digest(key),
        c.first,
        c.last,
        c.wear,
        (await approval()) ? "pending" : "approved",
        t,
        t,
      );
      res.status(201).json({ ...out(await written(id)), key });
    }),
  );
  r.get(
    "/character",
    run(async (req, res) => {
      res.json(out(await mine(req)));
    }),
  );
  r.put(
    "/character",
    json,
    run(async (req, res) => {
      const was = await mine(req),
        c = madeOf(bodyOf(req)),
        // (let in, they dress as they like; another name is looked at anew, or the approval would be of no use)
        stays = was.status === "approved" && was.first === c.first && was.last === c.last;
      await q.setCharacter.run(
        c.first,
        c.last,
        c.wear,
        stays || !(await approval()) ? "approved" : "pending",
        stamp(),
        was.id,
      );
      res.json(out(await written(was.id)));
    }),
  );
  r.delete(
    "/character",
    run(async (req, res) => {
      await q.dropCharacter.run((await mine(req)).id);
      res.json({ ok: true });
    }),
  );

  // ---------- the admin's page ----------
  const list = async () => {
    const [on, all] = await Promise.all([approval(), q.characters.all()]);
    return { approval: on, characters: all.map(out) };
  };
  const known = async (req: Request): Promise<CharacterRow> => {
    const c = await written(param(req, "id"));
    if (c.status === "removed") throw new Bad("Нет такого персонажа", 404);
    return c;
  };
  r.get(
    "/characters",
    who,
    admin,
    run(async (_req, res) => {
      res.json(await list());
    }),
  );
  r.put(
    "/characters/approval",
    who,
    admin,
    json,
    run(async (req, res) => {
      const { on } = bodyOf(req);
      if (typeof on !== "boolean") throw new Bad("on: true или false");
      await db.tx(async () => {
        await q.putSetting.run("characters_approval", on ? "1" : "0");
        // (nobody is left waiting for a decision that is not asked for any more)
        if (!on) await q.letAllIn.run(stamp());
      });
      res.json(await list());
    }),
  );
  r.post(
    "/characters/approve",
    who,
    admin,
    run(async (_req, res) => {
      await q.letAllIn.run(stamp());
      res.json(await list());
    }),
  );
  r.patch(
    "/characters/:id",
    who,
    admin,
    json,
    run(async (req, res) => {
      const was = await known(req),
        b = bodyOf(req);
      if (b.status !== undefined && !isDecision(b.status)) throw new Bad("status: approved или declined");
      await q.setCharacter.run(
        was.first,
        was.last,
        b.wear === undefined ? was.wear : wearOf(b.wear),
        b.status ?? was.status,
        stamp(),
        was.id,
      );
      res.json(out(await written(was.id)));
    }),
  );
  r.delete(
    "/characters/:id",
    who,
    admin,
    run(async (req, res) => {
      await q.setCharacter.run("", "", "[]", "removed", stamp(), (await known(req)).id);
      res.json({ ok: true });
    }),
  );
}
