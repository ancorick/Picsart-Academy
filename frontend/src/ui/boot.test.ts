import { describe, expect, it } from "vitest";
import { bootRule } from "./boot";

describe("the loading card", () => {
  it("shows a little at once, then the share that has come", () => {
    const { share } = bootRule(0);
    expect([share(0, 0), share(88, 0), share(88, 44), share(88, 88)]).toEqual([4, 4, 50, 100]);
  });
  it("goes when all is here and drawn, and stayed so for a quarter of a second", () => {
    const rule = bootRule(0);
    expect(rule.look(100, 10, 9, 5)).toBe(false);
    expect(rule.look(200, 10, 10, 5)).toBe(false);
    expect(rule.look(340, 10, 10, 5)).toBe(false);
    expect(rule.look(360, 10, 10, 5)).toBe(true);
  });
  it("counts the quarter anew when something more is asked for", () => {
    const rule = bootRule(0);
    rule.look(100, 10, 10, 5);
    rule.look(300, 11, 10, 5);
    expect(rule.look(400, 11, 11, 5)).toBe(false);
    expect(rule.look(551, 11, 11, 5)).toBe(true);
  });
  it("waits for drawn frames", () => {
    const rule = bootRule(0);
    rule.look(100, 10, 10, 0);
    expect(rule.look(5000, 10, 10, 3)).toBe(false);
    expect(rule.look(5016, 10, 10, 4)).toBe(true);
  });
  it("goes after twelve seconds whatever has come", () => {
    const rule = bootRule(1000);
    expect(rule.look(13_000, 10, 2, 0)).toBe(false);
    expect(rule.look(13_001, 0, 0, 0)).toBe(true);
  });
});
