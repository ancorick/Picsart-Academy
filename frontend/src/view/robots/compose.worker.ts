// The map's worker: the robots' pictures are unpacked and put together here, the page's own thread only hands them to the
// graphics card. One work after another, in the order they come.
import { compose, type Done, type Work } from "./composer";

export interface Order {
  readonly id: number;
  readonly work: Work;
}
export interface Answer {
  readonly id: number;
  readonly done: Done;
}
/** (the page's types are the DOM's: a worker's own two are named here) */
interface WorkerSelf {
  onmessage: ((e: MessageEvent<Order>) => void) | null;
  postMessage(answer: Answer, give: Transferable[]): void;
}
const me = globalThis as unknown as WorkerSelf;
let last: Promise<void> = Promise.resolve();
me.onmessage = ({ data: { id, work } }) => {
  last = last.then(async () => {
    const done = await compose(work);
    me.postMessage({ id, done }, done ? done.flat().map((l) => l.buffer as ArrayBuffer) : []);
  });
};
