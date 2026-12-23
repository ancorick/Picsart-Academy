// A look that the service works: starts it on a free port with a temporary data folder and a made-up schedule (nothing
// is asked from the network), asks every address once.  npm run check
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AccountRole, DayLesson } from "./lib/types.ts";
import { SCHEMA } from "./lib/db.ts";
import { loginOf } from "./lib/office/join.ts";
import { fitting } from "./lib/office/teachers.ts";
import { createViewers, type Seen } from "./lib/viewers.ts";
import { startService, startSource } from "./tools/made-up.ts";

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
  // (a server's empty database to be checked with instead of the one in the folder: never the published one)
  ...(process.env.CHECK_DATABASE_URL ? { DATABASE_URL: process.env.CHECK_DATABASE_URL } : {}),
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
  const teachers = (await call<Named[]>("GET", "/api/people?kind=teacher", undefined, A)).body;
  ok("nobody is taken from the schedule", teachers?.length === 0, `${teachers?.length}`);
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
    tp = (await call<Named>("POST", "/api/people", { name, kind: "teacher" }, A)).body;
  if (!tp) throw new Error(`${name} was not added`);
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
  // (of the table of teachers: on the map at once; taken off it, for what comes below counts who is there)
  const onMap = (await call<{ characters: { id: string; teacher: boolean }[] }>("GET", "/api/characters", undefined, A)).body
    ?.characters;
  ok("a teacher with an account is on the map", onMap?.length === 1 && onMap[0]?.teacher === true, JSON.stringify(onMap));
  await call("DELETE", `/api/characters/${onMap?.[0]?.id}`, undefined, A);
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
  // the case of the letters, in any alphabet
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
  // the visitors' accounts on the map: a name, a surname, a password
  interface MemberSeen {
    token: string;
    member: { id: string; first: string };
    characters: Character[];
    removed: string[];
    error?: string;
  }
  const signUp = (first: string, last: string, password: string, more: object = {}) =>
      call<MemberSeen>("POST", "/api/member/register", { first, last, password, ...more }),
    memberIn = (first: string, last: string, password: string, more: object = {}) =>
      call<MemberSeen>("POST", "/api/member/login", { first, last, password, ...more }),
    seenBy = async (token?: string) => await call<MemberSeen>("GET", "/api/member", undefined, token);
  const up = await signUp("Семён", "Петров", "1234"),
    M = up.body?.token;
  ok(
    "member: signed up, signed in at once, no password told",
    up.status === 201 && !!M && (await seenBy(M)).body?.member.first === "Семён" && !/scrypt|pass/.test(JSON.stringify(up.body)),
  );
  ok("member: one name, one account, whatever its case and ё", (await signUp(" семен ", "ПЕТРОВ", "other")).status === 409);
  for (const [first, last, pw] of [
    ["", "Петров", "1234"],
    ["<b>", "Петров", "1234"],
    ["Иван", "Петров", "123"],
    ["Иван", "Петров", "x".repeat(101)],
  ] as const)
    ok("member: nonsense is refused", (await signUp(first, last, pw)).status === 400, `${first} ${pw.slice(0, 4)}`);
  const in2 = await memberIn("семен", " Петров ", "1234");
  ok("member: signed in on another device", in2.status === 200 && in2.body?.token !== M);
  ok(
    "member: not by a wrong password, nor by a name nobody has",
    (await memberIn("Семён", "Петров", "4321")).status === 401 && (await memberIn("Никто", "Никакой", "1234")).status === 401,
  );
  ok(
    "member: it opens nothing of the panel, and the panel's session is no member's",
    (await call("GET", "/api/auth/me", undefined, M)).status === 401 &&
      (await call("GET", "/api/people", undefined, M)).status === 401 &&
      (await call("GET", "/api/members", undefined, M)).status === 401 &&
      (await seenBy(A)).status === 401,
  );
  ok(
    "member: signed out here, still in there",
    (await call("POST", "/api/member/logout", undefined, in2.body?.token)).status === 200 &&
      (await seenBy(in2.body?.token)).status === 401 &&
      (await seenBy(M)).status === 200,
  );
  const person = (await call<Named>("POST", "/api/people", { name: "Вера Учительница", kind: "teacher" }, A)).body,
    [tFirst = "", ...tRest] = person?.name.split(" ") ?? [],
    tLast = tRest.join(" "),
    made = (
      await call<{ id: string }>(
        "POST",
        "/api/accounts",
        { login: "by.name", password: "secret-88", role: "teacher", personId: person?.id },
        A,
      )
    ).body,
    tea = (await memberIn(tFirst, tLast, "secret-88")).body?.token,
    panel = (await call<{ token: string }>("POST", "/api/member/panel", undefined, tea)).body?.token;
  ok(
    "member: a teacher's account opens the map by their name, and the panel from there, as a teacher only",
    !!panel &&
      (await call("GET", "/api/courses", undefined, panel)).status === 200 &&
      (await call("GET", "/api/accounts", undefined, panel)).status === 403 &&
      (await call("GET", "/api/characters", undefined, panel)).status === 403 &&
      (await call("POST", "/api/member/panel", undefined, M)).status === 403,
  );
  await call("PATCH", `/api/accounts/${made?.id}`, { password: "secret-99" }, A);
  ok(
    "member: a teacher's new password is one for both, the old sessions are over",
    (await seenBy(tea)).status === 401 &&
      (await call("GET", "/api/auth/me", undefined, panel)).status === 401 &&
      (await memberIn(tFirst, tLast, "secret-99")).status === 200,
  );
  await call("PATCH", `/api/accounts/${made?.id}`, { active: false }, A);
  ok(
    "member: a teacher's account switched off opens the panel no more",
    (await call("POST", "/api/member/panel", undefined, (await memberIn(tFirst, tLast, "secret-99")).body?.token)).status === 403,
  );
  const listed = async () =>
    (await call<{ first: string }[]>("GET", "/api/members", undefined, A)).body?.some(m => m.first === tFirst);
  const doubled = await listed();
  await call("DELETE", `/api/accounts/${made?.id}`, undefined, A);
  ok(
    "member: a teacher is listed with the others of the map; deleted with the panel's accounts, gone from the map too",
    doubled === true && (await listed()) === false && (await memberIn(tFirst, tLast, "secret-99")).status === 401,
  );
  for (let k = 0; k < 8; k++) await memberIn("Лев", "Громов", "wrong");
  ok(
    "member: too many wrong passwords to one name: a pause, for that name only",
    (await memberIn("Лев", "Громов", "wrong")).status === 429 && (await memberIn("Семён", "Петров", "1234")).status === 200,
  );

  // the members' own characters: an application, an admin's yes and no, the approval off, deleted by either
  interface Character {
    id: string;
    first: string;
    wear: string[];
    status: string;
  }
  interface Characters {
    approval: boolean;
    characters: Character[];
  }
  const aram = { first: "Арам", last: "Петросян", wear: ["hoodie:red", "jeans:blue"] },
    apply = async (c: object = aram, token = M) => (await call<Character>("POST", "/api/character", c, token)).body,
    own = async (c: Character | null, token = M) => (await seenBy(token)).body?.characters.find(x => x.id === c?.id),
    change = async (c: Character | null, to: object, token = M) =>
      await call<Character>("PUT", `/api/character/${c?.id}`, to, token),
    all2 = async () => (await call<Characters>("GET", "/api/characters", undefined, A)).body;
  const c1 = await apply(),
    c2 = await apply({ ...aram, first: "Ани" });
  ok(
    "character: waits for an admin",
    c1?.status === "pending" && (await own(c1))?.status === "pending",
  );
  const stranger = (await signUp("Чужой", "Человек", "1234")).body?.token;
  ok(
    "character: made in an account only, and changed and deleted in its own only",
    (await call("POST", "/api/character", aram)).status === 401 &&
      (await change(c1, aram, stranger)).status === 404 &&
      (await call("DELETE", `/api/character/${c1?.id}`, undefined, stranger)).status === 404 &&
      (await call("DELETE", `/api/character/${c1?.id}`)).status === 401 &&
      (await seenBy(stranger)).body?.characters.length === 0,
  );
  ok(
    "character: the approval is on from the start",
    (await get<{ approval: boolean }>("/api/character/mode")).body.approval,
  );
  for (const bad of [
    {},
    { ...aram, first: "<b>" },
    { ...aram, last: "я" },
    { ...aram, wear: "x" },
    { ...aram, wear: ["<img>:red"] },
  ])
    ok(
      "character: nonsense is refused",
      (await call("POST", "/api/character", bad, M)).status === 400,
      JSON.stringify(bad),
    );
  // (the teacher of above is signed out by now)
  const T2 = (await call<Login>("POST", "/api/auth/login", { login: "teach1", password: "teacher-pw-1" })).body?.token;
  const seen2 = await all2();
  ok(
    "character: an admin sees them all, no keys",
    seen2?.characters.length === 2 && !JSON.stringify(seen2).includes("key"),
  );
  ok(
    "character: the list is the admins' only",
    (await call("GET", "/api/characters")).status === 401 &&
      (await call("GET", "/api/characters", undefined, T2)).status === 403 &&
      (await call("PATCH", `/api/characters/${c1?.id}`, { status: "approved" }, T2)).status === 403 &&
      (await call("DELETE", `/api/characters/${c1?.id}`, undefined, M)).status === 401 &&
      (await call("PUT", "/api/characters/approval", { on: false }, T2)).status === 403,
  );
  await call("PATCH", `/api/characters/${c1?.id}`, { status: "approved" }, A);
  await call("PATCH", `/api/characters/${c2?.id}`, { status: "declined" }, A);
  ok(
    "character: let in, declined",
    (await own(c1))?.status === "approved" && (await own(c2))?.status === "declined",
  );
  const map = async () =>
    (await get<{ characters: { id: string; name: string; wear: string[] }[] }>("/api/character/all")).body.characters;
  ok(
    "character: on everybody's map only when let in, the surname by its letter",
    JSON.stringify(await map()) === JSON.stringify([{ id: c1?.id, name: "Арам П.", wear: aram.wear, teacher: false }]),
  );
  // (in the table of teachers, but it is another account's person: no teacher, told of as any other)
  const teacher = await apply({ first: "ГОАР", last: "Учитель", wear: [] });
  await call("PATCH", `/api/characters/${teacher?.id}`, { status: "approved" }, A);
  ok(
    "character: only the name of a teacher, on another's account: told of by a letter",
    (await map()).some(c => c.id === teacher?.id && c.name === "ГОАР У."),
  );
  await call("DELETE", `/api/character/${teacher?.id}`, undefined, M);
  await call("PATCH", `/api/characters/${c1?.id}`, { wear: ["cap:red"] }, A);
  const dressed = await own(c1);
  ok("character: dressed by an admin", dressed?.wear.join() === "cap:red" && dressed.status === "approved");
  const angel = { ...aram, wear: ["hoodie:red", "wings:white", "halo:gold"] },
    raf = (await signUp("Rafayel", "Zakharyan", "1234")).body?.token,
    rafs = await apply(angel, raf),
    namesake = await apply({ ...angel, first: "Rafayel", last: "Zakharyan" });
  ok(
    "character: the wings and the halo are for one account, not for one who only takes the name",
    rafs?.wear.join() === angel.wear.join() && namesake?.wear.join() === "hoodie:red",
  );
  await call("PATCH", `/api/characters/${namesake?.id}`, { wear: ["wings:gold"] }, A);
  const worn = async (wear: string[]) => (await change(namesake, { ...aram, wear })).body?.wear.join();
  ok(
    "character: given by an admin they stay, taken off they are not put on again",
    (await worn(["cap:red", "wings:gold", "halo:gold"])) === "cap:red,wings:gold" &&
      (await worn(["cap:red"])) === "cap:red" &&
      (await worn(["cap:red", "wings:gold"])) === "cap:red",
  );
  await call("DELETE", `/api/character/${rafs?.id}`, undefined, raf);
  await call("DELETE", `/api/character/${namesake?.id}`, undefined, M);
  const resend = async (c: object, of: Character | null) => (await change(of, c)).body?.status;
  ok("character: dressed anew stays in", (await resend({ ...aram, wear: [] }, c1)) === "approved");
  ok("character: another name waits again", (await resend({ ...aram, first: "Нарек" }, c1)) === "pending");
  ok("character: a declined one may ask again", (await resend(aram, c2)) === "pending");
  const off = (await call<Characters>("PUT", "/api/characters/approval", { on: false }, A)).body;
  ok(
    "character: the approval off, all are in at once",
    off?.approval === false &&
      off.characters.every(c => c.status === "approved") &&
      (await apply())?.status === "approved",
  );
  ok(
    "character: on again",
    (await call<Characters>("PUT", "/api/characters/approval", { on: true }, A)).body?.approval === true,
  );
  await call("DELETE", `/api/characters/${c1?.id}`, undefined, A);
  ok(
    "character: deleted by an admin, its owner is told, no map has them",
    (await change(c1, aram)).status === 410 &&
      !(await own(c1)) &&
      (await seenBy(M)).body?.removed.join() === c1?.id && !(await map()).some(c => c.id === c1?.id),
  );
  ok(
    "character: deleted by its owner, or never there",
    (await call("DELETE", `/api/character/${c2?.id}`, undefined, M)).status === 200 &&
      (await change(c2, aram)).status === 404 &&
      (await call("GET", "/api/character", undefined, "never-there")).status === 404 &&
      (await all2())?.characters.length === 1,
  );

  // many of them: all let in at once, eighty on the map, the newly let in first
  for (let k = 0; k < 90; k++)
    await apply({ ...aram, last: `Ст${"абвгдежзик"[k % 10]}${"абвгдежзи"[Math.floor(k / 10)]}` });
  const waiting = (await all2())?.characters.filter(c => c.status === "pending").length;
  ok(
    "character: all who wait let in at once, by an admin only",
    waiting === 90 &&
      (await call("POST", "/api/characters/approve", undefined, T2)).status === 403 &&
      ((await call<Characters>("POST", "/api/characters/approve", undefined, A)).body?.characters ?? []).every(
        c => c.status === "approved",
      ),
  );
  const crowd = await map();
  const late = await apply({ ...aram, first: "Поздний" });
  await call("PATCH", `/api/characters/${late?.id}`, { status: "approved" }, A);
  const after = await map();
  ok(
    "character: eighty on the map, the last let in is first, the others in the day's order",
    crowd.length === 80 &&
      after.length === 80 &&
      after[0]?.id === late?.id &&
      after.slice(1).every((c, k) => c.id === crowd[k]?.id),
  );

  // the admin and the members
  const members = async () =>
      (await call<{ id: string; first: string; characters: number }[]>("GET", "/api/members", undefined, A)).body ?? [],
    him = (await members()).find(m => m.first === "Чужой"),
    his = await apply(aram, stranger);
  ok(
    "member: the admins see them all, no passwords; a teacher does not",
    him?.characters === 0 &&
      (await members()).find(m => m.first === "Чужой")?.characters === 1 &&
      !/scrypt|pass/.test(JSON.stringify(await members())) &&
      (await call("GET", "/api/members", undefined, T2)).status === 403 &&
      (await call("DELETE", `/api/members/${him?.id}`, undefined, T2)).status === 403,
  );
  ok(
    "member: a new password from an admin, the old one and its sessions are over",
    (await call("PATCH", `/api/members/${him?.id}`, { password: "new-one" }, A)).status === 200 &&
      (await seenBy(stranger)).status === 401 &&
      (await memberIn("Чужой", "Человек", "1234")).status === 401 &&
      (await memberIn("Чужой", "Человек", "new-one")).body?.characters[0]?.id === his?.id,
  );
  ok(
    "member: deleted by an admin, their characters with them",
    (await call("DELETE", `/api/members/${him?.id}`, undefined, A)).status === 200 &&
      (await memberIn("Чужой", "Человек", "new-one")).status === 401 &&
      !(await all2())?.characters.some(c => c.id === his?.id),
  );

  // the teachers' names out of the schedule; who is a teacher on the map is told by them only
  interface Teacher {
    key: string;
    name: string;
    fits: boolean;
    account: boolean;
    onMap: boolean;
  }
  const table = async () => (await call<Teacher[]>("GET", "/api/teachers", undefined, A)).body ?? [];
  const goar = async () => (await table()).find(t => t.name === "Гоар Учитель");
  ok(
    "teachers: in the table out of the schedule, an admin's only",
    (await goar())?.fits === true &&
      (await goar())?.account === false &&
      (await table()).every(t => t.name !== "Students") &&
      (await call("GET", "/api/teachers")).status === 401 &&
      (await call("GET", "/api/teachers", undefined, T2)).status === 403,
  );
  const putOn = (first: string, last: string, token = A) =>
    call<{ characters: { id: string; teacher: boolean; status: string }[] }>("POST", "/api/members", { first, last, password: "1234" }, token);
  const gold = (await putOn("гоар", "УЧИТЕЛЬ")).body?.characters[0],
    plainOne = (await putOn("Простой", "Человек")).body?.characters[0];
  type Shown = { characters: { id: string; name: string; teacher: boolean }[] };
  const shown = async (id?: string) => (await get<Shown>("/api/character/all")).body.characters.find(c => c.id === id);
  ok(
    "teachers: put on the map by hand, let in at once; the name in the table makes a teacher, another does not",
    gold?.teacher === true &&
      gold.status === "approved" &&
      plainOne?.teacher === false &&
      (await shown(gold.id))?.teacher === true &&
      (await shown(gold.id))?.name === "гоар УЧИТЕЛЬ" &&
      (await shown(plainOne.id))?.teacher === false &&
      (await goar())?.onMap === true,
  );
  ok(
    "teachers: the same name twice is refused, a stranger puts nobody",
    (await putOn("Гоар", "Учитель")).status === 409 && (await putOn("Кто", "Угодно", T2)).status === 403,
  );
  const plainIn = (await memberIn("Простой", "Человек", "1234")).body?.token,
    posing = (await call<{ teacher: boolean }>("POST", "/api/character", { first: "Гоар", last: "Учитель", wear: [] }, plainIn)).body;
  ok("teachers: another's account under a teacher's name is no teacher", posing?.teacher === false);
  const fits = (await goar())?.key ?? "";
  const toMap = (key: string, token = A) => call("POST", `/api/teachers/${encodeURIComponent(key)}/map`, undefined, token);
  await call("DELETE", `/api/characters/${gold?.id}`, undefined, A);
  const offMap = (await goar())?.onMap;
  ok(
    "teachers: one with an account and nobody on the map is put there, once",
    offMap === false &&
      (await toMap(fits, T2)).status === 403 &&
      (await toMap("никого такого")).status === 404 &&
      (await toMap(fits)).status === 200 &&
      (await toMap(fits)).status === 200 &&
      (await get<Shown>("/api/character/all")).body.characters.filter(c => c.teacher && c.name === "гоар УЧИТЕЛЬ").length === 1,
  );
  const free = (await table()).find(t => !t.account);
  ok("teachers: without an account: a password is needed first", !!free && (await toMap(free.key)).status === 409);
  const login = { login: "of.table", password: "secret-88", role: "teacher", name: free?.name };
  ok(
    "teachers: a panel's account out of the table is on the map at once",
    (await call("POST", "/api/accounts", login, A)).status === 201 &&
      (await get<Shown>("/api/character/all")).body.characters.some(c => c.teacher && c.name === free?.name),
  );
  ok("teachers: one who fits is not deleted", (await call("DELETE", `/api/teachers/${encodeURIComponent(fits)}`, undefined, A)).status === 400);
  // (by a made-up schedule and day: lib/office/teachers.ts)
  const lessons = (teacher: string, from: string, to: string, more = {}) => ({
    ...{ _id: teacher, roomName: "R", roomType: "Classroom", studentEmployment: "Lesson", group: "G", teacher },
    ...{ startDate: `${from}T10:00:00Z`, endDate: `${to}T12:00:00Z`, repeatDays: ["Mon"], isOneTime: false, ...more },
  });
  const fit = fitting(
    [
      lessons("Whole", "2026-09-01", "2027-06-01"),
      lessons(" Two  Weeks", "2026-12-01", "2027-01-05"),
      lessons("Two Weeks ", "2026-12-21", "2027-01-05", { group: "H" }),
      lessons("New Here", "2027-02-01", "2027-06-01"),
      lessons("Long Gone", "2021-01-01", "2022-02-01"),
      lessons("Last Was Monday", "2026-01-01", "2026-12-25"),
      lessons("No Course", "2026-01-01", "2027-06-01", { group: " " }),
      lessons("Once Ahead", "2026-12-23", "2026-12-23", { isOneTime: true, repeatDays: [] }),
      lessons("Once Before", "2026-12-22", "2026-12-22", { isOneTime: true, repeatDays: [] }),
      lessons("Students", "2026-01-01", "2027-06-01"),
    ],
    "2026-12-23",
  );
  ok(
    "teachers: everyone with a group's lesson today or ahead, for however long",
    JSON.stringify(fit.map(t => [t.name, t.courses.join()])) ===
      JSON.stringify([["Whole", "G"], ["Two Weeks", "G,H"], ["New Here", "G"], ["Once Ahead", "G"]]),
    JSON.stringify(fit),
  );

  // the map's viewers (lib/viewers.ts): two pages of an allowed site get each other's point and how many they are; one
  // that hides is gone from the other's map and still counted; a page of another site, or no page at all, is not let in
  const key = (name: string) => `${name}-of-the-check-${name}`;
  const look = async (name: string, more: object = {}, origin = "http://localhost:3000") => {
    const r = await fetch(`${base}/api/live`, {
      method: "POST",
      headers: origin ? { origin } : {},
      body: JSON.stringify({ key: key(name), f: 1, x: 0, y: 0, eye: true, ...more }),
    });
    return { status: r.status, ...((await r.json()) as Partial<Seen>) };
  };
  ok("viewers: no stranger's page", (await look("a", {}, "https://example.com")).status === 403);
  ok("viewers: no page, no way in", (await look("a", {}, "")).status === 403);
  const alone = await look("a", { x: 3.14159, y: 5 }),
    second = await look("b", { x: 7, y: 8.26 }),
    dotOfB = (await look("a", { x: 3.14159, y: 5 })).l;
  ok("viewers: counted", alone.n === 1 && alone.l?.length === 0 && second.n === 2);
  ok("viewers: alone, asked again more seldom", (alone.again ?? 0) > (second.again ?? 0));
  ok(
    "viewers: each other's point, by a number that is not the key",
    second.l?.length === 1 &&
      Number.isInteger(second.l[0]?.[0]) &&
      second.l[0]?.slice(1).join() === "3.1,5" &&
      dotOfB?.[0]?.slice(1).join() === "7,8.3",
  );
  ok("viewers: another floor's are not shown", (await look("c", { f: 2 })).l?.length === 0);
  ok("viewers: nor both floors' at once", (await look("c", { f: 0 })).l?.length === 0);
  const hid = await look("b", { eye: false }),
    then = await look("a");
  ok("viewers: hidden, off the map, still counted", hid.l?.length === 0 && then.l?.length === 0 && then.n === 3);
  for (const bad of [{ key: "x" }, { f: 3 }, { x: "1" }, { y: 1e9 }, { eye: 1 }])
    ok("viewers: nonsense is refused", (await look("d", bad)).status === 400, JSON.stringify(bad));
  await look("b", { gone: true });
  await look("c", { gone: true });
  ok("viewers: those gone are not counted", (await look("a")).n === 1);
  // the published service's copies have one memory of them
  let common: unknown = null,
    told = 0,
    broken = false,
    time = 1e6;
  const shared = {
      get: async () => (broken ? Promise.reject(new Error("no memory")) : structuredClone(common)),
      set: async (lines: unknown) => {
        told++;
        common = structuredClone(lines);
      },
    },
    copies = [0, 1].map(() => createViewers({ shared, now: () => time })),
    ask = async (copy: number, name: string, more: object = {}) =>
      (await copies[copy]?.({ key: key(name), f: 1, x: 5, y: 5, eye: true, ...more })) as Seen;
  await ask(0, "a");
  const seenByB = await ask(1, "b");
  ok("viewers: two copies of the service know of each other's", seenByB.n === 2 && seenByB.l.length === 1);
  const toldBefore = told;
  time += 1000;
  await ask(1, "a");
  ok("viewers: no news, nothing told", told === toldBefore);
  time += 1000;
  await ask(0, "a", { gone: true });
  ok("viewers: gone from one copy, gone from the other", (await ask(1, "b")).n === 1);
  await ask(0, "c");
  time += 200000;
  ok("viewers: silent for long, forgotten by both", (await ask(1, "b")).n === 1);
  broken = true;
  ok(
    "viewers: without the memory in common each knows its own",
    (await ask(1, "c")).n === 2 && (await ask(0, "d")).n < 3,
  );

  // the host's copies (lib/forAll.ts): of what is the same for everybody only
  const kept = async (path: string) => (await get(path)).headers.get("vercel-cdn-cache-control") ?? "";
  await put("Анна", "a line");
  const office3 = Number(/max-age=(\d+)/.exec(await kept("/api/office"))?.[1]);
  ok("kept by the host: no longer than two hours, any site's", office3 > 0 && office3 <= 1800);
  ok(
    "kept by the host: what is everybody's, nothing of anybody's own",
    (await Promise.all(["/api/schedules", "/api/character/all", "/api/character/mode", "/api/meta"].map(kept))).every(
      Boolean,
    ) &&
      !(
        await Promise.all(
          ["/api/character", "/api/people", "/api/now", "/api/auth/me", "/api/office?date=no"].map(kept),
        )
      ).some(Boolean),
  );

  // new teachers come by themselves (lib/office/join.ts): a service with a password for them, from the schedule to the map
  const dir2 = mkdtempSync(join(tmpdir(), "sched-")),
    source2 = await startSource();
  const settings = {
    SOURCE_URL: source2.url,
    DATA_DIR: dir2,
    ADMIN_PASSWORD: "check-admin-pw",
    REFRESH_TOKEN: "check-token",
    CRON_SECRET: "check-timer",
    TEACHER_PASSWORD: "check-teacher",
  };
  let auto = await startService(import.meta.dirname, settings);
  try {
    const ask = async <T>(method: string, path: string, body?: unknown, token?: string) => {
      const r = await fetch(`http://127.0.0.1:${auto.port}${path}`, {
        method,
        headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: r.status, body: (await r.json()) as T };
    };
    const admin = (await ask<Login>("POST", "/api/auth/login", { login: "admin", password: "check-admin-pw" })).body.token,
      rows = async () => (await ask<Teacher[]>("GET", "/api/teachers", undefined, admin)).body,
      accounts = async () => (await ask<{ id: string; login: string; name: string }[]>("GET", "/api/accounts", undefined, admin)).body,
      golden = async () => (await ask<Shown>("GET", "/api/character/all")).body.characters.filter(c => c.teacher).map(c => c.name),
      again = () => ask("POST", "/api/refresh", undefined, "check-timer");
    const was = await rows();
    ok(
      "new teachers: all of the first schedule are in, but for one whose name no account may have",
      was.length > 20 && was.every(t => t.fits && t.onMap !== /\d/.test(t.name)) && (await golden()).join() === "Гоар Учитель",
      JSON.stringify(was.filter(t => t.onMap)),
    );
    ok("new teachers: a login of their name in latin letters", (await accounts()).some(a => a.login === "goar.uchitel"));
    source2.mode = "grown";
    ok("new teachers: the host's timer is let in, a stranger is not", (await again()).status === 200 && (await ask("POST", "/api/refresh")).status === 401);
    const comer = await ask<{ characters: { teacher: boolean }[] }>("POST", "/api/member/login", {
      ...{ first: "Newcomer", last: "Teacher", password: "check-teacher" },
    });
    ok(
      "new teachers: one new in the schedule has an account and is on the map, a teacher",
      (await golden()).sort().join() === "Newcomer Teacher,Гоар Учитель" && comer.status === 200 && comer.body.characters[0]?.teacher === true,
    );
    const wears = (await ask<{ characters: { name: string; wear: string[] }[] }>("GET", "/api/character/all")).body.characters;
    ok(
      "new teachers: dressed, nobody with a name not known for a woman's in a skirt",
      wears.every(c => c.wear.length > 2) && !wears.some(c => /skirt|curls|bangs|pearls/.test(c.wear.join())),
    );
    const made = await accounts();
    await again();
    ok("new teachers: once each", (await accounts()).length === made.length && (await golden()).length === 2);
    await ask("DELETE", `/api/accounts/${made.find(a => a.login === "newcomer.teacher")?.id}`, undefined, admin);
    source2.mode = "good";
    await again();
    source2.mode = "grown";
    await again();
    ok("new teachers: one an admin deleted is not made again", (await golden()).join() === "Гоар Учитель", auto.log().slice(-300));

    // published anew: the new code starts over the same data, the schema is run over it once more
    const kept = async () => JSON.stringify([await accounts(), await rows(), (await ask<Shown>("GET", "/api/character/all")).body.characters]),
      before = await kept();
    await auto.stop();
    auto = await startService(import.meta.dirname, settings);
    ok("published anew: the accounts, the teachers, the characters and who is signed in are as they were", (await kept()) === before && before.length > 1000);
    ok("published anew: the schema only adds", !/\b(DROP (?!NOT NULL)|TRUNCATE|DELETE FROM|UPDATE \w+ SET)/i.test(SCHEMA));
  } finally {
    await auto.stop();
    source2.close();
    rmSync(dir2, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
  ok("new teachers: logins", loginOf("Гоар Щукина-Ли", new Set(["goar.schukina.li"])) === "goar.schukina.li2" && loginOf("Գոհար", new Set()) === "teacher");
} finally {
  await service.stop();
  source.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
if (fails) console.log(`the service said:\n${service.log()}`);
console.log(fails ? `${fails} failed` : "all good");
process.exit(fails ? 1 : 0);
