// The service's settings, read from the environment once at the start:
//   PORT (3001), SOURCE_URL, DATA_DIR (./data), REFRESH_MINUTES (5), HISTORY_DAYS (60)
//   CORS_ORIGINS    comma list of sites allowed to read it; default: localhost on any port; `*` for everybody
//   REFRESH_TOKEN   asked for by POST /api/refresh as `x-token`, if set
//   ADMIN_LOGIN / ADMIN_PASSWORD   the first admin, made when there is none; without a password one is made up, printed
//                   once and written to DATA_DIR/admin-password.txt
//   INTEGRATION_KEY for parent sites' /api/import/*
//   DEMO_LOGIN      on unless "0": the panel's "quick way in" button signs anybody in as the first admin, for the demo;
//                   to be turned off once real people's data is kept
//   VIEWERS_MAX     how many may be on /api/live at once: 200; 0 turns it off
import { resolve } from "node:path";

const env = process.env;

export const config = {
  port: Number(env.PORT) || 3001,
  source: env.SOURCE_URL || "https://classrooms.picsartacademy.am/api/schedules",
  dataDir: resolve(env.DATA_DIR || resolve(import.meta.dirname, "data")),
  refreshMs: Math.max(1, Number(env.REFRESH_MINUTES) || 5) * 60_000,
  historyDays: Number(env.HISTORY_DAYS) || 60,
  origins: (env.CORS_ORIGINS || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean),
  token: env.REFRESH_TOKEN || "",
  adminLogin: env.ADMIN_LOGIN || "admin",
  adminPassword: env.ADMIN_PASSWORD || "",
  integrationKey: env.INTEGRATION_KEY || "",
  demo: env.DEMO_LOGIN !== "0",
  // (0 is an answer of its own here, so only an empty one is the default)
  viewersMax: env.VIEWERS_MAX ? Math.max(0, Math.floor(Number(env.VIEWERS_MAX)) || 0) : 200,
};

// a site allowed to read the service: one of CORS_ORIGINS (`*`: any), or localhost on any port
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
export const allowedOrigin = (origin: string): boolean =>
  config.origins.includes("*") || config.origins.includes(origin) || LOCAL.test(origin);
