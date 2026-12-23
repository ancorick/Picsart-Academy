// Coming in and going out: /auth/...
import express from "express";
import type { Response, Router } from "express";
import { bearerOf } from "../auth.ts";
import type { Refused, Session } from "../auth.ts";
import type { Office } from "./context.ts";
import { bodyOf, run, textOf } from "./input.ts";

const answer = (res: Response, out: Session | Refused) =>
  "error" in out ? res.status(out.status).json({ error: out.error }) : res.json(out);

export function authRoutes(r: Router, { auth, demo, rights: { who, teacherName } }: Office): void {
  r.post(
    "/auth/login",
    express.json(),
    run((req, res) => {
      const { login, password } = bodyOf(req);
      answer(res, auth.login(textOf(login), textOf(password), req.ip));
    }),
  );
  r.post(
    "/auth/demo",
    run((_req, res) => {
      if (!demo) return res.status(404).json({ error: "Быстрый вход выключен" });
      return answer(res, auth.demoLogin());
    }),
  );
  r.post(
    "/auth/logout",
    run((req, res) => {
      auth.logout(bearerOf(req));
      res.json({ ok: true });
    }),
  );
  r.get("/auth/me", who, (req, res) => {
    res.json({
      account: auth.public(req.account),
      teacherName: req.account.role === "teacher" ? teacherName(req.account) : null,
    });
  });
}
