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
// The published service runs in several copies at once, and which of them a page's question comes to is chance. So they
// have a memory in common (`Shared`, the host's cache): each lays what it finds there over what it knows, by who said the
// latest, and puts the whole back. Two that do it at the same moment may lose each other's news there, and neither
// forgets its own: it is back with the next question.
//
//   POST /api/live { key, f, x, y, eye }   f: floor 1 or 2 (0: nowhere, both floors shown at once); x, y: its tiles;
//                                          eye: false: it is counted, and neither shown to the others nor told of them
//     -> { n, l: [[id, x, y], …], again }  how many are looking; the others on its floor; seconds till it asks again
//   POST /api/live { key, gone: true }     the page is shut or hidden
import { createHash } from "node:crypto";

const FAR = 500, // tiles: no floor is that large
  NEAR = 1, // tiles: moved less than that is not worth telling the other copies
  GONE_MS = 200000; // longer than anybody is remembered who says nothing

interface Viewer {
  /** floor 1 or 2; 0: nowhere; -1: gone, remembered for a while, or another copy's older news would bring it back */
  f: number;
  x: number;
  y: number;
  /** when it said so */
  at: number;
  /** nothing heard till then: it went without saying so */
  until: number;
}
type Line = [id: number, f: number, x: number, y: number, at: number, until: number];
/** The memory in common of the service's copies. */
export interface Shared {
  get: () => Promise<unknown>;
  set: (lines: Line[]) => Promise<void>;
}
export type Dot = [id: number, x: number, y: number];
export interface Seen {
  n: number;
  l: Dot[];
  again: number;
}

/** Seconds between two questions of a page: alone it waits only for somebody to come; the more there are the more seldom,
 *  so that all of them together ask no more than a few times a second. */
export const againFor = (n: number): number => (n < 2 ? 60 : n <= 10 ? 30 : n <= 40 ? 40 : 60);

interface Options {
  max?: number;
  now?: () => number;
  shared?: Shared;
}
export function createViewers({ max = 200, now = Date.now, shared }: Options = {}) {
  const all = new Map<number, Viewer>();
  const isPoint = (v: unknown): v is number => typeof v === "number" && Math.abs(v) <= FAR; // (NaN is not)
  const round = (v: number): number => Math.round(v * 10) / 10;
  const isLine = (v: unknown): v is Line => Array.isArray(v) && v.length === 6 && v.every(n => typeof n === "number");

  /** What the other copies know, laid over what this one does; and which of the lines were there. (The memory in common is
   *  a help and no more: out of reach, or used up for the month, each copy knows its own.) */
  async function learn(): Promise<Map<number, Viewer>> {
    const there = new Map<number, Viewer>(),
      lines = await shared?.get().catch(() => null);
    if (Array.isArray(lines))
      for (const line of lines)
        if (isLine(line)) {
          const [id, f, x, y, at, until] = line,
            v = { f, x, y, at, until };
          there.set(id, v);
          if (at > (all.get(id)?.at ?? 0)) all.set(id, v);
        }
    const t = now();
    for (const [k, v] of all) if (v.until < t) all.delete(k);
    return there;
  }
  /** Put back only when there is something to tell: the host counts the times. */
  async function tell(id: number, there: Map<number, Viewer>, again: number): Promise<void> {
    if (!shared) return;
    const mine = all.get(id),
      was = there.get(id),
      same =
        mine &&
        was &&
        mine.f === was.f &&
        Math.hypot(mine.x - was.x, mine.y - was.y) < NEAR &&
        was.until > now() + again * 1500;
    if (same && [...all.keys()].every(k => there.has(k))) return;
    await shared.set([...all].map(([k, v]) => [k, v.f, v.x, v.y, v.at, v.until])).catch(() => undefined);
  }

  /** null: not the viewers' talk; "full": no more of them are let in */
  return async (said: unknown): Promise<Seen | null | "full"> => {
    const m = (said ?? {}) as Partial<Record<"key" | "f" | "x" | "y" | "eye" | "gone", unknown>>;
    if (typeof m.key !== "string" || !/^[\w-]{16,64}$/.test(m.key)) return null;
    const { f, x, y, eye } = m,
      gone = m.gone === true;
    if (!gone && ((f !== 0 && f !== 1 && f !== 2) || !isPoint(x) || !isPoint(y) || typeof eye !== "boolean"))
      return null;
    const id = createHash("sha256").update(m.key).digest().readUInt32BE() >>> 1,
      there = await learn(),
      t = now(),
      l: Dot[] = [];
    // (after the wait: what came meanwhile is counted too)
    let n = 0;
    for (const [k, v] of all)
      if (k !== id && v.f >= 0) {
        n++;
        if (!gone && eye && f && v.f === f) l.push([k, v.x, v.y]);
      }
    if (gone) {
      all.set(id, { f: -1, x: 0, y: 0, at: t, until: t + GONE_MS });
      await tell(id, there, 0);
      return { n, l, again: 0 };
    }
    if (n >= max && !((all.get(id)?.f ?? -1) >= 0)) return "full";
    const again = againFor(++n);
    all.set(id, {
      f: eye ? (f as number) : 0,
      x: round(x as number),
      y: round(y as number),
      at: t,
      until: t + (again * 2.5 + 10) * 1000,
    });
    await tell(id, there, again);
    return { n, l, again };
  };
}
export type Viewers = ReturnType<typeof createViewers>;
