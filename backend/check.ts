// A look that the service works: starts it on a free port with a temporary data folder and a made-up schedule (nothing
// is asked from the network), asks every address once.  npm run check
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebSocket } from "ws";
import type { AccountRole, DayLesson } from "./lib/types.ts";
import { sleep, startService, startSource } from "./tools/made-up.ts";

interface Named {
  id: string;
  name: string;
}
interface Course {
  key: string;
  teachers: string[];
}
interface Login {
  token: string;
  account: { role: AccountRole };
}
interface Counts {
  expected: number | null;
  present: number | null;
}
interface Office {
  staff: { name: string; roleLabel: string }[];
  groups: Record<string, Counts>;
  says: Record<string, string>;
}
interface Say {
  name: string;
  text: string;
  until: string;
}
interface Day {
  date: string;
  lessons: DayLesson[];
}
type Dot = [id: number, x: number, y: number];
type Told =
  | { t: "hi"; id: number; n: number }
  | { t: "n"; n: number }
  | { t: "at"; f: number; l: Dot[] }
  | { t: "gone"; id: number };

let fails = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  console.log(`${cond ? "ok  " : "FAIL"} ${name} ${extra}`);
  if (!cond) fails++;
};
const dir = mkdtempSync(join(tmpdir(), "sched-")),
  source = await startSource();
