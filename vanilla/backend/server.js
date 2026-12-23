// The office's schedule service. Keeps its own copy of the Academy's classrooms schedule (refreshed from
// https://classrooms.picsartacademy.am/api/schedules every few minutes, saved on disk) and serves it to the site.
//
//   GET  /api/health          how the service and its copy are doing
//   GET  /api/schedules       the whole schedule, as the classrooms service gives it (a list)
//   GET  /api/rooms           the rooms: name and type
//   GET  /api/day?date=       one day's lessons (Yerevan time, default today): { date, rooms, lessons }
//   GET  /api/week?date=      Monday to Sunday of that day's week: { days: [{ date, lessons }], rooms }
//   GET  /api/now             where every room stands now: what is on, what is next
//   GET  /api/history         the days that have a saved snapshot;  /api/history/:date  that day's snapshot
//   POST /api/refresh         take the schedule again now (needs REFRESH_TOKEN as `x-token`, if one is set)
//   WS   /api/live            who is looking at the map now: a dot each, and how many (lib/viewers.js; nobody is known)
//   … and the office's people, courses, attendance and accounts (lib/office.js; the database: lib/db.js)
//
// Settings (environment): PORT (3001), SOURCE_URL, DATA_DIR (./data), REFRESH_MINUTES (5), HISTORY_DAYS (60),
// CORS_ORIGINS (comma list of sites allowed to read it; default: localhost on any port; `*` for everybody),
// REFRESH_TOKEN; ADMIN_LOGIN / ADMIN_PASSWORD (the first admin, made when there is none; without a password one is made
// up, printed once and written to DATA_DIR/admin-password.txt), INTEGRATION_KEY (for parent sites' /api/import/*),
// DEMO_LOGIN (on unless "0": the panel's "quick way in" button signs anybody in as the first admin, for the demo; turn it
// off with DEMO_LOGIN=0 once real people's data is kept), VIEWERS_MAX (how many may be on /api/live at once: 200; 0
// turns it off).
import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { createStore } from "./lib/store.js";
import { createSync } from "./lib/sync.js";
import { openDb } from "./lib/db.js";
import { createAuth } from "./lib/auth.js";
import { officeRouter, syncTeachers } from "./lib/office.js";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dayOf, addDays, isDayKey, onDay, roomsOf, statusAt, TZ } from "./lib/schedule.js";
import { attachViewers } from "./lib/viewers.js";

const here = dirname(fileURLToPath(import.meta.url));
const env = process.env;
const config = {
  port: +env.PORT || 3001,
  source: env.SOURCE_URL || "https://classrooms.picsartacademy.am/api/schedules",
  dataDir: resolve(env.DATA_DIR || resolve(here, "data")),
  refreshMs: Math.max(1, +env.REFRESH_MINUTES || 5) * 60_000,
  historyDays: +env.HISTORY_DAYS || 60,
  origins: (env.CORS_ORIGINS || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean),
  token: env.REFRESH_TOKEN || "",
  integrationKey: env.INTEGRATION_KEY || "",
  demo: env.DEMO_LOGIN !== "0",
  viewersMax:
    env.VIEWERS_MAX === undefined || env.VIEWERS_MAX === "" ? 200 : Math.max(0, Math.floor(+env.VIEWERS_MAX) || 0),
};
// a site allowed to read the service: one of CORS_ORIGINS (`*`: any), or localhost on any port
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
const allowedOrigin = origin => config.origins.includes("*") || config.origins.includes(origin) || LOCAL.test(origin);

