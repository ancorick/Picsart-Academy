// The visitors' accounts on the map: a name, a surname and a password, made by anybody. What an account has is the
// characters made in it (characters.ts), the same on whatever device it is signed in to. It is no account of the panel's
// (accounts.ts): those are an admin's to give, and nothing here opens the panel.
// There is no address to write to: a password forgotten, an admin gives a new one.
import { randomBytes, randomUUID } from "node:crypto";
import express from "express";
import type { Router } from "express";
import { bearerOf, checkPassword, digest, hashPassword } from "../auth.ts";
import { isTwice } from "../db.ts";
import type { MemberRow } from "../types.ts";
import { nameOf, out } from "./characters.ts";
import type { Office } from "./context.ts";
import { Bad, bodyOf, clean, listOf, param, run, stamp, textOf } from "./input.ts";
import type { Body } from "./input.ts";
import { limit } from "./limit.ts";

/** signed in, one stays so: a year */
const DAYS = 365,
  PASS_MIN = 4,
  PASS_MAX = 100,
  /** kept in all */
  MOST = 5000,
  /** asked from one address in so long: the whole Academy stands behind its one */
  MANY = 600,
  MANY_MS = 10 * 60_000,
  /** wrong passwords to one name from one address: a pause then */
  WRONG = 8,
  WRONG_MS = 5 * 60_000,
  /** a browser's characters of before there were accounts */
  KEYS_MAX = 20;
const json = express.json({ limit: "8kb" });

/** Two names are the same one whatever the case, the spaces and the dots over ё. */
const keyOf = (first: string, last: string): string =>
  `${first} ${last}`.normalize("NFC").toLowerCase().replaceAll("ё", "е");
function passOf(v: unknown): string {
  const pw = textOf(v);
  if (pw.length < PASS_MIN || pw.length > PASS_MAX) throw new Bad(`Пароль: не короче ${PASS_MIN} символов`);
  return pw;
}

export function membersRoutes(r: Router, { db, q, rights: { who, admin, member } }: Office): void {
  const came = limit(MANY, MANY_MS),
    wrong = limit(WRONG, WRONG_MS);
  const seen = async (m: MemberRow) => {
    const all = await q.charactersOf.all(m.id);
    return {
      member: { id: m.id, first: m.first, last: m.last },
      characters: all.filter(c => c.status !== "removed").map(out),
      /** those an admin deleted, by their ids */
      removed: all.filter(c => c.status === "removed").map(c => c.id),
    };
  };
  /** A session, its token given once; the characters its browser has the keys of are the account's from now on. */
  async function open(m: MemberRow, b: Body): Promise<string> {
    const token = randomBytes(32).toString("base64url"),
      keys = (listOf(b.keys) ?? []).slice(0, KEYS_MAX).map(textOf);
    await q.dropOldMemberSessions.run(stamp());
    await q.addMemberSession.run(digest(token), m.id, new Date(Date.now() + DAYS * 86_400_000).toISOString());
    for (const key of keys) if (key) await q.claimCharacter.run(m.id, digest(key));
    return token;
  }
  const known = async (id: string): Promise<MemberRow> => {
    const m = await q.member.get(id);
    if (!m) throw new Bad("Нет такого аккаунта", 404);
    return m;
  };
  function mayAsk(ip: string): void {
    came.count(ip);
    if (came.over(ip)) throw new Bad("Слишком много запросов, попробуйте через несколько минут", 429);
  }

  r.post(
    "/member/register",
    json,
    run(async (req, res) => {
      mayAsk(req.ip ?? "");
      const b = bodyOf(req),
        first = nameOf(b.first, "Имя"),
        last = nameOf(b.last, "Фамилия"),
        pass = passOf(b.password);
      if (((await q.membersCount.get())?.n ?? 0) >= MOST) throw new Bad("Аккаунтов слишком много", 429);
      const m: MemberRow = {
        id: randomUUID(),
        first,
        last,
        name_key: keyOf(first, last),
        pass: hashPassword(pass),
        created_at: stamp(),
      };
      try {
        const token = await db.tx(async () => {
          await q.addMember.run(m.id, m.first, m.last, m.name_key, m.pass, m.created_at);
          return open(m, b);
        });
        res.status(201).json({ token, ...(await seen(m)) });
      } catch (e) {
        if (isTwice(e))
          throw new Bad("Такой аккаунт уже есть. Войдите, а если это ваш тёзка, добавьте к имени отчество", 409);
        throw e;
      }
    }),
  );
  r.post(
    "/member/login",
    json,
    run(async (req, res) => {
      const ip = req.ip ?? "",
        b = bodyOf(req),
        name = keyOf(clean(b.first), clean(b.last)).slice(0, 100),
        from = `${ip} ${name}`;
      mayAsk(ip);
      if (wrong.over(from)) throw new Bad("Слишком много попыток, подождите несколько минут", 429);
      const m = await q.memberByName.get(name),
        pw = textOf(b.password);
      if (!m || pw.length > PASS_MAX || !checkPassword(pw, m.pass)) {
        wrong.count(from);
        throw new Bad("Неверное имя, фамилия или пароль", 401);
      }
      wrong.forget(from);
      const token = await db.tx(() => open(m, b));
      res.json({ token, ...(await seen(m)) });
    }),
  );
  r.post(
    "/member/logout",
    run(async (req, res) => {
      await q.dropMemberSession.run(digest(bearerOf(req)));
      res.json({ ok: true });
    }),
  );
  r.get(
    "/member",
    member,
    run(async (req, res) => {
      res.json(await seen(req.member));
    }),
  );

  // ---------- the admin's page ----------
  r.get(
    "/members",
    who,
    admin,
    run(async (_req, res) => {
      const all = await q.members.all();
      res.json(all.map(({ created_at, ...m }) => ({ ...m, createdAt: created_at })));
    }),
  );
  r.patch(
    "/members/:id",
    who,
    admin,
    json,
    run(async (req, res) => {
      const m = await known(param(req, "id")),
        pass = hashPassword(passOf(bodyOf(req).password));
      await db.tx(async () => {
        await q.setMemberPass.run(pass, m.id);
        await q.dropMemberSessions.run(m.id); // (whoever knew the old one is out)
      });
      res.json({ ok: true });
    }),
  );
  r.delete(
    "/members/:id",
    who,
    admin,
    run(async (req, res) => {
      await q.dropMember.run((await known(param(req, "id"))).id); // (its characters and its sessions with it)
      res.json({ ok: true });
    }),
  );
}
