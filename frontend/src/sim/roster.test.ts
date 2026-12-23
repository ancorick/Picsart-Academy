import { expect, test } from "vitest";
import { SimClock } from "./clock";
import { hashString } from "./rng";

test("the hash is the old one", () => {
  expect([hashString("student-1"), hashString("PA-1student-3")]).toEqual([2762408754, 3565402663]);
});

test("the clock: five steps at most, never back", () => {
  const world = { time: 0, step: () => void (world.time += 100) },
    clock = new SimClock(world);
  expect([clock.advance(0.05), clock.advance(0.06), clock.advance(3), clock.advance(-1), clock.advance(NaN)]).toEqual([0, 1, 5, 0, 0]);
  let last = clock.renderTime;
  for (const d of [0.016, 0.3, 0.001, 7, 0.016, 0.016]) {
    clock.advance(d);
    expect(clock.renderTime).toBeGreaterThanOrEqual(last);
    expect(clock.alpha).toBeLessThan(1);
    last = clock.renderTime;
  }
});
