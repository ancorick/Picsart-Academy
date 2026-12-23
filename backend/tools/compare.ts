// Are two builds of the service the same from the outside? Starts both on free ports, each with a fresh temporary data
// folder and the same made-up schedule, sends the same requests to both and compares the answers: the status, the
// headers that matter, the JSON (and the order of its keys). Ids, tokens and the times of now are made neutral: an id
// is its turn of appearing, a time how far from now it is. Then the viewers' WebSocket, and what is left on the disk.
//
//   node tools/compare.ts [--old DIR] [--new DIR]      exit code 1 if anything differs
//
// The old one's mistakes that are put right in the new one are listed in INTENDED, each with its reason; such a difference
// is no error, one that is listed and does not come is.
//
// Three starts: the usual settings; again on a copy of the OLD one's data with other settings (so the new one is also
// seen to read what the old one wrote); an empty folder with the schedule's source down.
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { request, type IncomingHttpHeaders } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { WebSocket } from "ws";
import { sleep, startService, startSource, type Service, type SourceMode } from "./made-up.ts";

const { values: args } = parseArgs({ options: { old: { type: "string" }, new: { type: "string" } } });
const DIRS = {
  old: resolve(args.old ?? join(import.meta.dirname, "../../vanilla/backend")),
  new: resolve(args.new ?? join(import.meta.dirname, "..")),
};
const HEADERS = [
  "content-type",
  "content-encoding",
  "content-length",
  "cache-control",
  "vary",
  "etag",
  "allow",
  "location",
  "x-fetched-at",
  "x-powered-by",
  "access-control-allow-origin",
  "access-control-allow-methods",
  "access-control-allow-headers",
  "access-control-allow-credentials",
];

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
interface Ask {
  method?: string;
  path: string;
  /** who asks: a token kept under this name */
  as?: string;
  headers?: Record<string, string>;
  /** a string or bytes go as they are, anything else as JSON */
  body?: unknown;
}
interface Answer {
  status: number;
  headers: IncomingHttpHeaders;
  raw: Buffer;
  text: string;
  json: Json | undefined;
}
/** One of the two: the service, its data, and what was kept from its answers for the requests after. */
class Side {
  readonly name: string;
  readonly code: string;
  data: string;
  service: Service | null = null;
  readonly kept: Record<string, string> = {};
  #turns = new Map<string, string>();
  constructor(name: string, code: string, data: string) {
    this.name = name;
    this.code = code;
    this.data = data;
  }
  /** (at every start: ids are counted anew) */
  forget(): void {
    this.#turns = new Map();
  }
  get port(): number {
    if (!this.service) throw new Error(`${this.name} is not running`);
    return this.service.port;
  }
  id(name: string): string {
    return this.kept[name] ?? `no-${name}`; // (that it was not given is reported where it was to come from)
  }
  /** the same text for what is allowed to differ */
  neutral(v: Json, key = ""): Json {
    if (Array.isArray(v)) return v.map(x => this.neutral(x, key));
    if (v && typeof v === "object")
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.neutral(x, k)]));
    return typeof v === "string" ? this.neutralText(v, key) : v;
  }
  neutralText(s: string, key: string): string {
    if (key === "token" && /^[\w-]{43}$/.test(s)) return "<token>";
    if (NOW_KEYS.has(key.toLowerCase()) && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(s))
      return `<now + ${Math.round((Date.parse(s) - Date.now()) / 600_000) / 6} h>`;
    return s.replace(/[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}/g, id => {
      const known = this.#turns.get(id) ?? `<id ${this.#turns.size + 1}>`;
      this.#turns.set(id, known);
      return known;
    });
  }
}
const NOW_KEYS = new Set([
  "fetchedat",
  "x-fetched-at",
  "lasttry",
  "updatedat",
  "markedat",
  "until",
  "expires",
  "created_at",
  "updated_at",
]);

interface Intended {
  why: string;
  /** the request, as it is named in the report */
  at: RegExp;
  /** the differences there */
  is: RegExp;
}
const NOW_400 = /^\.status: old (500|200), new 400$|^\.body(\.\w+)?: /;
const INTENDED: Intended[] = [
  {
    why: "a kind that is not one (a word every object has, a list) is a mistake of the asker's, not the service's",
    at: /^add \{.*"kind":("toString"|\["staff"\])/,
    is: NOW_400,
  },
  { why: "the same for nobody in a list of people", at: /^people \[null\]/, is: NOW_400 },
  { why: "February 30 is no day", at: /date=2026-02-30$/, is: NOW_400 },
  {
    why: "a new account is told with its person's name, as in the list",
    at: /^add a teacher's: POST \/api\/accounts$/,
    is: /^\.body\.personName: old null, new "/,
  },
  {
    why: "an admin who is switched off already is not the last one",
    at: /^change second \{"active":false\}, again/,
    is: /^\.status: old 400, new 200$|^\.body/,
  },
  {
    why: 'a role called "constructor" has its name on the map',
    at: /GET \/api\/office/,
    is: /^\.body\.staff\.\d+\.roleLabel: old \(nothing\), new "constructor"$/,
  },
  {
    why: 'a group called "constructor" is on the map',
    at: /GET \/api\/office/,
    is: /^\.body\.groups\.constructor: old \(nothing\), new \{/,
  },
  {
    why: "one named twice among the absent is absent once",
    at: /^attendance .*"absent":\["s-2","s-2"\]/,
    is: /^\.body\.(present: old 0, new 1|absent\.1: old "[^"]*", new \(nothing\))$/,
  },
  {
    why: "a member of the staff never has the role of a teacher or a student",
    at: /^change \{"kind":"staff"\}: /,
    is: /^\.body\.role: old "teacher", new "other"$/,
  },
];
const came = new Map<Intended, number>();
// (what another body brings with it)
const FOLLOWS = /^\.headers\.(content-length|etag): /;
/** The differences that are not intended ones. */
function unintended(name: string, found: string[]): string[] {
  const left = found.filter(line => {
    const known = INTENDED.find(x => x.at.test(name) && x.is.test(line));
    if (known) came.set(known, (came.get(known) ?? 0) + 1);
    return !known;
  });
  return left.length < found.length ? left.filter(line => !FOLLOWS.test(line)) : left;
}

let asked = 0,
  differing = 0;
const statuses = new Map<number, number>();
const root = mkdtempSync(join(tmpdir(), "office-compare-"));
const sides = [new Side("old", DIRS.old, join(root, "old")), new Side("new", DIRS.new, join(root, "new"))] as const;
const both = <T>(f: (s: Side) => Promise<T>): Promise<[T, T]> => Promise.all([f(sides[0]), f(sides[1])]);

const short = (v: Json | undefined) => {
  const s = v === undefined ? "(nothing)" : JSON.stringify(v);
  return s.length > 160 ? `${s.slice(0, 160)}…` : s;
};
/** Where two values differ. */
function differences(a: Json | undefined, b: Json | undefined, at = "", out: string[] = []): string[] {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
    const [x, y] = [a, b] as [Record<string, Json>, Record<string, Json>];
    const was = out.length;
    // (its own only: every object has a "constructor")
    const own = (o: Record<string, Json>, k: string) => (Object.hasOwn(o, k) ? o[k] : undefined);
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) differences(own(x, k), own(y, k), `${at}.${k}`, out);
    if (out.length === was) out.push(`${at || "."}: the same, the keys in another order`);
  } else out.push(`${at || "."}: old ${short(a)}, new ${short(b)}`);
  return out;
}
function report(name: string, all: string[]): void {
  const found = unintended(name, all);
  if (!found.length) return;
  differing++;
  // (a handful of places is enough to see)
  const shown = found.slice(0, 6).map(x => `       ${x}`);
  if (found.length > shown.length) shown.push(`       … and ${found.length - shown.length} more`);
  console.log(`DIFF ${name}\n${shown.join("\n")}`);
}

