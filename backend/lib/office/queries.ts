// Every question to the database that the addresses share, prepared once.
import { query } from "../db.ts";
import type { AccountListRow, AccountRow, CharacterRow, CourseRow, Db, MarkRow, PersonRow, SayRow } from "../types.ts";

export const createQueries = (db: Db) => ({
  // people
  person: query<PersonRow>(db, "SELECT * FROM people WHERE id = ?"),
  byExternal: query<PersonRow>(db, "SELECT * FROM people WHERE source = ? AND external_id = ?"),
  everybody: query<PersonRow>(db, "SELECT * FROM people ORDER BY kind, name"),
  ofKind: query<PersonRow>(db, "SELECT * FROM people WHERE kind = ? ORDER BY kind, name"),
  staffOn: query<Pick<PersonRow, "id" | "name" | "role" | "floor">>(
    db,
    "SELECT id, name, role, floor FROM people WHERE kind = 'staff' AND active = 1 ORDER BY name",
  ),
  addPerson: db.prepare(
    "INSERT INTO people (id, name, kind, role, floor, email, note, active, source, external_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ),
  setPerson: db.prepare(
    "UPDATE people SET name = ?, kind = ?, role = ?, floor = ?, email = ?, note = ?, active = ?, updated_at = ? WHERE id = ?",
  ),
  dropPerson: db.prepare("DELETE FROM people WHERE id = ?"),

  // courses and who is in them
  course: query<CourseRow>(db, "SELECT * FROM courses WHERE group_key = ?"),
  putCourse: db.prepare(
    "INSERT INTO courses (group_key, expected, note, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (group_key) DO UPDATE SET expected = excluded.expected, note = excluded.note, updated_at = excluded.updated_at",
  ),
  roster: query<PersonRow>(
    db,
    "SELECT p.* FROM enrollments e JOIN people p ON p.id = e.person_id WHERE e.group_key = ? ORDER BY p.name",
  ),
  rosterCounts: query<{ k: string; n: number }>(
    db,
    "SELECT e.group_key k, COUNT(*) n FROM enrollments e JOIN people p ON p.id = e.person_id WHERE p.active = 1 GROUP BY e.group_key",
  ),
  enroll: db.prepare("INSERT OR IGNORE INTO enrollments (group_key, person_id) VALUES (?, ?)"),
  unenroll: db.prepare("DELETE FROM enrollments WHERE group_key = ? AND person_id = ?"),
  unenrollAll: db.prepare("DELETE FROM enrollments WHERE group_key = ?"),

  // attendance
  mark: query<MarkRow>(db, "SELECT * FROM attendance WHERE group_key = ? AND day = ?"),
  putMark: db.prepare(
    "INSERT INTO attendance (group_key, day, present, absent, marked_by, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (group_key, day) DO UPDATE SET present = excluded.present, absent = excluded.absent, marked_by = excluded.marked_by, updated_at = excluded.updated_at",
  ),
  dropMark: db.prepare("DELETE FROM attendance WHERE group_key = ? AND day = ?"),

  // accounts
  accounts: query<AccountListRow>(
    db,
    "SELECT a.*, p.name person_name FROM accounts a LEFT JOIN people p ON p.id = a.person_id ORDER BY a.role, a.login",
  ),
  account: query<AccountRow>(db, "SELECT * FROM accounts WHERE id = ?"),
  addAccount: db.prepare(
    "INSERT INTO accounts (id, login, name, role, person_id, pass, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
  ),
  setPass: db.prepare("UPDATE accounts SET pass = ? WHERE id = ?"),
  setActive: db.prepare("UPDATE accounts SET active = ? WHERE id = ?"),
  setAccountPerson: db.prepare("UPDATE accounts SET person_id = ? WHERE id = ?"),
  setAccountName: db.prepare("UPDATE accounts SET name = ? WHERE id = ?"),
  dropAccount: db.prepare("DELETE FROM accounts WHERE id = ?"),
  dropOtherSessions: db.prepare("DELETE FROM sessions WHERE account_id = ? AND token <> ?"),
  admins: query<{ n: number }>(db, "SELECT COUNT(*) n FROM accounts WHERE role = 'admin' AND active = 1"),

  // the lines over the characters
  says: query<SayRow>(db, "SELECT * FROM says ORDER BY updated_at DESC"),
  oldSays: db.prepare("DELETE FROM says WHERE updated_at < ?"),
  putSay: db.prepare(
    "INSERT INTO says (name, text, by, updated_at) VALUES (?, ?, ?, ?)",
  ),
  dropSay: db.prepare("DELETE FROM says WHERE name = ?"),

  // the students' own characters
  characters: query<CharacterRow>(
    db,
    "SELECT * FROM characters WHERE status <> 'removed' ORDER BY status <> 'pending', created_at DESC",
  ),
  charactersIn: query<Pick<CharacterRow, "id" | "first" | "last" | "wear">>(
    db,
    "SELECT id, first, last, wear FROM characters WHERE status = 'approved' ORDER BY created_at DESC, id LIMIT ?",
  ),
  charactersCount: query<{ n: number }>(db, "SELECT COUNT(*) n FROM characters WHERE status <> 'removed'"),
  character: query<CharacterRow>(db, "SELECT * FROM characters WHERE id = ?"),
  characterByKey: query<CharacterRow>(db, "SELECT * FROM characters WHERE key = ?"),
  addCharacter: db.prepare(
    "INSERT INTO characters (id, key, first, last, wear, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ),
  setCharacter: db.prepare(
    "UPDATE characters SET first = ?, last = ?, wear = ?, status = ?, updated_at = ? WHERE id = ?",
  ),
  letAllIn: db.prepare("UPDATE characters SET status = 'approved', updated_at = ? WHERE status = 'pending'"),
  dropCharacter: db.prepare("DELETE FROM characters WHERE id = ?"),

  // what an admin turned on or off
  setting: query<{ value: string }>(db, "SELECT value FROM settings WHERE name = ?"),
  putSetting: db.prepare(
    "INSERT INTO settings (name, value) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value",
  ),
});
export type Queries = ReturnType<typeof createQueries>;
