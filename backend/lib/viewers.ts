// Who is looking at the map now: a dot each on the others' maps, and how many they are. A page with the map open says
// every so often where on which floor it looks (the pointer on a computer, the middle of the screen on a phone) and is
// told in answer where the others on that floor look and how many there are in all. Short questions and not a connection
// kept open: the published service sleeps between requests and pays for every minute it is awake.
//
// Nobody is known here. A page makes up a key for as long as it is open; the others are given a number made from it (they
// colour the dot by it), which does not lead back to the key. It has a floor and a point on it, nothing else: no name, no
// account, no cookie, and the address it came from is never read. All of it is in memory only: nothing is written to
// the database or to the log, and it is gone when the page is, or has said nothing for a while.
//
//   POST /api/live { key, f, x, y, eye }   f: floor 1 or 2 (0: nowhere, both floors shown at once); x, y: its tiles;
//                                          eye: false: it is counted, and neither shown to the others nor told of them
//     -> { n, l: [[id, x, y], …], again }  how many are looking; the others on its floor; seconds till it asks again
//   POST /api/live { key, gone: true }     the page is shut or hidden
import { createHash } from "node:crypto";

const FAR = 500; // tiles: no floor is that large

interface Viewer {
  f: number;
  x: number;
  y: number;
  /** nothing heard till then: it went without saying so */
  until: number;
}
export type Dot = [id: number, x: number, y: number];
export interface Seen {
  n: number;
  l: Dot[];
  again: number;
}

/** Seconds between two questions of a page: alone it waits only for somebody to come; the more there are the more seldom,
 *  so that all of them together ask no more than a few times a second. */
export const againFor = (n: number): number => (n < 2 ? 60 : n <= 10 ? 20 : n <= 40 ? 40 : 60);

export function createViewers({ max = 200, now = Date.now }: { max?: number; now?: () => number } = {}) {
  const all = new Map<number, Viewer>();
  const isPoint = (v: unknown): v is number => typeof v === "number" && Math.abs(v) <= FAR; // (NaN is not)
  const round = (v: number): number => Math.round(v * 10) / 10;

  /** null: not the viewers' talk; "full": no more of them are let in */
  return (said: unknown): Seen | null | "full" => {
    const m = (said ?? {}) as Partial<Record<"key" | "f" | "x" | "y" | "eye" | "gone", unknown>>;
    if (typeof m.key !== "string" || !/^[\w-]{16,64}$/.test(m.key)) return null;
    const id = createHash("sha256").update(m.key).digest().readUInt32BE() >>> 1,
      t = now();
    for (const [k, v] of all) if (v.until < t) all.delete(k);
    if (m.gone === true) {
      all.delete(id);
      return { n: all.size, l: [], again: 0 };
    }
    if ((m.f !== 0 && m.f !== 1 && m.f !== 2) || !isPoint(m.x) || !isPoint(m.y) || typeof m.eye !== "boolean")
      return null;
    if (!all.has(id) && all.size >= max) return "full";
    const f = m.eye ? m.f : 0,
      l: Dot[] = [];
    if (f) for (const [k, v] of all) if (k !== id && v.f === f) l.push([k, v.x, v.y]);
    const n = all.size + (all.has(id) ? 0 : 1),
      again = againFor(n);
    all.set(id, { f, x: round(m.x), y: round(m.y), until: t + (again * 1.5 + 10) * 1000 });
    return { n, l, again };
  };
}
export type Viewers = ReturnType<typeof createViewers>;
