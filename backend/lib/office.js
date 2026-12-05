// The office's people, courses and attendance (lib/db.js), as addresses under /api:
//
//   POST /api/auth/login {login, password}  -> {token, account};  POST /api/auth/logout;  GET /api/auth/me
//   POST /api/auth/demo                  the demo's quick way in, as the first admin (only with DEMO_LOGIN on)
//   GET  /api/meta                       the kinds of people and the staff's roles (for the panel's lists), demo: on?
//   GET  /api/office?date=               for the map (no login): the staff on site, and per group of that day how many
//                                        students it has and how many are present
//   people (admin; a teacher may read and add students):
//   GET  /api/people?kind=&q=&all=1      POST /api/people   PATCH /api/people/:id   DELETE /api/people/:id
//   courses (the schedule's groups; admin: all of them, a teacher: their own):
//   GET  /api/courses?all=1              PATCH /api/courses/:group {expected, note}
//   GET  /api/courses/:group/students    POST {personId | name}    DELETE /api/courses/:group/students/:id
//   attendance (admin, or the group's teacher):
//   GET  /api/attendance/:group/:date    PUT {absent: [ids]} or {present: n}    DELETE (back to "everybody is here")
//   the line over one's character on the map (a teacher: their own; an admin: anybody's, by name):
//   GET  /api/say?name=                  PUT /api/say {text, name?}   (an empty text takes the line away)
//   GET  /api/says                       the lines showing now (an admin: everybody's; a teacher: their own)
//   DELETE /api/say?name=                takes a line away. A line stays two hours at most (SAY_HOURS).
//   accounts (admin): GET /api/accounts  POST {login, password, role, personId?, name?}  PATCH /api/accounts/:id  DELETE
//   for parent sites (header x-api-key: INTEGRATION_KEY), by their own ids:
//   POST /api/import/people [{externalId, name, kind, role?, email?, floor?, active?}]
//   POST /api/import/enrollments {group, students: [externalId], replace?}
//   POST /api/import/attendance {group, date, absent: [externalId]} or {group, date, present}
import express from "express";
import { randomUUID } from "node:crypto";
import { hashPassword } from "./auth.js";
import { dayOf, isDayKey, onDay } from "./schedule.js";

export const KINDS = { staff: "Персонал", teacher: "Учитель", student: "Студент" };
export const ROLES = {
  director: "Директор",
  manager: "Менеджер",
  hr: "HR",
  office: "Офис-менеджер",
  reception: "Ресепшн",
  cleaner: "Уборщик",
  video: "Монтажёр",
  smm: "SMM",
  designer: "Дизайнер",
  it: "IT",
  security: "Охрана",
  other: "Другое",
};
export const SAY_MAX = 80; // the line over a character: how long it may be
export const SAY_HOURS = 2; // and how long it stays, at most, from when it was written
export const clean = s => (s ? String(s).split(/\s+/).filter(Boolean).join(" ") : "");
const NOT_TEACHERS = new Set(["", "Students"]);
const sayLive = s => Date.now() - Date.parse(s.updated_at) < SAY_HOURS * 3600_000;

// the schedule's groups: name -> { teachers, rooms, kinds, last day }
// (once per copy of the schedule: every check of whose group it is asks)
const groupsKept = new WeakMap();
export function groupsOf(items) {
  let out = groupsKept.get(items);
  if (!out) groupsKept.set(items, (out = groupsList(items)));
  return out;
}
function groupsList(items) {
  const out = new Map();
  for (const s of items) {
    const key = clean(s.group);
    if (!key) continue;
    const g = out.get(key) || { key, teachers: new Set(), rooms: new Set(), kinds: new Set(), last: "" };
    const t = clean(s.teacher);
    if (!NOT_TEACHERS.has(t)) g.teachers.add(t);
    if (s.roomName) g.rooms.add(s.roomName);
    if (s.studentEmployment) g.kinds.add(s.studentEmployment);
    const end = new Date(s.endDate);
    if (!Number.isNaN(+end)) {
      const d = dayOf(end);
      if (d > g.last) g.last = d;
    }
    out.set(key, g);
  }
  return out;
}

