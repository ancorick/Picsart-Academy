// What the office's service takes and gives (../backend/lib). GET /api/office, the map's own: events/schedule.ts.
import type { DayLesson, Room } from "../../config/schedule";

export type Kind = "staff" | "teacher" | "student";
export type AccountRole = "admin" | "teacher";

export interface Meta {
  readonly kinds: Readonly<Record<Kind, string>>;
  /** the staff's roles, key: name; the selects keep this order */
  readonly roles: Readonly<Record<string, string>>;
  /** the way in without a password is on */
  readonly demo: boolean;
}
export interface Account {
  readonly id: string;
  readonly login: string;
  readonly name: string;
  readonly role: AccountRole;
  readonly personId: string | null;
  readonly active: boolean;
  readonly personName?: string | null;
}
export interface SignedIn {
  readonly token: string;
  readonly expires: string;
  readonly account: Account;
}
export interface Me {
  readonly account: Account;
  readonly teacherName: string | null;
}

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly kind: Kind;
  readonly role: string;
  readonly floor: 1 | 2 | null;
  readonly email: string;
  readonly note: string;
  readonly active: boolean;
  /** "manual", "classrooms", "api", or the name of the site it was sent from */
  readonly source: string;
  readonly externalId: string | null;
  readonly updatedAt: string;
}
export type PersonInput = Pick<Person, "name" | "kind" | "role" | "floor" | "email" | "note" | "active">;

/** How many of a group are here on a day. */
export interface Count {
  readonly expected: number | null;
  readonly enrolled: number;
  readonly present: number | null;
  /** ids; only those still in the group and active */
  readonly absent: readonly string[];
  readonly marked: boolean;
  readonly markedBy: string;
  readonly markedAt: string | null;
}
/** A group of the schedule; its key is its name with single spaces. */
export interface Course {
  readonly key: string;
  readonly teachers: readonly string[];
  readonly rooms: readonly string[];
  readonly kinds: readonly string[];
  readonly last: string;
  /** has lessons to come */
  readonly active: boolean;
  readonly expected: number | null;
  readonly note: string;
  readonly enrolled: number;
  readonly today: Count;
}
export interface Mark extends Count {
  readonly group: string;
  readonly date: string;
  readonly roster: readonly Person[];
}

/** Somebody's line over their head on the map; text "": none. */
export interface Say {
  readonly name: string;
  readonly text: string;
  readonly until: string | null;
  /** the longest text taken */
  readonly max: number;
  readonly hours: number;
}
export interface SayNow {
  readonly name: string;
  readonly text: string;
  readonly until: string;
  readonly by: string;
}

/** pending: waits for an admin; only an approved one is on its owner's map */
export type CharacterStatus = "pending" | "approved" | "declined";
/** A student's own robot, made in the wardrobe. */
export interface Character {
  readonly id: string;
  readonly first: string;
  readonly last: string;
  /** "hoodie:red" each (config/wear.ts) */
  readonly wear: readonly string[];
  readonly status: CharacterStatus;
  /** the account's name is in the office's table of teachers */
  readonly teacher?: boolean;
  /** whose it is; told to the admins only */
  readonly memberId?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}
/** A visitor's account on the map: a name, a surname, a password. */
export interface Member {
  readonly id: string;
  readonly first: string;
  readonly last: string;
  /** a teacher's: it opens the page "Управление" too */
  readonly teacher?: boolean;
}
/** An account with what was made in it. */
export interface MemberSeen {
  readonly member: Member;
  /** the first made first */
  readonly characters: readonly Character[];
  /** the ids of those an admin deleted */
  readonly removed: readonly string[];
}
/** The same for an admin: how many characters it has. */
export interface MemberRow extends Pick<Member, "id" | "first" | "last"> {
  /** its name is in the table of teachers */
  readonly teacher: boolean;
  /** their login to the panel, if they have one: the two are one account */
  readonly accountId: string | null;
  readonly characters: number;
  readonly createdAt: string;
}
/** The same as every visitor of the map is told: "Арам П." */
export interface SeenCharacter {
  readonly id: string;
  readonly name: string;
  readonly wear: readonly string[];
  /** a teacher by the table: their name is golden */
  readonly teacher?: boolean;
}
/** A name of the table of teachers, filled out of the schedule. */
export interface TeacherRow {
  readonly key: string;
  readonly name: string;
  readonly courses: readonly string[];
  /** the schedule still says so */
  readonly fits: boolean;
  /** an account of this name is there; its person is on the map */
  readonly account: boolean;
  readonly onMap: boolean;
  readonly addedAt: string;
}
export interface Characters {
  /** a new one waits for an admin; false: it is in at once */
  readonly approval: boolean;
  /** those waiting first, then the newest */
  readonly characters: readonly Character[];
}

export interface DayAnswer {
  readonly date: string;
  readonly rooms: readonly Room[];
  readonly lessons: readonly DayLesson[];
}
export interface Done {
  readonly ok: true;
}
