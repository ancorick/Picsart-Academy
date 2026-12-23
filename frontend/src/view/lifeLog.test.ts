import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FloorNo } from "../config/types";
import type { LifeEvent, Person } from "../sim/types";
import { KEPT, LifeLog, TELL_MS } from "./lifeLog";

const move = (no = 1): LifeEvent => ({ type: "move", who: { no, staff: null } as Person, from: "Hall", to: "Kitchen", why: "walk" });

describe("LifeLog", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("keeps the newest first, with the names of then", () => {
    const log = new LifeLog(),
      e = move(7);
    log.push(2, e, 1000);
    log.push(1, move(8), 2000);
    expect(log.items().map((o) => [o.seq, o.at, o.floor, o.who.name])).toEqual([[2, 2000, 1, "Студент 8"], [1, 1000, 2, "Студент 7"]]);
  });
  it("goes on past the 400 it keeps: the version still grows, the oldest go", () => {
    const log = new LifeLog();
    for (let k = 0; k < KEPT + 5; k++) log.push(1, move());
    const before = log.items();
    log.push(1, move());
    expect(log.version).toBe(KEPT + 6);
    expect(log.items()).not.toBe(before);
    expect(log.items()).toHaveLength(KEPT);
    expect(log.items()[0]!.seq).toBe(KEPT + 6);
  });
  it("gives the same array while nothing happens", () => {
    const log = new LifeLog();
    log.push(1, move());
    expect(log.items()).toBe(log.items());
  });
  it("tells those who look once for all that happened in half a second", () => {
    const log = new LifeLog(),
      told = vi.fn(),
      stop = log.subscribe(told);
    log.push(1, move());
    log.push(1, move());
    expect(told).not.toHaveBeenCalled();
    vi.advanceTimersByTime(TELL_MS);
    expect(told).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(TELL_MS * 4);
    expect(told).toHaveBeenCalledTimes(1);
    log.push(1, move());
    stop();
    vi.advanceTimersByTime(TELL_MS);
    expect(told).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("follows one building at a time, once however often it is asked", () => {
    const log = new LifeLog(),
      heard = new Set<(floor: FloorNo, e: LifeEvent) => void>(),
      sim = { onEvent: (fn: (floor: FloorNo, e: LifeEvent) => void) => (heard.add(fn), () => void heard.delete(fn)) };
    const stop = log.follow(sim),
      again = log.follow(sim);
    again();
    expect(heard.size).toBe(1);
    for (const fn of heard) fn(2, move());
    expect(log.version).toBe(1);
    stop();
    expect(heard.size).toBe(0);
    log.follow(sim);
    expect(heard.size).toBe(1);
  });
});
