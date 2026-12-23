import { describe, expect, it } from "vitest";
import { buildOf, byPieces, createIntro, DOWN, FIRST, snowStartAt, startAt, UP } from "./intro";
import { AT_ONCE, floorReach, introStart } from "./timeline";

const floor = floorReach([0, 0, 49, 31], [24.5, 15.5]);

describe("the intro's clock", () => {
  it("stands until it is started and ends by itself", () => {
    const c = createIntro();
    c.tick(50);
    expect([c.clock, c.nobodyYet()]).toEqual([-1, false]);
    c.start();
    expect([c.clock, c.nobodyYet()]).toEqual([0, true]);
    let ms = 0;
    while (c.clock >= 0) {
      c.tick(16);
      ms += 16;
      if (c.clock >= 0) expect(c.nobodyYet()).toBe(c.clock < 1600);
    }
    expect(ms).toBe(3216);
  });

  it("does not jump over a long frame", () => {
    const c = createIntro();
    c.start();
    c.tick(400);
    expect(c.clock).toBe(100);
    c.tick(-48000); // a clock put back
    expect(c.clock).toBe(100);
  });

  it("builds a floor faster and from later", () => {
    const c = createIntro();
    for (const [to, how, ms] of [[2, UP, 1942], [1, DOWN, 1716]] as const) {
      expect(buildOf(to)).toBe(how);
      c.start(how);
      expect(c.clock).toBe(how.from);
      let n = 0;
      while (c.clock >= 0) {
        c.tick(1);
        n++;
      }
      expect(Math.abs(n - ms)).toBeLessThan(2);
    }
  });

  it("leaves standing what was seen from above", () => {
    expect(startAt(DOWN, "thing", 20, 20, floor)).toBe(AT_ONCE);
    expect(startAt(DOWN, "thing", 2, 2, floor)).toBe(introStart("thing", 2, 2, floor));
    expect(startAt(UP, "person", 20, 20, floor)).toBe(introStart("person", 20, 20, floor));
    expect(snowStartAt(UP, 2, 2, floor)).toBe(AT_ONCE);
    expect(snowStartAt(FIRST, 2, 2, floor)).toBe(introStart("snow", 2, 2, floor));
  });

  it("is not for the checks nor for less motion", () => {
    const ask = (q: string, calm = false): boolean => byPieces("intro", new URLSearchParams(q), calm);
    expect([ask(""), ask("test"), ask("test&intro"), ask("", true), ask("intro", true)]).toEqual([true, false, true, false, false]);
  });
});
