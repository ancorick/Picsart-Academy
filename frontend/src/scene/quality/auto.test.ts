import { describe, expect, it } from "vitest";
import type { QualityLevel } from "../../view/quality";
import { AUTO, autoBreak, autoStep, createAutoState, type AutoSample, type AutoState } from "./auto";

const WINDOW = 500;
const fast: AutoSample = { workMs: 4, intervalMs: 16.7, gpuTimed: true };
const slow: AutoSample = { workMs: 30, intervalMs: 33.3, gpuTimed: true };
const middle: AutoSample = { workMs: 16, intervalMs: 16.7, gpuTimed: true };

/** The same frames for ms: the level after them, and when it first changed (-1: never). */
function run(state: AutoState, level: QualityLevel, sample: AutoSample, ms: number) {
  let now = level,
    changedAt = -1;
  for (let t = WINDOW; t <= ms; t += WINDOW) {
    const next = autoStep(state, now, sample, WINDOW);
    if (next !== now && changedAt < 0) changedAt = t;
    now = next;
  }
  return { level: now, changedAt };
}

describe("Auto goes down", () => {
  it("after three seconds of too much in a row", () => {
    expect(run(createAutoState(), "high", slow, 5000)).toEqual({ level: "medium", changedAt: AUTO.lowerAfterMs });
  });
  it("not when the frames come in time, whatever the graphics card's timer says", () => {
    expect(run(createAutoState(), "high", { workMs: 30, intervalMs: 16.7, gpuTimed: true }, 60_000).level).toBe("high");
  });
  it("not on a screen that is slow by itself", () => {
    expect(run(createAutoState(), "high", { workMs: 4, intervalMs: 33.3, gpuTimed: true }, 60_000).level).toBe("high");
  });
  it("not when it was broken off", () => {
    const state = createAutoState();
    run(state, "high", slow, 2500);
    run(state, "high", middle, 500);
    expect(run(state, "high", slow, 2500).level).toBe("high");
    autoBreak(state);
    expect(run(state, "high", slow, 2500).level).toBe("high");
    expect(run(state, "high", slow, 500).level).toBe("medium");
  });
  it("by the interval alone when the graphics card is not timed", () => {
    expect(run(createAutoState(), "high", { workMs: 3, intervalMs: 30, gpuTimed: false }, 3000).level).toBe("medium");
  });
  it("no sooner than ten seconds after the last change, and not under low", () => {
    const state = createAutoState();
    expect(run(state, "high", slow, 3000).level).toBe("medium");
    expect(run(state, "medium", slow, 9500).level).toBe("medium");
    expect(run(state, "medium", slow, 500).level).toBe("low");
    expect(run(state, "low", slow, 60_000).level).toBe("low");
  });
});

describe("Auto goes up", () => {
  it("after ten seconds of room, though the frames come every 16.7 ms", () => {
    expect(run(createAutoState(), "low", fast, 12_000)).toEqual({ level: "medium", changedAt: AUTO.raiseAfterMs });
  });
  it("not between 12 and 22 ms, and not over high", () => {
    expect(run(createAutoState(), "medium", middle, 60_000).level).toBe("medium");
    expect(run(createAutoState(), "high", fast, 60_000).level).toBe("high");
  });
  it("not for two minutes after it was a mistake", () => {
    const state = createAutoState();
    expect(run(state, "medium", fast, 10_000).level).toBe("high");
    expect(run(state, "high", slow, 10_000).level).toBe("medium");
    expect(run(state, "medium", fast, AUTO.raiseBlockMs - 1000).level).toBe("medium");
    expect(run(state, "medium", fast, 1000).level).toBe("high");
  });
  it("less and less often on a machine that is always too slow for it", () => {
    const state = createAutoState();
    let level: QualityLevel = "medium",
      raises = 0;
    for (let t = 0; t < 3 * 3_600_000; t += WINDOW) {
      const next = autoStep(state, level, level === "high" ? slow : fast, WINDOW);
      if (next === "high" && level !== "high") raises++;
      level = next;
    }
    expect(raises).toBeLessThan(8); // in three hours; it was one in 130 seconds
  });
});
