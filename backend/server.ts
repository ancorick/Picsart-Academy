// The office's service on one's own machine (published, it is vercel.ts that starts it). Serves the site a copy of the
// Academy's classrooms schedule (https://classrooms.picsartacademy.am/api/schedules, taken again when it is some minutes
// old), the office's people, courses, attendance, accounts and characters, and who is looking at the map now.
//
//   config.ts   the settings (environment)
//   app.ts      the addresses
//   lib/        the schedule and its copy, the database, the accounts, the office, the map's viewers
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { openLocal } from "./lib/dbLocal.ts";
import { openPool } from "./lib/dbPool.ts";
import { createParts } from "./lib/parts.ts";

const db = config.databaseUrl ? openPool(config.databaseUrl).db : await openLocal(join(config.dataDir, "pg"));
await db.prepare();
const parts = createParts(db);

const first = await parts.auth.ensureAdmin(config.adminLogin, config.adminPassword);
if (first) {
  const file = resolve(config.dataDir, "admin-password.txt");
  writeFileSync(file, `login: ${first.login}\npassword: ${first.password}\n`);
  console.log(
    `the first admin: login "${first.login}", password "${first.password}" (also in ${file}; change it in the panel)`,
  );
}
createApp(parts).listen(config.port, () =>
  console.log(
    `the office's service on http://localhost:${config.port}  (${config.databaseUrl ? "DATABASE_URL" : `data in ${config.dataDir}`})`,
  ),
);
// (at hand before the first page asks)
await parts.sync.items();
// and again and again with no page open: a new teacher is let in by it (lib/office/join.ts). The published service, asleep
// between requests, is asked by its host's timer (../vercel.json, `schedules`).
setInterval(() => void parts.sync.refresh().catch(() => {}), config.refreshMs); // (a failure is in the log already)
