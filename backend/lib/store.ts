// The service's own copy of the schedule, kept on disk (DATA_DIR): the latest copy, and one snapshot per day (the last
// HISTORY_DAYS of them) to look back at how the schedule changed. On Render the folder must sit on a persistent disk
// (a free instance forgets its files when it sleeps; then the first sync fills it again).
import { mkdir, readFile, writeFile, readdir, rm, rename } from "node:fs/promises";
import { join } from "node:path";
import type { Snapshot } from "./types.ts";

export type Store = ReturnType<typeof createStore>;

const readSnapshot = async (file: string): Promise<Snapshot | null> => {
  try {
    return JSON.parse(await readFile(file, "utf8")) as Snapshot;
  } catch {
    return null;
  }
};
// (written aside, then renamed: a stop halfway leaves the old file whole)
const writeSnapshot = async (file: string, data: Snapshot): Promise<void> => {
  const tmp = file + ".tmp";
  await writeFile(tmp, JSON.stringify(data));
  await rename(tmp, file);
};

export function createStore(dir: string, historyDays = 60) {
  const latest = join(dir, "schedules.json");
  const history = join(dir, "history");
  return {
    load(): Promise<Snapshot | null> {
      return readSnapshot(latest);
    },
    // day: Yerevan's day key for the daily snapshot
    async save(snapshot: Snapshot, day: string): Promise<void> {
      await mkdir(history, { recursive: true });
      await writeSnapshot(latest, snapshot);
      await writeSnapshot(join(history, `${day}.json`), snapshot);
      const files = (await readdir(history)).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
      for (const f of files.slice(0, Math.max(0, files.length - historyDays)))
        await rm(join(history, f), { force: true });
    },
    async days(): Promise<string[]> {
      try {
        return (await readdir(history))
          .filter(f => f.endsWith(".json"))
          .map(f => f.slice(0, -5))
          .sort();
      } catch {
        return [];
      }
    },
    snapshot(day: string): Promise<Snapshot | null> {
      return readSnapshot(join(history, `${day}.json`));
    },
  };
}
