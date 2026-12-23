import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../config/types";
import {
  bubbleMetrics,
  bubbleOver,
  bubbleSize,
  cardBeside,
  cardOver,
  floorPlateAt,
  floorPlateMetrics,
  namesMost,
  NamesTaken,
  studentNamed,
  nameSize,
  placeTight,
  plateCame,
  plateMetrics,
  plateSize,
  plateWidth,
  tagWidth,
  wrap,
} from "./layout";

const out: Vec2 = [0, 0];

describe("sizes by the zoom", () => {
  it("plates: 9 while tight, then 10 to 15", () => {
    expect([0.5, 0.849, 0.85, 1.2, 5].map(plateSize)).toEqual([9, 11 * 0.849, 10, 11 * 1.2, 15]);
  });
  it("names 9 to 13, bubbles 9.5 to 13", () => {
    expect([0.5, 1, 5].map(nameSize)).toEqual([9, 10, 13]);
    expect([0.5, 1, 5].map(bubbleSize)).toEqual([9.5, 10.5, 13]);
  });
});

describe("a plate", () => {
  // (05-labels.md 2.2: the table)
  it("has the old numbers", () => {
    const m = plateMetrics(10, false);
    expect(m.h).toBeCloseTo(20.5);
    expect(m.padX).toBeCloseTo(8.61);
    expect(plateWidth(m, 0, 0, false)).toBeCloseTo(26.72);
    const t = plateMetrics(9, true);
    expect(t.small).toBe(8);
    expect(plateWidth(t, 0, 0, false)).toBeCloseTo(21.78);
    expect(plateWidth(t, 0, 0, true) - plateWidth(t, 0, 0, false)).toBeCloseTo(7.65);
  });
  it("is wider by its tag, and closer to its end", () => {
    const m = plateMetrics(10, false),
      tag = tagWidth(m, 30);
    expect(plateWidth(m, 50, tag, false) - plateWidth(m, 50, 0, false)).toBeCloseTo(m.gap * 1.2 + tag - m.padX * 0.4);
  });
});

describe("placeTight", () => {
  const place = (list: number[][], exempt: number[] = []): number[] => {
    const shown = new Uint8Array(list.length),
      free = new Uint8Array(list.length);
    for (const k of exempt) free[k] = 1;
    placeTight(new Float32Array(list.flat()), list.length, free, shown);
    return [...shown];
  };
  const A = [0, 0, 10, 10],
    B = [5, 5, 10, 10],
    C = [12, 12, 10, 10];
  it("lets the earlier win, and one not seen hides nobody", () => expect(place([A, B, C])).toEqual([1, 0, 1]));
  it("side by side is no overlap", () => expect(place([A, [10, 0, 10, 10]])).toEqual([1, 1]));
  it("leaves the open ones out of it, both ways", () => {
    expect(place([A, B, C], [1])).toEqual([1, 1, 1]);
    expect(place([A, B], [0])).toEqual([1, 1]);
  });
});

describe("a card", () => {
  const no = { on: false, left: 0, top: 0, right: 0, bottom: 0 },
    room = { x0: 400, y0: 200, x1: 600, y1: 400 };
  it("stands over its plate, kept on the screen", () => {
    cardOver(1600, 900, 76, 800, 300, 240, 160, out);
    expect(out).toEqual([680, 296]);
    cardOver(1600, 900, 76, 20, 880, 240, 160, out);
    expect(out).toEqual([8, 664]);
  });
  it("beside the room: right, else left, else nowhere", () => {
    expect(cardBeside(room, 1600, 900, 76, 240, 160, no, out)).toBe(true);
    expect(out).toEqual([618, 220]);
    expect(cardBeside({ ...room, x1: 1400 }, 1600, 900, 76, 240, 160, no, out)).toBe(true);
    expect(out).toEqual([142, 220]);
    expect(cardBeside({ ...room, x0: 100, x1: 1400 }, 1600, 900, 76, 240, 160, no, out)).toBe(false);
    expect(cardBeside(room, 899, 900, 76, 240, 160, no, out)).toBe(false);
  });
  it("under the lessons' panel where they would meet; to the left if there is no room under it", () => {
    const panel = { on: true, left: 700, top: 10, right: 1000, bottom: 300 };
    cardBeside(room, 1600, 900, 76, 240, 160, panel, out);
    expect(out).toEqual([618, 312]);
    cardBeside(room, 1600, 900, 76, 240, 160, { ...panel, bottom: 800 }, out);
    expect(out).toEqual([142, 220]);
  });
});

describe("a bubble", () => {
  const width = (s: string): number => s.length;
  it("wraps by words, a long one alone", () => {
    expect(wrap("аб вг де", 5, width)).toEqual(["аб вг", "де"]);
    expect(wrap("оченьдлинноеслово да", 5, width)).toEqual(["оченьдлинноеслово", "да"]);
  });
  it("cuts after the third line", () => expect(wrap("один два три пять", 4, width)).toEqual(["один", "два", "т…"]));
  it("is as high as its lines (05-labels.md 2.4)", () => {
    const m = bubbleMetrics(10, 2, 100);
    expect(m.h).toBeCloseTo(38.5);
    expect(m.w).toBeCloseTo(130.5);
    expect(m.tail).toBeCloseTo(8.5);
  });
  it("its tail ends 5 px over the name, or 1 px under the head's point", () => {
    const tail = 8.5,
      name = 18;
    expect(bubbleOver(name, tail) - tail).toBeCloseTo(name / 2 + 5);
    expect(bubbleOver(0, tail) - tail).toBeCloseTo(-1);
  });
});

it("both floors' plates stand by the left corner, on the screen", () => {
  expect(floorPlateMetrics(699).f).toBe(12);
  expect(floorPlateMetrics(700).f).toBe(14);
  floorPlateAt({ x0: 300, y0: 100, x1: 900, y1: 500 }, 1600, 100, 30, out);
  expect(out).toEqual([255, 190]);
  floorPlateAt({ x0: 0, y0: 100, x1: 900, y1: 200 }, 1600, 100, 30, out);
  expect(out).toEqual([10, 84]);
});

it("in the first moments a plate comes later the further it is", () => {
  expect(plateCame(-1, 5000)).toBe(true);
  expect(plateCame(2060 + 460, 0)).toBe(true);
  expect(plateCame(2060 + 460, 1)).toBe(false);
  expect(plateCame(2060 + 460 + 320, 5000)).toBe(true);
});

describe("the names of visitors' people", () => {
  it("fewer on a phone, never a crowd", () => {
    expect([namesMost(390, 844), namesMost(1000, 700), namesMost(3840, 2160)]).toEqual([7, 15, 20]);
  });
  it("a student's only when looked at closely, in the middle of the screen", () => {
    const at = (z: number, x: number, y: number, had = false): boolean => studentNamed(z, x, y, 400, 800, had);
    expect([at(0.6, 200, 400), at(1.2, 200, 400), at(1.5, 200, 400)]).toEqual([false, false, true]);
    expect([at(1.5, 20, 400), at(1.5, 200, 60), at(1.27, 200, 400, true)]).toEqual([false, false, true]);
  });
  it("none over another, however many there are", () => {
    const t = new NamesTaken();
    for (let k = 0; k < 100; k++) t.take(k * 50, 0, 40, 18);
    expect([t.free(4950, 17, 40, 18, 0), t.free(4950, 19, 40, 18, 0), t.free(4950, 19, 40, 18, 10)]).toEqual([false, true, false]);
    t.clear();
    expect(t.free(0, 0, 40, 18, 10)).toBe(true);
  });
});