function send(s: Side, a: Ask): Promise<Answer> {
  const { method = "GET", body } = a;
  const headers: Record<string, string | number> = { ...a.headers };
  if (a.as) headers.authorization ??= `Bearer ${s.id(a.as)}`;
  const data = body === undefined || typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  if (data !== undefined) {
    headers["content-type"] ??= "application/json";
    headers["content-length"] = Buffer.byteLength(data);
  }
  return new Promise(done => {
    // (a broken connection is an answer too: the other one's may be another)
    const failed = (e: Error) =>
      done({ status: 0, headers: {}, raw: Buffer.alloc(0), text: e.message, json: undefined });
    const path = a.path.replace(/[^\x21-\x7e]+/g, encodeURIComponent);
    const req = request({ host: "127.0.0.1", port: s.port, method, path, headers, timeout: 15_000 }, res => {
      const parts: Buffer[] = [];
      res.on("error", failed);
      res.on("data", (d: Buffer) => parts.push(d));
      res.on("end", () => {
        const raw = Buffer.concat(parts);
        const text = (res.headers["content-encoding"] === "gzip" && raw.length ? gunzipSync(raw) : raw).toString();
        let json: Json | undefined;
        try {
          json = JSON.parse(text) as Json;
        } catch {
          json = undefined;
        }
        done({ status: res.statusCode ?? 0, headers: res.headers, raw, text, json });
      });
    });
    req.on("timeout", () => req.destroy(new Error("no answer in 15 s")));
    req.on("error", failed);
    req.end(data);
  });
}
/** An answer as it is compared. */
function seen(s: Side, r: Answer, headOnly: boolean): { [key: string]: Json } {
  const body = r.json === undefined ? s.neutralText(r.text, "") : s.neutral(r.json);
  const exact = headOnly
    ? false
    : r.json === undefined
      ? body === r.text
      : JSON.stringify(body) === JSON.stringify(r.json);
  const headers: { [key: string]: Json } = {};
  for (const h of HEADERS) {
    let v = r.headers[h];
    if (v === undefined) continue;
    v = s.neutralText(String(v), h);
    // (made from what differs by right: that it is there, and its kind)
    if (!exact && h === "etag") v = v.replace(/".*"/, '"…"');
    if (!exact && h === "content-length" && r.headers["content-encoding"]) v = "…";
    headers[h] = v;
  }
  return { status: r.status, headers, body };
}
/** Sends one request to both and compares; `keep` names what to keep of the answer: name -> its key ("a.b"). */
async function ask(name: string, make: Ask | ((s: Side) => Ask), keep: Record<string, string> = {}): Promise<void> {
  const said = typeof make === "function" ? make(sides[0]) : make;
  const once = () => both(s => send(s, typeof make === "function" ? make(s) : make));
  const compared = () =>
    differences(seen(sides[0], a, said.method === "HEAD"), seen(sides[1], b, said.method === "HEAD"));
  let [a, b] = await once();
  let found = compared();
  // (a minute may have ended between the two)
  if (found.length && said.path === "/api/now") {
    [a, b] = await once();
    found = compared();
  }
  asked++;
  statuses.set(a.status, (statuses.get(a.status) ?? 0) + 1);
  for (const [as, path] of Object.entries(keep))
    [a, b].forEach((r, k) => {
      let v: Json | undefined = r.json;
      for (const part of path.split("."))
        v = v && typeof v === "object" ? (v as Record<string, Json>)[part] : undefined;
      if (typeof v === "string") sides[k as 0 | 1].kept[as] = v;
      else
        found.push(`${path} is not in the ${sides[k as 0 | 1].name} one's answer: ${r.status} ${r.text.slice(0, 200)}`);
    });
  report(`${name}: ${said.method ?? "GET"} ${said.path}`, found);
}

const g = (group: string) => `/api/courses/${encodeURIComponent(group)}`;
const mark = (group: string, day: string) => `/api/attendance/${encodeURIComponent(group)}/${day}`;
const DAY = "2026-11-26";
// (the made-up schedule's: "Teacher 1 Հակոբյան" has Group 1 and Group 27, not Group 2)
const T1 = "Teacher 1 Հակոբյան";
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yerevan" }).format(new Date());

