// Who else is looking at the map now: a dot each on the floor where they look, and how many they are. Nobody is known:
// not to this page, not to the service (../backend/lib/viewers.ts); this page has a key made up for as long as it is
// open, the others are told a number made from it and no name.
// What this page says of itself: the floor shown and the point of it looked at. It says so when it asks after the others,
// every so often: the service tells how long to wait till the next time (alone, a minute; fewer than ten, a third of it).
// The service full or out of reach: no count, no dots, the map as it is; it is tried again more and more seldom, six times
// in all, then left alone until start() is called anew.
// The questions and their rules only: app/live.ts makes it, calls tick() every LOOK_MS, start() and stop() as the tab is
// shown and hidden; ui/viewers draws the dots.
import type { FloorNo } from "../config/types";

export const LOOK_MS = 250;
/** a dot that has not moved for so long is faint */
export const STILL_S = 90;
/** tiles: less than that is not a move */
const STEP = 0.15;
/** dots at once */
const MOST = 60;
const FIRST_WAIT_MS = 5000,
  LAST_WAIT_MS = 300_000,
  TRIES = 6,
  /** another floor come to, or the eye turned on: asked at once, but not sooner after the last question than this */
  SOON_MS = 3000,
  /** the shortest and the longest wait the service may ask for, seconds */
  AGAIN_MIN = 10,
  AGAIN_MAX = 300;

export interface Dot {
  readonly id: number;
  /** where it is drawn, tiles: whoever draws it brings it to tx, ty */
  x: number;
  y: number;
  /** where it is */
  tx: number;
  ty: number;
  /** when it was last seen to move, by `now` */
  at: number;
}
/** Where this page looks: tiles of the floor shown; floor 0: on no floor (both of them shown). */
export interface LookedAt {
  floor: number;
  i: number;
  j: number;
}
export interface Live {
  /** the others on `floor`, by their number */
  readonly dots: ReadonlyMap<number, Dot>;
  /** the floor the dots are on: they are not to be drawn over another */
  readonly floor: FloorNo | 0;
  /** false: this page is not shown to the others nor they to it; it is still counted */
  setEye(on: boolean): void;
  tick(): void;
  start(): void;
  stop(): void;
}
export interface LiveOptions {
  /** the office's service: BACKEND */
  base: string;
  eye: boolean;
  /** Written into `out`; false: nothing to say now (the map not up yet, the pointer not over it): what was said stays. */
  where(out: LookedAt): boolean;
  /** how many are looking, this page too; null: not known, nothing is to be shown */
  onCount(n: number | null): void;
  now?: () => number;
  random?: () => number;
  /** the body sent, the answer's: null when there is none; `last`: the page is going, no answer is waited for */
  send?: (url: string, body: string, last: boolean) => Promise<unknown>;
}

/** (plain text, whatever it is: a browser asks leave of another site's service for anything else, a request more) */
async function post(url: string, body: string, last: boolean): Promise<unknown> {
  const res = await fetch(url, { method: "POST", body, keepalive: last });
  return res.ok ? res.json() : null;
}
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function createLive(o: LiveOptions): Live {
  const now = o.now ?? (() => performance.now()),
    random = o.random ?? Math.random,
    send = o.send ?? post,
    url = `${o.base}/api/live`,
    key = Array.from({ length: 24 }, () => Math.floor(random() * 36).toString(36)).join(""),
    dots = new Map<number, Dot>(),
    /** where it was looked last, and as it is read now */
    look: LookedAt = { floor: 0, i: 0, j: 0 },
    read: LookedAt = { floor: 0, i: 0, j: 0 };
  let eye = o.eye,
    floor: FloorNo | 0 = 0,
    on = false,
    /** +1 at each question and at each stop: an answer to an earlier one is nobody's */
    round = 0,
    askedAt = -Infinity,
    /** the floor asked about last, 0 with the eye off */
    askedFloor = 0,
    fails = 0, // tries in a row that came to nothing
    again: ReturnType<typeof setTimeout> | undefined;

  const tiles = (v: number): number => Math.round(v * 10) / 10;
  const seen = (): number => (eye ? look.floor : 0);
  function put(id: number, x: number, y: number): void {
    let d = dots.get(id);
    if (!d) {
      if (dots.size >= MOST) return;
      dots.set(id, (d = { id, x, y, tx: x, ty: y, at: now() }));
    } else if (Math.hypot(d.tx - x, d.ty - y) > STEP) d.at = now();
    d.tx = x;
    d.ty = y;
  }
  /** Those of the answer, on the floor it was asked about: whoever is not in it is not there any more. */
  function show(list: unknown, of: number): void {
    const there = new Set<number>();
    if (!of || of !== seen()) return void dots.clear(); // (gone from that floor meanwhile: asked about the new one soon)
    if (of !== floor) dots.clear();
    floor = of as FloorNo | 0;
    for (const d of Array.isArray(list) ? (list as unknown[]) : []) {
      if (!Array.isArray(d)) continue;
      const [id, x, y] = d as unknown[];
      if (!isNumber(id) || !isNumber(x) || !isNumber(y)) continue;
      there.add(id);
      put(id, x, y);
    }
    for (const id of dots.keys()) if (!there.has(id)) dots.delete(id);
  }
  function heard(answer: unknown, of: number): void {
    const { n, l, again: s } = (answer ?? {}) as { n?: unknown; l?: unknown; again?: unknown };
    if (!isNumber(n)) return lost();
    fails = 0;
    o.onCount(Math.max(1, Math.floor(n)));
    show(l, of);
    // (not all at the same moment)
    const wait = Math.min(AGAIN_MAX, Math.max(AGAIN_MIN, isNumber(s) ? s : 60)) * 1000;
    again = setTimeout(ask, wait * (0.9 + random() / 5));
  }
  function lost(): void {
    dots.clear();
    o.onCount(null);
    if (++fails < TRIES) again = setTimeout(ask, Math.min(LAST_WAIT_MS, FIRST_WAIT_MS * 2 ** (fails - 1)) * (0.75 + random() / 2));
  }
  function ask(): void {
    clearTimeout(again);
    const mine = ++round,
      of = seen();
    askedAt = now();
    askedFloor = of;
    send(url, JSON.stringify({ key, f: look.floor, x: tiles(look.i), y: tiles(look.j), eye }), false).then(
      (a) => mine === round && heard(a, of),
      () => mine === round && lost(),
    );
  }

  return {
    dots,
    get floor() {
      return floor;
    },
    setEye(to) {
      if (to === eye) return;
      eye = to;
      if (!to) dots.clear();
    },
    start() {
      if (on) return;
      this.tick(); // (where it looks now)
      on = true;
      fails = 0;
      if (!round || askedAt + SOON_MS < now()) ask();
      else again = setTimeout(ask, SOON_MS); // (hidden and shown over and over)
    },
    stop() {
      if (!on) return;
      on = false;
      round++;
      clearTimeout(again);
      dots.clear();
      o.onCount(null);
      send(url, JSON.stringify({ key, gone: true }), true).catch(() => {});
    },
    tick() {
      if (o.where(read)) {
        look.floor = read.floor;
        if (read.floor) {
          look.i = read.i;
          look.j = read.j;
        }
      }
      // (a service that does not answer is not asked sooner for it)
      if (on && !fails && seen() !== askedFloor && now() - askedAt >= SOON_MS) ask();
    },
  };
}
