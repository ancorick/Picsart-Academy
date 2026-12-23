// Where the map's news comes from: the rooms' schedule and the office's own numbers, asked of the office's service
// (../backend), and if that is not running, or is silent for long, the schedule of the Academy's classrooms service itself.
import { tr } from "../config/lang";
import { BACKEND, CLASSROOMS } from "../config/backend";
import { dayOf, type ScheduleItem } from "../config/schedule";
import type { FloorNo } from "../config/types";
import { nameKey } from "../config/words";

/**
 * Every entry, page by page (the classrooms service gives 200 by default), read as the office's own service reads it
 * (../backend/lib/sync.ts): an entry that is none is passed over, and no entry at all is a failure, not a schedule: else
 * one such answer takes the good one from the map, and everybody walks out of the lessons.
 */
async function fetchPaged(api: string): Promise<ScheduleItem[]> {
  const out: ScheduleItem[] = [],
    seen = new Set<string>(),
    size = 500;
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${api}?page=${page}&limit=${size}`);
    if (!res.ok) throw new Error(tr("сервер ответил {0}", res.status));
    const list: unknown = await res.json();
    if (!Array.isArray(list)) throw new Error(tr("пришли не те данные"));
    for (const s of list as (ScheduleItem | null)[])
      if (s?._id && !seen.has(s._id)) {
        seen.add(s._id);
        out.push(s);
      }
    if (list.length < size) break;
  }
  if (!out.length) throw new Error(tr("пришло пустое расписание"));
  return out;
}
async function fetchBackend(): Promise<ScheduleItem[]> {
  const res = await fetch(`${BACKEND}/api/schedules`);
  if (!res.ok) throw new Error(tr("сервис расписания ответил {0}", res.status));
  const list: unknown = await res.json();
  if (!Array.isArray(list)) throw new Error(tr("сервис расписания прислал не те данные"));
  if (!list.length) throw new Error(tr("сервис расписания прислал пустое расписание"));
  return list as ScheduleItem[];
}

export interface LoadedSchedule {
  readonly items: readonly ScheduleItem[];
  /** where it came from, so that a page can say so */
  readonly from: "backend" | "classrooms";
}
/** the office's service silent for so long: the classrooms service is asked too */
const SILENT_MS = 5000;

/**
 * The schedule: the office's service's, or, when that fails or is silent, that of whichever of the two gives a good one
 * first. A silent one is not given up: asleep, it needs up to a minute and a half to wake, and this request is what wakes
 * it, so the next refresh has its answer. When neither answers, the error is the office's service's own.
 */
export async function loadSchedule(): Promise<LoadedSchedule> {
  const classrooms = async (): Promise<LoadedSchedule> => ({ items: await fetchPaged(CLASSROOMS), from: "classrooms" });
  if (!BACKEND) return classrooms();
  const own = fetchBackend().then((items): LoadedSchedule => ({ items, from: "backend" }));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unanswered = new Promise<void>(ok => {
    timer = setTimeout(ok, SILENT_MS);
    own.catch(() => ok());
  });
  try {
    return await Promise.any([own, unanswered.then(classrooms)]);
  } catch (e) {
    throw e instanceof AggregateError ? e.errors[0] : e;
  } finally {
    clearTimeout(timer);
  }
}

/** Somebody of the staff on site. What is shown of their work is roleLabel, else role. */
export interface OfficeStaff {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly roleLabel: string;
  /** null: not said, the map deals them a floor by their id */
  readonly floor: FloorNo | null;
}
/** The office's own numbers of a day: how many students each group has (by groupKey) and how many came; the staff. */
export interface OfficeDay {
  readonly day: string;
  readonly groups: Readonly<Record<string, { readonly expected: number | null; readonly present: number | null }>>;
  readonly staff: readonly OfficeStaff[];
}
/** What today's answer tells besides its numbers. */
export interface OfficeNews {
  onStaff(list: readonly OfficeStaff[]): void;
  /** what the teachers and the staff wrote to show over their characters: a name by nameKey() -> the line */
  onSays(says: ReadonlyMap<string, string>): void;
}

const MINUTE_MS = 60_000,
  known = new Map<string, { at: number; day: OfficeDay }>(),
  /** day -> the request on its way: the time slider dragged asks for the same day at every step */
  asked = new Map<string, Promise<OfficeDay | null>>(),
  /** day -> when the service last failed to answer */
  failed = new Map<string, number>();

/** The office's numbers of a day as they are known now; the object is a new one with every answer. */
export const knownDay = (day: string): OfficeDay | null => known.get(day)?.day ?? null;

/**
 * The office's numbers of a day, asked for if they are not known: today's again when they are a minute old, another
 * day's once. The service not answering, what was known stays, and it is asked again a minute later at the earliest.
 * May be called as often as one likes.
 */
export function askDay(day: string, news: OfficeNews): Promise<OfficeDay | null> {
  if (!BACKEND) return Promise.resolve(null);
  const had = known.get(day),
    today = day === dayOf(new Date()),
    now = Date.now();
  if (had && (!today || now - had.at < MINUTE_MS)) return Promise.resolve(had.day);
  if (now - (failed.get(day) ?? 0) < MINUTE_MS) return Promise.resolve(had?.day ?? null);
  let ask = asked.get(day);
  if (!ask) {
    ask = fetchDay(day, today, news).finally(() => asked.delete(day));
    asked.set(day, ask);
  }
  return ask;
}
interface OfficeAnswer {
  groups?: OfficeDay["groups"];
  staff?: OfficeDay["staff"];
  says?: Record<string, unknown>;
}
async function fetchDay(day: string, today: boolean, news: OfficeNews): Promise<OfficeDay | null> {
  let answer: OfficeAnswer;
  try {
    const res = await fetch(`${BACKEND}/api/office?date=${day}`);
    if (!res.ok) throw new Error(String(res.status));
    const got = (await res.json()) as OfficeAnswer | null;
    if (!got) throw new Error("nothing in the answer");
    answer = got;
  } catch {
    failed.set(day, Date.now());
    return knownDay(day);
  }
  const got: OfficeDay = { day, groups: answer.groups ?? {}, staff: answer.staff ?? [] };
  known.set(day, { at: Date.now(), day: got });
  failed.delete(day);
  if (today) {
    news.onSays(new Map(Object.entries(answer.says ?? {}).map(([name, text]) => [nameKey(name), String(text)])));
    news.onStaff(got.staff);
  }
  return got;
}
