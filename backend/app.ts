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
//   POST /api/live            who is looking at the map now (lib/viewers.ts)
//   … and the office's people, courses, attendance, accounts and characters (lib/office.ts)
import express from "express";
import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import cors from "cors";
import { gzipSync } from "node:zlib";
import { allowedOrigin, config } from "./config.ts";
import type { Auth } from "./lib/auth.ts";
import type { Db } from "./lib/db.ts";
import { forAll } from "./lib/forAll.ts";
import { officeRouter } from "./lib/office.ts";
import { step } from "./lib/office/input.ts";
import { addDays, dayOf, isDayKey, onDay, roomsOf, statusAt, TZ } from "./lib/schedule.ts";
import type { Store } from "./lib/store.ts";
import { errorText } from "./lib/sync.ts";
import type { Sync } from "./lib/sync.ts";
import type { ScheduleItem } from "./lib/types.ts";
import { createViewers, type Shared } from "./lib/viewers.ts";

const BAD_DATE = { error: "date must look like 2026-12-01" };
/** how long the schedule may be given without asking the service, seconds; an hour more while a new one is asked for */
const SCHEDULE_S = 600,
  SCHEDULE_LATE_S = 3600,
  /** nobody's token asked for: the classrooms service is not asked more often than this for a passer-by */
  REFRESH_MS = 60_000;

/** Throws away the copies of the answers that are the same for everybody (lib/forAll.ts). */
export type Purge = () => Promise<void>;
export interface AppParts {
  sync: Sync;
  store: Store;
  db: Db;
  auth: Auth;
  purge?: Purge;
  /** false: the host packs the answers itself */
  packs?: boolean;
  /** the memory in common of the service's copies, where there are several */
  shared?: Shared;
}