async function schedule(): Promise<void> {
  for (const path of [
    "/api/health",
    "/api/schedules",
    "/api/rooms",
    "/api/now",
    "/api/day",
    `/api/day?date=${DAY}`,
    "/api/day?date=2026-11-29",
    "/api/day?date=2020-01-01",
    "/api/day?date=abc",
    "/api/day?date=",
    "/api/day?date=2026-13-45",
    "/api/day?date=2026-02-30",
    `/api/day?date=${DAY}&date=${DAY}`,
    "/api/day?date[a]=1",
    "/api/week",
    `/api/week?date=${DAY}`,
    "/api/week?date=2026-11-29",
    "/api/week?date=2026-11-23",
    "/api/week?date=nope",
    "/api/history",
    `/api/history/${today()}`,
    "/api/history/2020-01-01",
    "/api/history/abc",
    "/api/history/..%2F..%2Fschedules",
    "/api/history/%E0%A4%A",
    "/api/nothing",
    "/",
    "/nothing",
    "/api",
    "/api/",
    "/API/HEALTH",
    "/api/rooms/",
    "//api/rooms",
    "/api/live",
    "/api/refresh",
  ])
    await ask("schedule", { path });
  for (const method of ["POST", "PUT", "DELETE", "PATCH"]) await ask("schedule", { method, path: "/api/schedules" });
  for (const path of ["/api/schedules", "/api/health", "/api/nothing"])
    await ask("only the head", { method: "HEAD", path, headers: { "accept-encoding": "gzip" } });
}
async function packedAndCors(): Promise<void> {
  for (const accept of ["gzip", "gzip, deflate, br", "br", "identity", "gzip;q=0", "x-gzips", "*"])
    for (const path of ["/api/schedules", "/api/meta", `/api/office?date=${DAY}`, "/api/nothing"])
      await ask(`accept-encoding ${accept}`, { path, headers: { "accept-encoding": accept } });
  for (let k = 0; k < 2; k++)
    await ask("packed once more", { path: `/api/day?date=${DAY}`, headers: { "accept-encoding": "gzip" } });
  const rooms = await both(s => send(s, { path: "/api/rooms" }));
  sides.forEach((s, k) => (s.kept.etag = String(rooms[k as 0 | 1].headers.etag)));
  await ask("not changed since", s => ({ path: "/api/rooms", headers: { "if-none-match": s.id("etag") } }));
  await origins();
}
async function origins(): Promise<void> {
  for (const origin of [
    "http://localhost:3000",
    "http://localhost",
    "https://127.0.0.1:8443",
    "http://[::1]:5173",
    "https://office.example",
    "https://two.example",
    "https://office.example.evil.example",
    "http://localhost.evil.example",
    "http://localhost:3000/",
    "https://example.com",
    "null",
    "",
  ])
    for (const a of [
      { path: "/api/rooms" },
      { path: "/api/people" },
      { method: "OPTIONS", path: "/api/people" },
      { method: "OPTIONS", path: "/api/say" },
      { method: "OPTIONS", path: "/api/nothing" },
    ])
      await ask(`origin "${origin}"`, {
        ...a,
        headers: {
          origin,
          ...(a.method
            ? {
                "access-control-request-method": "PUT",
                "access-control-request-headers": "authorization, content-type",
              }
            : {}),
        },
      });
}
async function logins(): Promise<void> {
  const path = "/api/auth/login",
    method = "POST";
  const from = (ip: string) => ({ "x-forwarded-for": ip });
  await ask(
    "admin",
    { method, path, body: { login: "admin", password: "compare-pw" } },
    { admin: "token", adminId: "account.id" },
  );
  await ask("admin, other letters", { method, path, body: { login: " ADMIN ", password: "compare-pw" } });
  for (const body of [
    { login: "admin", password: "no" },
    { login: "nobody", password: "x" },
    {},
    [],
    { login: 5, password: 7 },
    { login: { a: 1 }, password: ["compare-pw"] },
    { login: null, password: null },
  ])
    await ask("bad login", { method, path, body, headers: from("10.0.0.1") });
  await ask("a password in a list is its text", { method, path, body: { login: ["admin"], password: ["compare-pw"] } });
  // eight wrong ones from one address: a pause, for that address only
  for (let k = 0; k < 9; k++)
    await ask(`wrong ${k + 1}`, { method, path, body: { login: "admin", password: "no" }, headers: from("10.0.0.2") });
  await ask("right, in the pause", {
    method,
    path,
    body: { login: "admin", password: "compare-pw" },
    headers: from("10.0.0.2"),
  });
  await ask("right, elsewhere", {
    method,
    path,
    body: { login: "admin", password: "compare-pw" },
    headers: from("10.0.0.3"),
  });
  await ask("broken JSON", { method, path, body: "{not json" });
  await ask("JSON, not an object", { method, path, body: "5" });
  await ask("JSON null", { method, path, body: "null" });
  await ask("an empty body", { method, path, body: "" });
  await ask("no body", { method, path });
  await ask("text", {
    method,
    path,
    body: '{"login":"admin","password":"compare-pw"}',
    headers: { "content-type": "text/plain" },
  });
  await ask("a form", {
    method,
    path,
    body: "login=admin",
    headers: { "content-type": "application/x-www-form-urlencoded" },
  });
  await ask("a strange charset", {
    method,
    path,
    body: "{}",
    headers: { "content-type": "application/json; charset=nope" },
  });
  await ask("too big", { method, path, body: { login: "x".repeat(120_000) } });
  await ask("packed body", {
    method,
    path,
    body: gzipSync('{"login":"admin","password":"compare-pw"}'),
    headers: { "content-encoding": "gzip" },
  });
  await ask("badly packed body", { method, path, body: "not gzip", headers: { "content-encoding": "gzip" } });
  await ask("demo", { method, path: "/api/auth/demo" }, { demo: "token" });
  await ask("me", { path: "/api/auth/me", as: "demo" });
  await ask("bearer in small letters", s => ({
    path: "/api/auth/me",
    headers: { authorization: `bearer  ${s.id("demo")}` },
  }));
  await ask("logout", { method, path: "/api/auth/logout", as: "demo" });
  await ask("logged out", { path: "/api/auth/me", as: "demo" });
  await ask("logout, nobody", { method, path: "/api/auth/logout" });
  await ask("logout, a made-up token", { method, path: "/api/auth/logout", headers: { authorization: "Bearer nope" } });
  await ask("meta", { path: "/api/meta" });
}
/** Every address that needs somebody, by nobody and by `as`. */
async function refusals(name: string, as?: string): Promise<void> {
  const list: [string, string, unknown?][] = [
    ["GET", "/api/auth/me"],
    ["GET", "/api/say"],
    ["GET", "/api/says"],
    ["PUT", "/api/say", { text: "" }],
    ["DELETE", "/api/say"],
    ["GET", "/api/people"],
    ["GET", "/api/people?kind=staff"],
    ["GET", "/api/people?kind=student"],
    ["POST", "/api/people", { name: "X", kind: "staff" }],
    ["POST", "/api/people", {}],
    ["PATCH", "/api/people/x", { name: "Y" }],
    ["DELETE", "/api/people/x"],
    ["GET", "/api/courses"],
    ["GET", "/api/courses?all=1"],
    ["PATCH", g("Group 2"), { expected: 3 }],
    ["PATCH", g("No such"), { expected: 3 }],
    ["GET", `${g("Group 2")}/students`],
    ["POST", `${g("Group 2")}/students`, { name: "S" }],
    ["DELETE", `${g("Group 2")}/students/x`],
    ["GET", mark("Group 2", DAY)],
    ["PUT", mark("Group 2", DAY), { present: 3 }],
    ["DELETE", mark("Group 2", DAY)],
    ["GET", mark("No such", DAY)],
    ["GET", "/api/accounts"],
    ["POST", "/api/accounts", { login: "sneaky", password: "sneaky-pw-1", role: "admin" }],
    ["PATCH", "/api/accounts/x", { active: false }],
    ["DELETE", "/api/accounts/x"],
    ["POST", "/api/import/people", []],
    ["POST", "/api/import/enrollments", {}],
    ["POST", "/api/import/attendance", {}],
    ["PUT", "/api/people", {}],
    ["GET", "/api/office"],
    ["PUT", "/api/say", "{broken"],
  ];
  for (const [method, path, body] of list) await ask(name, { method, path, body, as });
}
async function people(): Promise<void> {
  const as = "admin",
    path = "/api/people",
    post = { method: "POST", path, as };
  for (const query of [
    "",
    "?kind=teacher",
    "?kind=nope",
    "?kind=teacher&kind=staff",
    "?q=TEACHER%20%201",
    "?q=петросян",
    "?q[]=teacher&all=1",
    "?all=1",
  ])
    await ask("list", { path: path + query, as });
  await ask(
    "add staff",
    { ...post, body: { name: "  Anna   HR ", kind: "staff", role: "hr", floor: 2, email: " a@b.am ", note: "n" } },
    { anna: "id" },
  );
  await ask(
    "add a student",
    { ...post, body: { name: "Student B", kind: "student", role: "ignored" } },
    { studentB: "id" },
  );
  await ask(
    "add a teacher",
    { ...post, body: { name: "By Hand", kind: "teacher", floor: "1", active: false } },
    { byHand: "id" },
  );
  for (const body of [
    {},
    [],
    { kind: "staff" },
    { name: "X" },
    { name: "X", kind: "robot" },
    { name: "   ", kind: "staff" },
    { name: "X", kind: "staff", floor: 3 },
    { name: "X", kind: "staff", floor: 1.5 },
    { name: "X", kind: "staff", floor: "a" },
    { name: "X", kind: "toString" },
    { name: "Floor empty", kind: "staff", floor: "" },
    { name: "Floor null", kind: "staff", floor: null },
    { name: "Floor true", kind: "staff", floor: true },
    { name: 12345, kind: "staff", role: 7, email: 8, note: 9 },
    { name: { a: 1 }, kind: "staff", active: 0 },
    { name: ["In", "a list"], kind: ["staff"], active: "no" },
    {
      name: `Long ${"n".repeat(200)}`,
      kind: "staff",
      role: "r".repeat(100),
      email: "e".repeat(200),
      note: "o".repeat(700),
    },
    { name: "Odd role", kind: "staff", role: "constructor" },
    { name: "Own role", kind: "staff", role: "Садовник" },
    { name: null, kind: "staff" },
    { name: 0, kind: "staff" },
    { name: false, kind: "staff" },
  ])
    await ask(`add ${JSON.stringify(body).slice(0, 60)}`, { ...post, body });
  await ask("add, broken JSON", { ...post, body: '{"name":' });
  await ask("add, no body", post);
  const anna = (body: unknown) =>
    ask(`change ${JSON.stringify(body)}`, s => ({ method: "PATCH", path: `${path}/${s.id("anna")}`, as, body }));
  for (const body of [
    {},
    { floor: 1 },
    { floor: null },
    { floor: 9 },
    { role: "" },
    { role: "director" },
    { name: "" },
    { name: null },
    { kind: "nope" },
    { active: false },
    { active: 1 },
    { kind: "teacher" },
    { kind: "staff" },
    { kind: "staff", role: "hr", floor: 2, note: null },
  ])
    await anna(body);
  await ask("change nobody", { method: "PATCH", path: `${path}/nobody`, as, body: { name: "Z" } });
  await ask("delete", s => ({ method: "DELETE", path: `${path}/${s.id("byHand")}`, as }));
  await ask("delete again", s => ({ method: "DELETE", path: `${path}/${s.id("byHand")}`, as }));
  await ask("list", { path: `${path}?all=1`, as });
  await ask("on the map", { path: "/api/office" });
  for (const date of [DAY, "2026-11-28", "abc", "", `${DAY}&date=${DAY}`])
    await ask("on the map", { path: `/api/office?date=${date}` });
}
async function accounts(): Promise<void> {
  const as = "admin",
    path = "/api/accounts",
    post = { method: "POST", path, as };
  await ask("list", { path, as });
  await ask("the teacher", { path: `/api/people?kind=teacher&q=${encodeURIComponent(T1)}`, as }, { t1: "0.id" });
  await ask(
    "add a teacher's",
    s => ({ ...post, body: { login: "teach1", password: "teacher-pw-1", role: "teacher", personId: s.id("t1") } }),
    { teach1: "id" },
  );
  await ask("the same login", { ...post, body: { login: "TEACH1", password: "teacher-pw-1", name: "X" } });
  await ask(
    "by a name",
    { ...post, body: { login: "by.name", password: 1234567890, role: "boss", name: " Teacher   2  Հակոբյան" } },
    { byName: "id" },
  );
  await ask(
    "a second admin",
    { ...post, body: { login: "second@x-1", password: "second-pw", role: "admin" } },
    { second: "id" },
  );
  for (const body of [
    {},
    [],
    { login: "ab", password: "12345678" },
    { login: "имя", password: "12345678" },
    { login: "a b c", password: "12345678" },
    { login: "x".repeat(70), password: "12345678" },
    { login: "short", password: "1234567" },
    { login: "nopw", role: "admin" },
    { login: "noone", password: "12345678" },
    { login: "noone", password: "12345678", personId: "nobody" },
    { login: "noone", password: "12345678", role: "teacher", name: "  " },
    { login: 12345, password: "12345678", name: 5 },
  ])
    await ask(`add ${JSON.stringify(body).slice(0, 60)}`, { ...post, body });
  await ask(
    "teacher in",
    { method: "POST", path: "/api/auth/login", body: { login: "Teach1", password: "teacher-pw-1" } },
    { teacher: "token" },
  );
  await ask(
    "second in",
    { method: "POST", path: "/api/auth/login", body: { login: "second@x-1", password: "second-pw" } },
    { secondIn: "token" },
  );
  await ask("teacher's me", { path: "/api/auth/me", as: "teacher" });
  await ask("list", { path, as });
}
async function accountChanges(): Promise<void> {
  const as = "admin";
  const change = (who: string, body: unknown) =>
    ask(`change ${who} ${JSON.stringify(body)}`, s => ({
      method: "PATCH",
      path: `/api/accounts/${s.id(who)}`,
      as,
      body,
    }));
  const drop = (who: string) =>
    ask(`delete ${who}`, s => ({ method: "DELETE", path: `/api/accounts/${s.id(who)}`, as }));
  for (const body of [
    {},
    { password: "short" },
    { password: null },
    { name: "  New   Name " },
    { name: "" },
    { name: null },
    { personId: "nobody" },
    { personId: null },
    { active: false },
    { active: true },
    { active: false, password: "x" },
    { name: "Kept?", personId: "nobody" },
  ])
    await change("byName", body);
  await ask("give a person", s => ({
    method: "PATCH",
    path: `/api/accounts/${s.id("byName")}`,
    as,
    body: { personId: s.id("t1") },
  }));
  await change("teach1", { password: "teacher-pw-2" });
  await ask("the teacher's session is over", { path: "/api/auth/me", as: "teacher" });
  await ask("the old password", {
    method: "POST",
    path: "/api/auth/login",
    body: { login: "teach1", password: "teacher-pw-1" },
  });
  await ask(
    "the new password",
    { method: "POST", path: "/api/auth/login", body: { login: "teach1", password: "teacher-pw-2" } },
    { teacher: "token" },
  );
  await change("teach1", { active: false });
  await ask("switched off: out", { path: "/api/auth/me", as: "teacher" });
  await ask("switched off: not in", {
    method: "POST",
    path: "/api/auth/login",
    body: { login: "teach1", password: "teacher-pw-2" },
  });
  await change("teach1", { active: true });
  await ask("switched on: in again", { path: "/api/auth/me", as: "teacher" });
  await change("adminId", { password: "compare-pw-2" });
  await ask("one's own session is kept", { path: "/api/auth/me", as });
  await drop("adminId");
  await change("second", { active: false });
  await ask("the second is out", { path: "/api/auth/me", as: "secondIn" });
  // (taken by the new one only, and nothing is changed by it: deleting it now would leave the two unlike each other)
  await ask('change second {"active":false}, again', s => ({
    method: "PATCH",
    path: `/api/accounts/${s.id("second")}`,
    as,
    body: { active: false },
  }));
  await change("adminId", { active: false });
  await change("second", { active: true });
  await drop("second");
  await drop("second");
  await drop("byName");
  await ask("change nobody", { method: "PATCH", path: "/api/accounts/nobody", as, body: {} });
  await ask("delete nobody", { method: "DELETE", path: "/api/accounts/nobody", as });
  await ask("list", { path: "/api/accounts", as });
}
async function courses(): Promise<void> {
  for (const as of ["admin", "teacher"]) {
    await ask(`${as}'s`, { path: "/api/courses", as });
    await ask(`${as}'s, all`, { path: "/api/courses?all=1", as });
    const own = "Group 1";
    for (const body of [
      { expected: 12 },
      { note: " a note " },
      {},
      { expected: "15", note: 5 },
      { expected: null },
      { expected: "" },
      { expected: 0 },
      { expected: 1000 },
      { expected: 1001 },
      { expected: -1 },
      { expected: 2.5 },
      { expected: "many" },
      { expected: [7] },
      [],
      { note: null },
      { note: "x".repeat(600), expected: 20 },
      { expected: null, note: "" },
    ])
      await ask(`${as}: ${JSON.stringify(body).slice(0, 50)}`, { method: "PATCH", path: g(own), as, body });
    const students = `${g(own)}/students`;
    await ask(`${as}: students`, { path: students, as });
    await ask(
      `${as}: a new one`,
      { method: "POST", path: students, as, body: { name: `By ${as}`, email: "s@x.am", kind: "staff" } },
      { [`by-${as}`]: "id" },
    );
    await ask(`${as}: a known one`, s => ({
      method: "POST",
      path: students,
      as,
      body: { personId: s.id("studentB") },
    }));
    await ask(`${as}: not a student`, s => ({ method: "POST", path: students, as, body: { personId: s.id("anna") } }));
    for (const body of [{}, { name: " " }, { personId: "nobody" }, { personId: 5, name: "Five" }])
      await ask(`${as}: ${JSON.stringify(body)}`, { method: "POST", path: students, as, body });
    await ask(`${as}: students`, { path: students, as });
    await ask(`${as}: counted`, { path: mark(own, DAY), as });
    await ask(`${as}: absent`, s => ({
      method: "PUT",
      path: mark(own, DAY),
      as,
      body: { absent: [s.id(`by-${as}`), s.id(`by-${as}`), "nobody", 5, null] },
    }));
    await ask(`${as}: absent`, { path: mark(own, DAY), as });
    await ask(`${as}: on the map`, { path: `/api/office?date=${DAY}` });
    for (const body of [
      { present: 3 },
      { present: "4" },
      { present: null },
      {},
      [],
      { present: -1 },
      { present: 1001 },
      { present: 1.5 },
      { present: true },
      { present: "" },
      { absent: "x" },
      { absent: [], present: 0 },
    ])
      await ask(`${as}: ${JSON.stringify(body)}`, { method: "PUT", path: mark(own, DAY), as, body });
    await ask(`${as}: today`, { method: "PUT", path: mark(own, today()), as, body: { present: 2 } });
    await ask(`${as}: courses with a mark`, { path: "/api/courses", as });
    await ask(`${as}: bad day`, { path: mark(own, "yesterday"), as });
    await ask(`${as}: bad day`, { method: "PUT", path: mark(own, "2026-99-99"), as, body: {} });
    await ask(`${as}: bad day`, { method: "DELETE", path: mark(own, "x"), as });
    await ask(`${as}: absent again`, s => ({
      method: "PUT",
      path: mark(own, DAY),
      as,
      body: { absent: [s.id("studentB")] },
    }));
    await ask(`${as}: off the list`, s => ({ method: "DELETE", path: `${students}/${s.id("studentB")}`, as }));
    await ask(`${as}: not absent any more`, { path: mark(own, DAY), as });
    await ask(`${as}: off the list again`, s => ({ method: "DELETE", path: `${students}/${s.id("studentB")}`, as }));
    await ask(`${as}: the mark away`, { method: "DELETE", path: mark(own, DAY), as });
    await ask(`${as}: the mark away again`, { method: "DELETE", path: mark(own, DAY), as });
    await ask(`${as}: without the mark`, { path: mark(own, DAY), as });
  }
  for (const group of ["  Group   0 ", "UI/UX 100% & more?", "constructor", "Dateless", "Backwards", "group 1"]) {
    await ask("a name of its own", { method: "PATCH", path: g(group), as: "admin", body: { expected: 9 } });
    await ask("a name of its own", { path: mark(group, DAY), as: "admin" });
  }
  await ask("a name that is not one", { path: "/api/courses/%E0%A4%A/students", as: "admin" });
  await ask("on the map", { path: `/api/office?date=${DAY}` });
}
async function says(): Promise<void> {
  const put = async (as: string, body: unknown) => {
    await ask(`${as} says ${JSON.stringify(body).slice(0, 60)}`, { method: "PUT", path: "/api/say", as, body });
    await sleep(3); // (the list is by the time of writing)
  };
  await put("teacher", { text: "  Сегодня   без домашки  ", name: "Somebody Else" });
  await put("admin", { text: "Кофе в 15:00", name: " Anna   HR" });
  await put("admin", { text: "no name" });
  await put("admin", { text: "x".repeat(80), name: "Eighty" });
  await put("admin", { text: "x".repeat(81), name: "Eighty" });
  await put("admin", { text: "🙂".repeat(80), name: "Smiles" });
  await put("admin", { text: "🙂".repeat(81), name: "Smiles" });
  await put("admin", { text: `${"y ".repeat(300)}`, name: "Cut" });
  await put("admin", { text: 42, name: 43 });
  await put("admin", { text: { a: 1 }, name: "object" });
  await put("admin", { text: "other letters", name: "ANNA hr" });
  await put("teacher", []);
  await put("teacher", { text: "again" });
  for (const as of ["admin", "teacher"]) {
    for (const path of [
      "/api/says",
      "/api/say",
      "/api/say?name=Anna%20HR",
      "/api/say?name=nobody",
      "/api/say?name=Anna&name=HR",
    ])
      await ask(as, { path, as });
  }
  await ask("on the map", { path: "/api/office" });
  for (const [as, path] of [
    ["teacher", "/api/say?name=Anna%20HR"],
    ["admin", "/api/say"],
    ["admin", "/api/say?name=anna%20hr"],
    ["admin", "/api/say?name=nobody"],
  ] as const)
    await ask(`${as} takes away`, { method: "DELETE", path, as });
  await put("admin", { text: "", name: "Smiles" });
  await put("admin", { name: "Eighty" });
  await ask("the lines", { path: "/api/says", as: "admin" });
}
async function imports(): Promise<void> {
  const send = (what: string, body: unknown, headers: Record<string, string> = {}) =>
    ask(`${what} ${JSON.stringify(body).slice(0, 70)}`, {
      method: "POST",
      path: `/api/import/${what}`,
      headers: { "x-api-key": "compare-key", ...headers },
      body,
    });
  await send("people", [], { "x-api-key": "wrong" });
  const two = [
    { externalId: "s-1", name: "Ext  One", kind: "student", email: "one@x.am" },
    { externalId: "s-2", name: "Ext Two", kind: "student" },
  ];
  await send("people", two);
  await send("people", {
    people: [
      { externalId: "s-1", name: "Ext One Again" },
      { externalId: 3, name: "Three", kind: "staff", role: "it", floor: 1 },
    ],
  });
  await send("people", two, { "x-source": "  another site  " });
  await send("people", two, { "x-source": "y".repeat(60) });
  for (const body of [
    {},
    [],
    { people: "x" },
    [{ name: "No id", kind: "student" }],
    [{ externalId: "s-9", name: "Nine", kind: "student" }, { externalId: "s-10" }],
    [null],
    [5],
  ])
    await send("people", body);
  await send(
    "people",
    Array.from({ length: 1500 }, (_, k) => ({
      externalId: `many-${k}`,
      name: `Many ${k}`,
      kind: "student",
      active: k % 2,
      note: "z".repeat(100),
    })),
  );
  await ask("what came in", { path: "/api/people?kind=student&all=1", as: "admin" });
  await ask("broken JSON", {
    method: "POST",
    path: "/api/import/people",
    headers: { "x-api-key": "compare-key" },
    body: "[{]",
  });
  await ask("broken JSON, wrong key", { method: "POST", path: "/api/import/people", body: "[{]" });
  await ask("too big", {
    method: "POST",
    path: "/api/import/people",
    headers: { "x-api-key": "compare-key" },
    body: `["${"x".repeat(5_300_000)}"]`,
  });
  for (const body of [
    { group: " Group   3 ", students: ["s-1", "s-2", "s-1"] },
    { group: "Group 3", students: [3] },
    { group: "Group 3", students: ["s-2"], replace: true },
    { group: "Group 3", students: ["s-1", "nobody"], replace: true },
    { group: "Not in the schedule", students: ["s-1"] },
    {},
    [],
    { group: "Group 3" },
    { students: [] },
    { group: "Group 3", students: "s-1" },
    { group: "Group 3", students: [null] },
    { group: "Group 3", students: [], replace: false },
    { group: 77, students: [] },
  ])
    await send("enrollments", body);
  await send("enrollments", { group: "Group 3", students: ["s-1"] }, { "x-source": "another site" });
  for (const body of [
    { group: "Group 3", date: DAY, absent: ["s-2"] },
    { group: "Group 3", date: DAY, absent: ["nobody"] },
    { group: "Group 3", date: DAY, present: 5 },
    { group: "Group 3", date: DAY, present: -5 },
    { group: "Group 3", date: DAY },
    { group: "Group 3", date: "x" },
    { group: "Group 3" },
    {},
    [],
    { date: DAY },
    { group: "Brand new", date: DAY, present: "8" },
    { group: "Group 3", date: DAY, absent: ["s-2", "s-2"] },
    { group: "Group 3", date: DAY, absent: ["s-1", "s-1"], present: null },
  ])
    await send("attendance", body);
  await ask("known by its students only", { path: `${g("Not in the schedule")}/students`, as: "admin" });
  await ask("after the imports", { path: mark("Group 3", DAY), as: "admin" });
  await ask("a person goes, their places too", s => ({
    method: "DELETE",
    path: `/api/people/${s.id("studentB")}`,
    as: "admin",
  }));
  // (one the schedule names is not deleted any more, check.ts: the account is given a person made by hand for this)
  await ask("another person for the teacher", s => ({
    method: "PATCH",
    path: `/api/accounts/${s.id("teach1")}`,
    as: "admin",
    body: { personId: s.id("anna") },
  }));
  await ask("the teacher's own person goes", s => ({
    method: "DELETE",
    path: `/api/people/${s.id("anna")}`,
    as: "admin",
  }));
  await ask("the teacher without a person", { path: "/api/auth/me", as: "teacher" });
  await ask("the teacher without a person", { path: "/api/courses?all=1", as: "teacher" });
}
async function refreshes(set: (mode: SourceMode) => void): Promise<void> {
  const path = "/api/refresh",
    method = "POST";
  await ask("again", { method, path });
  for (const mode of ["error", "notList", "empty", "notJson", "gone"] as const) {
    set(mode);
    await ask(`the source: ${mode}`, { method, path });
    await ask(`the source: ${mode}`, { path: "/api/health" });
  }
  await ask("the copy is kept", { path: "/api/rooms" });
  set("grown");
  await ask("one more lesson", { method, path });
  await ask("one more lesson", { path: "/api/health" });
  await ask("one more teacher", { path: "/api/people?kind=teacher", as: "admin" });
  set("good");
  await ask("back", { method, path });
}

