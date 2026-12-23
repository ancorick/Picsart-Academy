import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { commands } from "../view/commands";
import { office, setOffice, useOffice } from "../view/store";
import { startMinute } from "./minute";

let stop = (): void => {};
beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-15T10:10:20Z") }); // 14:10:20 in Yerevan
  setOffice({ moment: null, minute: 0 });
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

describe("the page's minute", () => {
  it("is Yerevan's from the start and goes on by itself", () => {
    stop = startMinute();
    expect(office().minute).toBe(14 * 60 + 10);
    vi.advanceTimersByTime(39_000);
    expect(office().minute).toBe(14 * 60 + 10);
    vi.advanceTimersByTime(2_000);
    expect(office().minute).toBe(14 * 60 + 11);
  });

  it("says something only when the minute changes", () => {
    stop = startMinute();
    let told = 0;
    const off = useOffice.subscribe(() => told++);
    vi.advanceTimersByTime(180_000);
    off();
    expect(told).toBe(3);
  });

  it("stands at the moment picked and comes back to now", () => {
    stop = startMinute();
    const at = new Date("2026-12-16T05:30:00Z");
    commands.setMoment(at);
    expect(office().moment).toBe(at);
    expect(office().minute).toBe(9 * 60 + 30);
    vi.advanceTimersByTime(300_000);
    expect(office().minute).toBe(9 * 60 + 30);
    commands.setMoment(null);
    expect(office().moment).toBeNull();
    expect(office().minute).toBe(14 * 60 + 15);
  });

  it("changes the moment and the minute in one step", () => {
    stop = startMinute();
    const seen: [boolean, number][] = [];
    const off = useOffice.subscribe((s) => seen.push([s.moment !== null, s.minute]));
    commands.setMoment(new Date("2026-12-16T05:30:00Z"));
    off();
    expect(seen).toEqual([[true, 570]]);
  });

  it("turns over at midnight", () => {
    vi.setSystemTime(Date.parse("2026-12-15T19:59:30Z"));
    stop = startMinute();
    expect(office().minute).toBe(1439);
    vi.advanceTimersByTime(31_000);
    expect(office().minute).toBe(0);
  });

  it("does nothing once stopped", () => {
    stop = startMinute();
    stop();
    vi.advanceTimersByTime(120_000);
    commands.setMoment(new Date());
    expect(office().minute).toBe(14 * 60 + 10);
    expect(office().moment).toBeNull();
  });
});
