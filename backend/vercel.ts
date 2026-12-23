// The published service: a function of Vercel's beside the site, at its address /service (../api/service.mjs), started when
// somebody asks and put to sleep after. The database is Neon's (DATABASE_URL, set by Neon's integration with Vercel); its
// tables are made at each publishing by tools/migrate.ts.
import { attachDatabasePool, dangerouslyDeleteByTag } from "@vercel/functions";
import express from "express";
import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { openPool } from "./lib/dbPool.ts";
import { TAG } from "./lib/forAll.ts";
import { createParts } from "./lib/parts.ts";

if (!config.databaseUrl) throw new Error("DATABASE_URL is not set");
const { db, pool } = openPool(config.databaseUrl);
attachDatabasePool(pool);

const host = express();
host.disable("x-powered-by");
host.use("/service", createApp({ ...createParts(db), purge: () => dangerouslyDeleteByTag(TAG), packs: false }));
export default host;
