// Who does the work on the robots' pictures: a worker; where there is none (or it cannot unpack: no OffscreenCanvas), the
// page itself, one work at a time with a rest after each.
import type { Done, Work } from "./composer";
import type { Answer, Order } from "./compose.worker";

export interface Workshop {
  do(work: Work, done: (d: Done) => void): void;
  dispose(): void;
}
interface Waiting extends Order {
  readonly done: (d: Done) => void;
}
export function createWorkshop(): Workshop {
  const waiting = new Map<number, Waiting>();
  let ids = 0,
    worker: Worker | null = null,
    busy = false,
    over = false;
  const answered = (id: number, d: Done): void => {
    const w = waiting.get(id);
    waiting.delete(id);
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
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
    worker = new Worker(new URL("./compose.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<Answer>) => answered(data.id, data.done);
    // (it could not start: what it was given is done here)
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
      void byPage();
    };
  }
  return {
    do(work, done) {
      const w = { id: ++ids, work, done };
      waiting.set(w.id, w);
      if (worker) worker.postMessage({ id: w.id, work } satisfies Order);
      else void byPage();
    },
    dispose() {
      over = true;
      waiting.clear();
      worker?.terminate();
      worker = null;
    },
  };
}
