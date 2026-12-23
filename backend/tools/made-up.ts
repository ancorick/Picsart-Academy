// What the checks share (check.ts, and the site's own: frontend/tools): a made-up schedule served from this computer in place of the
// Academy's classrooms service, and starting the service on a free port with a data folder of its own.
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import type { ScheduleItem } from "../lib/types.ts";

export const sleep = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

const DAY = 86_400_000;
const FIRST = Date.parse("2026-09-01T00:00:00Z");
// (Yerevan is four hours ahead of UTC all the year round)
const at = (day: number, hours: number) => new Date(day + (hours - 4) * 3600_000).toISOString();

/** The made-up schedule: the same at every call of one day. More than one page of it (500), with the oddities the real
 * one has: extra spaces, no teacher, no group, dates that are not dates, the same entry twice. */
export function madeUpSchedule(): ScheduleItem[] {
  const out: ScheduleItem[] = [];
  const ahead = Math.floor(Date.now() / DAY) * DAY + 120 * DAY;
  const room = (k: number) => ({ roomName: `Room ${k % 14}`, roomType: k % 14 > 10 ? "Meeting" : "Classroom" });
  const teacher = (k: number) => (k % 5 === 0 ? `Teacher  ${k} Петросян ` : `Teacher ${k} Հակոբյան`);
  const kind = (k: number) => (k % 3 ? "Student" : "Employee");
  // forty courses, two entries each: every weekday has lessons; every eighth course is over
  for (let k = 0; k < 40; k++)
    for (const half of [0, 1]) {
      const from = 9 + ((k + half) % 11);
      out.push({
        _id: `course-${k}-${half}`,
        ...room(k + half),
        studentEmployment: kind(k),
        group: k % 7 === 0 ? ` Group   ${k}` : `Group ${k}`,
        teacher: teacher(k % 26),
        startDate: at(FIRST + (k % 9) * DAY, from),
        endDate: at(k % 8 === 7 ? Date.parse("2026-11-30T00:00:00Z") : ahead + k * DAY, from + 1.5),
        repeatDays: half ? ["Tue", "Thu", "Sat"] : ["Mon", "Wed", "Fri"],
        isOneTime: false,
      });
    }
  // and one-time events of the autumn
  for (let k = 0; k < 440; k++) {
    const day = FIRST + (k % 100) * DAY,
      from = 8 + (k % 12);
    out.push({
      _id: `event-${k}`,
      ...room(k * 3),
      studentEmployment: kind(k),
      group: k % 4 ? `Event ${k % 6}` : "",
      teacher: k % 4 ? (k % 6 ? teacher(k % 26) : "Students") : "",
      startDate: at(day, from),
      endDate: at(day, from + 1),
      repeatDays: [],
      isOneTime: true,
    });
  }
  const one = { studentEmployment: "Student", repeatDays: ["Thu"], isOneTime: false };
  const odd = { ...one, startDate: at(FIRST, 10), endDate: at(ahead, 11) };
  out.push(
    { ...odd, _id: "odd-no-room", group: "Group 1", teacher: "Teacher 1 Հակոբյան" },
    { ...odd, _id: "odd-name", ...room(2), group: "constructor", teacher: "Teacher 2 Հակոբյան" },
    { ...odd, _id: "odd-slash", ...room(3), group: "UI/UX 100% & more?", teacher: "Teacher 3 Հակոբյան" },
    { ...odd, _id: "odd-bare", ...room(4) },
    { ...odd, _id: "odd-teacher", ...room(9), group: "Group 2", teacher: " Гоар  Учитель" },
    { ...odd, _id: "odd-dates", ...room(5), group: "Dateless", startDate: "soon", endDate: "later" },
    { ...odd, _id: "odd-back", ...room(6), group: "Backwards", startDate: at(FIRST, 15), endDate: at(ahead, 12) },
    { ...odd, _id: "course-1-0", ...room(7), group: "The same again" },
    { ...odd, _id: "", ...room(8), group: "No id" },
  );
  return out;
}

