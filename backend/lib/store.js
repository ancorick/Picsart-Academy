// The service's own copy of the schedule, kept on disk (DATA_DIR): the latest copy, and one snapshot per day (the last
// HISTORY_DAYS of them) to look back at how the schedule changed. On Render the folder must sit on a persistent disk
// (a free instance forgets its files when it sleeps; then the first sync fills it again).
import { mkdir, readFile, writeFile, readdir, rm, rename } from "node:fs/promises";
import { join } from "node:path";

export function createStore(dir, historyDays = 60) {
  const latest = join(dir, "schedules.json"),
    history = join(dir, "history");
  const readJson = async file => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch {
      return null;
    }
  };
  const writeJson = async (file, data) => {
    const tmp = file + ".tmp";
    await writeFile(tmp, JSON.stringify(data));
    await rename(tmp, file);
  };
  return {
    async load() {
      return readJson(latest);
    },
    // snapshot: { fetchedAt, source, items }; day: Yerevan's day key for the daily snapshot
    async save(snapshot, day) {
      await mkdir(history, { recursive: true });
      await writeJson(latest, snapshot);
      await writeJson(join(history, `${day}.json`), snapshot);
      const files = (await readdir(history)).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
      for (const f of files.slice(0, Math.max(0, files.length - historyDays)))
        await rm(join(history, f), { force: true });
    },
    async days() {
      try {
        return (await readdir(history))
          .filter(f => f.endsWith(".json"))
          .map(f => f.slice(0, -5))
          .sort();
      } catch {
        return [];
      }
    },
    async snapshot(day) {
      return readJson(join(history, `${day}.json`));
    },
  };
}