// ---------- the viewers
interface Told {
  t: string;
  id?: number;
  n?: number;
  f?: number;
  l?: [number, number, number][];
}
interface Page {
  ws: WebSocket;
  id: number;
  got: Told[];
  /** the first message as it came */
  first: string;
  closed: number;
}
/** How a connection is met: 0 let in, else the status and headers of the refusal. */
const met = (s: Side, origin: string, path = "/api/live") =>
  new Promise<Json>(done => {
    const ws = new WebSocket(`ws://127.0.0.1:${s.port}${path}`, origin ? { origin } : {});
    ws.on("open", () => {
      ws.close();
      done(0);
    });
    ws.on("unexpected-response", (_req, res) => {
      done([res.statusCode ?? -1, res.statusMessage ?? "", JSON.stringify(res.headers)]);
      ws.terminate();
    });
    ws.on("error", e => done(e.message));
  });
const open = (s: Side) =>
  new Promise<Page>((done, failed) => {
    const ws = new WebSocket(`ws://127.0.0.1:${s.port}/api/live`, { origin: "http://localhost:3000" });
    const page: Page = { ws, id: 0, got: [], first: "", closed: 0 };
    ws.on("error", failed);
    ws.on("close", code => (page.closed = code));
    ws.on("message", (d: Buffer) => {
      const m = JSON.parse(d.toString()) as Told;
      page.got.push(m);
      if (page.got.length > 1) return;
      page.id = m.id ?? 0;
      page.first = d.toString().replace(String(page.id), "<id>");
      done(page);
    });
  });
