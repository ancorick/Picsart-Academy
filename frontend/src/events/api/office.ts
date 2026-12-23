// The addresses of the office's service the management page uses, a function each.
import type { Call } from "./client";
import type {
  Account,
  AccountRole,
  Character,
  Characters,
  CharacterStatus,
  Course,
  DayAnswer,
  Done,
  Kind,
  Mark,
  Me,
  MemberRow,
  MemberSeen,
  Meta,
  Person,
  PersonInput,
  Say,
  SayNow,
  SignedIn,
  TeacherRow,
} from "./types";

const enc = encodeURIComponent;
const course = (key: string): string => `/api/courses/${enc(key)}`;
const attendance = (key: string, date: string): string => `/api/attendance/${enc(key)}/${date}`;

export interface PeopleQuery {
  readonly kind?: Kind | "";
  readonly q?: string;
  /** those not active too */
  readonly all?: boolean;
}
export interface NewAccount {
  readonly login: string;
  readonly password: string;
  readonly role: AccountRole;
  readonly personId?: string | null;
  /** a teacher's, out of the table of teachers */
  readonly name?: string;
}

export type OfficeApi = ReturnType<typeof officeApi>;
export const officeApi = (call: Call) => ({
  meta: () => call<Meta>("GET", "/api/meta"),
  login: (login: string, password: string) => call<SignedIn>("POST", "/api/auth/login", { login, password }),
  demo: () => call<SignedIn>("POST", "/api/auth/demo"),
  logout: () => call<Done>("POST", "/api/auth/logout"),
  me: () => call<Me>("GET", "/api/auth/me"),

  say: (name: string) => call<Say>("GET", `/api/say${name ? `?name=${enc(name)}` : ""}`),
  /** no name: one's own */
  putSay: (text: string, name?: string) => call<Say>("PUT", "/api/say", { text, name }),
  dropSay: (name: string) => call<Say>("DELETE", `/api/say?name=${enc(name)}`),
  says: () => call<SayNow[]>("GET", "/api/says"),

  people: ({ kind = "", q = "", all = false }: PeopleQuery) =>
    call<Person[]>("GET", `/api/people?kind=${enc(kind)}&q=${enc(q)}${all ? "&all=1" : ""}`),
  addPerson: (p: PersonInput) => call<Person>("POST", "/api/people", p),
  changePerson: (id: string, p: Partial<PersonInput>) => call<Person>("PATCH", `/api/people/${id}`, p),
  dropPerson: (id: string) => call<Done>("DELETE", `/api/people/${id}`),

  courses: (all: boolean) => call<Course[]>("GET", `/api/courses${all ? "?all=1" : ""}`),
  setExpected: (key: string, expected: number | null) => call<unknown>("PATCH", course(key), { expected }),
  students: (key: string) => call<Person[]>("GET", `${course(key)}/students`),
  addStudent: (key: string, who: { personId: string } | { name: string }) =>
    call<Person>("POST", `${course(key)}/students`, who),
  dropStudent: (key: string, id: string) => call<Done>("DELETE", `${course(key)}/students/${id}`),

  day: (date: string) => call<DayAnswer>("GET", `/api/day?date=${date}`),
  mark: (key: string, date: string) => call<Mark>("GET", attendance(key, date)),
  putMark: (key: string, date: string, m: { absent: string[]; present: number | null }) =>
    call<Omit<Mark, "roster">>("PUT", attendance(key, date), m),
  dropMark: (key: string, date: string) => call<Done>("DELETE", attendance(key, date)),

  characters: () => call<Characters>("GET", "/api/characters"),
  setApproval: (on: boolean) => call<Characters>("PUT", "/api/characters/approval", { on }),
  /** all who wait */
  letAllIn: () => call<Characters>("POST", "/api/characters/approve"),
  changeCharacter: (id: string, c: { status?: CharacterStatus; wear?: readonly string[] }) =>
    call<Character>("PATCH", `/api/characters/${id}`, c),
  dropCharacter: (id: string) => call<Done>("DELETE", `/api/characters/${id}`),

  accounts: () => call<Account[]>("GET", "/api/accounts"),
  addAccount: (a: NewAccount) => call<Account>("POST", "/api/accounts", a),
  changeAccount: (id: string, a: { password?: string; active?: boolean }) =>
    call<Account>("PATCH", `/api/accounts/${id}`, a),
  dropAccount: (id: string) => call<Done>("DELETE", `/api/accounts/${id}`),

  /** the visitors' own accounts on the map */
  members: () => call<MemberRow[]>("GET", "/api/members"),
  /** with its person, on the map at once */
  addMember: (m: { first: string; last: string; password: string }) => call<MemberSeen>("POST", "/api/members", m),
  newMemberPassword: (id: string, password: string) => call<Done>("PATCH", `/api/members/${id}`, { password }),
  dropMember: (id: string) => call<Done>("DELETE", `/api/members/${id}`),

  /** the teachers' names out of the schedule */
  teachers: () => call<TeacherRow[]>("GET", "/api/teachers"),
  /** one who has an account: their person on the map */
  putTeacher: (key: string) => call<Done>("POST", `/api/teachers/${enc(key)}/map`),
  dropTeacher: (key: string) => call<Done>("DELETE", `/api/teachers/${enc(key)}`),
});
