// The database on a server (Neon): DATABASE_URL, the address with "-pooler" in it, for the service is started many times
// over and each start holds connections of its own.
import { Pool } from "pg";
import { createDb } from "./db.ts";
import type { Db } from "./db.ts";

/** The pool is given too: where the service is put to sleep between requests, its idle connections are to be shut. */
export function openPool(url: string): { db: Db; pool: Pool } {
  const at = new URL(url);
  // (what "require" means to pg today, said by the name it keeps)
  at.searchParams.set("sslmode", "verify-full");
  at.searchParams.delete("channel_binding");
  const pool = new Pool({
    connectionString: at.href,
    max: 4,
    idleTimeoutMillis: 5000,
    // (the database asleep wakes in a second or so)
    connectionTimeoutMillis: 10_000,
  });
  // (an idle connection lost: the pool makes another; unheard, it would end the process)
  pool.on("error", e => console.error(`database: ${e.message}`));
  const db = createDb({
    ask: (sql, values) => pool.query(sql, values),
    async tx(f) {
      const c = await pool.connect();
      let broken: Error | undefined;
      try {
        await c.query("BEGIN");
        const r = await f((sql, values) => c.query(sql, values));
        await c.query("COMMIT");
        return r;
      } catch (e) {
        await c.query("ROLLBACK").catch((x: Error) => (broken = x));
        throw e;
      } finally {
        c.release(broken);
      }
    },
    exec: sql => pool.query(sql),
    close: () => pool.end(),
  });
  return { db, pool };
}
