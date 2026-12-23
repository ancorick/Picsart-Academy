// The schedule's groups: name -> { teachers, rooms, kinds, last day }.
import { dayOf } from "../schedule.ts";
import type { ScheduleItem } from "../types.ts";
import { clean } from "./input.ts";

export interface Group {
  key: string;
  teachers: Set<string>;
  rooms: Set<string>;
  kinds: Set<string>;
  last: string;
}
/** What stands in the schedule's teacher field and is nobody. */
export const NOT_TEACHERS: ReadonlySet<string> = new Set(["", "Students"]);

// (once per copy of the schedule: every check of whose group it is asks)
const groupsKept = new WeakMap<ScheduleItem[], Map<string, Group>>();
export function groupsOf(items: ScheduleItem[]): Map<string, Group> {
  let out = groupsKept.get(items);
  if (!out) groupsKept.set(items, (out = groupsList(items)));
  return out;
}
function groupsList(items: ScheduleItem[]): Map<string, Group> {
  const out = new Map<string, Group>();
  for (const s of items) {
    const key = clean(s.group);
    if (!key) continue;
    const g: Group = out.get(key) || { key, teachers: new Set(), rooms: new Set(), kinds: new Set(), last: "" };
    const t = clean(s.teacher);
    if (!NOT_TEACHERS.has(t)) g.teachers.add(t);
    if (s.roomName) g.rooms.add(s.roomName);
    if (s.studentEmployment) g.kinds.add(s.studentEmployment);
    const end = new Date(s.endDate);
    if (!Number.isNaN(+end)) {
      const d = dayOf(end);
      if (d > g.last) g.last = d;
    }
    out.set(key, g);
  }
  return out;
}
