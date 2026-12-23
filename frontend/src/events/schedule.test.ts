import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { dayOf } from "../config/schedule";

type Schedule = typeof import("./schedule");
const NOW = new Date("2026-12-22T08:00:00Z"),
  TODAY = dayOf(NOW);
let asked: string[] = [];
let answer: (url: string) => unknown = () => null;

/** The module anew, on a page of a published site; no `at`: before the page has said where it is. */
async function fresh(at: string | null = "https://office.example/"): Promise<Schedule> {
  vi.resetModules();
  const { setPage } = await import("../config/backend");
  if (at)
    setPage({
      location: { href: at, hostname: new URL(at).hostname },
      document: { documentElement: { dataset: {} } },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    });
  return import("./schedule");
}
const OFFICE = "https://picsart-office-backend.onrender.com";
const item = (k: number): { _id: string } => ({ _id: String(k) });
const news = () => ({ onStaff: vi.fn(), onSays: vi.fn() });

beforeEach(() => {
  asked = [];
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    const a = await answer(url);
    if (a instanceof Error) throw a;
    return typeof a === "number" ? { ok: false, status: a } : { ok: true, status: 200, json: async () => a };
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("the schedule: the office's service first", async () => {
  const { loadSchedule } = await fresh();
  answer = () => [item(1)];
  expect(await loadSchedule()).toEqual({ items: [item(1)], from: "backend" });
  expect(asked).toEqual([`${OFFICE}/api/schedules`]);
});
it("the schedule: else the classrooms service, page by page, nothing twice", async () => {
  const { loadSchedule } = await fresh();
  answer = url =>
    url.startsWith(OFFICE)
      ? 503
      : url.includes("page=1&")
        ? Array.from({ length: 500 }, (_, k) => item(k))
        : [item(499), item(500)];
  const { items, from } = await loadSchedule();
  expect([items.length, from]).toEqual([501, "classrooms"]);
  expect(asked.slice(1)).toEqual([1, 2].map(p => `https://office.example/api/schedules?page=${p}&limit=500`));
});
it("the schedule: neither answers: the office's service's own error", async () => {
  const { loadSchedule } = await fresh();
  answer = url => (url.startsWith(OFFICE) ? 503 : 500);
  await expect(loadSchedule()).rejects.toThrow("сервис расписания ответил 503");
  answer = () => ({ not: "a list" });
  await expect(loadSchedule()).rejects.toThrow("сервис расписания прислал не те данные");
});
it("the schedule: an empty one is no answer, an entry that is none is passed over: as the office's service has it", async () => {
  const { loadSchedule } = await fresh();
  answer = url => (url.startsWith(OFFICE) ? [] : [null, item(1), {}, item(1), item(2)]);
  expect(await loadSchedule()).toEqual({ items: [item(1), item(2)], from: "classrooms" });
  answer = () => [];
  await expect(loadSchedule()).rejects.toThrow("сервис расписания прислал пустое расписание");
});
it("the schedule: the office's service silent for 5 s: whichever gives a good one first, the silent one is waited for", async () => {
  const { loadSchedule } = await fresh();
  let wake = (_: unknown): void => {};
  const asleep = (): Promise<unknown> => new Promise(ok => (wake = ok));
  answer = url => (url.startsWith(OFFICE) ? asleep() : [item(2)]);
  let got = loadSchedule();
  await vi.advanceTimersByTimeAsync(4900);
  expect(asked).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(200);
  expect(await got).toEqual({ items: [item(2)], from: "classrooms" });
  wake([item(1)]);

  // awake at the next refresh: its own again, the other is not asked
  asked = [];
  answer = () => [item(1)];
  expect((await loadSchedule()).from).toBe("backend");
  await vi.advanceTimersByTimeAsync(10_000);
  expect(asked).toHaveLength(1);

  // the other has none: a minute and a half is waited
  answer = url => (url.startsWith(OFFICE) ? asleep() : 500);
  got = loadSchedule();
  await vi.advanceTimersByTimeAsync(90_000);
  wake([item(3)]);
  expect(await got).toEqual({ items: [item(3)], from: "backend" });

  // both silent, the office's service the first to wake
  answer = url => (url.startsWith(OFFICE) ? asleep() : new Promise(() => {}));
  got = loadSchedule();
  await vi.advanceTimersByTimeAsync(20_000);
  wake([item(4)]);
  expect(await got).toEqual({ items: [item(4)], from: "backend" });
});
it("no address of a service known: only the classrooms service, and its errors", async () => {
  const { loadSchedule, askDay } = await fresh(null);
  answer = () => 500;
  await expect(loadSchedule()).rejects.toThrow("сервер ответил 500");
  answer = () => ({});
  await expect(loadSchedule()).rejects.toThrow("пришли не те данные");
  expect(await askDay(TODAY, news())).toBeNull();
  expect(asked.every(u => u.startsWith("/api/schedules?"))).toBe(true);
});

it("a day's numbers: today's again after a minute, another day's once", async () => {
  const { askDay, knownDay } = await fresh();
  const n = news(),
    staff = [{ id: "1", name: "A", role: "hr", roleLabel: "HR", floor: 2 }];
  answer = () => ({
    groups: { G1: { expected: 12, present: 9 } },
    staff,
    says: { "Anna  Petrosyan": "Скоро вернусь" },
  });
  expect(knownDay(TODAY)).toBeNull();
  const [a, b] = await Promise.all([askDay(TODAY, n), askDay(TODAY, n)]);
  expect(a).toEqual({ day: TODAY, groups: { G1: { expected: 12, present: 9 } }, staff });
  expect(b).toBe(a);
  expect(knownDay(TODAY)).toBe(a);
  expect(asked).toEqual([`${OFFICE}/api/office?date=${TODAY}`]);
  expect(n.onStaff).toHaveBeenCalledExactlyOnceWith(staff);
  expect(n.onSays).toHaveBeenCalledExactlyOnceWith(new Map([["anna petrosyan", "Скоро вернусь"]]));
  vi.setSystemTime(+NOW + 59_000);
  await askDay(TODAY, n);
  expect(asked).toHaveLength(1);
  vi.setSystemTime(+NOW + 61_000);
  expect(await askDay(TODAY, n)).not.toBe(a);
  expect(asked).toHaveLength(2);

  const other = await askDay("2026-12-01", n);
  vi.setSystemTime(+NOW + 600_000);
  expect(await askDay("2026-12-01", n)).toBe(other);
  expect(asked).toHaveLength(3);
  // (the staff and the lines are today's)
  expect(n.onStaff).toHaveBeenCalledTimes(2);
});
it("a day's numbers: the service not answering is asked again a minute later, what was known stays", async () => {
  const { askDay } = await fresh();
  const n = news();
  answer = () => new Error("no network");
  expect(await askDay(TODAY, n)).toBeNull();
  expect(await askDay(TODAY, n)).toBeNull();
  expect(asked).toHaveLength(1);
  vi.setSystemTime(+NOW + 61_000);
  answer = () => ({});
  const got = await askDay(TODAY, n);
  expect(got).toEqual({ day: TODAY, groups: {}, staff: [] });
  vi.setSystemTime(+NOW + 122_000);
  answer = () => 500;
  expect(await askDay(TODAY, n)).toBe(got);
  expect(await askDay(TODAY, n)).toBe(got);
  expect(asked).toHaveLength(3);
});
