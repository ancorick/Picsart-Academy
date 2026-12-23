// The office's service. Keeps its own copy of the Academy's classrooms schedule (refreshed from
// https://classrooms.picsartacademy.am/api/schedules every few minutes, saved on disk) and serves it to the site,
// with the office's people, courses, attendance and accounts, and who is looking at the map now.
//
//   config.ts   the settings (environment)
//   app.ts      the addresses
//   lib/        the schedule and its copy, the database, the accounts, the office, the map's viewers (WS /api/live)
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createApp } from "./app.ts";
import { allowedOrigin, config } from "./config.ts";
import { createAuth } from "./lib/auth.ts";
import { openDb } from "./lib/db.ts";
import { syncTeachers } from "./lib/office.ts";
import { dayOf } from "./lib/schedule.ts";
import { createStore } from "./lib/store.ts";
import { createSync } from "./lib/sync.ts";
import { attachViewers } from "./lib/viewers.ts";

const store = createStore(config.dataDir, config.historyDays);
const db = openDb(config.dataDir);
const auth = createAuth(db);

const first = auth.ensureAdmin(config.adminLogin, config.adminPassword);
if (first) {
  const file = resolve(config.dataDir, "admin-password.txt");
  writeFileSync(file, `login: ${first.login}\npassword: ${first.password}\n`);
  console.log(
    `the first admin: login "${first.login}", password "${first.password}" (also in ${file}; change it in the panel)`,
  );
}

const sync = createSync({
  source: config.source,
  store,
  dayOf,
  intervalMs: config.refreshMs,
  onItems: items => {
    const n = syncTeachers(db, items);
    if (n) console.log(`people: ${n} teachers added from the schedule`);
  },
});
await sync.start();

const server = createApp(sync, store, db, auth).listen(config.port, () =>
  console.log(`schedule service on http://localhost:${config.port}  (data in ${config.dataDir})`),
);
// (the map's viewers: a browser's page of an allowed site only, lib/viewers.ts)
attachViewers(server, { allowed: origin => !!origin && allowedOrigin(origin), max: config.viewersMax });
