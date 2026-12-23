// A quick look that the service works: starts it on a free port with a temporary data folder, asks every address once.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebSocket } from "ws";
const dir = mkdtempSync(join(tmpdir(), "sched-")),
  port = 3900 + Math.floor(Math.random() * 90);
const p = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT: String(port),
    DATA_DIR: dir,
    ADMIN_PASSWORD: "check-admin-pw",
    INTEGRATION_KEY: "check-key",
  },
  stdio: ["ignore", "inherit", "inherit"],
});
const base = `http://localhost:${port}`,
  sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (name, cond, extra = "") => {
  console.log(`${cond ? "ok  " : "FAIL"} ${name} ${extra}`);
  if (!cond) fails++;
};
try {
  for (let k = 0; k < 60; k++) {
    try {
      const h = await (await fetch(`${base}/api/health`)).json();
      if (h.ok) break;
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  const get = async path => {
    const r = await fetch(base + path);
    return { status: r.status, body: await r.json(), headers: r.headers };
  };
  const all = await get("/api/schedules");
  ok("schedules", all.status === 200 && all.body.length > 300, `${all.body.length} entries`);
  const day = await get("/api/day?date=2026-11-26");
  ok("day", day.status === 200 && day.body.lessons.length > 0, `${day.body.lessons.length} lessons`);
  const week = await get("/api/week?date=2026-11-26");
  ok("week", week.body.days.length === 7 && week.body.from === "2026-11-23", `${week.body.from}..${week.body.to}`);
  const now = await get("/api/now");
  ok(
    "now",
    Array.isArray(now.body.rooms) && now.body.rooms.length > 5,
    `${now.body.rooms.filter(r => r.now).length} rooms busy`,
  );
  ok("rooms", (await get("/api/rooms")).body.length > 5);
  ok("bad date", (await get("/api/day?date=abc")).status === 400);
  ok("unknown address", (await get("/api/nothing")).status === 404);
  const history = await get("/api/history");
  ok("history", history.body.days.length === 1, history.body.days.join(","));
  const cors = await fetch(`${base}/api/now`, { headers: { origin: "http://localhost:3000" } });
  ok("cors for localhost", cors.headers.get("access-control-allow-origin") === "http://localhost:3000");
  const evil = await fetch(`${base}/api/now`, { headers: { origin: "https://example.com" } });
  ok("no cors for strangers", !evil.headers.get("access-control-allow-origin"));
  // the office: accounts, people, courses, attendance, the map's numbers, parent sites
  const call = async (method, path, body, token, extra = {}) => {
    const r = await fetch(base + path, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...extra },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  ok("people need a login", (await call("GET", "/api/people")).status === 401);
  ok("wrong password", (await call("POST", "/api/auth/login", { login: "admin", password: "nope" })).status === 401);
  const adm = (await call("POST", "/api/auth/login", { login: "admin", password: "check-admin-pw" })).body;
  ok("admin login", !!adm?.token);
  const A = adm.token;
  ok(
    "demo login",
    (await call("POST", "/api/auth/demo")).body?.account?.role === "admin" &&
      (await get("/api/meta")).body.demo === true,
  );
  const staff = await call("POST", "/api/people", { name: "Anna HR", kind: "staff", role: "hr", floor: 2 }, A);
  ok("add staff", staff.status === 201);
  const teachers = (await call("GET", "/api/people?kind=teacher", undefined, A)).body;
  ok("teachers from the schedule", teachers.length > 10, `${teachers.length}`);
  const office = (await call("GET", "/api/office?date=2026-11-26")).body;
  ok(
    "office staff",
    office.staff.some(p => p.name === "Anna HR" && p.roleLabel === "HR"),
  );
  const courses = (await call("GET", "/api/courses?all=1", undefined, A)).body;
  ok("courses", courses.length > 20, `${courses.length}`);
  const today = (await get("/api/day?date=2026-11-26")).body.lessons.find(
    l => l.teacher && l.group && l.teacher !== "Students",
  );
  const g = encodeURIComponent(today.group.trim().split(/\s+/).join(" "));
  ok("set expected", (await call("PATCH", `/api/courses/${g}`, { expected: 37 }, A)).body?.expected === 37);
  const st = await call("POST", `/api/courses/${g}/students`, { name: "Student One" }, A);
  ok("enroll a new student", st.status === 201);
  const tp = teachers.find(p => p.name === today.teacher.trim().split(/\s+/).join(" "));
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
  const T = (await call("POST", "/api/auth/login", { login: "teach1", password: "teacher-pw-1" })).body.token;
  const mine = (await call("GET", "/api/courses?all=1", undefined, T)).body;
  ok("teacher sees own groups", mine.length >= 1 && mine.length < courses.length, `${mine.length}`);
  const other = courses.find(c => !c.teachers.includes(tp.name));
  ok(
    "not another teacher's group",
    (await call("PUT", `/api/attendance/${encodeURIComponent(other.key)}/2026-11-26`, { present: 3 }, T)).status ===
      403,
  );
  ok(
    "teacher marks present",
    (await call("PUT", `/api/attendance/${g}/2026-11-26`, { present: 21 }, T)).body?.present === 21,
  );
  ok("teacher may not add staff", (await call("POST", "/api/people", { name: "X", kind: "staff" }, T)).status === 403);
  const office2 = (await call("GET", "/api/office?date=2026-11-26")).body;
  ok(
    "map numbers",
    office2.groups[decodeURIComponent(g)]?.present === 21 && office2.groups[decodeURIComponent(g)]?.expected === 37,
  );
  // the line over a teacher's character
  ok("say needs a login", (await call("PUT", "/api/say", { text: "hi" })).status === 401);
  ok(
    "teacher says",
    (await call("PUT", "/api/say", { text: "  Сегодня   без домашки  ", name: "Somebody Else" }, T)).body?.name ===
      tp.name,
  );
  ok(
    "say on the map",
    (await call("GET", "/api/office")).body.says?.[tp.name] === "Сегодня без домашки" &&
      (await call("GET", "/api/say", undefined, T)).body.text === "Сегодня без домашки",
  );
  ok("say too long", (await call("PUT", "/api/say", { text: "x".repeat(81) }, T)).status === 400);
  ok(
    "admin says for anybody",
    (await call("PUT", "/api/say", { text: "Кофе в 15:00", name: "Anna HR" }, A)).body?.name === "Anna HR" &&
      (await call("PUT", "/api/say", { text: "x" }, A)).status === 400,
  );
  const saysA = (await call("GET", "/api/says", undefined, A)).body,
    saysT = (await call("GET", "/api/says", undefined, T)).body;
  ok(
    "says listed",
    saysA.length === 2 &&
      saysT.length === 1 &&
      saysT[0].name === tp.name &&
      Date.parse(saysT[0].until) - Date.now() > 1.9 * 3600_000 &&
      Date.parse(saysT[0].until) - Date.now() <= 2 * 3600_000,
  );
  ok(
    "teacher deletes only their own",
    (await call("DELETE", "/api/say?name=Anna%20HR", undefined, T)).body?.name === tp.name &&
      (await call("GET", "/api/says", undefined, A)).body.length === 1,
  );
  ok(
    "admin deletes anybody's",
    (await call("PUT", "/api/say", { text: "Сегодня без домашки" }, T)).status === 200 &&
      (await call("DELETE", "/api/say?name=Anna%20HR", undefined, A)).status === 200 &&
      !("Anna HR" in (await call("GET", "/api/office")).body.says),
  );
  ok(
    "say taken away",
    (await call("PUT", "/api/say", { text: "" }, T)).status === 200 &&
      !(tp.name in (await call("GET", "/api/office")).body.says),
  );
  ok("import needs the key", (await call("POST", "/api/import/people", [])).status === 401);
  ok(
    "import people",
    (
      await call(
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
      await call(
        "POST",
        "/api/import/enrollments",
        { group: decodeURIComponent(g), students: ["s-1", "s-2"] },
        undefined,
        { "x-api-key": "check-key" },
      )
    ).body?.enrolled === 3,
  );
  ok(
    "import attendance",
    (
      await call(
        "POST",
        "/api/import/attendance",
        { group: decodeURIComponent(g), date: "2026-11-27", absent: ["s-1"] },
        undefined,
        { "x-api-key": "check-key" },
      )
    ).body?.present === 36,
  );
  // packed answers, mistakes said as JSON, a student taken off the list no longer absent, one's own password
  const zip = await fetch(`${base}/api/schedules`, { headers: { "accept-encoding": "gzip" } });
  ok(
    "schedules gzipped",
    zip.headers.get("content-encoding") === "gzip" && (await zip.json()).length === all.body.length,
  );
  const plain = await fetch(`${base}/api/schedules`, { headers: { "accept-encoding": "identity" } });
  ok(
    "schedules plain when asked",
    !plain.headers.get("content-encoding") && (await plain.json()).length === all.body.length,
  );
  const junk = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not json",
  });
  ok("a broken body: 400 as JSON", junk.status === 400 && !!(await junk.json()).error);
  const ext = (await call("GET", "/api/people?kind=student&q=Ext Student", undefined, A)).body[0];
  ok(
    "off the list: not absent",
    (await call("DELETE", `/api/courses/${g}/students/${ext.id}`, undefined, A)).status === 200 &&
      (await call("GET", `/api/attendance/${g}/2026-11-27`, undefined, A)).body?.present === 37,
  );
  const acc = (await call("GET", "/api/accounts", undefined, A)).body.find(a => a.login === "admin");
  ok(
    "own password changed, session kept",
    (await call("PATCH", `/api/accounts/${acc.id}`, { password: "check-admin-pw-2" }, A)).status === 200 &&
      (await call("GET", "/api/auth/me", undefined, A)).status === 200 &&
      (await call("GET", "/api/auth/me", undefined, T)).status === 200,
  );
  ok(
    "logout",
    (await call("POST", "/api/auth/logout", undefined, T)).status === 200 &&
      (await call("GET", "/api/auth/me", undefined, T)).status === 401,
  );
  // the map's viewers (lib/viewers.js): two pages of an allowed site get each other's point and how many they are; one
  // that hides is gone from the other's map and still counted; a page of another site, or no page at all, is not let
  // in; one that floods, or sends what is not the viewers' talk, is closed
  const live = `ws://localhost:${port}/api/live`;
  const page = origin =>
    new Promise(done => {
      const ws = new WebSocket(live, origin ? { origin } : {}),
        got = [];
      ws.on("message", d => got.push(JSON.parse(String(d))));
      ws.on("open", () => done({ ws, got }));
      ws.on("unexpected-response", (_, res) => done({ refused: res.statusCode }));
      ws.on("error", () => done({ refused: -1 }));
    });
  ok("viewers: no stranger's page", (await page("https://example.com")).refused === 403);
  ok("viewers: no page, no way in", (await page("")).refused === 403);
  const va = await page("http://localhost:3000"),
    vb = await page("http://localhost:3000");
  await sleep(500); // (how many they are is told three times a second at most)
  const ida = va.got[0]?.id,
    idb = vb.got[0]?.id;
  ok(
    "viewers: counted",
    va.got[0]?.t === "hi" && va.got[0].n === 1 && vb.got[0]?.n === 2 && va.got.some(m => m.t === "n" && m.n === 2),
  );
  ok("viewers: numbers, not names", Number.isInteger(ida) && Number.isInteger(idb) && ida !== idb);
  va.ws.send(JSON.stringify({ t: "at", f: 1, x: 3.14159, y: 5 }));
  await sleep(100);
  vb.ws.send(JSON.stringify({ t: "at", f: 1, x: 7, y: 8.26 }));
  await sleep(800);
  const dots = (v, id) =>
    v.got
      .filter(m => m.t === "at")
      .flatMap(m => m.l)
      .filter(d => d[0] === id);
  ok(
    "viewers: each other's point",
    dots(vb, ida).some(d => d[1] === 3.1 && d[2] === 5) && dots(va, idb).some(d => d[1] === 7 && d[2] === 8.3),
  );
  ok(
    "viewers: a point says its floor",
    [...va.got, ...vb.got].filter(m => m.t === "at").every(m => m.f === 1),
  );
  const vc = await page("http://localhost:3000");
  vc.ws.send(JSON.stringify({ t: "at", f: 2, x: 1, y: 1 }));
  await sleep(500);
  ok("viewers: another floor's are not shown", !vc.got.some(m => m.t === "at") && !dots(va, vc.got[0].id).length);
  // (a floor is changed once a second at most: a change asked sooner waits its turn)
  const vd = await page("http://localhost:3000");
  vd.ws.send(JSON.stringify({ t: "at", f: 1, x: 9, y: 9 }));
  await sleep(450);
  vd.ws.send(JSON.stringify({ t: "at", f: 2, x: 1, y: 1 }));
  await sleep(250);
  const left = () => va.got.some(m => m.t === "gone" && m.id === vd.got[0].id);
  const soon = left();
  await sleep(900);
  ok("viewers: a floor changed once a second at most", dots(va, vd.got[0].id).length > 0 && !soon && left());
  vd.ws.close();
  await sleep(400);
  vb.ws.send(JSON.stringify({ t: "eye", on: false }));
  await sleep(200);
  va.ws.send(JSON.stringify({ t: "at", f: 1, x: 4, y: 5 }));
  await sleep(500);
  ok(
    "viewers: hidden, gone from the map, still counted",
    va.got.some(m => m.t === "gone" && m.id === idb) &&
      !dots(vb, ida).some(d => d[1] === 4) &&
      // (the only one who moved then: one alone is not told of itself)
      !dots(va, ida).some(d => d[1] === 4) &&
      va.got.filter(m => m.t === "n").pop().n === 3,
  );
  let closed = 0;
  vc.ws.on("close", code => (closed = code));
  vc.ws.send("not the viewers' talk");
  await sleep(300);
  ok("viewers: nonsense closes it", closed === 1007, String(closed));
  let flooded = 0;
  va.ws.on("close", code => (flooded = code));
  for (let k = 0; k < 400; k++) va.ws.send(JSON.stringify({ t: "at", f: 1, x: k % 50, y: 5 }));
  await sleep(600);
  ok("viewers: a flood closes it", flooded === 1008, String(flooded));
  ok("viewers: those gone are not counted", vb.got.filter(m => m.t === "n").pop().n === 1);
  vb.ws.close();
} finally {
  p.kill();
  await sleep(300);
  rmSync(dir, { recursive: true, force: true });
}
console.log(fails ? `${fails} failed` : "all good");
process.exit(fails ? 1 : 0);
