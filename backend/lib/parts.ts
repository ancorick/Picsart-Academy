// What the addresses (app.ts) work with, put together over a database: the same for both starts of the service.
import { config } from "../config.ts";
import { createAuth } from "./auth.ts";
import type { Db } from "./db.ts";
import { syncTeachers } from "./office.ts";
import { dayOf } from "./schedule.ts";
import { createStore } from "./store.ts";
import { createSync } from "./sync.ts";

export function createParts(db: Db) {
  const store = createStore(db, config.historyDays);
  const sync = createSync({
    source: config.source,
    store,
    dayOf,
    maxAgeMs: config.refreshMs,
    async onNew(items) {
      const n = await syncTeachers(db, items);
      if (n) console.log(`people: ${n} teachers added from the schedule`);
    },
  });
  return { db, auth: createAuth(db), store, sync };
}
