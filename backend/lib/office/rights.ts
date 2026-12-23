// Who may do what: the steps before a handler that let a request through or answer it themselves.
import type { RequestHandler } from "express";
import type { AccountRow } from "../types.ts";
import type { Office } from "./context.ts";
import { groupsOf } from "./groups.ts";
import { clean, param, step } from "./input.ts";

declare global {
  namespace Express {
    interface Request {
      /** who is asking: there after `who` */
      account: AccountRow;
      /** the group of the address, its name cleaned: there after `ownGroup` */
      group: string;
    }
  }
}

export function createRights({ auth, items, q }: Pick<Office, "auth" | "items" | "q">) {
  const who = step(async (req, res, next) => {
    const a = await auth.who(req);
    if (!a) {
      res.status(401).json({ error: "Нужно войти" });
      return;
    }
    req.account = a;
    next();
  });
  const admin: RequestHandler = (req, res, next) => {
    if (req.account.role === "admin") next();
    else res.status(403).json({ error: "Только для администратора" });
  };
  const teacherName = async (a: AccountRow): Promise<string> =>
    clean((a.person_id && (await q.person.get(a.person_id))?.name) || a.name);
  // the groups an account may manage: all for an admin, a teacher's own (the schedule names them as its teacher)
  const managed = async (a: AccountRow): Promise<(key: string) => boolean> => {
    if (a.role === "admin") return () => true;
    const [name, list] = await Promise.all([teacherName(a), items()]);
    return key => groupsOf(list).get(key)?.teachers.has(name) ?? false;
  };
  const ownGroup = step(async (req, res, next) => {
    const key = clean(param(req, "group"));
    if (!groupsOf(await items()).has(key) && !(await q.course.get(key))) {
      res.status(404).json({ error: "Нет такой группы в расписании" });
      return;
    }
    if (!(await managed(req.account))(key)) {
      res.status(403).json({ error: "Это не ваша группа" });
      return;
    }
    req.group = key;
    next();
  });
  return { who, admin, ownGroup, teacherName, managed };
}
export type Rights = ReturnType<typeof createRights>;
