// Attendance: what a mark means for a group of `expected` students.
import type { MarkRow } from "../types.ts";
import type { Queries } from "./queries.ts";

export interface Count {
  expected: number | null;
  enrolled: number;
  present: number | null;
  absent: string[];
  marked: boolean;
  markedBy: string;
  markedAt: string | null;
}
/** What is known of the groups of a day, or of the one named, read at once; then asked group by group. */
export type CountsOf = (day: string, key?: string) => Promise<(key: string) => Count>;

const absentIn = (m: MarkRow): string[] => {
  try {
    const list: unknown = JSON.parse(m.absent);
    // (a parent site may name one twice: absent once all the same)
    return Array.isArray(list) ? [...new Set(list)] : [];
  } catch {
    return [];
  }
};

export function createCounts(q: Queries): CountsOf {
  return async (day, only) => {
    const one = only ?? null;
    const [courses, marks, enrolled] = await Promise.all([
      only === undefined ? q.courses.all() : q.course.all(only),
      q.marksOn.all(day, one, one),
      q.enrolled.all(one, one),
    ]);
    const expectedIn = new Map(courses.map(c => [c.group_key, c.expected])),
      markOf = new Map(marks.map(m => [m.group_key, m])),
      idsIn = new Map<string, Set<string>>();
    for (const e of enrolled) {
      const ids = idsIn.get(e.group_key);
      if (ids) ids.add(e.id);
      else idsIn.set(e.group_key, new Set([e.id]));
    }
    return key => {
      const ids = idsIn.get(key),
        expected = expectedIn.get(key) ?? (ids?.size || null),
        m = markOf.get(key);
      // (who was taken off the group's list, or switched off, after the mark is not counted as absent any more)
      const absent = m ? absentIn(m).filter(id => ids?.has(id)) : [];
      let present = expected; // (no mark: everybody is here)
      if (m) present = m.present ?? (expected != null ? Math.max(0, expected - absent.length) : null);
      return {
        expected,
        enrolled: ids?.size ?? 0,
        present,
        absent,
        marked: !!m,
        markedBy: m ? m.marked_by : "",
        markedAt: m ? m.updated_at : null,
      };
    };
  };
}