// How JSON is sent. Answers of a kilobyte and more go out gzipped (the whole schedule is ~190 KB of JSON, a tenth of that
// packed), the schedule's own list packed once per copy, not per request; not where the host packs them itself.
// And a change made through the service is told of (`purge`) before its answer goes out: who asks right after it is not
// given the old one. It is told of after a mistake too: something may have been written before it.
function sendJson(packs: boolean, purge: Purge): RequestHandler {
  const packed = new WeakMap<object, Buffer>();
  return (req, res, next) => {
    const send = (body: unknown): Response => {
      // (undefined for what JSON has no word for, whatever its type says)
      const text = (JSON.stringify(body) as string | undefined) ?? "null";
      res.type("application/json");
      if (!packs) return res.send(text);
      res.vary("Accept-Encoding");
      if (text.length < 1024 || !/\bgzip\b/.test(String(req.get("accept-encoding") || ""))) return res.send(text);
      const key = typeof body === "object" ? body : null;
      let zip = key ? packed.get(key) : undefined;
      if (!zip) {
        zip = gzipSync(text);
        if (key) packed.set(key, zip);
      }
      res.set("Content-Encoding", "gzip");
      return res.send(zip);
    };
    const changes = !["GET", "HEAD", "OPTIONS"].includes(req.method) && !/^\/(auth|live|member|refresh)\b/.test(req.path);
    res.json = changes
      ? body => {
          purge()
            .catch(e => console.error(`the host's copies are not thrown away: ${errorText(e)}`))
            .finally(() => send(body));
          return res;
        }
      : send;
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

export function createApp({ sync, store, db, auth, purge = async () => {}, packs = true, shared }: AppParts): Express {
  const { state } = sync;
  const app = express();
  app.set("trust proxy", 1); // (behind the host: the address is the visitor's)
  app.use(
    cors({
      origin(origin, cb) {
        cb(null, !origin || allowedOrigin(origin)); // (none: not a browser, curl or another server)
      },
      maxAge: 86_400,
    }),
  );
  app.disable("x-powered-by");
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-cache");
    next();
  });
  app.use("/api", sendJson(packs, purge));

  // with the schedule at hand; without one it is answered here
  const ready = (f: (items: ScheduleItem[], req: Request, res: Response) => void): RequestHandler =>
    step(async (req, res) => {
      const items = await sync.items();
      res.set("X-Fetched-At", state.fetchedAt || "");
      if (items.length) f(items, req, res);
      else
        res.status(503).json({ error: "there is no schedule yet, try again in a moment", lastError: state.lastError });
    });
  // the day asked for, today by default; null: it was not a day, and that is answered already
  const dateOf = (req: Request, res: Response): string | null => {
    const d = req.query.date ?? dayOf(new Date());
    if (isDayKey(d)) return d;
    res.status(400).json(BAD_DATE);
    return null;
  };

  app.get(
    "/api/health",
    step(async (_req, res) => {
      const entries = (await sync.items()).length;
      res.json({
        ok: entries > 0,
        entries,
        fetchedAt: state.fetchedAt,
        lastTry: state.lastTry,
        lastError: state.lastError,
        source: config.source,
        refreshMinutes: config.refreshMs / 60_000,
        timeZone: TZ,
      });
    }),
  );
  app.get(
    "/api/schedules",
    ready((items, _req, res) => {
      forAll(res, SCHEDULE_S, SCHEDULE_LATE_S);
      res.json(items);
    }),
  );
  app.get(
    "/api/rooms",
    ready((items, _req, res) => void res.json(roomsOf(items))),
  );
  app.get(
    "/api/day",
    ready((items, req, res) => {
      const date = dateOf(req, res);
      if (date) res.json({ date, rooms: roomsOf(items), lessons: onDay(items, date) });
    }),
  );
  app.get(
    "/api/week",
    ready((items, req, res) => {
      const date = dateOf(req, res);
      if (!date) return;
      const monday = addDays(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7));
      const days = Array.from({ length: 7 }, (_, k) => addDays(monday, k)).map(d => ({
        date: d,
        lessons: onDay(items, d),
      }));
      res.json({ from: monday, to: addDays(monday, 6), rooms: roomsOf(items), days });
    }),
  );
  app.get(
    "/api/now",
    ready((items, _req, res) => void res.json(statusAt(items))),
  );
  app.get(
    "/api/history",
    step(async (_req, res) => void res.json({ days: await store.days() })),
  );
  app.get(
    "/api/history/:date",
    step(async (req, res) => {
      const date = req.params.date ?? "";
      if (!isDayKey(date)) {
        res.status(400).json(BAD_DATE);
        return;
      }
      const snap = await store.snapshot(date);
      if (snap) res.json(snap);
      else res.status(404).json({ error: "no snapshot for that day" });
    }),
  );
  app.post(
    "/api/refresh",
    step(async (req, res) => {
      const timer = !!config.cronSecret && req.get("authorization") === `Bearer ${config.cronSecret}`;
      if (config.token && req.get("x-token") !== config.token && !timer) {
        res.status(401).json({ error: "wrong or missing x-token" });
        return;
      }
      try {
        if (config.token || timer || state.lastError || sync.triedMs() > REFRESH_MS) await sync.refresh();
        res.json({ ok: true, entries: state.items.length, fetchedAt: state.fetchedAt });
      } catch (e) {
        res.status(502).json({ ok: false, error: errorText(e) });
      }
    }),
  );

  // (sent as plain text, whatever it says of itself: such a request asks no leave of the browser first, which would be one
  // more to answer each time)
  const viewers = createViewers({ max: config.viewersMax, shared });
  app.post("/api/live", express.text({ type: () => true, limit: 512 }), async (req, res) => {
    const from = req.get("origin");
    if (!config.viewersMax) return void res.status(404).json({ error: "the viewers are off" });
    // (a page of the service's own site, or of an allowed one, only)
    if (!from || (from !== `https://${req.get("host")}` && !allowedOrigin(from)))
      return void res.status(403).json({ error: "not from this site" });
    let said: unknown;
    try {
      said = JSON.parse(String(req.body));
    } catch {
      said = null;
    }
    const seen = await viewers(said);
    if (seen === "full") res.status(503).json({ error: "too many viewers" });
    else if (seen) res.json(seen);
    else res.status(400).json({ error: "not the viewers' talk" });
  });
  app.use(
    "/api",
    officeRouter({
      db,
      auth,
      items: sync.items,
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
