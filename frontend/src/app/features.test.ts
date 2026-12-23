import { describe, expect, it } from "vitest";
import { readAsked, seedOf, TEST_SEED } from "./features";

describe("what the address asks", () => {
  it("nothing: a visitor's page", () => {
    expect(readAsked("")).toEqual({ test: false, perf: false, wearAll: null, times: 1 });
  });
  it("?wear= alone is an answer, and an unknown thing is nobody's", () => {
    expect(readAsked("?wear=").wearAll).toEqual([]);
    expect(readAsked("?wear=foo").wearAll).toEqual([]);
    expect(readAsked("?wear=hoodie:red,jeans:blue").wearAll).toEqual(["jeans:blue", "hoodie:red"]);
  });
  it("?wear: no colour, or an unknown one: the thing's first", () => {
    const [plain] = readAsked("?wear=hoodie").wearAll ?? [];
    expect(plain).toMatch(/^hoodie:/);
    expect(readAsked("?wear=hoodie:nosuch").wearAll).toEqual([plain]);
  });
  it("?stress: 2 to 10 times, 10 by itself", () => {
    expect(["?stress", "?stress=5", "?stress=1", "?stress=99", "?stress=x"].map((s) => readAsked(s).times)).toEqual([10, 5, 2, 10, 10]);
  });
  it("the same life under ?test only", () => {
    expect(seedOf(readAsked("?test"))).toBe(TEST_SEED);
    const other = seedOf(readAsked(""));
    expect(Number.isInteger(other) && other >= 0 && other < 2 ** 32).toBe(true);
  });
});