async function viewers(s: Side): Promise<{ [key: string]: Json }> {
  const out: { [key: string]: Json } = {};
  for (const origin of ["https://example.com", "", "null", "https://office.example", "http://localhost:3000"])
    out[`met "${origin}"`] = await met(s, origin);
  out["met on /api/other"] = await met(s, "http://localhost:3000", "/api/other");
  out["met with a query"] = await met(s, "http://localhost:3000", "/api/live?x=1");
  await sleep(500);
  const a = await open(s),
    b = await open(s);
  const names = new Map([
    [a.id, "a"],
    [b.id, "b"],
  ]);
  const say = (p: Page, m: unknown) => p.ws.send(typeof m === "string" ? m : JSON.stringify(m));
  // what a page was told since the last look: each different thing once
  const told = (p: Page): Json => {
    const list = p.got.splice(0).map(m => {
      const name = (id: number | undefined) => names.get(id ?? 0) ?? "?";
      if (m.t !== "at") return JSON.stringify({ ...m, ...(m.id === undefined ? {} : { id: name(m.id) }) });
      return JSON.stringify({ ...m, l: m.l?.map(([id, ...at]) => [name(id), ...at]) });
    });
    return [...new Set(list)];
  };
  const look = async (name: string, ms = 700) => {
    await sleep(ms);
    out[name] = [a, b].map(told);
  };
  out["hello"] = [a.first, b.first];
  await look("two on the map");
  say(a, { t: "at", f: 1, x: 3.14159, y: 5 });
  await look("a comes to floor 1, alone");
  say(b, { t: "at", f: 1, x: 7, y: 8.26 });
  await look("b comes there");
  say(a, { t: "at", f: 1, x: -4.05, y: 500 });
  await look("a moves");
  for (const m of [
    { t: "at", f: 1, x: 501, y: 1 },
    { t: "at", f: 3, x: 1, y: 1 },
    { t: "at", f: "1", x: 1, y: 1 },
    { t: "at", f: 1, x: "1", y: 1 },
    { t: "at", f: 1, x: null, y: 1 },
    { t: "what" },
    {},
    [],
  ])
    say(a, m);
  await look("what means nothing");
  say(a, { t: "at", f: 2, x: 1, y: 1 });
  await look("a goes to floor 2");
  say(a, { t: "at", f: 1, x: 2, y: 2 });
  await look("too soon back: not yet", 150);
  await look("back once its second is over", 1300);
  say(b, { t: "eye", on: false });
  await look("b hides");
  say(b, { t: "at", f: 1, x: 9, y: 9 });
  say(a, { t: "at", f: 1, x: 6, y: 6 });
  await look("nothing of the hidden, nothing to them");
  say(b, { t: "eye", on: true });
  await sleep(900);
  say(b, { t: "at", f: 1, x: 9, y: 9 });
  await look("b is back");
  say(a, { t: "at", f: 0, x: 0, y: 0 });
  await look("a looks at both floors");
  // the ways to be shut out
  const shut: [string, (p: Page) => void][] = [
    ["nonsense", p => p.ws.send("not the viewers' talk")],
    ["null", p => p.ws.send("null")],
    ["a number", p => p.ws.send("5")],
    ["bytes", p => p.ws.send(Buffer.from("{}"), { binary: true })],
    ["too long", p => say(p, { t: "at", f: 1, x: 1, y: 1, more: "x".repeat(300) })],
    [
      "a flood",
      p => {
        for (let k = 0; k < 400; k++) say(p, { t: "at", f: 1, x: k % 50, y: 5 });
      },
    ],
    [
      "quite many",
      p => {
        for (let k = 0; k < 40; k++) say(p, { t: "at", f: 2, x: k % 50, y: 5 });
      },
    ],
  ];
  const pages = await Promise.all(shut.map(() => open(s)));
  shut.forEach(([, act], k) => act(pages[k]!));
  await sleep(700);
  shut.forEach(([name], k) => (out[`shut out for ${name}`] = pages[k]!.closed));
  pages.forEach(p => p.ws.close());
  await sleep(700);
  out["how many at the end"] = b.got.findLast(m => m.t === "n")?.n ?? -1;
  a.ws.close();
  b.ws.close();
  return out;
}

