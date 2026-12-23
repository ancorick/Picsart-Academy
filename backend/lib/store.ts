// The service's own copy of the schedule, kept in the database: one a day, the day's last (the last HISTORY_DAYS of them),
// to look back at how the schedule changed and to have one when the classrooms service is down.
import { createHash } from "node:crypto";
import { command, query } from "./db.ts";
import type { Db } from "./db.ts";
import type { ScheduleItem, Snapshot } from "./types.ts";

interface Row {
  fetched_at: string;
  source: string;
  items: string;
}
const snapshotOf = (r: Row | undefined): Snapshot | null =>
  r ? { fetchedAt: r.fetched_at, source: r.source, items: JSON.parse(r.items) as ScheduleItem[] } : null;

export type Store = ReturnType<typeof createStore>;
export function createStore(db: Db, historyDays = 60) {
  const q = {
    latest: query<Row>(db, "SELECT fetched_at, source, items FROM schedules ORDER BY day DESC LIMIT 1"),
    ofDay: query<Row>(db, "SELECT fetched_at, source, items FROM schedules WHERE day = ?"),
    hash: query<{ hash: string }>(db, "SELECT hash FROM schedules WHERE day = ?"),
    days: query<{ day: string }>(db, "SELECT day FROM schedules ORDER BY day"),
    put: command(
      db,
      "INSERT INTO schedules (day, fetched_at, source, hash, items) VALUES (?, ?, ?, ?, ?) ON CONFLICT (day) DO UPDATE SET fetched_at = excluded.fetched_at, source = excluded.source, hash = excluded.hash, items = excluded.items",
    ),
    dropOld: command(
      db,
      "DELETE FROM schedules WHERE day NOT IN (SELECT day FROM schedules ORDER BY day DESC LIMIT ?)",
    ),
  };
  // the last copy known to be there: the same again is nothing to ask the database about (asleep, it is left asleep)
  let kept = "";
  return {
    load: async (): Promise<Snapshot | null> => snapshotOf(await q.latest.get()),
    /** day: Yerevan's; `first`: what is to be written with a copy that is a new one */
    async save(snapshot: Snapshot, day: string, first: () => Promise<void>): Promise<void> {
      // (in whatever order the entries came)
      const text = JSON.stringify([...snapshot.items].sort((a, b) => (a._id < b._id ? -1 : 1))),
        hash = createHash("sha256").update(text).digest("hex"),
        id = `${day} ${hash}`;
      if (kept === id) return;
      if ((await q.hash.get(day))?.hash !== hash) {
        await first();
        await q.put.run(day, snapshot.fetchedAt, snapshot.source, hash, JSON.stringify(snapshot.items));
        await q.dropOld.run(historyDays);
      }
      kept = id;
    },
    days: async (): Promise<string[]> => (await q.days.all()).map(r => r.day),
    snapshot: async (day: string): Promise<Snapshot | null> => snapshotOf(await q.ofDay.get(day)),
  };
}
