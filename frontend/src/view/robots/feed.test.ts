// The feed with made-up files and a made-up worker: who is told what, in which order.
import { describe, expect, it } from "vitest";
import { FRAMES, frameNo } from "../../config/robotFrames";
import type { Done, Work } from "./composer";
import { createFeed } from "./feed";
import { Sheets } from "./sheets";
import { PAGE, THING, type PagePatch, type ThingState } from "./types";
import type { Workshop } from "./workshop";

const rest = (): Promise<void> => new Promise((ok) => setTimeout(ok, 0));
const settle = async (): Promise<void> => {
  for (let k = 0; k < 5; k++) await rest();
};
/** A thing's list: four rectangles as wide as a page, 256 high, so it fills one. */
const BOXES = Object.fromEntries(FRAMES.slice(0, 4).map((f) => [f.name.slice("master3d-".length), [0, 0, PAGE, 256, 0, 0, 0, 0, 0, 0]]));
const LIST = { s: BOXES, f: BOXES };

function stand(pages: number, o: { answer?: (file: string, tries: number) => number } = {}) {
  const tries = new Map<string, number>();
  const waits: (() => void)[] = [];
  const sheets = new Sheets({
    address: (file) => file,
    wait: () => new Promise((then) => waits.push(then)),
    fetch: (file) => {
      const n = tries.get(file) ?? 0;
      tries.set(file, n + 1);
      const status = o.answer?.(file, n) ?? 200;
      if (!status) return Promise.reject(new Error("no network"));
      return Promise.resolve(new Response(file.endsWith(".json") ? JSON.stringify(LIST) : "x", { status }));
    },
  });
  const works: { work: Work; done: (d: Done) => void }[] = [];
  let held = false;
  const answer = ({ work, done }: (typeof works)[number]): void => {
    const l = [new Uint8Array(1)];
    done(work.kind === "thing" ? work.shelves.flatMap(() => [l, l]) : [l]);
  };
  const shop: Workshop = {
    do(work, done) {
      const w = { work, done };
      if (held && work.kind === "thing") works.push(w);
      else queueMicrotask(() => answer(w));
    },
    dispose() {},
  };
  // what the graphics card would have: each page's rows by the thing they were drawn for
  let now = new Map<string, number>(),
    next: Map<string, number> | null = null;
  const said: string[] = [],
    states = new Map<number, ThingState>(),
    rows = new Map<number, string[]>(),
    cells: number[] = [];
  let last: string[] = [];
  const feed = createFeed(
    {
      base: () => {},
      patch(p: PagePatch) {
        const key = `${p.page}:${p.y}`;
        (next ?? now).set(key, 1);
        last.push(key);
      },
      thing(t, state) {
        states.set(t, state);
        said.push(`${t}=${state}`);
        if (state === THING.here && last.length) rows.set(t, last);
        last = [];
      },
      grow(n) {
        said.push(`grow ${n}`);
        next = new Map();
      },
      filled() {
        if (next) now = next;
        next = null;
      },
      cell: (key) => void cells.push(key),
    },
    { pages, finest: 0 },
    { sheets, shop },
  );
  return {
    feed, said, states, rows, tries, waits, works, cells,
    drawn: () => now.size,
    hold: () => void (held = true),
    step: () => {
      const w = works.shift();
      if (w) answer(w);
    },
  };
}

describe("feed", () => {
  it("gives a thing after its patches and says when all has come", async () => {
    const s = stand(4);
    s.feed.need([3, 5]);
    expect(s.feed.state(3)).toBe(THING.asked);
    await s.feed.come([3, 5]);
    expect([s.feed.state(3), s.feed.state(5)]).toEqual([THING.here, THING.here]);
    await settle();
    expect(s.rows.get(3)).toHaveLength(4);
    expect(s.drawn()).toBe(8);
  });
  it("asks each file once, however often it is needed", async () => {
    const s = stand(4);
    for (let k = 0; k < 3; k++) s.feed.need([3]);
    await s.feed.come([3]);
    s.feed.need([3]);
    expect(Math.max(...s.tries.values())).toBe(1);
  });
  it("a lost network: late, not waited for, then here", async () => {
    const s = stand(4, { answer: (file, n) => (file.endsWith("-s.webp") && !n ? 0 : 200) });
    await s.feed.come([3]);
    expect(s.feed.state(3)).toBe(THING.late);
    for (const go of s.waits.splice(0)) go();
    await settle();
    expect(s.states.get(3)).toBe(THING.here);
  });
  it("a file that is not there: gone at once, asked for no more", async () => {
    const s = stand(4, { answer: (file) => (file.endsWith(".json") ? 404 : 200) });
    await s.feed.come([3]);
    expect(s.feed.state(3)).toBe(THING.gone);
    expect(s.waits).toHaveLength(0);
  });
  it("takes the rows of what nobody wears, the longest not worn first", async () => {
    const s = stand(2);
    for (const t of [1, 2, 3]) {
      s.feed.need([t]);
      await s.feed.come([t]);
    }
    expect([1, 2, 3].map((t) => s.feed.state(t))).toEqual([THING.none, THING.here, THING.here]);
    expect(s.said.some((x) => x.startsWith("grow"))).toBe(false);
    s.feed.need([1]);
    await s.feed.come([1]);
    expect(s.feed.state(1)).toBe(THING.here);
    expect(Math.max(...s.tries.values())).toBe(1);
  });
  it("makes the pages more when all of them are worn, and gives everything again", async () => {
    const s = stand(1);
    s.feed.need([1, 2]);
    await s.feed.come([1, 2]);
    await settle();
    expect(s.said).toContain("grow 5");
    expect(s.drawn()).toBe(8);
  });
  it("grows twice before the first time is filled: nothing is lost", async () => {
    const s = stand(1);
    s.hold();
    s.feed.need([1, 2, 3, 4, 5]); // (a page each: 1 page, then 5)
    await settle();
    s.step(); // two of them are drawn, into the new pages, while the others are not yet
    s.step();
    s.feed.need([1, 2, 3, 4, 5, 6]);
    await settle();
    while (s.works.length) s.step();
    await settle();
    expect(s.said.filter((x) => x.startsWith("grow"))).toEqual(["grow 5", "grow 9"]);
    expect([1, 2, 3, 4, 5, 6].map((t) => s.states.get(t))).toEqual(Array(6).fill(THING.here));
    expect(s.drawn()).toBe(24);
  });
  it("a close cell: not before its sheets are here, two at a time", async () => {
    const s = stand(4),
      row = Uint16Array.of(3, 0xffff);
    s.feed.need([3]);
    await s.feed.come([3]);
    const [a, b, c] = [frameNo(0, "stand"), frameNo(1, "stand"), frameNo(2, "stand")];
    expect(s.feed.cell(7, a, row)).toBe(false); // (asks for the full-size sheet, the standing ones share it)
    await settle();
    expect([s.feed.cell(7, a, row), s.feed.cell(8, b, row), s.feed.cell(9, c, row)]).toEqual([true, true, false]);
    await settle();
    expect(s.cells).toEqual([7, 8]);
  });
  it("again(): all once more, at the same places", async () => {
    const s = stand(4);
    s.feed.need([3]);
    await s.feed.come([3]);
    await settle();
    const were = s.drawn();
    s.feed.again();
    await settle();
    expect(s.drawn()).toBe(were);
    expect(s.feed.state(3)).toBe(THING.here);
  });
  it("disposed: says nothing more, whoever waits is let go", async () => {
    const s = stand(4),
      wait = s.feed.come([3]);
    s.feed.dispose();
    await wait;
    await settle();
    expect(s.states.size).toBe(0);
  });
});