// ---------- what is on the disk
function onDisk(s: Side): { [key: string]: Json } {
  const db = new DatabaseSync(join(s.data, "office.db"));
  const rows = (sql: string) => db.prepare(sql).all() as unknown as { [key: string]: Json }[];
  const out: { [key: string]: Json } = {
    files: readdirSync(s.data, { recursive: true })
      .map(String)
      .filter(f => !/-(wal|shm)$/.test(f))
      .sort(),
    schedule: s.neutral(JSON.parse(readFileSync(join(s.data, "schedules.json"), "utf8")) as Json),
    tables: rows("SELECT name, type, sql FROM sqlite_master ORDER BY name").map(r => ({
      ...r,
      sql: typeof r.sql === "string" ? r.sql.replace(/\s+/g, " ") : null,
    })),
    mode: { ...rows("PRAGMA journal_mode")[0] },
  };
  for (const [table, order] of [
    ["people", "kind, name, source"],
    ["courses", "group_key"],
    ["attendance", "group_key, day"],
    ["says", "name"],
    ["accounts", "login"],
  ] as const)
    out[table] = rows(`SELECT * FROM ${table} ORDER BY ${order}`).map(r =>
      s.neutral({ ...r, ...("pass" in r ? { pass: String(r.pass).replace(/[\da-f]{2}/g, "h") } : {}) }),
    );
  out.enrollments = rows("SELECT group_key, COUNT(*) n FROM enrollments GROUP BY group_key").map(r => ({ ...r }));
  out.sessions = rows("SELECT length(token) length, expires FROM sessions ORDER BY rowid").map(r =>
    s.neutral({ ...r }),
  );
  db.close();
  return out;
}

