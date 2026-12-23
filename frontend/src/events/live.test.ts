import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLive, type Live, type LookedAt } from "./live";

type Body = { key: string; f?: number; x?: number; y?: number; eye?: boolean; gone?: boolean };
let said: Body[], counts: (number | null)[], looks: LookedAt | null, live: Live, answer: () => unknown;
const last = (): Body => said[said.length - 1];
const make = (eye = true): Live =>
  createLive({
    base: "https://a.example/service",
    eye,
    where: (out) => !!looks && !!Object.assign(out, looks),
    onCount: (n) => counts.push(n),
    now: () => Date.now(),
    random: () => 0.5,
    send: async (url, body) => {
      expect(url).toBe("https://a.example/service/api/live");
      said.push(JSON.parse(body) as Body);
      const a = await answer();
      if (a instanceof Error) throw a;
      return a;
    },
  });
const at = (floor: number, i = 0, j = 0): void => void (looks = { floor, i, j });
/** the page's life for so long, looking as it does */
async function lives(ms: number): Promise<void> {
  for (let t = 0; t < ms; t += 250) {
    live.tick();
    await vi.advanceTimersByTimeAsync(250);
  }
}
const ids = (): number[] => [...live.dots.keys()];
const others = (...l: unknown[]) => ({ n: l.length + 1, l, again: 20 });

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  said = [];
  counts = [];
  looks = null;
  answer = () => ({ n: 1, l: [], again: 60 });
  live = make();
});
afterEach(() => vi.useRealTimers());

describe("this page's point", () => {
  it("is said at the start and as often as the service tells", async () => {
    at(1, 10.04, 20.06);
    live.start();
    expect(said).toEqual([{ key: expect.stringMatching(/^\w{24}$/) as string, f: 1, x: 10, y: 20.1, eye: true }]);
    at(1, 11, 20);
    await lives(59_000);
    expect(said).toHaveLength(1);
    await lives(1500);
    expect(said).toHaveLength(2);
    expect([last().x, last().key]).toEqual([11, said[0].key]);
  });
  it("another floor: at once, but not sooner than three seconds after the last; nothing to say: as it was", async () => {
    at(1, 5, 5);
    live.start();
    await lives(1000);
    at(2, 6, 6);
    await lives(1000);
    expect(said).toHaveLength(1);
    await lives(1500);
    expect([said.length, last().f]).toEqual([2, 2]);
    looks = null;
    await lives(61_000);
    expect([said.length, last().f, last().x]).toEqual([3, 2, 6]);
  });
  it("with the eye off it is not among the others, and is still counted", async () => {
    live = make(false);
    at(1, 5, 5);
    live.start();
    await lives(5000);
    expect(said).toHaveLength(1);
    expect([last().eye, counts]).toEqual([false, [1]]);
    live.setEye(true);
    await lives(250);
    expect([said.length, last().eye]).toEqual([2, true]);
  });
});

describe("the others", () => {
  beforeEach(() => at(1, 5, 5));
  it("are those of the last answer; what is none is left out", async () => {
    answer = () => others([1, 1, 2], [2, "x", 1], "?", [3, 4, 5]);
    live.start();
    await lives(250);
    expect([ids(), live.floor, counts]).toEqual([[1, 3], 1, [5]]);
    answer = () => others([1, 6, 7]);
    await lives(20_000);
    expect(ids()).toEqual([1]);
    expect(live.dots.get(1)).toMatchObject({ x: 1, y: 2, tx: 6, ty: 7 });
  });
  it("have a time of their last move", async () => {
    answer = () => others([1, 1, 1]);
    live.start();
    await lives(41_000);
    const came = live.dots.get(1)!.at;
    expect(came).toBe(1_000_000);
    answer = () => others([1, 1, 3]);
    await lives(20_000);
    expect(live.dots.get(1)!.at).toBeGreaterThan(came);
  });
  it("are sixty at most", async () => {
    answer = () => others(...Array.from({ length: 80 }, (_, k) => [100 + k, k, k]));
    live.start();
    await lives(250);
    expect(live.dots.size).toBe(60);
  });
  it("go with the floor, with the eye, with the page hidden", async () => {
    answer = () => others([1, 1, 1]);
    live.start();
    await lives(4000);
    at(2, 5, 5);
    answer = () => others([2, 1, 1]);
    await lives(500);
    expect([ids(), live.floor]).toEqual([[2], 2]);
    live.setEye(false);
    expect(ids()).toEqual([]);
    await lives(4000);
    expect([ids(), last().eye]).toEqual([[], false]);
    live.setEye(true);
    await lives(4000);
    expect(ids()).toEqual([2]);
    live.stop();
    expect([ids(), counts.at(-1), last()]).toEqual([[], null, { key: said[0].key, gone: true }]);
  });
  it("of a floor left before the answer came are not shown over another", async () => {
    let give = (_: unknown): void => {};
    answer = () => new Promise((r) => (give = r));
    live.start();
    at(2, 5, 5);
    live.tick();
    give(others([1, 1, 1]));
    await vi.advanceTimersByTimeAsync(0);
    expect(ids()).toEqual([]);
  });
});

describe("the service", () => {
  it("silent, full or talking nonsense: tried again after 5, 10, 20, 40, 80 s, then no more", async () => {
    const bad: unknown[] = [new TypeError("no answer"), null, "?", { n: "9" }];
    answer = () => bad[said.length % bad.length];
    live.start();
    for (const [k, wait] of [5, 10, 20, 40, 80].entries()) {
      await vi.advanceTimersByTimeAsync(wait * 1000 - 1);
      expect(said).toHaveLength(k + 1);
      await vi.advanceTimersByTimeAsync(1);
      expect(said).toHaveLength(k + 2);
    }
    await vi.advanceTimersByTimeAsync(3600_000);
    expect([said.length, new Set(counts)]).toEqual([6, new Set([null])]);
    live.stop();
    live.start();
    expect(said).toHaveLength(8);
  });
  it("is not asked more often than every ten seconds, whatever it tells", async () => {
    answer = () => ({ n: 2, l: [], again: 0 });
    live.start();
    await vi.advanceTimersByTimeAsync(9000);
    expect(said).toHaveLength(1);
  });
  it("hidden and shown at once: the old answer is nobody's", async () => {
    let give = (_: unknown): void => {};
    answer = () => new Promise((r) => (give = r));
    live.start();
    const old = give;
    answer = () => ({ n: 5, l: [], again: 60 });
    live.stop();
    live.start();
    old({ n: 99, l: [], again: 60 });
    await vi.advanceTimersByTimeAsync(0);
    expect(counts).toEqual([null]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(counts).toEqual([null, 5]);
  });
  it("stopped between two tries it is not tried again", async () => {
    answer = () => null;
    live.start();
    await vi.advanceTimersByTimeAsync(0);
    live.stop();
    await vi.advanceTimersByTimeAsync(3600_000);
    expect(said.filter((s) => !s.gone)).toHaveLength(1);
  });
});
