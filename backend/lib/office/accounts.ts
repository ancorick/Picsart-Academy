// Who may come into the panel: /accounts (admin).
import express from "express";
import type { Router } from "express";
import { randomUUID } from "node:crypto";
import { hashPassword } from "../auth.ts";
import type { AccountListRow, AccountRow } from "../types.ts";
import type { Office } from "./context.ts";
import { Bad, bodyOf, clean, param, run, stamp, str, textOf } from "./input.ts";

export function accountsRoutes(r: Router, { db, auth, q, rights: { who, admin } }: Office): void {
  const accountOut = (a: AccountListRow) => ({ ...auth.public(a), personName: a.person_name || null });
  const written = (id: string) => {
    const a = q.accounts.all().find(x => x.id === id);
    if (!a) throw new Error("an account was written and is not there");
    return accountOut(a);
  };
  // the last one who can come in as an admin (one switched off is not)
  const lastAdmin = (a: AccountRow): boolean => a.role === "admin" && !!a.active && (q.admins.get()?.n ?? 0) <= 1;

  r.get("/accounts", who, admin, (_req, res) => {
    res.json(q.accounts.all().map(accountOut));
  });
  r.post(
    "/accounts",
    who,
    admin,
    express.json(),
    run((req, res) => {
      const b = bodyOf(req),
        login = str(b.login, 60),
        role = b.role === "admin" ? "admin" : "teacher",
        pw = b.password ? textOf(b.password) : "";
      if (!/^[\w.@-]{3,60}$/.test(login)) throw new Bad("Логин: от 3 символов, латиница, цифры, . _ - @");
      if (pw.length < 8) throw new Bad("Пароль: не короче 8 символов");
      const person = b.personId ? q.person.get(textOf(b.personId)) : undefined;
      if (b.personId && !person) throw new Bad("Нет такого человека", 404);
      if (role === "teacher" && !person && !clean(b.name))
        throw new Bad("Учителю нужен человек из списка (или имя, как в расписании)");
      const id = randomUUID(),
        name = clean(str(b.name, 120)) || person?.name || login;
      q.addAccount.run(id, login, name, role, person?.id ?? null, hashPassword(pw), stamp());
      res.status(201).json(written(id));
    }),
  );
  r.patch(
    "/accounts/:id",
    who,
    admin,
    express.json(),
    run((req, res) => {
      const a = q.account.get(param(req, "id")),
        b = bodyOf(req);
      if (!a) throw new Bad("Нет такого аккаунта", 404);
      // (all or nothing: a mistake further down takes back what was written before it)
      db.tx(() => {
        if (b.password !== undefined) {
          const pw = textOf(b.password);
          if (pw.length < 8) throw new Bad("Пароль: не короче 8 символов");
          q.setPass.run(hashPassword(pw), a.id);
          // (the other sessions end; one's own goes on)
          q.dropOtherSessions.run(a.id, a.id === req.account.id ? auth.tokenOf(req) : "");
        }
        if (b.active !== undefined) {
          if (!b.active && lastAdmin(a)) throw new Bad("Нельзя выключить последнего администратора");
          q.setActive.run(b.active ? 1 : 0, a.id);
        }
        if (b.personId !== undefined) {
          const p = b.personId ? q.person.get(textOf(b.personId)) : undefined;
          if (b.personId && !p) throw new Bad("Нет такого человека", 404);
          q.setAccountPerson.run(p?.id ?? null, a.id);
        }
        if (b.name !== undefined) q.setAccountName.run(clean(str(b.name, 120)) || a.login, a.id);
      });
      res.json(written(a.id));
    }),
  );
  r.delete(
    "/accounts/:id",
    who,
    admin,
    run((req, res) => {
      const a = q.account.get(param(req, "id"));
      if (!a) throw new Bad("Нет такого аккаунта", 404);
      if (a.id === req.account.id) throw new Bad("Нельзя удалить свой аккаунт");
      if (lastAdmin(a)) throw new Bad("Нельзя удалить последнего администратора");
      q.dropAccount.run(a.id);
      res.json({ ok: true });
    }),
  );
}
