import { describe, expect, it } from "vitest";
import { landing, pulledTo, speedOf } from "./sheet";

const TALL = { half: 400, top: 700 },
  SHORT = { half: 300, top: 300 };

describe("a sheet let go", () => {
  it("goes to the nearer height, or away once a quarter of it (90 px at most) is under the foot", () => {
    expect(landing(551, 0, TALL)).toBe(700);
    expect(landing(550, 0, TALL)).toBe(400);
    expect(landing(310, 0, TALL)).toBe(400);
    expect(landing(309, 0, TALL)).toBe(0);
    expect(landing(225, 0, SHORT)).toBe(300);
    expect(landing(224, 0, SHORT)).toBe(0);
  });
  it("thrown, goes a height on", () => {
    expect(landing(690, 0.51, TALL)).toBe(400);
    expect(landing(424, 0.51, TALL)).toBe(0);
    expect(landing(425, 0.51, TALL)).toBe(400);
    expect(landing(401, -0.51, TALL)).toBe(700);
    expect(landing(150, -0.51, TALL)).toBe(400);
    expect(landing(690, 0.5, TALL)).toBe(700);
  });
});

describe("a sheet under the finger", () => {
  it("gives a fifth past its top and stops when away", () => {
    expect(pulledTo(500, 700, 66)).toBe(500);
    expect(pulledTo(750, 700, 66)).toBe(710);
    expect(pulledTo(-200, 700, 66)).toBe(-66);
  });
});

describe("the speed of a pull", () => {
  it("is of its last 120 ms", () => {
    const at = [
      { y: 0, t: 0 },
      { y: 200, t: 100 },
      { y: 210, t: 200 },
    ];
    expect(speedOf(at)).toBeCloseTo(0.1);
    expect(speedOf(at.slice(0, 2))).toBe(2);
  });
  it("is none with one point or none, or two at one time", () => {
    expect(speedOf([])).toBe(0);
    expect(speedOf([{ y: 5, t: 9 }])).toBe(0);
    expect(speedOf([{ y: 5, t: 9 }, { y: 8, t: 9 }])).toBe(0);
  });
});
