// Accounts and sessions. Passwords are kept as scrypt hashes; a login gives a random token (kept only as its SHA-256)
// that the panel sends as `Authorization: Bearer <token>`. Roles: admin (everything), teacher (their own groups).
import { randomBytes, scryptSync, timingSafeEqual, createHash, randomUUID } from "node:crypto";
import type { Request } from "express";
import { command, query } from "./db.ts";
import type { Db } from "./db.ts";
import type { AccountRow } from "./types.ts";

const DAYS = 30;
export const hashPassword = (pw: string): string => {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${scryptSync(pw, salt, 32).toString("hex")}`;
};
export const checkPassword = (pw: string, stored: string): boolean => {
  const [, salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(pw, Buffer.from(salt, "hex"), 32),
    b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
};
export const digest = (t: string): string => createHash("sha256").update(t).digest("hex");

type WithHeaders = Pick<Request, "get">;
/** The token a request came with, "" without one. */
export const bearerOf = (req: WithHeaders): string =>
  /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "")?.[1] ?? "";

/** An account as it is told to the outside (no password hash). */
const publicOf = (a: AccountRow) => ({
  id: a.id,
  login: a.login,
  name: a.name,
  role: a.role,
  personId: a.person_id,
  active: !!a.active,
});
export type PublicAccount = ReturnType<typeof publicOf>;
export interface Session {
  token: string;
  expires: string;
  account: PublicAccount;
}
export interface Refused {
  error: string;
  status: number;
}

export function createAuth(db: Db, now: () => Date = () => new Date()) {
  const q = {
    byLogin: query<AccountRow>(db, "SELECT * FROM accounts WHERE lower(login) = lower(?)"),
    firstAdmin: query<AccountRow>(
      db,
      "SELECT * FROM accounts WHERE role = 'admin' AND active = 1 ORDER BY created_at LIMIT 1",
    ),
    session: query<AccountRow>(
      db,
      "SELECT a.* FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token = ? AND s.expires > ? AND a.active = 1",
    ),
    addSession: command(db, "INSERT INTO sessions (token, account_id, expires) VALUES (?, ?, ?)"),
    dropSession: command(db, "DELETE FROM sessions WHERE token = ?"),
    dropOld: command(db, "DELETE FROM sessions WHERE expires <= ?"),
    count: query<{ n: number }>(db, "SELECT COUNT(*)::int AS n FROM accounts WHERE role = 'admin'"),
    add: command(
      db,
      "INSERT INTO accounts (id, login, name, role, person_id, pass, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
    ),
  };
  // (a few wrong passwords from one address: a pause before it may try again)
  const tries = new Map<string, { n: number; until: number }>();
  // a new session for an account: its token, given once
  const open = async (a: AccountRow): Promise<Session> => {
    const token = randomBytes(32).toString("base64url"),
      expires = new Date(+now() + DAYS * 86_400_000).toISOString();
    await q.dropOld.run(now().toISOString());
    await q.addSession.run(digest(token), a.id, expires);
    return { token, expires, account: publicOf(a) };
  };

  return {
    public: publicOf,
    open,
    // the first admin, when there is none: from ADMIN_LOGIN / ADMIN_PASSWORD, else a password made up and given back
    async ensureAdmin(login = "admin", password = ""): Promise<{ login: string; password: string } | null> {
      if ((await q.count.get())?.n) return null;
      const pw = password || randomBytes(9).toString("base64url");
      await q.add.run(randomUUID(), login, "Администратор", "admin", null, hashPassword(pw), now().toISOString());
      return password ? null : { login, password: pw };
    },
    async login(login: string, password: string, ip = ""): Promise<Session | Refused> {
      const t = tries.get(ip) || { n: 0, until: 0 };
      if (t.until > Date.now()) return { error: "Слишком много попыток, подождите несколько минут", status: 429 };
      const a = await q.byLogin.get(login.trim());
      if (!a || !a.active || !checkPassword(password, a.pass)) {
        t.n++;
        if (t.n >= 8) {
          t.n = 0;
          t.until = Date.now() + 5 * 60_000;
        }
        tries.set(ip, t);
        // (the list of addresses does not grow for good: the ones whose pause is over are forgotten)
        if (tries.size > 5000) for (const [k, v] of tries) if (v.until <= Date.now() && k !== ip) tries.delete(k);
        return { error: "Неверный логин или пароль", status: 401 };
      }
      tries.delete(ip);
      return open(a);
    },
    // the demo's quick way in (DEMO_LOGIN): a session of the first admin, no password asked
    async demoLogin(): Promise<Session | Refused> {
      const a = await q.firstAdmin.get();
      return a ? open(a) : { error: "Нет ни одного администратора", status: 404 };
    },
    async logout(token: string): Promise<void> {
      if (token) await q.dropSession.run(digest(token));
    },
    // a request's session as the database keeps it (the token's digest), "" without one
    tokenOf(req: WithHeaders): string {
      const token = bearerOf(req);
      return token ? digest(token) : "";
    },
    // the account behind a request's token, or null
    async who(req: WithHeaders): Promise<AccountRow | null> {
      const token = bearerOf(req);
      return token ? ((await q.session.get(digest(token), now().toISOString())) ?? null) : null;
    },
  };
}
export type Auth = ReturnType<typeof createAuth>;
