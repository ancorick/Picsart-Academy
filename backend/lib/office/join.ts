// A new teacher comes in by themselves: whoever is new in the table of teachers (teachers.ts, filled from the classrooms
// schedule) is given an account, for the panel and the map both, as one made in the panel's tab "Аккаунты", and a person
// on the map. Once for each (`joined_at`): an account an admin deletes afterwards is not made again. The password is the
// setting TEACHER_PASSWORD; without it nobody is given anything. Signing up on the map has no part in this.
import { randomUUID } from "node:crypto";
import { hashPassword } from "../auth.ts";
import { isTwice } from "../db.ts";
import type { Db } from "../db.ts";
import { errorText } from "../sync.ts";
import type { ScheduleItem, TeacherRow } from "../types.ts";
import { nameOf } from "./characters.ts";
import { Bad, stamp } from "./input.ts";
import { dressTeachers } from "./looks.ts";
import { createQueries } from "./queries.ts";
import type { Queries } from "./queries.ts";
import { fitting, isTeacher, nameKey, putOnMap, syncTeachers } from "./teachers.ts";

/** the panel's rule for a teacher's */
const PASS_MIN = 8;
const RU: Readonly<Record<string, string>> = Object.fromEntries(
  "а-a б-b в-v г-g д-d е-e ж-zh з-z и-i й-y к-k л-l м-m н-n о-o п-p р-r с-s т-t у-u ф-f х-kh ц-ts ч-ch ш-sh щ-sch ъ- ы-y ь- э-e ю-yu я-ya"
    .split(" ")
    .map(p => p.split("-") as [string, string]),
);
/** "Alen Yeghyan" -> alen.yeghyan, with a number after it if that one is taken. */
export function loginOf(name: string, taken: ReadonlySet<string>): string {
  const latin = [...nameKey(name)].map(c => RU[c] ?? c).join("");
  const words = latin.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");
  const base = words.length < 3 ? "teacher" : words.slice(0, 50);
  for (let k = 1; ; k++) {
    const login = k > 1 ? `${base}${k}` : base;
    if (!taken.has(login)) return login;
  }
}

/** One teacher let in; false: there is an account somebody made themselves under the name, and an admin is to say. */
async function join(q: Queries, t: TeacherRow, password: string): Promise<boolean> {
  const [head = "", ...rest] = t.name.split(" "),
    first = nameOf(head, "Имя"),
    last = nameOf(rest.join(" "), "Фамилия"),
    now = stamp(),
    there = await q.memberByName.get(t.name_key);
  if (there) {
    const all = (await q.charactersOf.all(there.id)).filter(isTeacher);
    if (!there.account_id && !all.some(c => c.status === "approved")) return false;
    await putOnMap(q, there);
  } else {
    const accounts = await q.accounts.all(),
      m = { id: randomUUID(), first, last };
    // (the panel's account may be there, made before one opened the map: it is that one's, with its own password)
    const a = accounts.find(x => x.role === "teacher" && nameKey(x.person_name || x.name) === t.name_key);
    if (a && (!a.active || (await q.memberOfAccount.get(a.id)))) return false;
    let id = a?.id,
      pass = a?.pass;
    if (!id || !pass) {
      id = randomUUID();
      pass = hashPassword(password);
      const login = loginOf(t.name, new Set(accounts.map(x => x.login.toLowerCase())));
      await q.addAccount.run(id, login, t.name, "teacher", null, pass, now);
    }
    await q.addMember.run(m.id, first, last, t.name_key, pass, now, id);
    await putOnMap(q, m);
  }
  await q.teacherJoined.run(now, t.name_key);
  return true;
}

interface Options {
  password: string;
  /** the answers kept by the host are old (app.ts) */
  purge: () => Promise<void>;
}
/** What is done with each copy of the schedule taken: the table of teachers, then those new in it. */
export function createTeachersKeeper(db: Db, { password, purge }: Options) {
  const q = createQueries(db);
  // (the same day and the same teachers as when all went well: the database, which may be asleep, is not asked)
  let done = "";
  if (password.length < PASS_MIN)
    console.log(`teachers: TEACHER_PASSWORD is not set (${PASS_MIN} characters or more): new ones get no account by themselves`);
  return async (items: readonly ScheduleItem[], today: string): Promise<void> => {
    const now = JSON.stringify([today, fitting(items, today)]);
    if (now === done) return;
    let changed = await syncTeachers(db, items, today),
      failed = false;
    if (password.length >= PASS_MIN)
      for (const t of (await q.teachers.all()).filter(x => x.fits && !x.joined_at))
        try {
          if (await db.tx(() => join(q, t, password))) {
            changed = true;
            console.log(`teachers: ${t.name} has an account and is on the map`);
          } else console.log(`teachers: ${t.name} is left to an admin: an account of that name is there already`);
        } catch (e) {
          // (another copy of the service has just done it, or the name is not one an account may have)
          if (!isTwice(e) && !(e instanceof Bad)) failed = true;
          console.error(`teachers: ${t.name} got no account (${errorText(e)})`);
        }
    try {
      if (await db.tx(() => dressTeachers(q))) changed = true;
    } catch (e) {
      failed = true;
      console.error(`teachers: not dressed (${errorText(e)})`);
    }
    if (changed) await purge().catch((e: unknown) => console.error(`the host's copies are not thrown away: ${errorText(e)}`));
    if (!failed) done = now;
  };
}
