// What the service's parts share: the schedule's entries, the database's rows, the pieces handed to one another.

/** An entry of the classrooms service's schedule, as it comes. */
export interface ScheduleItem {
  _id: string;
  roomName?: string;
  roomType?: string;
  studentEmployment?: string;
  group?: string;
  teacher?: string;
  startDate: string;
  endDate: string;
  repeatDays?: string[];
  isOneTime?: boolean;
  [more: string]: unknown;
}
/** A lesson of one day; from, to: minutes of the day, Yerevan time. */
export interface DayLesson {
  id: string;
  room: string | undefined;
  roomType: string | undefined;
  kind: string | undefined;
  group: string | undefined;
  teacher: string | undefined;
  from: number;
  to: number;
  once: boolean;
}
export interface Snapshot {
  fetchedAt: string;
  source: string;
  items: ScheduleItem[];
}
export type PersonKind = "staff" | "teacher" | "student";
export type AccountRole = "admin" | "teacher";
export interface PersonRow {
  id: string;
  name: string;
  kind: PersonKind;
  role: string;
  floor: number | null;
  email: string;
  note: string;
  active: number;
  source: string;
  external_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface CourseRow {
  group_key: string;
  expected: number | null;
  note: string;
  updated_at: string;
}
export interface MarkRow {
  group_key: string;
  day: string;
  present: number | null;
  absent: string;
  marked_by: string;
  updated_at: string;
}
export interface AccountRow {
  id: string;
  login: string;
  name: string;
  role: AccountRole;
  person_id: string | null;
  pass: string;
  active: number;
  created_at: string;
}
export interface SayRow {
  name: string;
  text: string;
  by: string;
  updated_at: string;
}

export type CharacterStatus = "pending" | "approved" | "declined" | "removed";
export interface MemberRow {
  id: string;
  first: string;
  last: string;
  /** the name and the surname as they are compared: lib/office/members.ts */
  name_key: string;
  pass: string;
  created_at: string;
  /** a teacher's: their account of the panel */
  account_id: string | null;
}
export interface CharacterRow {
  id: string;
  /** made before there were accounts: the digest of its browser's key; null once an account has it */
  key: string | null;
  member_id: string | null;
  first: string;
  last: string;
  wear: string;
  status: CharacterStatus;
  created_at: string;
  updated_at: string;
  /** its account's name as the table of teachers has it; null: no teacher's account */
  teacher_key: string | null;
}
/** One of the table of teachers (lib/office/teachers.ts). */
export interface TeacherRow {
  name_key: string;
  name: string;
  /** a list as JSON */
  courses: string;
  fits: number;
  added_at: string;
  /** when they were given an account and put on the map by the service itself (office/join.ts), or found with one */
  joined_at: string | null;
  account: boolean;
}

/** A room of the schedule. */
export interface Room {
  name: string;
  type: string | undefined;
}
/** Where a room stands at a moment: the lesson that is on, the next one today, how many there are today. */
export interface RoomStatus extends Room {
  now: DayLesson | null;
  next: DayLesson | null;
  today: number;
}
/** An account with the name of the person it belongs to. */
export type AccountListRow = AccountRow & { person_name: string | null };