export type SourceMode = "good" | "grown" | "error" | "notList" | "empty" | "notJson" | "gone";
export interface Source {
  url: string;
  /** what it answers from now on */
  mode: SourceMode;
  close(): void;
}
/** The classrooms service's stand-in. */
export async function startSource(mode: SourceMode = "good"): Promise<Source> {
  const items = madeUpSchedule();
  const grown: ScheduleItem = {
    ...items[0]!,
    _id: "new-one",
    group: "Group new",
    teacher: "Newcomer Teacher",
  };
  const answer: RequestListener = (req, res) => {
    const ask = new URL(req.url ?? "/", "http://source").searchParams;
    const page = Number(ask.get("page")),
      limit = Number(ask.get("limit"));
    if (source.mode === "gone") return void req.socket.destroy();
    res.setHeader("content-type", "application/json");
    if (source.mode === "error") return void res.writeHead(500).end("{}");
    if (source.mode === "notJson") return void res.end("<html>");
    if (source.mode === "notList") return void res.end('{"items":[]}');
    const list = source.mode === "empty" ? [] : source.mode === "grown" ? [...items, grown] : items;
    res.end(JSON.stringify(list.slice((page - 1) * limit, page * limit)));
  };
  const server = createServer(answer);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const source: Source = {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/schedules`,
    mode,
    close() {
      server.close();
      server.closeAllConnections();
    },
  };
  return source;
}

async function freePort(): Promise<number> {
  const server = createServer().listen(0);
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, "close");
  return port;
}

export interface Service {
  port: number;
  /** what it has written so far */
  log(): string;
  stop(): Promise<void>;
}
/** The service's own settings: none of them is taken from this shell. */
const SETTINGS = [
  "PORT",
  "SOURCE_URL",
  "DATABASE_URL",
  "DATA_DIR",
  "REFRESH_MINUTES",
  "HISTORY_DAYS",
  "CORS_ORIGINS",
  "REFRESH_TOKEN",
  "ADMIN_LOGIN",
  "ADMIN_PASSWORD",
  "TEACHER_PASSWORD",
  "CRON_SECRET",
  "INTEGRATION_KEY",
  "DEMO_LOGIN",
  "VIEWERS_MAX",
];
const running = new Set<ChildProcess>();
process.on("exit", () => running.forEach(p => p.kill()));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => process.exit(1));

/** Starts the service that lies in `dir` (server.ts, or server.js) and waits until it has tried to take the schedule. */
export async function startService(dir: string, settings: Record<string, string>): Promise<Service> {
  const entry = ["server.ts", "server.js"].find(name => existsSync(join(dir, name)));
  if (!entry) throw new Error(`no server.ts or server.js in ${dir}`);
  const port = await freePort();
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const name of SETTINGS) delete env[name];
  const p = spawn(process.execPath, [entry], {
    cwd: dir,
    env: { ...env, ...settings, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  running.add(p);
  let text = "",
    ended = false;
  p.stdout.on("data", (d: Buffer) => (text += d));
  p.stderr.on("data", (d: Buffer) => (text += d));
  p.on("exit", () => {
    ended = true;
    running.delete(p);
  });
  const service: Service = {
    port,
    log: () => text,
    async stop() {
      if (ended) return;
      p.kill();
      await once(p, "exit");
    },
  };
  const read = async (path: string) =>
    (await (await fetch(`http://127.0.0.1:${port}${path}`)).json()) as {
      ok?: boolean;
      lastError?: string | null;
      days?: string[];
    };
  for (let k = 0; k < 150 && !ended; k++) {
    try {
      const h = await read("/api/health");
      // (failed: that is it; taken: once it is on the disk too)
      if (h.lastError || (h.ok && (await read("/api/history")).days?.length)) return service;
    } catch {
      /* not up yet */
    }
    await sleep(100);
  }
  await service.stop();
  throw new Error(`the service in ${dir} did not start:\n${text}`);
}
