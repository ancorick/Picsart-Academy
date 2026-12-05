// Takes the schedule from the Academy's classrooms service, page by page, and keeps the last good copy. If the service
// is down or answers nonsense the copy stays as it was and the failure is remembered for /api/health.
const SIZE = 500;

export async function fetchAll(source, { fetchImpl = fetch, timeoutMs = 20_000 } = {}) {
  const out = [],
    seen = new Set();
  for (let page = 1; page <= 40; page++) {
    const res = await fetchImpl(`${source}?page=${page}&limit=${SIZE}`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: "application/json" },
    });
    if (!res.ok) throw new Error(`classrooms service answered ${res.status}`);
    const list = await res.json();
    if (!Array.isArray(list)) throw new Error("classrooms service sent something that is not a list");
    for (const s of list)
      if (s && s._id && !seen.has(s._id)) {
        seen.add(s._id);
        out.push(s);
      }
    if (list.length < SIZE) break;
  }
  if (!out.length) throw new Error("classrooms service sent an empty schedule");
  return out;
}

// onItems(items): called with every copy taken in (from disk at the start, then each refresh)
/** @param {{ source: string, store: any, dayOf: (d: Date) => string, intervalMs: number, log?: any, onItems?: (items: any[]) => void }} options */
export function createSync({ source, store, dayOf, intervalMs, log = console, onItems = () => {} }) {
  const state = { items: [], fetchedAt: null, lastTry: null, lastError: null, running: null };
  return {
    state,
    async start() {
      const saved = await store.load();
      if (saved && Array.isArray(saved.items)) {
        state.items = saved.items;
        state.fetchedAt = saved.fetchedAt;
        log.log(`schedule: ${saved.items.length} entries from disk (${saved.fetchedAt})`);
        onItems(state.items);
      }
      this.refresh().catch(() => {});
      this.timer = setInterval(() => this.refresh().catch(() => {}), intervalMs);
      this.timer.unref?.();
    },
    refresh() {
      if (state.running) return state.running;
      state.running = (async () => {
        state.lastTry = new Date().toISOString();
        try {
          const items = await fetchAll(source);
          const fetchedAt = new Date().toISOString();
          Object.assign(state, { items, fetchedAt, lastError: null });
          try {
            onItems(items);
          } catch (e) {
            log.error(`schedule: ${e.message}`);
          }
          await store.save({ fetchedAt, source, items }, dayOf(new Date()));
          log.log(`schedule: ${items.length} entries refreshed`);
        } catch (e) {
          state.lastError = String((e && e.message) || e);
          log.error(
            `schedule: refresh failed (${state.lastError}); keeping the copy from ${state.fetchedAt || "nowhere"}`,
          );
          throw e;
        } finally {
          state.running = null;
        }
      })();
      return state.running;
    },
    stop() {
      clearInterval(this.timer);
    },
  };
}