const service = await startService(import.meta.dirname, {
  SOURCE_URL: source.url,
  DATA_DIR: dir,
  ADMIN_PASSWORD: "check-admin-pw",
  DEMO_LOGIN: "1",
  INTEGRATION_KEY: "check-key",
});
const base = `http://127.0.0.1:${service.port}`;
try {
  const get = async <T>(path: string) => {
    const r = await fetch(base + path);
    return { status: r.status, body: (await r.json()) as T, headers: r.headers };
  };
  const all = await get<unknown[]>("/api/schedules");
  ok("schedules", all.status === 200 && all.body.length > 300, `${all.body.length} entries`);
  const day = await get<Day>("/api/day?date=2026-11-26");
  ok("day", day.status === 200 && day.body.lessons.length > 0, `${day.body.lessons.length} lessons`);
  const week = await get<{ from: string; to: string; days: Day[] }>("/api/week?date=2026-11-26");
  ok("week", week.body.days.length === 7 && week.body.from === "2026-11-23", `${week.body.from}..${week.body.to}`);
  const now = await get<{ rooms: { now: DayLesson | null }[] }>("/api/now");
  ok(
    "now",
    Array.isArray(now.body.rooms) && now.body.rooms.length > 5,
    `${now.body.rooms.filter(r => r.now).length} rooms busy`,
  );
  ok("rooms", (await get<unknown[]>("/api/rooms")).body.length > 5);
  ok("bad date", (await get("/api/day?date=abc")).status === 400);
  ok("unknown address", (await get("/api/nothing")).status === 404);
  const history = await get<{ days: string[] }>("/api/history");
  ok("history", history.body.days.length === 1, history.body.days.join(","));
  const cors = await fetch(`${base}/api/now`, { headers: { origin: "http://localhost:3000" } });
  ok("cors for localhost", cors.headers.get("access-control-allow-origin") === "http://localhost:3000");
  const evil = await fetch(`${base}/api/now`, { headers: { origin: "https://example.com" } });
  ok("no cors for strangers", !evil.headers.get("access-control-allow-origin"));
  // the office: accounts, people, courses, attendance, the map's numbers, parent sites
  const call = async <T>(
    method: string,
    path: string,
    body?: unknown,
    token?: string,
    extra: Record<string, string> = {},
  ) => {
    const r = await fetch(base + path, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...extra },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: (await r.json().catch(() => null)) as T | null };
  };
  ok("people need a login", (await call("GET", "/api/people")).status === 401);
  ok("wrong password", (await call("POST", "/api/auth/login", { login: "admin", password: "nope" })).status === 401);
  const adm = (await call<Login>("POST", "/api/auth/login", { login: "admin", password: "check-admin-pw" })).body;
  ok("admin login", !!adm?.token);
  const A = adm?.token ?? "";
  ok(
    "demo login",
    (await call<Login>("POST", "/api/auth/demo")).body?.account?.role === "admin" &&
      (await get<{ demo: boolean }>("/api/meta")).body.demo === true,
  );
  const staff = await call("POST", "/api/people", { name: "Anna HR", kind: "staff", role: "hr", floor: 2 }, A);
  ok("add staff", staff.status === 201);
  const teachers = (await call<Named[]>("GET", "/api/people?kind=teacher", undefined, A)).body ?? [];
  ok("teachers from the schedule", teachers.length > 10, `${teachers.length}`);
  const office = (await call<Office>("GET", "/api/office?date=2026-11-26")).body;
  ok("office staff", !!office?.staff.some(p => p.name === "Anna HR" && p.roleLabel === "HR"));
  const courses = (await call<Course[]>("GET", "/api/courses?all=1", undefined, A)).body ?? [];
  ok("courses", courses.length > 20, `${courses.length}`);
  const today = (await get<Day>("/api/day?date=2026-11-26")).body.lessons.find(
    l => l.teacher && l.group && l.teacher !== "Students",
  );
  if (!today?.group || !today.teacher) throw new Error("no lesson with a teacher and a group");
  const group = today.group.trim().split(/\s+/).join(" "),
    g = encodeURIComponent(group);
  ok("set expected", (await call<Counts>("PATCH", `/api/courses/${g}`, { expected: 37 }, A)).body?.expected === 37);
  const st = await call("POST", `/api/courses/${g}/students`, { name: "Student One" }, A);
  ok("enroll a new student", st.status === 201);
  const name = today.teacher.trim().split(/\s+/).join(" "),
    tp = teachers.find(p => p.name === name);
  if (!tp) throw new Error(`${name} is not among the people`);
  ok(
    "teacher account",
    (
      await call(
        "POST",
        "/api/accounts",
        { login: "teach1", password: "teacher-pw-1", role: "teacher", personId: tp.id },
        A,
      )
    ).status === 201,
  );
  const T =
    (await call<Login>("POST", "/api/auth/login", { login: "teach1", password: "teacher-pw-1" })).body?.token ?? "";
  const mine = (await call<Course[]>("GET", "/api/courses?all=1", undefined, T)).body ?? [];
  ok("teacher sees own groups", mine.length >= 1 && mine.length < courses.length, `${mine.length}`);
  const other = courses.find(c => !c.teachers.includes(tp.name));
  ok(
    "not another teacher's group",
    (await call("PUT", `/api/attendance/${encodeURIComponent(other?.key ?? "")}/2026-11-26`, { present: 3 }, T))
      .status === 403,
  );
  ok(
    "teacher marks present",
    (await call<Counts>("PUT", `/api/attendance/${g}/2026-11-26`, { present: 21 }, T)).body?.present === 21,
  );
  ok("teacher may not add staff", (await call("POST", "/api/people", { name: "X", kind: "staff" }, T)).status === 403);
  const office2 = (await call<Office>("GET", "/api/office?date=2026-11-26")).body;
  ok("map numbers", office2?.groups[group]?.present === 21 && office2.groups[group]?.expected === 37);
  // the line over a teacher's character
  ok("say needs a login", (await call<Say>("PUT", "/api/say", { text: "hi" })).status === 401);
  ok(
    "teacher says",
    (await call<Say>("PUT", "/api/say", { text: "  Сегодня   без домашки  ", name: "Somebody Else" }, T)).body?.name ===
      tp.name,
  );
  ok(
    "say on the map",
    (await call<Office>("GET", "/api/office")).body?.says[tp.name] === "Сегодня без домашки" &&
      (await call<Say>("GET", "/api/say", undefined, T)).body?.text === "Сегодня без домашки",
  );
  ok("say too long", (await call<Say>("PUT", "/api/say", { text: "x".repeat(81) }, T)).status === 400);
  ok(
    "admin says for anybody",
    (await call<Say>("PUT", "/api/say", { text: "Кофе в 15:00", name: "Anna HR" }, A)).body?.name === "Anna HR" &&
      (await call<Say>("PUT", "/api/say", { text: "x" }, A)).status === 400,
  );
  const saysA = (await call<Say[]>("GET", "/api/says", undefined, A)).body,
    saysT = (await call<Say[]>("GET", "/api/says", undefined, T)).body,
    left = Date.parse(saysT?.[0]?.until ?? "") - Date.now();
  ok(
    "says listed",
    saysA?.length === 2 &&
      saysT?.length === 1 &&
      saysT[0]?.name === tp.name &&
      left > 1.9 * 3600_000 &&
      left <= 2 * 3600_000,
  );
  ok(
    "teacher deletes only their own",
    (await call<Say>("DELETE", "/api/say?name=Anna%20HR", undefined, T)).body?.name === tp.name &&
      (await call<Say[]>("GET", "/api/says", undefined, A)).body?.length === 1,
  );
  ok(
    "admin deletes anybody's",
    (await call<Say>("PUT", "/api/say", { text: "Сегодня без домашки" }, T)).status === 200 &&
      (await call<Say>("DELETE", "/api/say?name=Anna%20HR", undefined, A)).status === 200 &&
      (await call<Office>("GET", "/api/office")).body?.says["Anna HR"] === undefined,
  );
  ok(
    "say taken away",
    (await call<Say>("PUT", "/api/say", { text: "" }, T)).status === 200 &&
      (await call<Office>("GET", "/api/office")).body?.says[tp.name] === undefined,
  );
  ok("import needs the key", (await call("POST", "/api/import/people", [])).status === 401);
  ok(
    "import people",
    (
      await call<{ count: number }>(
        "POST",
        "/api/import/people",
        [
          { externalId: "s-1", name: "Ext Student", kind: "student" },
          { externalId: "s-2", name: "Ext Two", kind: "student" },
        ],
        undefined,
        { "x-api-key": "check-key" },
      )
    ).body?.count === 2,
  );
  ok(
    "import enrollments",
    (
      await call<{ enrolled: number }>(
        "POST",
        "/api/import/enrollments",
        { group: group, students: ["s-1", "s-2"] },
        undefined,
        { "x-api-key": "check-key" },
      )
    ).body?.enrolled === 3,
  );
  ok(
    "import attendance",
    (
      await call<Counts>(
        "POST",
        "/api/import/attendance",
        { group: group, date: "2026-11-27", absent: ["s-1"] },
        undefined,
        { "x-api-key": "check-key" },
      )
    ).body?.present === 36,
  );
  // packed answers, mistakes said as JSON, a student taken off the list no longer absent, one's own password
  const zip = await fetch(`${base}/api/schedules`, { headers: { "accept-encoding": "gzip" } });
  ok(
    "schedules gzipped",
    zip.headers.get("content-encoding") === "gzip" && ((await zip.json()) as unknown[]).length === all.body.length,
  );
  const plain = await fetch(`${base}/api/schedules`, { headers: { "accept-encoding": "identity" } });
  ok(
    "schedules plain when asked",
    !plain.headers.get("content-encoding") && ((await plain.json()) as unknown[]).length === all.body.length,
  );
  const junk = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not json",
  });
  ok("a broken body: 400 as JSON", junk.status === 400 && !!((await junk.json()) as { error?: string }).error);
  const ext = (await call<Named[]>("GET", "/api/people?kind=student&q=Ext Student", undefined, A)).body?.[0];
  ok(
    "off the list: not absent",
    (await call("DELETE", `/api/courses/${g}/students/${ext?.id}`, undefined, A)).status === 200 &&
      (await call<Counts>("GET", `/api/attendance/${g}/2026-11-27`, undefined, A)).body?.present === 37,
  );
  const acc = (await call<{ id: string; login: string }[]>("GET", "/api/accounts", undefined, A)).body?.find(
    a => a.login === "admin",
  );
  ok(
    "own password changed, session kept",
    (await call("PATCH", `/api/accounts/${acc?.id}`, { password: "check-admin-pw-2" }, A)).status === 200 &&
      (await call("GET", "/api/auth/me", undefined, A)).status === 200 &&
      (await call("GET", "/api/auth/me", undefined, T)).status === 200,
  );
  // what was once wrong (the service was carried over with these mistakes)
  interface Account {
    id: string;
    active: boolean;
    personName: string | null;
  }
  const signIn = (login: string, password: string) => call<Login>("POST", "/api/auth/login", { login, password });
  const extra = await call<Account>(
    "POST",
    "/api/accounts",
    { login: "extra", password: "extra-pw-1", role: "admin", personId: tp.id },
    A,
  );
  ok("a new account says its person", extra.status === 201 && extra.body?.personName === tp.name);
  const extraAt = `/api/accounts/${extra.body?.id}`,
    X = (await signIn("extra", "extra-pw-1")).body?.token;
  ok(
    "an account's change is all or nothing",
    (await call("PATCH", extraAt, { password: "extra-pw-2", active: false, personId: "nobody" }, A)).status === 404 &&
      (await call("GET", "/api/auth/me", undefined, X)).status === 200 &&
      (await signIn("extra", "extra-pw-1")).status === 200 &&
      (await signIn("extra", "extra-pw-2")).status === 401,
  );
  ok(
    "an admin switched off is not the last one",
    (await call("PATCH", extraAt, { active: false }, A)).status === 200 &&
      (await call("PATCH", extraAt, { active: false }, A)).status === 200 &&
      (await call("PATCH", `/api/accounts/${acc?.id}`, { active: false }, A)).status === 400 &&
      (await call("DELETE", extraAt, undefined, A)).status === 200,
  );
  const odd = { toString: 1 },
    K = { "x-api-key": "check-key" };
  const answers = [
    ...(await Promise.all(
      ["constructor", "toString", "__proto__", ["staff"], odd].map(kind =>
        call("POST", "/api/people", { name: "X", kind }, A),
      ),
    )),
    await call("POST", "/api/people", { name: odd, kind: "staff" }, A),
    await call("POST", "/api/import/people", [null], undefined, K),
    await call("PATCH", `/api/courses/${g}`, { expected: odd }, A),
    await call("GET", "/api/day?date=2026-02-30"),
    await call("PUT", `/api/attendance/${g}/2026-02-30`, { present: 1 }, A),
  ].map(r => r.status);
  ok(
    "nonsense is the asker's mistake",
    answers.every(status => status === 400),
    `${answers}`,
  );
  ok("a leap day is a day", (await get("/api/day?date=2028-02-29")).status === 200);
  ok("nonsense for a login", (await call("POST", "/api/auth/login", { login: odd, password: odd })).status === 401);
  // the case of the letters, in any alphabet; a line of an older database is found too
  const says = async () => (await call<Say[]>("GET", "/api/says", undefined, A)).body ?? [];
  const put = (name: string, text: string) => call<Say>("PUT", "/api/say", { name, text }, A);
  const before = (await says()).length;
  for (const [a, b] of [
    ["Анна Петросян", "АННА петросян"],
    ["Աննա Հակոբյան", "ԱՆՆԱ հակոբյան"],
  ] as const) {
    await put(a, "one");
    await put(b, "two");
    const now = await says();
    ok(
      `one person in any case: ${a}`,
      now.length === before + 1 &&
        now.some(s => s.name === a && s.text === "two") &&
        (await call<Say>("GET", `/api/say?name=${encodeURIComponent(b)}`, undefined, A)).body?.text === "two",
    );
    await call("DELETE", `/api/say?name=${encodeURIComponent(b)}`, undefined, A);
    ok("… and taken away in any", (await says()).length === before);
  }
  const db = new DatabaseSync(join(dir, "office.db"));
  const old = db.prepare("INSERT INTO says (name, text, by, updated_at) VALUES (?, 'old', '', ?)");
  for (const name of ["Мария", "МАРИЯ"]) old.run(name, new Date().toISOString());
  db.close();
  await put("мария", "new");
  ok("twice in an older database: one again", (await says()).filter(s => /^мария$/i.test(s.name)).length === 1);
  await put("мария", "");
  ok("… and none", (await says()).length === before);
  // the staff's roles
  interface Role {
    id: string;
    role: string;
  }
  const hr = (await call<Role>("POST", "/api/people", { name: "Turned", kind: "staff", role: "hr" }, A)).body;
  const turn = async (body: unknown) => (await call<Role>("PATCH", `/api/people/${hr?.id}`, body, A)).body?.role;
  ok(
    "staff again: no student's role",
    (await turn({ kind: "student" })) === "student" &&
      (await turn({ kind: "staff" })) === "other" &&
      (await turn({ role: "student" })) === "other" &&
      (await turn({ role: "hr" })) === "hr" &&
      (await turn({ active: true })) === "hr",
  );
  // the schedule's teachers: named there, so neither renamed nor deleted here; the rest of them may be changed
  const [named] = (await call<Named[]>("GET", "/api/people?kind=teacher", undefined, A)).body ?? [];
  const theirs = `/api/people/${named?.id}`;
  const status = async (method: string, body?: unknown) => (await call(method, theirs, body, A)).status;
  ok(
    "a teacher of the schedule keeps the name and the kind, and stays",
    (await status("PATCH", { name: "Other Name" })) === 400 &&
      (await status("PATCH", { kind: "staff" })) === 400 &&
      (await status("DELETE")) === 400 &&
      (await status("PATCH", { name: named?.name, kind: "teacher", floor: 2, note: "x", active: false })) === 200 &&
      (await status("PATCH", { active: true })) === 200,
  );
  await turn({ role: "cleaner" });
  const cleaners = await call<Named[]>("GET", `/api/people?q=${encodeURIComponent("уборщик")}`, undefined, A);
  ok("found by the role's name", cleaners.body?.length === 1);
  await turn({ role: "constructor" });
  await call("PATCH", "/api/courses/constructor", { expected: 9 }, A);
  const odds = (await call<Office>("GET", "/api/office?date=2026-11-26")).body;
  ok(
    "a role and a group called constructor",
    !!odds?.staff.some(p => p.roleLabel === "constructor") &&
      new Map(Object.entries(odds.groups)).get("constructor")?.present === 9,
  );
  const twice = { group, date: "2026-11-27", absent: ["s-2", "s-2"] };
  ok(
    "absent twice is absent once",
    (await call<Counts>("POST", "/api/import/attendance", twice, undefined, K)).body?.present === 36,
  );
  ok(
    "logout",
    (await call("POST", "/api/auth/logout", undefined, T)).status === 200 &&
      (await call("GET", "/api/auth/me", undefined, T)).status === 401,
  );
  // the students' own characters: an application, an admin's yes and no, the approval off, deleted by either
  interface Character {
    id: string;
    first: string;
    wear: string[];
    status: string;
    key?: string;
  }
  interface Characters {
    approval: boolean;
    characters: Character[];
  }
  const aram = { first: "Арам", last: "Петросян", wear: ["hoodie:red", "jeans:blue"] },
    apply = async (c: object = aram) => (await call<Character>("POST", "/api/character", c)).body,
    own = async (c: Character | null) => await call<Character>("GET", "/api/character", undefined, c?.key),
    all2 = async () => (await call<Characters>("GET", "/api/characters", undefined, A)).body;
  const c1 = await apply(),
    c2 = await apply({ ...aram, first: "Ани" });
  ok("character: waits for an admin", c1?.status === "pending" && !!c1.key && (await own(c1)).body?.status === "pending");
  ok("character: the approval is on from the start", (await get<{ approval: boolean }>("/api/character/mode")).body.approval);
  for (const bad of [{}, { ...aram, first: "<b>" }, { ...aram, last: "я" }, { ...aram, wear: "x" }, { ...aram, wear: ["<img>:red"] }])
    ok("character: nonsense is refused", (await call("POST", "/api/character", bad)).status === 400, JSON.stringify(bad));
  // (the teacher of above is signed out by now)
  const T2 = (await call<Login>("POST", "/api/auth/login", { login: "teach1", password: "teacher-pw-1" })).body?.token;
  const seen2 = await all2();
  ok("character: an admin sees them all, no keys", seen2?.characters.length === 2 && !JSON.stringify(seen2).includes("key"));
  ok(
    "character: the list is the admins' only",
    (await call("GET", "/api/characters")).status === 401 &&
      (await call("GET", "/api/characters", undefined, T2)).status === 403 &&
      (await call("PATCH", `/api/characters/${c1?.id}`, { status: "approved" }, T2)).status === 403 &&
      (await call("DELETE", `/api/characters/${c1?.id}`, undefined, c1?.key)).status === 401 &&
      (await call("PUT", "/api/characters/approval", { on: false }, T2)).status === 403,
  );
  await call("PATCH", `/api/characters/${c1?.id}`, { status: "approved" }, A);
  await call("PATCH", `/api/characters/${c2?.id}`, { status: "declined" }, A);
  ok("character: let in, declined", (await own(c1)).body?.status === "approved" && (await own(c2)).body?.status === "declined");
  const map = async () => (await get<{ characters: { id: string; name: string; wear: string[] }[] }>("/api/character/all")).body.characters;
  ok(
    "character: on everybody's map only when let in, the surname by its letter",
    JSON.stringify(await map()) === JSON.stringify([{ id: c1?.id, name: "Арам П.", wear: aram.wear }]),
  );
  await call("PATCH", `/api/characters/${c1?.id}`, { wear: ["cap:red"] }, A);
  const dressed = (await own(c1)).body;
  ok("character: dressed by an admin", dressed?.wear.join() === "cap:red" && dressed.status === "approved");
  const resend = async (c: object, key?: string) => (await call<Character>("PUT", "/api/character", c, key)).body?.status;
  ok("character: dressed anew stays in", (await resend({ ...aram, wear: [] }, c1?.key)) === "approved");
  ok("character: another name waits again", (await resend({ ...aram, first: "Нарек" }, c1?.key)) === "pending");
  ok("character: a declined one may ask again", (await resend(aram, c2?.key)) === "pending");
  const off = (await call<Characters>("PUT", "/api/characters/approval", { on: false }, A)).body;
  ok(
    "character: the approval off, all are in at once",
    off?.approval === false && off.characters.every(c => c.status === "approved") && (await apply())?.status === "approved",
  );
  ok("character: on again", (await call<Characters>("PUT", "/api/characters/approval", { on: true }, A)).body?.approval === true);
  await call("DELETE", `/api/characters/${c1?.id}`, undefined, A);
  ok(
    "character: deleted by an admin, its browser is told, no map has them",
    (await own(c1)).status === 410 && !(await map()).some(c => c.id === c1?.id),
  );
  ok(
    "character: deleted by its owner, or never there",
    (await call("DELETE", "/api/character", undefined, c2?.key)).status === 200 &&
      (await own(c2)).status === 404 &&
      (await own(null)).status === 404 &&
      (await all2())?.characters.length === 1,
  );

  // the map's viewers (lib/viewers.js): two pages of an allowed site get each other's point and how many they are; one
  // that hides is gone from the other's map and still counted; a page of another site, or no page at all, is not let
  // in; one that floods, or sends what is not the viewers' talk, is closed
  const live = `ws://127.0.0.1:${service.port}/api/live`;
  interface Page {
    ws: WebSocket;
    got: Told[];
    id: number;
  }
  const connect = (origin: string) => new WebSocket(live, origin ? { origin } : {});
  const refused = (origin: string) =>
    new Promise<number>(done => {
      const ws = connect(origin);
      ws.on("open", () => done(0));
      ws.on("unexpected-response", (_req, res) => done(res.statusCode ?? -1));
      ws.on("error", () => done(-1));
    });
  const page = () =>
    new Promise<Page>((done, failed) => {
      const ws = connect("http://localhost:3000"),
        got: Told[] = [];
      ws.on("error", failed);
      ws.on("message", (d: Buffer) => {
        const m = JSON.parse(d.toString()) as Told;
        got.push(m);
        if (m.t === "hi") done({ ws, got, id: m.id });
      });
    });
  const say = (v: Page, m: unknown) => v.ws.send(JSON.stringify(m));
  const at = (v: Page) => v.got.filter(m => m.t === "at");
  const gone = (v: Page, id: number) => v.got.some(m => m.t === "gone" && m.id === id);
  const many = (v: Page) => v.got.findLast(m => m.t === "n")?.n;
  const hello = (v: Page) => (v.got[0]?.t === "hi" ? v.got[0].n : 0);
  ok("viewers: no stranger's page", (await refused("https://example.com")) === 403);
  ok("viewers: no page, no way in", (await refused("")) === 403);
  const va = await page(),
    vb = await page();
  await sleep(500); // (how many they are is told three times a second at most)
  const ida = va.id,
    idb = vb.id;
  ok("viewers: counted", hello(va) === 1 && hello(vb) === 2 && va.got.some(m => m.t === "n" && m.n === 2));
  ok("viewers: numbers, not names", Number.isInteger(ida) && Number.isInteger(idb) && ida !== idb);
  say(va, { t: "at", f: 1, x: 3.14159, y: 5 });
  await sleep(100);
  say(vb, { t: "at", f: 1, x: 7, y: 8.26 });
  await sleep(800);
  const dots = (v: Page, id: number) =>
    at(v)
      .flatMap(m => m.l)
      .filter(d => d[0] === id);
  ok(
    "viewers: each other's point",
    dots(vb, ida).some(d => d[1] === 3.1 && d[2] === 5) && dots(va, idb).some(d => d[1] === 7 && d[2] === 8.3),
  );
  ok(
    "viewers: a point says its floor",
    [...at(va), ...at(vb)].every(m => m.f === 1),
  );
  const vc = await page();
  say(vc, { t: "at", f: 2, x: 1, y: 1 });
  await sleep(500);
  ok("viewers: another floor's are not shown", !at(vc).length && !dots(va, vc.id).length);
  // (a floor is changed once a second at most: a change asked sooner waits its turn)
  const vd = await page();
  say(vd, { t: "at", f: 1, x: 9, y: 9 });
  await sleep(450);
  say(vd, { t: "at", f: 2, x: 1, y: 1 });
  await sleep(250);
  const soon = gone(va, vd.id);
  await sleep(900);
  ok("viewers: a floor changed once a second at most", dots(va, vd.id).length > 0 && !soon && gone(va, vd.id));
  vd.ws.close();
  await sleep(400);
  say(vb, { t: "eye", on: false });
  await sleep(200);
  say(va, { t: "at", f: 1, x: 4, y: 5 });
  await sleep(500);
  ok(
    "viewers: hidden, gone from the map, still counted",
    gone(va, idb) &&
      !dots(vb, ida).some(d => d[1] === 4) &&
      // (the only one who moved then: one alone is not told of itself)
      !dots(va, ida).some(d => d[1] === 4) &&
      many(va) === 3,
  );
  let closed = 0;
  vc.ws.on("close", code => (closed = code));
  vc.ws.send("not the viewers' talk");
  await sleep(300);
  ok("viewers: nonsense closes it", closed === 1007, String(closed));
  let flooded = 0;
  va.ws.on("close", code => (flooded = code));
  for (let k = 0; k < 400; k++) say(va, { t: "at", f: 1, x: k % 50, y: 5 });
  await sleep(600);
  ok("viewers: a flood closes it", flooded === 1008, String(flooded));
  ok("viewers: those gone are not counted", many(vb) === 1);
  vb.ws.close();
} finally {
  await service.stop();
  source.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
if (fails) console.log(`the service said:\n${service.log()}`);
console.log(fails ? `${fails} failed` : "all good");
process.exit(fails ? 1 : 0);
