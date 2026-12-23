// What the addresses (app.ts) work with, put together over a database: the same for both starts of the service.
import { config } from "../config.ts";
import { createAuth } from "./auth.ts";
import type { Db } from "./db.ts";
import { createTeachersKeeper } from "./office/join.ts";
import { dayOf } from "./schedule.ts";
import { createStore } from "./store.ts";
import { createSync } from "./sync.ts";

/** `purge`: throws away the answers the host keeps (app.ts); the teachers come by themselves, at nobody's request. */
export function createParts(db: Db, purge: () => Promise<void> = async () => {}) {
  const teachers = createTeachersKeeper(db, { password: config.teacherPassword, purge });
  const store = createStore(db, config.historyDays);
  const sync = createSync({
    source: config.source,
    store,
    dayOf,
    maxAgeMs: config.refreshMs,
    onNew: items => teachers(items, dayOf(new Date())),
  });
  return { db, purge, auth: createAuth(db), store, sync };
}
