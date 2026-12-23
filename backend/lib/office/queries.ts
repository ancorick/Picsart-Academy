// Every question to the database that the addresses share. Names are put in the order of their letters' codes
// (COLLATE "C"), the same wherever the database stands.
import { command, query } from "../db.ts";
import type { Db } from "../db.ts";
import type { AccountListRow, AccountRow, CharacterRow, CourseRow, MarkRow, MemberRow, PersonRow, SayRow, TeacherRow } from "../types.ts";

/** Of a character: its account's name, if the table of teachers has it. The one place where accounts and teachers meet. */
const TEACHER_KEY =
  "(SELECT t.name_key FROM members m JOIN teachers t ON t.name_key = m.name_key WHERE m.id = characters.member_id) AS teacher_key";

export const createQueries = (db: Db) => ({
  // people
  person: query<PersonRow>(db, "SELECT * FROM people WHERE id = ?"),
  byExternal: query<PersonRow>(db, "SELECT * FROM people WHERE source = ? AND external_id = ?"),
  /** the staff: their names are on the map anyway */
  known: query<Pick<PersonRow, "name">>(db, "SELECT name FROM people WHERE kind = 'staff' AND active = 1"),
  everybody: query<PersonRow>(db, 'SELECT * FROM people ORDER BY kind, name COLLATE "C"'),
  ofKind: query<PersonRow>(db, 'SELECT * FROM people WHERE kind = ? ORDER BY name COLLATE "C"'),
  staffOn: query<Pick<PersonRow, "id" | "name" | "role" | "floor">>(
    db,
    `SELECT id, name, role, floor FROM people WHERE kind = 'staff' AND active = 1 ORDER BY name COLLATE "C"`,
  ),
  addPerson: query<PersonRow>(
    db,
    "INSERT INTO people (id, name, kind, role, floor, email, note, active, source, external_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *",
  ),
  setPerson: query<PersonRow>(
    db,
    "UPDATE people SET name = ?, kind = ?, role = ?, floor = ?, email = ?, note = ?, active = ?, updated_at = ? WHERE id = ? RETURNING *",
  ),
  dropPerson: command(db, "DELETE FROM people WHERE id = ?"),

  // courses and who is in them
  course: query<CourseRow>(db, "SELECT * FROM courses WHERE group_key = ?"),
  courses: query<CourseRow>(db, "SELECT * FROM courses"),
  putCourse: command(
    db,
    "INSERT INTO courses (group_key, expected, note, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (group_key) DO UPDATE SET expected = excluded.expected, note = excluded.note, updated_at = excluded.updated_at",
  ),
  roster: query<PersonRow>(
    db,
    'SELECT p.* FROM enrollments e JOIN people p ON p.id = e.person_id WHERE e.group_key = ? ORDER BY p.name COLLATE "C"',
  ),
  // (these two: of one group, or of all of them for a null; the group is given twice)
  enrolled: query<{ group_key: string; id: string }>(
    db,
    "SELECT e.group_key, p.id FROM enrollments e JOIN people p ON p.id = e.person_id WHERE p.active = 1 AND (?::text IS NULL OR e.group_key = ?)",
  ),
  marksOn: query<MarkRow>(db, "SELECT * FROM attendance WHERE day = ? AND (?::text IS NULL OR group_key = ?)"),
  enroll: command(db, "INSERT INTO enrollments (group_key, person_id) VALUES (?, ?) ON CONFLICT DO NOTHING"),
  unenroll: command(db, "DELETE FROM enrollments WHERE group_key = ? AND person_id = ?"),
  unenrollAll: command(db, "DELETE FROM enrollments WHERE group_key = ?"),

  // attendance
  putMark: command(
    db,
    "INSERT INTO attendance (group_key, day, present, absent, marked_by, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (group_key, day) DO UPDATE SET present = excluded.present, absent = excluded.absent, marked_by = excluded.marked_by, updated_at = excluded.updated_at",
  ),
  dropMark: command(db, "DELETE FROM attendance WHERE group_key = ? AND day = ?"),

  // accounts
  accounts: query<AccountListRow>(
    db,
    "SELECT a.*, p.name AS person_name FROM accounts a LEFT JOIN people p ON p.id = a.person_id ORDER BY a.role, lower(a.login)",
  ),
  account: query<AccountRow>(db, "SELECT * FROM accounts WHERE id = ?"),
  addAccount: command(
    db,
    "INSERT INTO accounts (id, login, name, role, person_id, pass, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
  ),
  setPass: command(db, "UPDATE accounts SET pass = ? WHERE id = ?"),
  setActive: command(db, "UPDATE accounts SET active = ? WHERE id = ?"),
  setAccountPerson: command(db, "UPDATE accounts SET person_id = ? WHERE id = ?"),
  setAccountName: command(db, "UPDATE accounts SET name = ? WHERE id = ?"),
  dropAccount: command(db, "DELETE FROM accounts WHERE id = ?"),
  dropOtherSessions: command(db, "DELETE FROM sessions WHERE account_id = ? AND token <> ?"),
  admins: query<{ n: number }>(db, "SELECT COUNT(*)::int AS n FROM accounts WHERE role = 'admin' AND active = 1"),

  // the lines over the characters
  says: query<SayRow>(db, "SELECT * FROM says ORDER BY updated_at DESC"),
  oldSays: command(db, "DELETE FROM says WHERE updated_at < ?"),
  putSay: command(db, "INSERT INTO says (name, text, by, updated_at) VALUES (?, ?, ?, ?)"),
  dropSay: command(db, "DELETE FROM says WHERE name = ?"),

  // the visitors' accounts on the map (a teacher's is listed with their account of the panel, not here)
  members: query<Pick<MemberRow, "id" | "first" | "last" | "created_at" | "account_id"> & { characters: number; teacher: boolean }>(
    db,
    "SELECT m.id, m.first, m.last, m.created_at, m.account_id, COUNT(c.id)::int AS characters, EXISTS (SELECT 1 FROM teachers t WHERE t.name_key = m.name_key) AS teacher FROM members m LEFT JOIN characters c ON c.member_id = m.id AND c.status <> 'removed' GROUP BY m.id ORDER BY teacher DESC, m.created_at DESC, m.first, m.last",
  ),
  member: query<MemberRow>(db, "SELECT * FROM members WHERE id = ?"),
  memberByName: query<MemberRow>(db, "SELECT * FROM members WHERE name_key = ?"),
  membersCount: query<{ n: number }>(db, "SELECT COUNT(*)::int AS n FROM members"),
  addMember: command(
    db,
    "INSERT INTO members (id, first, last, name_key, pass, created_at, account_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ),
  setMemberPass: command(db, "UPDATE members SET pass = ? WHERE id = ?"),
  memberOfAccount: query<MemberRow>(db, "SELECT * FROM members WHERE account_id = ?"),
  dropMember: command(db, "DELETE FROM members WHERE id = ?"),
  memberOf: query<MemberRow>(
    db,
    "SELECT m.* FROM member_sessions s JOIN members m ON m.id = s.member_id WHERE s.token = ? AND s.expires > ?",
  ),
  addMemberSession: command(db, "INSERT INTO member_sessions (token, member_id, expires) VALUES (?, ?, ?)"),
  dropMemberSession: command(db, "DELETE FROM member_sessions WHERE token = ?"),
  dropMemberSessions: command(db, "DELETE FROM member_sessions WHERE member_id = ?"),
  dropOldMemberSessions: command(db, "DELETE FROM member_sessions WHERE expires <= ?"),

  // their own characters
  characters: query<CharacterRow>(
    db,
    `SELECT *, ${TEACHER_KEY} FROM characters WHERE status <> 'removed' ORDER BY status <> 'pending', created_at DESC`,
  ),
  charactersIn: query<Pick<CharacterRow, "id" | "first" | "last" | "wear" | "teacher_key">>(
    db,
    // (given the moment a day ago, twice, and today: the teachers' first, then those let in or dressed anew since that moment, the newest
    // of them before the others; the rest in an order of the day's own, so that everybody's turn comes)
    `SELECT * FROM (SELECT id, first, last, wear, updated_at, ${TEACHER_KEY} FROM characters WHERE status = 'approved') c ORDER BY teacher_key IS NULL, updated_at > ? DESC, CASE WHEN updated_at > ? THEN updated_at END DESC, md5(id || ?::text), id LIMIT ?`,
  ),
  charactersCount: query<{ n: number }>(db, "SELECT COUNT(*)::int AS n FROM characters WHERE status <> 'removed'"),
  character: query<CharacterRow>(db, `SELECT *, ${TEACHER_KEY} FROM characters WHERE id = ?`),
  characterByKey: query<CharacterRow>(db, `SELECT *, ${TEACHER_KEY} FROM characters WHERE key = ?`),
  charactersOf: query<CharacterRow>(db, `SELECT *, ${TEACHER_KEY} FROM characters WHERE member_id = ? ORDER BY created_at, id`),
  claimCharacter: command(
    db,
    "UPDATE characters SET member_id = ?, key = NULL WHERE key = ? AND member_id IS NULL AND status <> 'removed'",
  ),
  addCharacter: command(
    db,
    "INSERT INTO characters (id, member_id, first, last, wear, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ),
  setCharacter: command(
    db,
    "UPDATE characters SET first = ?, last = ?, wear = ?, status = ?, updated_at = ? WHERE id = ?",
  ),
  letAllIn: command(db, "UPDATE characters SET status = 'approved', updated_at = ? WHERE status = 'pending'"),
  dropCharacter: command(db, "DELETE FROM characters WHERE id = ?"),

  // the teachers' names
  teachers: query<TeacherRow>(
    db,
    `SELECT t.*, m.id IS NOT NULL AS account FROM teachers t LEFT JOIN members m ON m.name_key = t.name_key ORDER BY t.name COLLATE "C"`,
  ),
  putTeacher: command(
    db,
    "INSERT INTO teachers (name_key, name, courses, fits, added_at, updated_at) VALUES (?, ?, ?, 1, ?, ?) ON CONFLICT (name_key) DO UPDATE SET name = excluded.name, courses = excluded.courses, fits = 1, updated_at = excluded.updated_at",
  ),
  teacherJoined: command(db, "UPDATE teachers SET joined_at = ? WHERE name_key = ?"),
  unfitTeacher: command(db, "UPDATE teachers SET fits = 0, updated_at = ? WHERE name_key = ?"),
  dropTeacher: command(db, "DELETE FROM teachers WHERE name_key = ?"),

  // what an admin turned on or off
  setting: query<{ value: string }>(db, "SELECT value FROM settings WHERE name = ?"),
  putSetting: command(
    db,
    "INSERT INTO settings (name, value) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value",
  ),
});
export type Queries = ReturnType<typeof createQueries>;
