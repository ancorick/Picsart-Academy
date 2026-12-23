// The office's own database (SQLite, a file in DATA_DIR: office.db): the people of the office and what the schedule
// does not know.
// - people: staff (directors, HR, cleaners, video editors, SMM, …), teachers (taken from the schedule by name, and any
//   added by hand) and students. Each comes from somewhere: `manual` (the admin panel), `classrooms` (the schedule's
//   teachers) or a parent site (`api`, with its own id: external_id);
// - courses: what the office adds to a group of the schedule (the group's name is its key): how many students it has;
// - enrollments: which students are in a group (when they are known by name);
// - attendance: per group and day, who is absent (or just how many are present);
// - says: the line a teacher (or a member of staff) put over their character on the map, by the person's name;
// - characters: the students' own robots, made in the map's wardrobe, and whether an admin has let them in;
// - settings: what an admin turned on or off in the panel;
// - accounts and sessions: who may change all this (admin: everything; teacher: the attendance and the students of their
//   own groups).
import { DatabaseSync } from "node:sqlite";
import type { SQLInputValue } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Db } from "./types.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('staff', 'teacher', 'student')),
  role TEXT NOT NULL DEFAULT '',
  floor INTEGER,
  email TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  source TEXT NOT NULL DEFAULT 'manual',
  external_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS people_external ON people (source, external_id) WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS people_kind ON people (kind, active);
CREATE TABLE IF NOT EXISTS courses (
  group_key TEXT PRIMARY KEY,
  expected INTEGER,
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS enrollments (
  group_key TEXT NOT NULL,
  person_id TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  PRIMARY KEY (group_key, person_id)
);
CREATE TABLE IF NOT EXISTS attendance (
  group_key TEXT NOT NULL,
  day TEXT NOT NULL,
  present INTEGER,
  absent TEXT NOT NULL DEFAULT '[]',
  marked_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (group_key, day)
);
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  login TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('admin', 'teacher')),
  person_id TEXT REFERENCES people (id) ON DELETE SET NULL,
  pass TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS says (
  name TEXT PRIMARY KEY COLLATE NOCASE,
  text TEXT NOT NULL,
  by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS characters (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  first TEXT NOT NULL,
  last TEXT NOT NULL,
  wear TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'declined', 'removed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  expires TEXT NOT NULL
);
`;

export function openDb(dir: string): Db {
  if (dir !== ":memory:") mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(dir === ":memory:" ? ":memory:" : join(dir, "office.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  db.exec(SCHEMA);
  // a run of statements as one: all or nothing
  const tx = <T>(f: () => T): T => {
    db.exec("BEGIN");
    try {
      const r = f();
      db.exec("COMMIT");
      return r;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  return Object.assign(db, { tx });
}

/** A prepared SELECT whose rows are known. */
export interface Query<Row> {
  get(...values: SQLInputValue[]): Row | undefined;
  all(...values: SQLInputValue[]): Row[];
}
// (the one place where a row of the database is taken for its type: the schema above is what makes it so)
export const query = <Row>(db: Db, sql: string): Query<Row> => db.prepare(sql) as unknown as Query<Row>;
