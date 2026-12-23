// The service's addresses:
//
//   GET  /api/health          how the service and its copy are doing
//   GET  /api/schedules       the whole schedule, as the classrooms service gives it (a list)
//   GET  /api/rooms           the rooms: name and type
//   GET  /api/day?date=       one day's lessons (Yerevan time, default today): { date, rooms, lessons }
//   GET  /api/week?date=      Monday to Sunday of that day's week: { from, to, rooms, days: [{ date, lessons }] }
//   GET  /api/now             where every room stands now: what is on, what is next
//   GET  /api/history         the days that have a saved snapshot;  /api/history/:date  that day's snapshot
//   POST /api/refresh         take the schedule again now (needs REFRESH_TOKEN as `x-token`, if one is set)
//   … and the office's people, courses, attendance and accounts (lib/office.ts)
import express from "express";
import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import cors from "cors";
import { gzipSync } from "node:zlib";
import { allowedOrigin, config } from "./config.ts";
import type { Auth } from "./lib/auth.ts";
import { officeRouter } from "./lib/office.ts";
import { addDays, dayOf, isDayKey, onDay, roomsOf, statusAt, TZ } from "./lib/schedule.ts";
import type { Store } from "./lib/store.ts";
import { errorText } from "./lib/sync.ts";
import type { Sync } from "./lib/sync.ts";
import type { Db } from "./lib/types.ts";

const BAD_DATE = { error: "date must look like 2026-12-01" };

// Answers of a kilobyte and more go out gzipped (the whole schedule is ~190 KB of JSON, a tenth of that packed); the
// schedule's own list is packed once per copy, not per request.
function gzipJson(): RequestHandler {
  const packed = new WeakMap<object, Buffer>();
  return (req, res, next) => {
    res.json = (body: unknown) => {
      // (undefined for what JSON has no word for, whatever its type says)
      const text = JSON.stringify(body) as string | undefined;
      res.vary("Accept-Encoding");
      res.type("application/json");
      if (text === undefined || text.length < 1024 || !/\bgzip\b/.test(String(req.get("accept-encoding") || "")))
        return res.send(text === undefined ? "null" : text);
      const key = typeof body === "object" ? body : null;
      let zip = key ? packed.get(key) : undefined;
      if (!zip) {
        zip = gzipSync(text);
        if (key) packed.set(key, zip);
      }
      res.set("Content-Encoding", "gzip");
      return res.send(zip);
    };
    next();
  };
}

// Anything thrown on the way (a body that is not JSON, one too big, a mistake in a handler): said as JSON, nothing of
// the server's insides shown. (Express knows an error handler by its four arguments.)
function onError(err: { status?: number } | null | undefined, _req: Request, res: Response, _next: NextFunction): void {
  const given = err?.status ?? 0;
  const status = given >= 400 && given < 500 ? given : 500;
  if (status === 500) console.error(err);
  if (res.headersSent) {
    res.end();
    return;
  }
  res.status(status).json({
    error:
      status === 413
        ? "Слишком большой запрос"
        : status === 500
          ? "Ошибка сервера"
          : "Запрос не разобрать (нужен JSON)",
  });
}

export function createApp(sync: Sync, store: Store, db: Db, auth: Auth): Express {
  const { state } = sync;
  const app = express();
  app.set("trust proxy", 1); // (Render: the address is the visitor's)
  app.use(
    cors({
      origin(origin, cb) {
        cb(null, !origin || allowedOrigin(origin)); // (none: not a browser, curl or another server)
      },
    }),
  );
  app.disable("x-powered-by");
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-cache");
    res.set("X-Fetched-At", state.fetchedAt || "");
    next();
  });
  app.use("/api", gzipJson());

  const ready: RequestHandler = (_req, res, next) => {
    if (state.items.length) return next();
    res
      .status(503)
      .json({ error: "the schedule is not loaded yet, try again in a moment", lastError: state.lastError });
  };
  // the day asked for, today by default; null: it was not a day, and that is answered already
  const dateOf = (req: Request, res: Response): string | null => {
    const d = req.query.date ?? dayOf(new Date());
    if (isDayKey(d)) return d;
    res.status(400).json(BAD_DATE);
    return null;
  };

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: state.items.length > 0,
      entries: state.items.length,
      fetchedAt: state.fetchedAt,
      lastTry: state.lastTry,
      lastError: state.lastError,
      source: config.source,
      refreshMinutes: config.refreshMs / 60_000,
      timeZone: TZ,
    });
  });
  app.get("/api/schedules", ready, (_req, res) => {
    res.json(state.items);
  });
  app.get("/api/rooms", ready, (_req, res) => {
    res.json(roomsOf(state.items));
  });
  app.get("/api/day", ready, (req, res) => {
    const date = dateOf(req, res);
    if (!date) return;
    res.json({ date, rooms: roomsOf(state.items), lessons: onDay(state.items, date) });
  });
  app.get("/api/week", ready, (req, res) => {
    const date = dateOf(req, res);
    if (!date) return;
    const monday = addDays(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7));
    const days = Array.from({ length: 7 }, (_, k) => addDays(monday, k)).map(d => ({
      date: d,
      lessons: onDay(state.items, d),
    }));
    res.json({ from: monday, to: addDays(monday, 6), rooms: roomsOf(state.items), days });
  });
  app.get("/api/now", ready, (_req, res) => {
    res.json(statusAt(state.items));
  });
  app.get("/api/history", async (_req, res) => {
    res.json({ days: await store.days() });
  });
  app.get("/api/history/:date", async (req, res) => {
    const { date } = req.params;
    if (!isDayKey(date)) {
      res.status(400).json(BAD_DATE);
      return;
    }
    const snap = await store.snapshot(date);
    if (snap) res.json(snap);
    else res.status(404).json({ error: "no snapshot for that day" });
  });
  app.post("/api/refresh", async (req, res) => {
    if (config.token && req.get("x-token") !== config.token) {
      res.status(401).json({ error: "wrong or missing x-token" });
      return;
    }
    try {
      await sync.refresh();
      res.json({ ok: true, entries: state.items.length, fetchedAt: state.fetchedAt });
    } catch (e) {
      res.status(502).json({ ok: false, error: errorText(e) });
    }
  });
  app.use(
    "/api",
    officeRouter({
      db,
      auth,
      items: () => state.items,
      integrationKey: config.integrationKey,
      demo: config.demo,
    }),
  );
  app.use((_req, res) => {
    res.status(404).json({
      error: "no such address",
      try: ["/api/health", "/api/schedules", "/api/day", "/api/week", "/api/now", "/api/rooms", "/api/history"],
    });
  });
  app.use(onError);
  return app;
}
