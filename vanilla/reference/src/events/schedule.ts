// Where the map's news comes from: the rooms' schedule and the office's own numbers, asked of the schedule service
// (backend/), and if that is not running the schedule of the Academy's classrooms service itself.
import { BACKEND, CLASSROOMS } from "../config/backend";
import { dayOf, type ScheduleItem } from "../config/schedule";
import { groupKey } from "../config/words";
import type { OfficeDay, StaffMember } from "../sim/office";

// every entry, page by page (the classrooms service gives 200 by default)
async function fetchPaged(api: string): Promise<ScheduleItem[]> {
  const out: ScheduleItem[] = [],
    seen = new Set<string>(),
    size = 500;
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${api}?page=${page}&limit=${size}`);
    if (!res.ok) throw new Error(`сервер ответил ${res.status}`);
    const list: unknown = await res.json();
    if (!Array.isArray(list)) throw new Error("пришли не те данные");
    for (const s of list as ScheduleItem[])
      if (!seen.has(s._id)) {
        seen.add(s._id);
        out.push(s);
      }
    if (list.length < size) break;
  }
  return out;
}
async function fetchBackend(): Promise<ScheduleItem[]> {
  const res = await fetch(`${BACKEND}/api/schedules`);
  if (!res.ok) throw new Error(`сервис расписания ответил ${res.status}`);
  const list: unknown = await res.json();
  if (!Array.isArray(list)) throw new Error("сервис расписания прислал не те данные");
  return list as ScheduleItem[];
}

/** The schedule, and where it came from, so that a page can say so. */
export async function loadSchedule(): Promise<{ items: ScheduleItem[]; from: "backend" | "classrooms" }> {
  let err: unknown;
  if (BACKEND) {
    try {
      return { items: await fetchBackend(), from: "backend" };
    } catch (e) {
      err = e;
    }
  }
  try {
    return { items: await fetchPaged(CLASSROOMS), from: "classrooms" };
  } catch (e) {
    throw err || e;
  }
}

// The office's own numbers (backend /api/office, its database; nothing without the backend): per day, per group how
// many students it has and how many came (the teacher's marks), and the staff on site. Today's are asked again every
// minute, another day's once.
interface Kept extends OfficeDay {
  at: number;
}
const MINUTE = 60_000,
  days = new Map<string, Kept>(),
  asked = new Map<string, Promise<Kept | null>>(), // day -> the request on its way
  failed = new Map<string, number>(); // day -> when the service last failed to answer
let staffKnown = false;

export interface OfficeNews {
  onStaff: (list: StaffMember[]) => void;
  /** what the teachers and the staff wrote to show over their characters: a name in small letters -> the line */
  onSays: (says: Map<string, string>) => void;
}
/** The office's numbers of a day as they are known now. */
export const knownDay = (day: string): OfficeDay | null => days.get(day) ?? null;

/** The office's numbers of a day, asked for if they are not known or old. */
export function askDay(day: string, news: OfficeNews): Promise<OfficeDay | null> {
  if (!BACKEND) return Promise.resolve(null);
  const had = days.get(day) ?? null,
    today = day === dayOf(new Date());
  if (had && (!today || Date.now() - had.at < MINUTE)) return Promise.resolve(had);
  // (the service not answering: asked again a minute later, not at every check of the lessons)
  if (Date.now() - (failed.get(day) ?? 0) < MINUTE) return Promise.resolve(had);
  // (one request per day at a time: the time slider dragged asked for the same day again at every step)
  let ask = asked.get(day);
  if (!ask) {
    ask = fetchDay(day, had, today, news).finally(() => asked.delete(day));
    asked.set(day, ask);
  }
  return ask;
}
async function fetchDay(day: string, had: Kept | null, today: boolean, news: OfficeNews): Promise<Kept | null> {
  try {
    const res = await fetch(`${BACKEND}/api/office?date=${day}`);
    if (!res.ok) throw new Error(String(res.status));
    const o = (await res.json()) as Partial<OfficeDay> & { says?: Record<string, unknown> },
      kept: Kept = { at: Date.now(), groups: o.groups ?? {}, staff: o.staff ?? [] };
    days.set(day, kept);
    if (today)
      news.onSays(
        new Map(Object.entries(o.says ?? {}).map(([name, text]) => [groupKey(name).toLowerCase(), String(text)])),
      );
    failed.delete(day);
    if (today || !staffKnown) {
      staffKnown = true;
      news.onStaff(kept.staff);
    }
    return kept;
  } catch {
    failed.set(day, Date.now());
    if (had) had.at = Date.now();
    return had;
  }
}
