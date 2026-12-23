// The tables of the database at DATABASE_URL, those that are not there yet, and the first admin (ADMIN_LOGIN and
// ADMIN_PASSWORD, when there is none and a password is given). Run at each publishing, before the build: without
// DATABASE_URL, or for a preview of a branch, there is nothing to do; a database out of reach does not stop the site from
// being published.  npm run migrate
import { config } from "../config.ts";
import { createAuth } from "../lib/auth.ts";
import { openPool } from "../lib/dbPool.ts";
import { errorText } from "../lib/sync.ts";

if (!config.databaseUrl || process.env.VERCEL_ENV === "preview") console.log("migrate: nothing to do");
else {
  const { db } = openPool(config.databaseUrl);
  try {
    await db.prepare();
    if (config.adminPassword) await createAuth(db).ensureAdmin(config.adminLogin, config.adminPassword);
    console.log("migrate: the tables are there");
  } catch (e) {
    console.error(`migrate: NOT done, the tables are as they were: ${errorText(e)}`);
  }
  await db.close();
}
