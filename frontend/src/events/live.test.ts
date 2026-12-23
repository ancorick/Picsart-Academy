import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLive, type Live, liveUrl, type LookedAt, SEND_MS } from "./live";

class Socket {
  readyState = 0;
  said: Record<string, unknown>[] = [];
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  constructor(readonly url: string) {}
  send(text: string): void {
    this.said.push(JSON.parse(text) as Record<string, unknown>);
  }
  /** (a browser tells of it later, when the other side has agreed) */
  close(): void {
    this.readyState = 2;
  }
  hear(m: unknown): void {
    this.onmessage?.({ data: typeof m === "string" ? m : JSON.stringify(m) });
  }
  letIn(id = 7, n = 1): void {
    this.readyState = 1;
    this.hear({ t: "hi", id, n });
  }
  lost(): void {
    this.readyState = 3;
    this.onclose?.();
  }
}
let sockets: Socket[], counts: (number | null)[], looks: (LookedAt & { known: boolean }) | null, live: Live;
const last = (): Socket => sockets[sockets.length - 1];
const make = (eye = true): Live =>
  createLive({
    url: "ws://x/api/live",
    eye,
    where(out) {
      if (!looks) return false;
      Object.assign(out, { floor: looks.floor, i: looks.i, j: looks.j });
      return looks.known;
    },
    onCount: (n) => counts.push(n),
    now: () => Date.now(),
    random: () => 0.5,
    socket: (url) => {
      const s = new Socket(url);
      sockets.push(s);
      return s as unknown as WebSocket;
    },
  });
const at = (floor: number, i = 0, j = 0, known = true): void => void (looks = { floor, i, j, known });

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  sockets = [];
  counts = [];
  looks = null;
  live = make();
});
afterEach(() => vi.useRealTimers());

it("the service's address", () => {
  expect(liveUrl("https://a.example")).toBe("wss://a.example/api/live");
  expect(liveUrl("http://127.0.0.1:99/backend")).toBe("ws://127.0.0.1:99/backend/api/live");
});

describe("this page's point", () => {
  it("is said when it is let in, moved, and on another floor", () => {
    live.start();
    at(1, 10.04, 20.06);
    live.tick();
    expect(last().said).toEqual([]);
    last().letIn();
    live.tick();
    live.tick();
    at(1, 10.14, 20.06);
    live.tick();
    expect(last().said).toEqual([{ t: "at", f: 1, x: 10, y: 20.1 }]);
    at(1, 10.24, 20.06);
    live.tick();
    vi.advanceTimersByTime(1000);
    at(2, 10.24, 20.06);
    live.tick();
    expect(last().said.slice(1)).toEqual([{ t: "at", f: 1, x: 10.2, y: 20.1 }, { t: "at", f: 2, x: 10.2, y: 20.1 }]);
  });
  it("both floors: on no floor, said once; nothing to say: nothing", () => {
    live.start();
    last().letIn();
    at(0);
    live.tick();
    live.tick();
    at(1, 5, 5, false);
    live.tick();
    looks = null;
    live.tick();
    expect(last().said).toEqual([{ t: "at", f: 0, x: 0, y: 0 }]);
    vi.advanceTimersByTime(1000);
    at(1, 5, 5);
    live.tick();
    expect(last().said).toHaveLength(2);
  });
  it("with the eye off is not said; on again it is, unmoved too", () => {
    live = make(false);
    live.start();
    last().letIn();
    at(1, 5, 5);
    live.tick();
    expect(last().said).toEqual([{ t: "eye", on: false }]);
    live.setEye(true);
    live.setEye(true);
    live.tick();
    expect(last().said.slice(1)).toEqual([{ t: "eye", on: true }, { t: "at", f: 1, x: 5, y: 5 }]);
  });
});

