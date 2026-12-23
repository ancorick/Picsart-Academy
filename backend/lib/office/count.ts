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
/** `counts`: how many are enrolled in every group, when many groups are asked about at once. */
export type CountOf = (key: string, day: string, counts?: Map<string, number>) => Count;

export const rosterCounts = (q: Queries): Map<string, number> => new Map(q.rosterCounts.all().map(x => [x.k, x.n]));

const absentIn = (m: MarkRow): string[] => {
  try {
    const list: unknown = JSON.parse(m.absent);
    // (a parent site may name one twice: absent once all the same)
    return Array.isArray(list) ? [...new Set(list)] : [];
  } catch {
    return [];
  }
};

export function createCount(q: Queries): CountOf {
  const activeIn = (key: string) => q.roster.all(key).filter(p => p.active);
  return (key, day, counts) => {
    const enrolled = counts ? counts.get(key) || 0 : activeIn(key).length;
    const expected = q.course.get(key)?.expected ?? (enrolled || null);
    const m = q.mark.get(key, day);
    let absent = m ? absentIn(m) : [];
    // (who was taken off the group's list, or switched off, after the mark is not counted as absent any more)
    if (absent.length) {
      const ids = new Set(activeIn(key).map(p => p.id));
      absent = absent.filter(id => ids.has(id));
    }
    let present = expected; // (no mark: everybody is here)
    if (m) present = m.present ?? (expected != null ? Math.max(0, expected - absent.length) : null);
    return {
      expected,
      enrolled,
      present,
      absent,
      marked: !!m,
      markedBy: m ? m.marked_by : "",
      markedAt: m ? m.updated_at : null,
    };
  };
}