class Bad extends Error {
  constructor(msg, status = 400) {
    super(msg);
    this.status = status;
  }
}
const str = (v, max = 200) => (v == null ? "" : String(v).trim().slice(0, max));
const int = (v, lo, hi) => {
  if (v === null || v === "" || v === undefined) return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < lo || n > hi) throw new Bad(`число от ${lo} до ${hi}`);
  return n;
};

export function officeRouter({ db, auth, items, integrationKey = "", demo = false }) {
  const r = express.Router();
  const stamp = () => new Date().toISOString();
  const q = {
    person: db.prepare("SELECT * FROM people WHERE id = ?"),
    byExternal: db.prepare("SELECT * FROM people WHERE source = ? AND external_id = ?"),
    addPerson: db.prepare(
      "INSERT INTO people (id, name, kind, role, floor, email, note, active, source, external_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ),
    course: db.prepare("SELECT * FROM courses WHERE group_key = ?"),
    courses: db.prepare("SELECT * FROM courses"),
    putCourse: db.prepare(
      "INSERT INTO courses (group_key, expected, note, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (group_key) DO UPDATE SET expected = excluded.expected, note = excluded.note, updated_at = excluded.updated_at",
    ),
    roster: db.prepare(
      "SELECT p.* FROM enrollments e JOIN people p ON p.id = e.person_id WHERE e.group_key = ? ORDER BY p.name",
    ),
    rosterCounts: db.prepare(
      "SELECT e.group_key k, COUNT(*) n FROM enrollments e JOIN people p ON p.id = e.person_id WHERE p.active = 1 GROUP BY e.group_key",
    ),
    enroll: db.prepare("INSERT OR IGNORE INTO enrollments (group_key, person_id) VALUES (?, ?)"),
    unenroll: db.prepare("DELETE FROM enrollments WHERE group_key = ? AND person_id = ?"),
    unenrollAll: db.prepare("DELETE FROM enrollments WHERE group_key = ?"),
    mark: db.prepare("SELECT * FROM attendance WHERE group_key = ? AND day = ?"),
    marksOfDay: db.prepare("SELECT * FROM attendance WHERE day = ?"),
    putMark: db.prepare(
      "INSERT INTO attendance (group_key, day, present, absent, marked_by, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (group_key, day) DO UPDATE SET present = excluded.present, absent = excluded.absent, marked_by = excluded.marked_by, updated_at = excluded.updated_at",
    ),
    dropMark: db.prepare("DELETE FROM attendance WHERE group_key = ? AND day = ?"),
    staffOn: db.prepare("SELECT id, name, role, floor FROM people WHERE kind = 'staff' AND active = 1 ORDER BY name"),
    accounts: db.prepare(
      "SELECT a.*, p.name person_name FROM accounts a LEFT JOIN people p ON p.id = a.person_id ORDER BY a.role, a.login",
    ),
    account: db.prepare("SELECT * FROM accounts WHERE id = ?"),
    addAccount: db.prepare(
      "INSERT INTO accounts (id, login, name, role, person_id, pass, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
    ),
    admins: db.prepare("SELECT COUNT(*) n FROM accounts WHERE role = 'admin' AND active = 1"),
    say: db.prepare("SELECT * FROM says WHERE name = ?"),
    says: db.prepare("SELECT * FROM says ORDER BY updated_at DESC"),
    oldSays: db.prepare("DELETE FROM says WHERE updated_at < ?"),
    putSay: db.prepare(
      "INSERT INTO says (name, text, by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (name) DO UPDATE SET text = excluded.text, by = excluded.by, updated_at = excluded.updated_at",
    ),
    dropSay: db.prepare("DELETE FROM says WHERE name = ?"),
  };

  // ---------- who may do what
  const who = (req, res, next) => {
    const a = auth.who(req);
    if (!a) return res.status(401).json({ error: "Нужно войти" });
    req.account = a;
    next();
  };
  const admin = (req, res, next) =>
    req.account.role === "admin" ? next() : res.status(403).json({ error: "Только для администратора" });
  const teacherName = a => clean((a.person_id && q.person.get(a.person_id)?.name) || a.name);
  // the groups an account may manage: all for an admin, a teacher's own (the schedule names them as its teacher)
  const mayManage = (a, key) =>
    a.role === "admin" || (groupsOf(items()).get(key)?.teachers.has(teacherName(a)) ?? false);
  const ownGroup = (req, res, next) => {
    const key = clean(req.params.group);
    if (!groupsOf(items()).has(key) && !q.course.get(key))
      return res.status(404).json({ error: "Нет такой группы в расписании" });
    if (!mayManage(req.account, key)) return res.status(403).json({ error: "Это не ваша группа" });
    req.group = key;
    next();
  };
  const run = f => async (req, res) => {
    try {
      await f(req, res);
    } catch (e) {
      if (e instanceof Bad) return res.status(e.status).json({ error: e.message });
      if (/UNIQUE/.test(String(e.message))) return res.status(409).json({ error: "Такая запись уже есть" });
      console.error(e);
      res.status(500).json({ error: "Ошибка сервера" });
    }
  };

  // ---------- people
  const personOut = p =>
    p && {
      id: p.id,
      name: p.name,
      kind: p.kind,
      role: p.role,
      floor: p.floor,
      email: p.email,
      note: p.note,
      active: !!p.active,
      source: p.source,
      externalId: p.external_id,
      updatedAt: p.updated_at,
    };
  function readPerson(b, was = {}) {
    const kind = b.kind ?? was.kind;
    if (!KINDS[kind]) throw new Bad("Тип: staff, teacher или student");
    const name = clean(str(b.name ?? was.name, 120));
    if (!name) throw new Bad("Нужно имя");
    const role = str(b.role ?? was.role ?? "", 60);
    return {
      name,
      kind,
      role: kind === "staff" ? role || "other" : kind,
      floor: b.floor !== undefined ? int(b.floor, 1, 2) : (was.floor ?? null),
      email: str(b.email ?? was.email ?? "", 120),
      note: str(b.note ?? was.note ?? "", 500),
      active: b.active !== undefined ? (b.active ? 1 : 0) : (was.active ?? 1),
    };
  }
  const addPerson = (p, source = "manual", externalId = null) => {
    const id = randomUUID(),
      t = stamp();
    q.addPerson.run(id, p.name, p.kind, p.role, p.floor, p.email, p.note, p.active, source, externalId, t, t);
    return q.person.get(id);
  };
  const updatePerson = (id, p) => {
    db.prepare(
      "UPDATE people SET name = ?, kind = ?, role = ?, floor = ?, email = ?, note = ?, active = ?, updated_at = ? WHERE id = ?",
    ).run(p.name, p.kind, p.role, p.floor, p.email, p.note, p.active, stamp(), id);
    return q.person.get(id);
  };

  // ---------- attendance: what a mark means for a group of `expected` students
  function countOf(key, day, counts) {
    const c = q.course.get(key),
      enrolled = counts ? counts.get(key) || 0 : q.roster.all(key).filter(p => p.active).length;
    const expected = c && c.expected != null ? c.expected : enrolled || null;
    let absent = [];
    const m = q.mark.get(key, day);
    if (m) {
      try {
        absent = JSON.parse(m.absent);
      } catch {
        absent = [];
      }
      if (!Array.isArray(absent)) absent = [];
      // (who was taken off the group's list, or switched off, after the mark is not counted as absent any more)
      if (absent.length) {
        const ids = new Set(
          q.roster
            .all(key)
            .filter(p => p.active)
            .map(p => p.id),
        );
        absent = absent.filter(id => ids.has(id));
      }
    }
    const present = m
      ? m.present != null
        ? m.present
        : expected != null
          ? Math.max(0, expected - absent.length)
          : null
      : expected;
    return {
      expected,
      enrolled,
      present,
      absent,
      marked: !!m,
      markedBy: m ? m.marked_by : "",
      markedAt: m ? m.updated_at : null,
    };
  }

  // ---------- the routes
  r.post(
    "/auth/login",
    express.json(),
    run((req, res) => {
      const out = auth.login(req.body?.login, req.body?.password, req.ip);
      if (out.error) return res.status(out.status).json({ error: out.error });
      res.json(out);
    }),
  );
  r.post(
    "/auth/demo",
    run((req, res) => {
      if (!demo) return res.status(404).json({ error: "Быстрый вход выключен" });
      const out = auth.demoLogin();
      if (out.error) return res.status(out.status).json({ error: out.error });
      res.json(out);
    }),
  );
  r.post(
    "/auth/logout",
    run((req, res) => {
      const m = /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "");
      auth.logout(m && m[1]);
      res.json({ ok: true });
    }),
  );
  r.get("/auth/me", who, (req, res) =>
    res.json({
      account: auth.public(req.account),
      teacherName: req.account.role === "teacher" ? teacherName(req.account) : null,
    }),
  );
  r.get("/meta", (req, res) => res.json({ kinds: KINDS, roles: ROLES, demo }));

  // for the map: the staff on site; the groups of the day with their numbers
  r.get(
    "/office",
    run((req, res) => {
      const day = req.query.date ?? dayOf(new Date());
      if (!isDayKey(day)) throw new Bad("date must look like 2026-12-01");
      const counts = new Map(q.rosterCounts.all().map(x => [x.k, x.n]));
      const groups = {};
      for (const l of onDay(items(), day)) {
        const key = clean(l.group);
        if (!key || groups[key]) continue;
        const c = countOf(key, day, counts);
        if (c.expected != null || c.marked) groups[key] = { expected: c.expected, present: c.present };
      }
      res.json({
        date: day,
        staff: q.staffOn
          .all()
          .map(p => ({ id: p.id, name: p.name, role: p.role, roleLabel: ROLES[p.role] || p.role, floor: p.floor })),
        groups,
        says: Object.fromEntries(
          q.says
            .all()
            .filter(sayLive)
            .map(s => [s.name, s.text]),
        ),
      });
    }),
  );

  // ---------- the line over one's character on the map: one short line per person, by name (the map knows the
  // teachers by the schedule's names). A teacher writes their own; an admin anybody's (`name`), or their own person's.
  const sayName = (req, name) => {
    const own = teacherName(req.account),
      asked = clean(str(name, 120));
    if (req.account.role !== "admin") return own;
    return asked || (req.account.person_id ? own : "");
  };
  // (a line lives SAY_HOURS from when it was written: an old one is not shown, and is swept out at the next writing)
  const sayUntil = s => new Date(Date.parse(s.updated_at) + SAY_HOURS * 3600_000).toISOString();
  const sayOut = (name, s) => ({
    name,
    text: s ? s.text : "",
    until: s ? sayUntil(s) : null,
    max: SAY_MAX,
    hours: SAY_HOURS,
  });
  const liveSay = name => {
    const s = name && q.say.get(name);
    return s && sayLive(s) ? s : null;
  };
  r.get(
    "/say",
    who,
    run((req, res) => {
      const name = sayName(req, req.query.name);
      res.json(sayOut(name, liveSay(name)));
    }),
  );
  r.get(
    "/says",
    who,
    run((req, res) => {
      const own = teacherName(req.account).toLowerCase(),
        all = req.account.role === "admin";
      res.json(
        q.says
          .all()
          .filter(s => sayLive(s) && (all || s.name.toLowerCase() === own))
          .map(s => ({ name: s.name, text: s.text, until: sayUntil(s), by: s.by })),
      );
    }),
  );
  r.delete(
    "/say",
    who,
    run((req, res) => {
      const name = sayName(req, req.query.name);
      if (!name) throw new Bad("Чья надпись: укажите имя");
      q.dropSay.run(name);
      res.json(sayOut(name, null));
    }),
  );
  r.put(
    "/say",
    who,
    express.json(),
    run((req, res) => {
      const name = sayName(req, (req.body || {}).name);
      if (!name) throw new Bad("Чья надпись: укажите имя");
      const text = clean(str((req.body || {}).text, 400));
      if ([...text].length > SAY_MAX) throw new Bad(`Не длиннее ${SAY_MAX} знаков`);
      q.oldSays.run(new Date(Date.now() - SAY_HOURS * 3600_000).toISOString());
      if (text) q.putSay.run(name, text, req.account.login, stamp());
      else q.dropSay.run(name);
      res.json(sayOut(name, liveSay(name)));
    }),
  );

  r.get(
    "/people",
    who,
    run((req, res) => {
      const kind = str(req.query.kind, 20),
        text = clean(str(req.query.q, 80)).toLowerCase();
      if (req.account.role !== "admin" && kind !== "student")
        throw new Bad("Учителю доступен только список студентов", 403);
      let list = db
        .prepare(`SELECT * FROM people ${kind ? "WHERE kind = ?" : ""} ORDER BY kind, name`)
        .all(...(kind ? [kind] : []));
      if (!req.query.all) list = list.filter(p => p.active);
      if (text)
        list = list.filter(
          p =>
            p.name.toLowerCase().includes(text) ||
            p.role.toLowerCase().includes(text) ||
            p.email.toLowerCase().includes(text),
        );
      res.json(list.slice(0, 2000).map(personOut));
    }),
  );
  r.post(
    "/people",
    who,
    express.json(),
    run((req, res) => {
      const p = readPerson(req.body || {});
      if (req.account.role !== "admin" && p.kind !== "student")
        throw new Bad("Учитель может добавлять только студентов", 403);
      res.status(201).json(personOut(addPerson(p)));
    }),
  );
  r.patch(
    "/people/:id",
    who,
    admin,
    express.json(),
    run((req, res) => {
      const was = q.person.get(req.params.id);
      if (!was) throw new Bad("Нет такого человека", 404);
      res.json(personOut(updatePerson(was.id, readPerson(req.body || {}, was))));
    }),
  );
  r.delete(
    "/people/:id",
    who,
    admin,
    run((req, res) => {
      const info = db.prepare("DELETE FROM people WHERE id = ?").run(req.params.id);
      if (!info.changes) throw new Bad("Нет такого человека", 404);
      res.json({ ok: true });
    }),
  );

  r.get(
    "/courses",
    who,
    run((req, res) => {
      const today = dayOf(new Date()),
        all = !!req.query.all,
        counts = new Map(q.rosterCounts.all().map(x => [x.k, x.n]));
      const out = [];
      for (const g of groupsOf(items()).values()) {
        if (!mayManage(req.account, g.key) || (!all && g.last < today)) continue;
        const c = q.course.get(g.key) || {};
        out.push({
          key: g.key,
          teachers: [...g.teachers],
          rooms: [...g.rooms],
          kinds: [...g.kinds],
          last: g.last,
          active: g.last >= today,
          expected: c.expected ?? null,
          note: c.note || "",
          enrolled: counts.get(g.key) || 0,
          today: countOf(g.key, today, counts),
        });
      }
      res.json(out.sort((a, b) => a.key.localeCompare(b.key)));
    }),
  );
  r.patch(
    "/courses/:group",
    who,
    ownGroup,
    express.json(),
    run((req, res) => {
      const was = q.course.get(req.group) || {},
        b = req.body || {};
      const expected = b.expected !== undefined ? int(b.expected, 0, 1000) : (was.expected ?? null);
      q.putCourse.run(req.group, expected, b.note !== undefined ? str(b.note, 500) : was.note || "", stamp());
      res.json({ key: req.group, expected, note: q.course.get(req.group).note });
    }),
  );
  r.get("/courses/:group/students", who, ownGroup, (req, res) => res.json(q.roster.all(req.group).map(personOut)));
  r.post(
    "/courses/:group/students",
    who,
    ownGroup,
    express.json(),
    run((req, res) => {
      const b = req.body || {};
      let p = b.personId ? q.person.get(String(b.personId)) : null;
      if (b.personId && (!p || p.kind !== "student")) throw new Bad("Нет такого студента", 404);
      if (!p) p = addPerson(readPerson({ name: b.name, kind: "student", email: b.email }));
      q.enroll.run(req.group, p.id);
      res.status(201).json(personOut(p));
    }),
  );
  r.delete(
    "/courses/:group/students/:id",
    who,
    ownGroup,
    run((req, res) => {
      q.unenroll.run(req.group, req.params.id);
      res.json({ ok: true });
    }),
  );

  const dayParam = req => {
    if (!isDayKey(req.params.date)) throw new Bad("date must look like 2026-12-01");
    return req.params.date;
  };
  r.get(
    "/attendance/:group/:date",
    who,
    ownGroup,
    run((req, res) => {
      const day = dayParam(req);
      res.json({
        group: req.group,
        date: day,
        ...countOf(req.group, day),
        roster: q.roster
          .all(req.group)
          .filter(p => p.active)
          .map(personOut),
      });
    }),
  );
  r.put(
    "/attendance/:group/:date",
    who,
    ownGroup,
    express.json(),
    run((req, res) => {
      const day = dayParam(req),
        b = req.body || {};
      let present = null,
        absent = [];
      if (Array.isArray(b.absent)) {
        const ids = new Set(q.roster.all(req.group).map(p => p.id));
        absent = [...new Set(b.absent.map(String))].filter(id => ids.has(id));
      }
      if (b.present !== undefined && b.present !== null) present = int(b.present, 0, 1000);
      q.putMark.run(req.group, day, present, JSON.stringify(absent), req.account.login, stamp());
      res.json({ group: req.group, date: day, ...countOf(req.group, day) });
    }),
  );
  r.delete(
    "/attendance/:group/:date",
    who,
    ownGroup,
    run((req, res) => {
      q.dropMark.run(req.group, dayParam(req));
      res.json({ ok: true });
    }),
  );

  // ---------- accounts
  const accountOut = a => ({ ...auth.public(a), personName: a.person_name || null });
  r.get("/accounts", who, admin, (req, res) => res.json(q.accounts.all().map(accountOut)));
  r.post(
    "/accounts",
    who,
    admin,
    express.json(),
    run((req, res) => {
      const b = req.body || {},
        login = str(b.login, 60),
        role = b.role === "admin" ? "admin" : "teacher",
        pw = String(b.password || "");
      if (!/^[\w.@-]{3,60}$/.test(login)) throw new Bad("Логин: от 3 символов, латиница, цифры, . _ - @");
      if (pw.length < 8) throw new Bad("Пароль: не короче 8 символов");
      const person = b.personId ? q.person.get(String(b.personId)) : null;
      if (b.personId && !person) throw new Bad("Нет такого человека", 404);
      if (role === "teacher" && !person && !clean(b.name))
        throw new Bad("Учителю нужен человек из списка (или имя, как в расписании)");
      const id = randomUUID();
      q.addAccount.run(
        id,
        login,
        clean(str(b.name, 120)) || person?.name || login,
        role,
        person?.id ?? null,
        hashPassword(pw),
        stamp(),
      );
      res.status(201).json(accountOut(q.account.get(id)));
    }),
  );
  r.patch(
    "/accounts/:id",
    who,
    admin,
    express.json(),
    run((req, res) => {
      const a = q.account.get(req.params.id),
        b = req.body || {};
      if (!a) throw new Bad("Нет такого аккаунта", 404);
      if (b.password !== undefined) {
        if (String(b.password).length < 8) throw new Bad("Пароль: не короче 8 символов");
        db.prepare("UPDATE accounts SET pass = ? WHERE id = ?").run(hashPassword(String(b.password)), a.id);
        db.prepare("DELETE FROM sessions WHERE account_id = ? AND token <> ?").run(
          a.id,
          a.id === req.account.id ? auth.tokenOf(req) : "",
        );
      } // (the other sessions end; one's own goes on)
      if (b.active !== undefined) {
        if (!b.active && a.role === "admin" && q.admins.get().n <= 1)
          throw new Bad("Нельзя выключить последнего администратора");
        db.prepare("UPDATE accounts SET active = ? WHERE id = ?").run(b.active ? 1 : 0, a.id);
      }
      if (b.personId !== undefined) {
        const p = b.personId ? q.person.get(String(b.personId)) : null;
        if (b.personId && !p) throw new Bad("Нет такого человека", 404);
        db.prepare("UPDATE accounts SET person_id = ? WHERE id = ?").run(p?.id ?? null, a.id);
      }
      if (b.name !== undefined)
        db.prepare("UPDATE accounts SET name = ? WHERE id = ?").run(clean(str(b.name, 120)) || a.login, a.id);
      res.json(accountOut(q.accounts.all().find(x => x.id === a.id)));
    }),
  );
  r.delete(
    "/accounts/:id",
    who,
    admin,
    run((req, res) => {
      const a = q.account.get(req.params.id);
      if (!a) throw new Bad("Нет такого аккаунта", 404);
      if (a.id === req.account.id) throw new Bad("Нельзя удалить свой аккаунт");
      if (a.role === "admin" && q.admins.get().n <= 1) throw new Bad("Нельзя удалить последнего администратора");
      db.prepare("DELETE FROM accounts WHERE id = ?").run(a.id);
      res.json({ ok: true });
    }),
  );

  // ---------- parent sites
  const key = (req, res, next) =>
    integrationKey && req.get("x-api-key") === integrationKey
      ? next()
      : res
          .status(401)
          .json({ error: integrationKey ? "wrong x-api-key" : "set INTEGRATION_KEY to use the import addresses" });
  const src = req => str(req.get("x-source") || "api", 40) || "api";
  r.post(
    "/import/people",
    key,
    express.json({ limit: "5mb" }),
    run((req, res) => {
      const list = Array.isArray(req.body) ? req.body : req.body?.people;
      if (!Array.isArray(list)) throw new Bad("send a list of people");
      const source = src(req);
      const done = db.tx(() =>
        list.map(b => {
          const ext = str(b.externalId, 120);
          if (!ext) throw new Bad("every person needs externalId");
          const was = q.byExternal.get(source, ext);
          return was ? updatePerson(was.id, readPerson(b, was)).id : addPerson(readPerson(b), source, ext).id;
        }),
      );
      res.json({ ok: true, count: done.length });
    }),
  );
  const byExt = (source, ext) => {
    const p = q.byExternal.get(source, str(ext, 120));
    if (!p) throw new Bad(`unknown person ${ext}`, 404);
    return p;
  };
  r.post(
    "/import/enrollments",
    key,
    express.json({ limit: "5mb" }),
    run((req, res) => {
      const b = req.body || {},
        group = clean(b.group),
        source = src(req);
      if (!group || !Array.isArray(b.students)) throw new Bad("send {group, students: [externalId]}");
      db.tx(() => {
        if (b.replace) q.unenrollAll.run(group);
        for (const e of b.students) q.enroll.run(group, byExt(source, e).id);
      });
      res.json({ ok: true, group, enrolled: q.roster.all(group).length });
    }),
  );
  r.post(
    "/import/attendance",
    key,
    express.json(),
    run((req, res) => {
      const b = req.body || {},
        group = clean(b.group),
        source = src(req);
      if (!group || !isDayKey(b.date)) throw new Bad("send {group, date, absent | present}");
      const absent = Array.isArray(b.absent) ? b.absent.map(e => byExt(source, e).id) : [];
      q.putMark.run(
        group,
        b.date,
        b.present != null ? int(b.present, 0, 1000) : null,
        JSON.stringify(absent),
        source,
        stamp(),
      );
      res.json({ ok: true, group, date: b.date, ...countOf(group, b.date) });
    }),
  );

  return r;
}

// the schedule's teachers as people of the office (source `classrooms`, their name as their id there): added when they
// first appear; nobody is removed (a teacher with no lessons left stays, an admin may switch them off)
export function syncTeachers(db, items) {
  const names = new Set();
  for (const s of items) {
    const t = clean(s.teacher);
    if (!NOT_TEACHERS.has(t)) names.add(t);
  }
  const has = db.prepare("SELECT 1 FROM people WHERE source = 'classrooms' AND external_id = ?");
  const add = db.prepare(
    "INSERT INTO people (id, name, kind, role, floor, email, note, active, source, external_id, created_at, updated_at) VALUES (?, ?, 'teacher', 'teacher', NULL, '', '', 1, 'classrooms', ?, ?, ?)",
  );
  let n = 0;
  db.tx(() => {
    for (const name of names)
      if (!has.get(name)) {
        const t = new Date().toISOString();
        add.run(randomUUID(), name, name, t, t);
        n++;
      }
  });
  return n;
}
