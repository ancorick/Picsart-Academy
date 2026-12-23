// The office's people, courses and attendance (lib/db.ts), as addresses under /api:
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
//   the visitors' accounts on the map, open to all: a name, a surname and a password (keys: of the characters this
//   browser made before there were accounts, to be the account's from now on)
//   POST /api/member/register {first, last, password, keys?} -> {token, member, characters, removed}
//   POST /api/member/login    the same   POST /api/member/logout   GET /api/member -> {member, characters, removed}
//   GET  /api/members (admin)            POST /api/members {first, last, password}: an account and its person on the map
//   PATCH /api/members/:id {password}    DELETE /api/members/:id
//   their own characters (Authorization: Bearer <the account's token>):
//   GET  /api/character/mode {approval}  POST /api/character {first, last, wear} -> {…, status}
//   PUT  /api/character/:id {first, last, wear}    DELETE /api/character/:id     (410: an admin deleted it)
//   GET  /api/character                  one made before there were accounts, by its browser's key
//   GET  /api/characters (admin)         PATCH /api/characters/:id {status?, wear?}    DELETE /api/characters/:id
//   PUT  /api/characters/approval {on}   on: a new one waits for an admin; off: it is in at once, those waiting too
//   POST /api/characters/approve         lets in all who wait
//   the teachers' names, out of the schedule (admin): GET /api/teachers    DELETE /api/teachers/:key
//   accounts (admin): GET /api/accounts  POST {login, password, role, personId?, name?}  PATCH /api/accounts/:id  DELETE
//   for parent sites (header x-api-key: INTEGRATION_KEY), by their own ids:
//   POST /api/import/people [{externalId, name, kind, role?, email?, floor?, active?}]
//   POST /api/import/enrollments {group, students: [externalId], replace?}
//   POST /api/import/attendance {group, date, absent: [externalId]} or {group, date, present}
// Each subject is a file of its own in lib/office/; here they are put together, in the order they are asked.
import express from "express";
import type { Router } from "express";
import type { Auth } from "./auth.ts";
import type { Db } from "./db.ts";
import type { ScheduleItem } from "./types.ts";
import type { Office } from "./office/context.ts";
import { createQueries } from "./office/queries.ts";
import { createRights } from "./office/rights.ts";
import { createPeople } from "./office/person.ts";
import { createCounts } from "./office/count.ts";
import { authRoutes } from "./office/auth.ts";
import { mapRoutes } from "./office/map.ts";
import { saysRoutes } from "./office/says.ts";
import { peopleRoutes } from "./office/people.ts";
import { coursesRoutes } from "./office/courses.ts";
import { attendanceRoutes } from "./office/attendance.ts";
import { accountsRoutes } from "./office/accounts.ts";
import { charactersRoutes } from "./office/characters.ts";
import { membersRoutes } from "./office/members.ts";
import { teachersRoutes } from "./office/teachers.ts";
import { importRoutes } from "./office/import.ts";

export { KINDS, ROLES, SAY_MAX, SAY_HOURS } from "./office/names.ts";
export { clean } from "./office/input.ts";
export { groupsOf } from "./office/groups.ts";

export interface OfficeOptions {
  db: Db;
  auth: Auth;
  /** the schedule's entries as they are now */
  items: () => Promise<ScheduleItem[]>;
  integrationKey?: string;
  demo?: boolean;
}

export function officeRouter({ db, auth, items, integrationKey = "", demo = false }: OfficeOptions): Router {
  const r = express.Router();
  const q = createQueries(db);
  const office: Office = {
    db,
    auth,
    items,
    integrationKey,
    demo,
    q,
    rights: createRights({ auth, items, q }),
    people: createPeople(q),
    countsOf: createCounts(q),
  };
  authRoutes(r, office);
  mapRoutes(r, office);
  saysRoutes(r, office);
  peopleRoutes(r, office);
  coursesRoutes(r, office);
  attendanceRoutes(r, office);
  accountsRoutes(r, office);
  membersRoutes(r, office);
  charactersRoutes(r, office);
  teachersRoutes(r, office);
  importRoutes(r, office);
  return r;
}
