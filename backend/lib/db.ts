// The office's own database (Postgres): the people of the office and what the schedule does not know.
// - people: staff (directors, HR, cleaners, video editors, SMM, …), teachers and students. Each comes from somewhere:
//   `manual` (the admin panel) or a parent site (`api`, with its own id: external_id). The schedule's teachers were
//   among them once (`classrooms`), taken out for good on 2026-12-23;
// - courses: what the office adds to a group of the schedule (the group's name is its key): how many students it has;
// - enrollments: which students are in a group (when they are known by name);
// - attendance: per group and day, who is absent (or just how many are present);
// - says: the line a teacher (or a member of staff) put over their character on the map, by the person's name;
// - members and member_sessions: the visitors' accounts on the map (a name, a surname, a password): each has the
//   characters made in it; a teacher's is tied to their account of the panel (account_id) and opens it too, no other does;
// - characters: the members' own robots, made in the map's wardrobe, and whether an admin has let them in;
// - teachers: the names of the Academy's teachers, out of the schedule (lib/office/teachers.ts): an account on the map of
//   such a name is a teacher's;
// - settings: what an admin turned on or off in the panel;
// - accounts and sessions: who may change all this (admin: everything; teacher: the attendance and the students of their
//   own groups);
// - schedules: the service's copy of the schedule, one a day (lib/store.ts).
// Two kinds of Postgres are behind it: a server's (dbPool.ts, published) and one inside this process with a folder for
// its data (dbLocal.ts, on one's own machine and in the checks). They are made in files of their own, so that the
// published service does not carry the second.
import { AsyncLocalStorage } from "node:async_hooks";

// Run over the published database at every publishing: it only ever adds. Nothing in it may drop, empty or rewrite what is
// there (check.ts looks); a table or a column that has to go is another matter, done by hand with a copy kept.
export const SCHEMA = `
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
  login TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('admin', 'teacher')),
  person_id TEXT REFERENCES people (id) ON DELETE SET NULL,
  pass TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS accounts_login ON accounts (lower(login));
CREATE TABLE IF NOT EXISTS says (
  name TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  first TEXT NOT NULL,
  last TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  pass TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS member_sessions (
  token TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  expires TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS characters (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE,
  first TEXT NOT NULL,
  last TEXT NOT NULL,
  wear TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'declined', 'removed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
ALTER TABLE members ADD COLUMN IF NOT EXISTS account_id TEXT REFERENCES accounts (id) ON DELETE SET NULL;
ALTER TABLE characters ALTER COLUMN key DROP NOT NULL;
ALTER TABLE characters ADD COLUMN IF NOT EXISTS member_id TEXT REFERENCES members (id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS characters_member ON characters (member_id);
CREATE TABLE IF NOT EXISTS teachers (
  name_key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  courses TEXT NOT NULL DEFAULT '[]',
  fits INTEGER NOT NULL DEFAULT 1,
  added_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS joined_at TEXT;
CREATE TABLE IF NOT EXISTS settings (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  expires TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedules (
  day TEXT PRIMARY KEY,
  fetched_at TEXT NOT NULL,
  source TEXT NOT NULL,
  hash TEXT NOT NULL,
  items TEXT NOT NULL
);
`;

export type Value = string | number | null;
/** One statement: its rows. */
export type Ask = (sql: string, values: Value[]) => Promise<{ rows: unknown[] }>;
/** What a kind of Postgres has to be able to do. */
export interface Engine {
  ask: Ask;
  /** `f` is given what asks inside the run: all or nothing */
  tx<T>(f: (ask: Ask) => Promise<T>): Promise<T>;
  /** the schema's statements, one after another */
  exec(sql: string): Promise<unknown>;
  close(): Promise<void>;
}
export interface Db {
  ask: Ask;
  /** a run of statements as one: all or nothing, the prepared ones asked inside `f` too */
  tx<T>(f: () => Promise<T>): Promise<T>;
  /** makes the tables that are not there yet */
  prepare(): Promise<void>;
  close(): Promise<void>;
}
export function createDb(engine: Engine): Db {
  const inside = new AsyncLocalStorage<Ask>();
  return {
    ask: (sql, values) => (inside.getStore() ?? engine.ask)(sql, values),
    tx: f => engine.tx(ask => inside.run(ask, f)),
    async prepare() {
      await engine.exec(SCHEMA);
    },
    close: () => engine.close(),
  };
}

/** Written with a `?` for every value, as they are given; Postgres wants them numbered. */
const numbered = (sql: string): string => {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
};
/** A SELECT (or RETURNING) whose rows are known. */
export interface Query<Row> {
  get(...values: Value[]): Promise<Row | undefined>;
  all(...values: Value[]): Promise<Row[]>;
}
// (the one place where a row of the database is taken for its type: the schema above is what makes it so)
export function query<Row>(db: Db, sql: string): Query<Row> {
  const text = numbered(sql);
  const all = async (...values: Value[]): Promise<Row[]> => (await db.ask(text, values)).rows as Row[];
  return { all, get: async (...values) => (await all(...values))[0] };
}
/** A statement that gives nothing back. */
export interface Command {
  run(...values: Value[]): Promise<void>;
}
export function command(db: Db, sql: string): Command {
  const text = numbered(sql);
  return {
    async run(...values) {
      await db.ask(text, values);
    },
  };
}
/** Was it refused because there is one already (a unique index)? */
export const isTwice = (e: unknown): boolean => (e as { code?: unknown } | null)?.code === "23505";