describe("the others", () => {
  const ids = (): number[] => [...live.dots.keys()];
  beforeEach(() => {
    live.start();
    last().letIn(7, 3);
    at(1, 5, 5);
    live.tick();
  });
  it("are those on the floor said last, without this page", () => {
    last().hear({ t: "at", f: 2, l: [[1, 1, 1]] });
    expect(ids()).toEqual([]);
    last().hear({ t: "at", f: 1, l: [[1, 1, 2], [7, 3, 3], [2, "x", 1], "?", [3, 4, 5]] });
    expect(ids()).toEqual([1, 3]);
    expect(live.floor).toBe(1);
    last().hear({ t: "at", f: 1, l: [[1, 6, 7]] });
    expect(live.dots.get(1)).toMatchObject({ x: 1, y: 2, tx: 6, ty: 7 });
    last().hear({ t: "gone", id: 1 });
    expect(ids()).toEqual([3]);
  });
  it("are sixty at most", () => {
    last().hear({ t: "at", f: 1, l: Array.from({ length: 80 }, (_, k) => [100 + k, k, k]) });
    expect(live.dots.size).toBe(60);
  });
  it("go when not heard of for a minute and a half", () => {
    last().hear({ t: "at", f: 1, l: [[1, 1, 1], [2, 1, 1]] });
    vi.advanceTimersByTime(60_000);
    last().hear({ t: "at", f: 1, l: [[2, 2, 2]] });
    vi.advanceTimersByTime(30_000 + SEND_MS);
    live.tick();
    expect(ids()).toEqual([2]);
  });
  it("go with the floor said, with the eye, with the connection", () => {
    const come = (f = 1): void => last().hear({ t: "at", f, l: [[1, 1, 1]] }),
      later = (): void => void vi.advanceTimersByTime(1000);
    come();
    later();
    at(0);
    live.tick();
    expect(ids()).toEqual([]);
    later();
    at(2, 5, 5);
    live.tick();
    come(1);
    expect(ids()).toEqual([]);
    come(2);
    expect([ids(), live.floor]).toEqual([[1], 2]);
    live.setEye(false);
    expect(ids()).toEqual([]);
    come(2);
    expect(ids()).toEqual([]);
    live.setEye(true);
    live.tick();
    come(2);
    expect(ids()).toEqual([1]);
    last().lost();
    expect(ids()).toEqual([]);
  });
  // (the service tells of all who stand on a floor only when it is come to: of those let go here it would not tell again)
  it("stay when another floor was looked at with the pointer on its button only", () => {
    last().hear({ t: "at", f: 1, l: [[1, 1, 1], [2, 1, 1]] });
    at(2, 0, 0, false);
    live.tick();
    last().hear({ t: "gone", id: 2 });
    // (whoever draws them looks at this: not over floor 2)
    expect(live.floor).toBe(1);
    at(1, 9, 9);
    live.tick();
    expect(ids()).toEqual([1]);
    expect(last().said.map((m) => m["f"])).toEqual([1, 1]);
  });
  it("another floor and back within the service's second: not said, they stay", () => {
    last().hear({ t: "at", f: 1, l: [[1, 1, 1]] });
    at(2, 5, 5);
    live.tick();
    vi.advanceTimersByTime(600);
    at(1, 5, 5);
    live.tick();
    expect([last().said.length, ids()]).toEqual([1, [1]]);
    at(2, 5, 5);
    live.tick();
    expect(last().said).toHaveLength(1);
    vi.advanceTimersByTime(400);
    live.tick();
    expect(last().said.slice(1)).toEqual([{ t: "at", f: 2, x: 5, y: 5 }]);
    expect(ids()).toEqual([]);
  });
  it("are counted, whatever is sent", () => {
    for (const n of [5, 0, 2.9]) last().hear({ t: "n", n });
    for (const m of ["{", "null", "5", { t: "n" }, { t: "n", n: "9" }, { t: "at", f: 1 }]) last().hear(m);
    expect(counts).toEqual([3, 5, 1, 2]);
  });
});

describe("the connection", () => {
  it("lost: again after 3, 6, 12, 24, 48 s, then no more", () => {
    live.start();
    for (const wait of [3, 6, 12, 24, 48]) {
      const had = sockets.length;
      last().lost();
      vi.advanceTimersByTime(wait * 1000 - 1);
      expect(sockets).toHaveLength(had);
      vi.advanceTimersByTime(1);
      expect(sockets).toHaveLength(had + 1);
    }
    last().lost();
    vi.advanceTimersByTime(3600_000);
    expect(sockets).toHaveLength(6);
    expect(new Set(counts)).toEqual(new Set([null]));
    live.start();
    expect(sockets).toHaveLength(7);
  });
  it("held for ten seconds it is tried from the start again; let in and shut at once it is not", () => {
    live.start();
    last().lost();
    vi.advanceTimersByTime(3000);
    last().letIn();
    vi.advanceTimersByTime(9000);
    last().lost();
    vi.advanceTimersByTime(5999);
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(3);
    last().letIn();
    vi.advanceTimersByTime(10_000);
    last().lost();
    vi.advanceTimersByTime(3000);
    expect(sockets).toHaveLength(4);
  });
  it("hidden and shown at once: a new one at once, the old one's last words are nobody's", () => {
    live.start();
    const old = last();
    old.letIn(7, 4);
    live.stop();
    expect(counts).toEqual([4, null]);
    live.start();
    expect(sockets).toHaveLength(2);
    last().letIn(8, 5);
    old.hear({ t: "n", n: 99 });
    old.lost();
    expect(counts).toEqual([4, null, 5]);
    vi.advanceTimersByTime(3600_000);
    expect(sockets).toHaveLength(2);
  });
  it("stopped between two tries it is not tried again", () => {
    live.start();
    last().lost();
    live.stop();
    vi.advanceTimersByTime(3600_000);
    expect(sockets).toHaveLength(1);
  });
  it("an address that is not one: no viewers, no error", () => {
    const none = createLive({ url: "?", eye: true, where: () => false, onCount: (n) => counts.push(n), socket: () => { throw new SyntaxError("not an address"); } });
    none.start();
    none.tick();
    none.stop();
    expect(counts).toEqual([]);
  });
});
