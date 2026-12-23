// Takes the schedule from the Academy's classrooms service, page by page, and keeps the last good copy. If the service
// is down or answers nonsense the copy stays as it was and the failure is remembered for /api/health.
import type { Store } from "./store.ts";
import type { ScheduleItem } from "./types.ts";

const SIZE = 500,
  /** between two tries at a classrooms service that does not answer */
  RETRY_MS = 60_000,
  /** with an older copy at hand nobody waits longer than this for a new one */
  WAIT_MS = 2500;

export interface SyncState {
  items: ScheduleItem[];
  fetchedAt: string | null;
  lastTry: string | null;
  lastError: string | null;
}
export interface SyncOptions {
  source: string;
  store: Store;
  dayOf: (d: Date) => string;
  /** a copy older than this is taken again */
  maxAgeMs: number;
  log?: Pick<Console, "log" | "error">;
  /** called with a copy that is not the one kept already, before it is kept */
  onNew?: (items: ScheduleItem[]) => Promise<void>;
}
export type Sync = ReturnType<typeof createSync>;

export const errorText = (e: unknown): string => (e instanceof Error && e.message) || String(e);

export async function fetchAll(
  source: string,
  { fetchImpl = fetch, timeoutMs = 10_000 }: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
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

export function createSync({ source, store, dayOf, maxAgeMs, log = console, onNew = async () => {} }: SyncOptions) {
  const state: SyncState = { items: [], fetchedAt: null, lastTry: null, lastError: null };
  let running: Promise<void> | null = null,
    /** the copy at hand was given by the database and not by the classrooms service */
    old = true;

  const take = async (): Promise<void> => {
    state.lastTry = new Date().toISOString();
    try {
      const items = await fetchAll(source);
      const fetchedAt = new Date().toISOString();
      state.items = items;
      state.fetchedAt = fetchedAt;
      state.lastError = null;
      old = false;
      // (the database out of reach does not spoil the copy: it is written at the next taking)
      try {
        await store.save({ fetchedAt, source, items }, dayOf(new Date()), () => onNew(items));
      } catch (e) {
        log.error(`schedule: not kept (${errorText(e)})`);
      }
    } catch (e) {
      state.lastError = errorText(e);
      log.error(`schedule: refresh failed (${state.lastError}); keeping the copy from ${state.fetchedAt || "nowhere"}`);
      throw e;
    } finally {
      running = null;
    }
  };
  // (asked for while one is on its way: the same one)
  const refresh = (): Promise<void> => (running ??= take());
  const since = (at: string | null): number => (at ? Date.now() - Date.parse(at) : Infinity);

  return {
    state,
    refresh,
    /** how long ago the schedule was last asked for */
    triedMs: (): number => since(state.lastTry),
    /** The schedule, taken again when the copy is old. No timer does it: a published service is asleep between requests. */
    async items(): Promise<ScheduleItem[]> {
      if (!old && since(state.fetchedAt) < maxAgeMs) return state.items;
      if (running || since(state.lastTry) > RETRY_MS) {
        const taken = refresh().catch(() => {}); // (a failure is in the log and in the state already)
        await (state.items.length ? Promise.race([taken, new Promise(done => setTimeout(done, WAIT_MS))]) : taken);
      }
      if (!state.items.length) {
        const saved = await store.load().catch(() => null);
        // (one taken meanwhile is newer)
        if (saved?.items.length && !state.items.length) {
          state.items = saved.items;
          state.fetchedAt = saved.fetchedAt;
          log.log(`schedule: ${saved.items.length} entries as they were kept (${saved.fetchedAt})`);
        }
      }
      return state.items;
    },
  };
}
