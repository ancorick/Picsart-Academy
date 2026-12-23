// Postgres inside this process (PGlite), its data in a folder: nothing to install or start on one's own machine.
import { PGlite } from "@electric-sql/pglite";
import { mkdirSync } from "node:fs";
import { createDb } from "./db.ts";
import type { Db } from "./db.ts";

export async function openLocal(dir: string): Promise<Db> {
  mkdirSync(dir, { recursive: true });
  const pg = await PGlite.create(dir);
  return createDb({
    ask: (sql, values) => pg.query(sql, values),
    tx: f => pg.transaction(t => f((sql, values) => t.query(sql, values))),
    exec: sql => pg.exec(sql),
    close: () => pg.close(),
  });
}
