// Who may come into the panel: /accounts (admin).
import express from "express";
import type { Router } from "express";
import { randomUUID } from "node:crypto";
import { hashPassword } from "../auth.ts";
import type { AccountListRow, AccountRow } from "../types.ts";
import type { Office } from "./context.ts";
import { keyOf } from "./members.ts";
import { putOnMap } from "./teachers.ts";
import { Bad, bodyOf, clean, param, run, stamp, str, textOf } from "./input.ts";

export function accountsRoutes(r: Router, { db, auth, q, rights: { who, admin } }: Office): void {
  const accountOut = (a: AccountListRow) => ({ ...auth.public(a), personName: a.person_name || null });
  const written = async (id: string) => {
    const a = (await q.accounts.all()).find(x => x.id === id);
    if (!a) throw new Error("an account was written and is not there");
    return accountOut(a);
  };
  // the last one who can come in as an admin (one switched off is not)
  const lastAdmin = async (a: AccountRow): Promise<boolean> =>
    a.role === "admin" && !!a.active && ((await q.admins.get())?.n ?? 0) <= 1;

  r.get(
    "/accounts",
    who,
    admin,
    run(async (_req, res) => {
      res.json((await q.accounts.all()).map(accountOut));
    }),
  );
  r.post(
    "/accounts",
    who,
    admin,
    express.json(),
    run(async (req, res) => {
      const b = bodyOf(req),
        login = str(b.login, 60),
        role = b.role === "admin" ? "admin" : "teacher",
        pw = b.password ? textOf(b.password) : "";
      if (!/^[\w.@-]{3,60}$/.test(login)) throw new Bad("Логин: от 3 символов, латиница, цифры, . _ - @");
      if (pw.length < 8) throw new Bad("Пароль: не короче 8 символов");
      const person = b.personId ? await q.person.get(textOf(b.personId)) : undefined;
      if (b.personId && !person) throw new Bad("Нет такого человека", 404);
      if (role === "teacher" && !person && !clean(b.name))
        throw new Bad("Учителю нужен человек из списка (или имя, как в расписании)");
      const id = randomUUID(),
        name = clean(str(b.name, 120)) || person?.name || login;
      const pass = hashPassword(pw);
      await db.tx(async () => {
        await q.addAccount.run(id, login, name, role, person?.id ?? null, pass, stamp());
        // a teacher's opens the map too, by their name; one there already under it is somebody's own: it is left alone
        const [first = "", ...rest] = role === "teacher" ? (person?.name ?? name).split(" ") : [],
          last = rest.join(" "),
          key = keyOf(first, last);
        if (!last || (await q.memberByName.get(key))) return;
        const m = { id: randomUUID(), first, last };
        await q.addMember.run(m.id, first, last, key, pass, stamp(), id);
        // (one of the table of teachers is on the map at once)
        if ((await q.teachers.all()).some(t => t.name_key === key)) await putOnMap(q, m);
      });
      res.status(201).json(await written(id));
    }),
  );
  r.patch(
    "/accounts/:id",
    who,
    admin,
    express.json(),
    run(async (req, res) => {
      const a = await q.account.get(param(req, "id")),
        b = bodyOf(req);
      if (!a) throw new Bad("Нет такого аккаунта", 404);
      // (all or nothing: a mistake further down takes back what was written before it)
      await db.tx(async () => {
        if (b.password !== undefined) {
          const pw = textOf(b.password);
          if (pw.length < 8) throw new Bad("Пароль: не короче 8 символов");
          const pass = hashPassword(pw),
            m = await q.memberOfAccount.get(a.id);
          await q.setPass.run(pass, a.id);
          if (m) {
            await q.setMemberPass.run(pass, m.id);
            await q.dropMemberSessions.run(m.id);
          }
          // (the other sessions end; one's own goes on)
          await q.dropOtherSessions.run(a.id, a.id === req.account.id ? auth.tokenOf(req) : "");
        }
        if (b.active !== undefined) {
          if (!b.active && (await lastAdmin(a))) throw new Bad("Нельзя выключить последнего администратора");
          await q.setActive.run(b.active ? 1 : 0, a.id);
        }
        if (b.personId !== undefined) {
          const p = b.personId ? await q.person.get(textOf(b.personId)) : undefined;
          if (b.personId && !p) throw new Bad("Нет такого человека", 404);
          await q.setAccountPerson.run(p?.id ?? null, a.id);
        }
        if (b.name !== undefined) await q.setAccountName.run(clean(str(b.name, 120)) || a.login, a.id);
      });
      res.json(await written(a.id));
    }),
  );
  r.delete(
    "/accounts/:id",
    who,
    admin,
    run(async (req, res) => {
      const a = await q.account.get(param(req, "id"));
      if (!a) throw new Bad("Нет такого аккаунта", 404);
      if (a.id === req.account.id) throw new Bad("Нельзя удалить свой аккаунт");
      if (await lastAdmin(a)) throw new Bad("Нельзя удалить последнего администратора");
      // (a teacher's is one account for the panel and the map: they go together)
      const m = await q.memberOfAccount.get(a.id);
      await db.tx(async () => {
        if (m) await q.dropMember.run(m.id);
        await q.dropAccount.run(a.id);
      });
      res.json({ ok: true });
    }),
  );
}