export function createApp(sync, store, db, auth) {
  const app = express();
  app.set("trust proxy", 1); // (Render: the address is the visitor's)
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin) return cb(null, true); // not a browser (curl, another server)
        cb(null, allowedOrigin(origin));
      },
    }),
  );
  app.disable("x-powered-by");
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-cache");
    res.set("X-Fetched-At", sync.state.fetchedAt || "");
    next();
  });
  // Answers of a kilobyte and more go out gzipped (the whole schedule is ~190 KB of JSON, a tenth of that packed); the
  // schedule's own list is packed once per copy, not per request.
  const packed = new WeakMap();
  app.use("/api", (req, res, next) => {
    res.json = body => {
      const text = JSON.stringify(body);
      res.vary("Accept-Encoding");
      res.type("application/json");
      if (text === undefined || text.length < 1024 || !/\bgzip\b/.test(String(req.get("accept-encoding") || "")))
        return res.send(text === undefined ? "null" : text);
      const keyed = body !== null && typeof body === "object";
      let zip = keyed ? packed.get(body) : null;
      if (!zip) {
        zip = gzipSync(text);
        if (keyed) packed.set(body, zip);
      }
      res.set("Content-Encoding", "gzip");
      return res.send(zip);
    };
    next();
  });
  const ready = (req, res, next) =>
    sync.state.items.length
      ? next()
      : res
          .status(503)
          .json({ error: "the schedule is not loaded yet, try again in a moment", lastError: sync.state.lastError });
  const dateOf = (req, res) => {
    const d = req.query.date ?? dayOf(new Date());
    if (!isDayKey(d)) {
      res.status(400).json({ error: "date must look like 2026-12-01" });
      return null;
    }
    return d;
  };

  app.get("/api/health", (req, res) =>
    res.json({
      ok: sync.state.items.length > 0,
      entries: sync.state.items.length,
      fetchedAt: sync.state.fetchedAt,
      lastTry: sync.state.lastTry,
      lastError: sync.state.lastError,
      source: config.source,
      refreshMinutes: config.refreshMs / 60_000,
      timeZone: TZ,
    }),
  );
  app.get("/api/schedules", ready, (req, res) => res.json(sync.state.items));
  app.get("/api/rooms", ready, (req, res) => res.json(roomsOf(sync.state.items)));
  app.get("/api/day", ready, (req, res) => {
    const date = dateOf(req, res);
    if (!date) return;
    res.json({ date, rooms: roomsOf(sync.state.items), lessons: onDay(sync.state.items, date) });
  });
  app.get("/api/week", ready, (req, res) => {
    const date = dateOf(req, res);
    if (!date) return;
    const monday = addDays(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7));
    const days = Array.from({ length: 7 }, (_, k) => addDays(monday, k)).map(d => ({
      date: d,
      lessons: onDay(sync.state.items, d),
    }));
    res.json({ from: days[0].date, to: days[6].date, rooms: roomsOf(sync.state.items), days });
  });
  app.get("/api/now", ready, (req, res) => res.json(statusAt(sync.state.items)));
  app.get("/api/history", async (req, res) => res.json({ days: await store.days() }));
  app.get("/api/history/:date", async (req, res) => {
    if (!isDayKey(req.params.date)) return res.status(400).json({ error: "date must look like 2026-12-01" });
    const snap = await store.snapshot(req.params.date);
    snap ? res.json(snap) : res.status(404).json({ error: "no snapshot for that day" });
  });
  app.post("/api/refresh", async (req, res) => {
    if (config.token && req.get("x-token") !== config.token)
      return res.status(401).json({ error: "wrong or missing x-token" });
    try {
      await sync.refresh();
      res.json({ ok: true, entries: sync.state.items.length, fetchedAt: sync.state.fetchedAt });
    } catch (e) {
      res.status(502).json({ ok: false, error: String(e.message || e) });
    }
  });
  if (db)
    app.use(
      "/api",
      officeRouter({
        db,
        auth,
        items: () => sync.state.items,
        integrationKey: config.integrationKey,
        demo: config.demo,
      }),
    );
  app.use((req, res) =>
    res.status(404).json({
      error: "no such address",
      try: ["/api/health", "/api/schedules", "/api/day", "/api/week", "/api/now", "/api/rooms", "/api/history"],
    }),
  );
  // anything thrown on the way (a body that is not JSON, one too big, a mistake in a handler): said as JSON, nothing of
  // the server's insides shown
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err && err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    if (res.headersSent) return res.end();
    res.status(status).json({
      error:
        status === 413
          ? "Слишком большой запрос"
          : status === 500
            ? "Ошибка сервера"
            : "Запрос не разобрать (нужен JSON)",
    });
  });
  return app;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const store = createStore(config.dataDir, config.historyDays);
  const db = openDb(config.dataDir),
    auth = createAuth(db);
  const first = auth.ensureAdmin(env.ADMIN_LOGIN || "admin", env.ADMIN_PASSWORD || "");
  if (first) {
    writeFileSync(
      resolve(config.dataDir, "admin-password.txt"),
      `login: ${first.login}
password: ${first.password}
`,
    );
    console.log(
      `the first admin: login "${first.login}", password "${first.password}" (also in ${resolve(config.dataDir, "admin-password.txt")}; change it in the panel)`,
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
  // (the map's viewers: a browser's page of an allowed site only, lib/viewers.js)
  attachViewers(server, { allowed: origin => !!origin && allowedOrigin(origin), max: config.viewersMax });
}
