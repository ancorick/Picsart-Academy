// Who does the work on the robots' pictures: a worker; where there is none (or it cannot unpack: no OffscreenCanvas), the
// page itself, one work at a time with a rest after each. A weak phone may stop a worker without a word (its memory is
// short): one silent for long is ended and another takes its work over, and if that falls silent too, the page.
import type { Done, Work } from "./composer";
import type { Answer, Order } from "./compose.worker";

export interface Workshop {
  do(work: Work, done: (d: Done) => void): void;
  dispose(): void;
}
interface Waiting extends Order {
  readonly done: (d: Done) => void;
}
/** works given to the worker at a time: all at once, their pictures would lie in the memory together */
const AT_ONCE = 2,
  /** a worker with work that says nothing for so many looks in a row, the page being seen, is taken for dead */
  LOOK_MS = 1000,
  SILENT = 8,
  /** workers tried before the page does it itself */
  WORKERS = 2;

export function createWorkshop(): Workshop {
  const waiting = new Map<number, Waiting>();
  const given = new Set<number>();
  let ids = 0,
    made = 0,
    silent = 0,
    looking: ReturnType<typeof setInterval> | undefined,
    worker: Worker | null = null,
    busy = false,
    over = false;
  const answered = (id: number, d: Done): void => {
    const w = waiting.get(id);
    waiting.delete(id);
    given.delete(id);
    silent = 0;
    w?.done(d);
  };
  const byPage = async (): Promise<void> => {
    if (busy) return;
    busy = true;
    const { compose } = await import("./composer");
    while (!over && waiting.size) {
      const [w] = waiting.values();
      answered(w.id, await compose(w.work));
      await new Promise((then) => setTimeout(then, 8));
    }
    busy = false;
  };
  const give = (): void => {
    if (!worker) return;
    for (const { id, work } of waiting.values()) {
      if (given.size >= AT_ONCE) break;
      if (given.has(id)) continue;
      given.add(id);
      worker.postMessage({ id, work } satisfies Order);
    }
    if (given.size) looking ??= setInterval(look, LOOK_MS);
    else rest();
  };
  const rest = (): void => {
    clearInterval(looking);
    looking = undefined;
    silent = 0;
  };
  const end = (): void => {
    rest();
    given.clear();
    worker?.terminate();
    worker = null;
  };
  const look = (): void => {
    // (a page put away: its worker may sleep with it)
    if (document.hidden) silent = 0;
    else if (++silent >= SILENT) {
      end();
      if (made < WORKERS) start();
      else void byPage();
    }
  };
  const start = (): void => {
    made++;
    worker = new Worker(new URL("./compose.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      answered(data.id, data.done);
      give();
    };
    // (it could not start: what it was given is done here)
    worker.onerror = () => {
      end();
      void byPage();
    };
    give();
  };
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") start();
  return {
    do(work, done) {
      const w = { id: ++ids, work, done };
      waiting.set(w.id, w);
      if (worker) give();
      else void byPage();
    },
    dispose() {
      over = true;
      waiting.clear();
      end();
    },
  };
}
