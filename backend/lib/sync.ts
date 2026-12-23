// Takes the schedule from the Academy's classrooms service, page by page, and keeps the last good copy. If the service
// is down or answers nonsense the copy stays as it was and the failure is remembered for /api/health.
import type { Store } from "./store.ts";
import type { ScheduleItem } from "./types.ts";

const SIZE = 500;

export interface SyncState {
  items: ScheduleItem[];
  fetchedAt: string | null;
  lastTry: string | null;
  lastError: string | null;
  running: Promise<void> | null;
}
export interface SyncOptions {
  source: string;
  store: Store;
  dayOf: (d: Date) => string;
  intervalMs: number;
  log?: Pick<Console, "log" | "error">;
  /** called with every copy taken in (from disk at the start, then each refresh) */
  onItems?: (items: ScheduleItem[]) => void;
}
export type Sync = ReturnType<typeof createSync>;

export const errorText = (e: unknown): string => (e instanceof Error && e.message) || String(e);

export async function fetchAll(
  source: string,
  { fetchImpl = fetch, timeoutMs = 20_000 }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<ScheduleItem[]> {
  const out: ScheduleItem[] = [];
  const seen = new Set<string>();
  for (let page = 1; page <= 40; page++) {
    const res = await fetchImpl(`${source}?page=${page}&limit=${SIZE}`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: "application/json" },
    });
    if (!res.ok) throw new Error(`classrooms service answered ${res.status}`);
    const list: unknown = await res.json();
    if (!Array.isArray(list)) throw new Error("classrooms service sent something that is not a list");
    for (const s of list as (ScheduleItem | null)[])
      if (s && s._id && !seen.has(s._id)) {
        seen.add(s._id);
        out.push(s);
      }
    if (list.length < SIZE) break;
  }
  if (!out.length) throw new Error("classrooms service sent an empty schedule");
  return out;
}

export function createSync({ source, store, dayOf, intervalMs, log = console, onItems = () => {} }: SyncOptions) {
  const state: SyncState = { items: [], fetchedAt: null, lastTry: null, lastError: null, running: null };
  let timer: NodeJS.Timeout | undefined;

  const take = async (): Promise<void> => {
    state.lastTry = new Date().toISOString();
    try {
      const items = await fetchAll(source);
      const fetchedAt = new Date().toISOString();
      state.items = items;
      state.fetchedAt = fetchedAt;
      state.lastError = null;
      // (a mistake in who listens does not spoil the copy)
      try {
        onItems(items);
      } catch (e) {
        log.error(`schedule: ${errorText(e)}`);
      }
      await store.save({ fetchedAt, source, items }, dayOf(new Date()));
      log.log(`schedule: ${items.length} entries refreshed`);
    } catch (e) {
      state.lastError = errorText(e);
      log.error(`schedule: refresh failed (${state.lastError}); keeping the copy from ${state.fetchedAt || "nowhere"}`);
      throw e;
    } finally {
      state.running = null;
    }
  };
  // (asked for while one is on its way: the same one)
  const refresh = (): Promise<void> => (state.running ??= take());
  // (a failure is in the log and in the state already)
  const refreshQuietly = (): void => void refresh().catch(() => {});

  return {
    state,
    refresh,
    async start(): Promise<void> {
      const saved = await store.load();
      if (saved && Array.isArray(saved.items)) {
        state.items = saved.items;
        state.fetchedAt = saved.fetchedAt;
        log.log(`schedule: ${saved.items.length} entries from disk (${saved.fetchedAt})`);
        onItems(state.items);
      }
      refreshQuietly();
      timer = setInterval(refreshQuietly, intervalMs);
      timer.unref();
    },
    stop(): void {
      clearInterval(timer);
    },
  };
}
