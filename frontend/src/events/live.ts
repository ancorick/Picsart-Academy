// Who else is looking at the map now: a dot each on the floor where they look, and how many they are. Nobody is known:
// not to this page, not to the service (../backend/lib); a dot has the random number of its connection and no name.
// What this page says of itself: the floor shown and the point of it looked at, when it has moved. Nothing else.
// The service asleep, full or out of reach: no count, no dots, the map as it is; it is tried again more and more seldom,
// six times in all (as long as a sleeping service takes to wake), then left alone until start() is called anew.
// The connection and its rules only: app/live.ts makes it, calls tick() every SEND_MS, start() and stop() as the tab is
// shown and hidden; ui/viewers draws the dots.
import type { FloorNo } from "../config/types";

export const SEND_MS = 220;
/** a dot that has not moved for so long is faint */
export const STILL_S = 12;
/** … and for so long: gone */
const GONE_S = 90;
/** tiles: less than that is not a move */
const STEP = 0.15;
/** dots at once */
const MOST = 60;
const FIRST_WAIT_MS = 3000,
  LAST_WAIT_MS = 300_000,
  TRIES = 6,
  /** let in for so long: it works, the next loss is tried from the start again */
  HELD_MS = 10_000,
  /**
   * between two changes of floor said. The service takes one a second at most: one there and back within it would be to it
   * no change at all, and those standing still on the floor would not be told of again.
   */
  FLOOR_MS = 1000;
const OPEN = 1; // (WebSocket.OPEN)

export interface Dot {
  readonly id: number;
  /** where it is drawn, tiles: whoever draws it brings it to tx, ty */
  x: number;
  y: number;
  /** where it is */
  tx: number;
  ty: number;
  /** when it was last heard of, by `now` */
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
  /** liveUrl(BACKEND) */
  url: string;
  eye: boolean;
  /**
   * Written into `out`; false: nothing to say now (the map not up yet, the pointer not over it).
   */
  where(out: LookedAt): boolean;
  /** how many are looking, this page too; null: not known, nothing is to be shown */
  onCount(n: number | null): void;
  now?: () => number;
  random?: () => number;
  socket?: (url: string) => WebSocket;
}
export const liveUrl = (backend: string): string => `${backend.replace(/^http/, "ws")}/api/live`;

interface Message {
  t?: unknown;
  id?: unknown;
  n?: unknown;
  f?: unknown;
  l?: unknown;
}
function read(data: unknown): Message | null {
  try {
    const m: unknown = JSON.parse(String(data));
    return m && typeof m === "object" ? m : null;
  } catch {
    return null;
  }
}

export function createLive(o: LiveOptions): Live {
  const now = o.now ?? (() => performance.now()),
    random = o.random ?? Math.random,
    open = o.socket ?? ((url: string) => new WebSocket(url)),
    dots = new Map<number, Dot>(),
    look: LookedAt = { floor: -1, i: 0, j: 0 };
  let eye = o.eye,
    floor: FloorNo | 0 = 0,
    ws: WebSocket | null = null,
    me: number | null = null, // this connection's number: given once it is let in
    fails = 0, // tries in a row that came to nothing
    wait = FIRST_WAIT_MS,
    again: ReturnType<typeof setTimeout> | undefined,
    held: ReturnType<typeof setTimeout> | undefined;
  // this page's point as it was last said; floor -1: not said yet
  let saidFloor = -1,
    saidI = 0,
    saidJ = 0,
    saidFloorAt = 0; // when that floor was first said

  const say = (m: object): void => {
    if (ws?.readyState === OPEN) ws.send(JSON.stringify(m));
  };
  function put(id: number, x: number, y: number): void {
    let d = dots.get(id);
    if (!d) {
      if (dots.size >= MOST) return;
      dots.set(id, (d = { id, x, y, tx: x, ty: y, at: 0 }));
    }
    d.tx = x;
    d.ty = y;
    d.at = now();
  }
  /** Nothing of the connection is left; whatever its socket still says is not listened to. */
  function forget(): void {
    ws = null;
    me = null;
    saidFloor = -1;
    clearTimeout(held);
    dots.clear();
    o.onCount(null);
  }
  function heard(m: Message): void {
    if (m.t === "hi") {
      me = Number(m.id);
      saidFloor = -1;
      // (let in and shut at once, over and over, counts as tries that came to nothing)
      clearTimeout(held);
      held = setTimeout(() => {
        fails = 0;
        wait = FIRST_WAIT_MS;
      }, HELD_MS);
      if (!eye) say({ t: "eye", on: false });
    }
    if (m.t === "hi" || m.t === "n") {
      if (typeof m.n === "number" && Number.isFinite(m.n)) o.onCount(Math.max(1, Math.floor(m.n)));
    } else if (m.t === "at") {
      // (of the floor said last only: one sent before the service knew of a change is of the floor left)
      if (!eye || !Array.isArray(m.l) || saidFloor < 1 || m.f !== saidFloor) return;
      floor = saidFloor as FloorNo;
      for (const d of m.l as unknown[]) {
        if (!Array.isArray(d)) continue;
        const [id, x, y] = d as unknown[];
        if (typeof id === "number" && id !== me && Number.isFinite(x) && Number.isFinite(y)) put(id, x as number, y as number);
      }
    } else if (m.t === "gone") dots.delete(Number(m.id));
  }
  function connect(): void {
    clearTimeout(again);
    if (ws) return;
    let s: WebSocket;
    try {
      s = open(o.url);
    } catch {
      return; // (an address that is not one: no viewers)
    }
    ws = s;
    s.onmessage = (e) => {
      const m = ws === s ? read(e.data) : null;
      if (m) heard(m);
    };
    s.onclose = () => {
      if (ws !== s) return;
      forget();
      if (++fails < TRIES) again = setTimeout(connect, wait * (0.75 + random() / 2));
      wait = Math.min(LAST_WAIT_MS, wait * 2);
    };
  }

  return {
    dots,
    get floor() {
      return floor;
    },
    setEye(on) {
      if (on === eye) return;
      eye = on;
      say({ t: "eye", on });
      saidFloor = -1; // (back: this page's point is said anew, the floor's dots come with the answer)
      if (!on) dots.clear();
    },
    start() {
      wait = FIRST_WAIT_MS;
      fails = 0;
      connect();
    },
    stop() {
      clearTimeout(again);
      const s = ws;
      if (!s) return;
      forget();
      s.close();
    },
    tick() {
      const t = now();
      for (const d of dots.values()) if (t - d.at > GONE_S * 1000) dots.delete(d.id);
      look.floor = -1;
      const known = o.where(look),
        f = look.floor;
      if (!known || f < 0 || !eye || me === null || ws?.readyState !== OPEN) return;
      if (f !== saidFloor) {
        if (saidFloor >= 0 && t - saidFloorAt < FLOOR_MS) return;
        // (not sooner: until another floor is said the service goes on telling of this one, and tells of all who stand on a
        // floor only when it is come to. Shown they are on their own floor alone: `floor`)
        dots.clear();
        saidFloorAt = t;
      }
      if (f === 0) {
        if (saidFloor !== 0) say({ t: "at", f: 0, x: 0, y: 0 });
        saidFloor = 0;
        return;
      }
      const di = look.i - saidI,
        dj = look.j - saidJ;
      if (saidFloor === f && di * di + dj * dj < STEP * STEP) return;
      saidFloor = f;
      saidI = look.i;
      saidJ = look.j;
      say({ t: "at", f, x: Math.round(look.i * 10) / 10, y: Math.round(look.j * 10) / 10 });
    },
  };
}