// ---------- the run
const started = Date.now();
const source = await startSource();
const start = (settings: Record<string, string>) =>
  both(async s => {
    s.forget();
    s.service = await startService(s.code, { SOURCE_URL: source.url, DATA_DIR: s.data, ...settings });
  });
const logs: string[] = [];
const stop = async () => {
  await both(async s => {
    await s.service?.stop();
  });
  logs.push(sides[1].service?.log() ?? "");
};
try {
  console.log(`old: ${DIRS.old}\nnew: ${DIRS.new}`);
  await start({
    ADMIN_PASSWORD: "compare-pw",
    // (on by itself in the old one, off in the new)
    DEMO_LOGIN: "1",
    INTEGRATION_KEY: "compare-key",
    CORS_ORIGINS: " https://office.example , https://two.example,",
  });
  await schedule();
  await packedAndCors();
  await logins();
  await refusals("nobody");
  await people();
  await accounts();
  await refusals("the teacher", "teacher");
  await courses();
  await says();
  await imports();
  await accountChanges();
  const [a, b] = await both(viewers);
  for (const name of Object.keys(a)) {
    asked++;
    report(`viewers, ${name}`, differences(a[name], b[name]));
  }
  await refreshes(mode => (source.mode = mode));
  await stop();
  const [x, y] = [onDisk(sides[0]), onDisk(sides[1])];
  for (const name of Object.keys(x)) {
    asked++;
    report(`on the disk, ${name}`, differences(x[name], y[name]));
  }

  // both on what the old one wrote; the source down, everything that can be switched off is off
  const kept = sides[0].data;
  for (const s of sides) {
    s.data = join(root, `${s.name}-again`);
    cpSync(kept, s.data, { recursive: true });
    Object.assign(s.kept, sides[0].kept);
  }
  source.mode = "error";
  await start({
    REFRESH_TOKEN: "again",
    DEMO_LOGIN: "0",
    VIEWERS_MAX: "0",
    CORS_ORIGINS: "*",
    REFRESH_MINUTES: "0.1",
    ADMIN_PASSWORD: "not taken",
  });
  for (const path of ["/api/health", "/api/schedules", "/api/history", "/api/meta", `/api/office?date=${DAY}`])
    await ask("again", { path });
  for (const path of [
    "/api/auth/me",
    "/api/people?all=1",
    "/api/courses?all=1",
    "/api/accounts",
    "/api/says",
    mark("Group 3", DAY),
  ])
    await ask("again, the old session", { path, as: "admin" });
  const login = { method: "POST", path: "/api/auth/login" };
  await ask("again, the password", { ...login, body: { login: "admin", password: "compare-pw-2" } });
  await ask("again, the setting is not taken", { ...login, body: { login: "admin", password: "not taken" } });
  await ask("no demo", { method: "POST", path: "/api/auth/demo" });
  await ask("no import", { method: "POST", path: "/api/import/people", headers: { "x-api-key": "" }, body: [] });
  await ask("refresh without the token", { method: "POST", path: "/api/refresh" });
  await ask("refresh with a wrong one", { method: "POST", path: "/api/refresh", headers: { "x-token": "no" } });
  await ask("refresh with it", { method: "POST", path: "/api/refresh", headers: { "x-token": "again" } });
  await origins();
  asked++;
  report("viewers off", differences(...(await both(s => met(s, "http://localhost:3000")))));
  await stop();

  // nothing on the disk, nothing from the source, no password given
  for (const s of sides) mkdirSync((s.data = join(root, `${s.name}-empty`)));
  await start({ ADMIN_LOGIN: "boss", DEMO_LOGIN: "1", VIEWERS_MAX: "1" });
  for (const path of [
    "/api/health",
    "/api/schedules",
    "/api/rooms",
    "/api/day",
    "/api/day?date=x",
    "/api/week",
    "/api/now",
    "/api/history",
    "/api/office",
    "/api/meta",
  ])
    await ask("nothing yet", { path });
  const file = await both(async s => readFileSync(join(s.data, "admin-password.txt"), "utf8"));
  sides.forEach((s, k) => (s.kept.made = /^password: (.+)$/m.exec(file[k as 0 | 1])?.[1] ?? ""));
  asked++;
  report(
    "admin-password.txt",
    differences(...(file.map(t => t.replace(/^(password: ).{12}$/m, "$1…")) as [string, string])),
  );
  await ask("the made-up password", s => ({ ...login, body: { login: "boss", password: s.id("made") } }), {
    admin: "token",
  });
  await ask("no courses yet", { path: "/api/courses?all=1", as: "admin" });
  await ask("no people yet", { path: "/api/people", as: "admin" });
  asked++;
  const full = await both(async s => {
    const first = await open(s);
    const second = await met(s, "http://localhost:3000");
    first.ws.close();
    return second;
  });
  report("viewers: full", differences(...full));
  await stop();
} finally {
  await both(async s => {
    await s.service?.stop();
  });
  source.close();
  rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
console.log("\nmeant to differ:");
for (const x of INTENDED) {
  const n = came.get(x) ?? 0;
  if (!n) differing++;
  console.log(n ? `  ${x.why} (${n})` : `DIFF meant to differ and does not: ${x.why}`);
}
if (differing) console.log(`\nwhat the new one wrote last:\n${logs.join("").slice(-3000)}`);
const by = [...statuses].sort(([a], [b]) => a - b).map(([status, n]) => `${status}: ${n}`);
console.log(
  `\n${asked} compared in ${Math.round((Date.now() - started) / 1000)} s (${by.join(", ")}), ${differing ? `${differing} differ` : "all the same but for what is meant"}`,
);
process.exit(differing ? 1 : 0);
