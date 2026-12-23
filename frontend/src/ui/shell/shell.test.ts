import { afterEach, describe, expect, it, vi } from "vitest";
import { helloWanted, keepSeen, seen, type HelloAsk } from "./hello";
import { lessonsNote, momentAt, momentLabel, sliderAt } from "./moment";
import { perfText } from "./perf";

describe("the time box's moments", () => {
  it("is Yerevan's day and minute, whatever the visitor's zone", () => {
    expect(momentAt("2026-12-15", 14 * 60 + 10)?.toISOString()).toBe("2026-12-15T10:10:00.000Z");
    expect(momentAt("2026-12-15", 0)?.toISOString()).toBe("2026-12-14T20:00:00.000Z");
  });
  it("keeps the minutes within the day and takes no half-typed day", () => {
    expect(momentAt("2026-12-15", 5000)?.toISOString()).toBe("2026-12-15T19:59:00.000Z");
    expect(momentAt("", 600)).toBeNull();
    expect(momentAt("2026-12-15", NaN)).toBeNull();
    expect(momentAt("2026-99-99", 600)).toBeNull();
  });
  it("says the day and the time on the button", () => {
    expect(momentLabel(null)).toBe("Сейчас");
    expect(momentLabel(new Date("2026-12-19T05:46:00Z"))).toBe("Сб 09:46");
  });
  it("holds the slider at its ends", () => {
    expect(sliderAt(new Date("2026-12-15T19:30:00Z"))).toBe(1380);
    expect(sliderAt(new Date("2026-12-14T23:00:00Z"))).toBe(360);
  });
  it("tells of the rooms with lessons", () => {
    expect(lessonsNote(null)).toBe("Расписание ещё загружается…");
    expect(lessonsNote([])).toBe("В это время на этом этаже занятий нет.");
    expect(lessonsNote(["Ada Lovelace", "Alan Turing"])).toBe("В это время идут занятия в комнатах: Ada Lovelace, Alan Turing.");
  });
});

describe("the first visit's card", () => {
  const ask = (query: string, more: Partial<HelloAsk> = {}): boolean =>
    helloWanted({ asked: new URLSearchParams(query), on: true, seen: false, mouse: true, width: 1440, ...more });
  afterEach(() => vi.unstubAllGlobals());

  it("comes once, on a computer with a mouse, not for the checks", () => {
    expect(ask("")).toBe(true);
    expect(ask("test")).toBe(false);
    expect(ask("", { seen: true })).toBe(false);
    expect(ask("", { mouse: false })).toBe(false);
    expect(ask("", { width: 600 })).toBe(false);
    expect(ask("", { on: false })).toBe(false);
  });
  it("comes whenever ?hello asks", () => {
    expect(ask("hello&test", { seen: true, mouse: false, width: 390, on: false })).toBe(true);
  });
  it("lives with a storage that is shut", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => { throw new Error("shut"); },
      setItem: () => { throw new Error("shut"); },
    });
    expect(seen()).toBe(false);
    expect(keepSeen).not.toThrow();
  });
});

describe("the frames' counter", () => {
  const facts = { gaps: [16, 17, 50, 16, 16], span: 115, level: "high", auto: true, width: 1440, height: 900, dpr: 1.5, cpu: 0, gpu: null } as const;
  it("says what the old one said", () => {
    expect(perfText(facts)).toBe("43 кадров/с\nкадр 16.0 мс, худший 50.0 мс\nвысокое качество (авто)\nхолст 1440×900, экран ×1.5");
  });
  it("adds the map's own numbers once there are some", () => {
    expect(perfText({ ...facts, level: "medium", auto: false, dpr: 1, cpu: 2.34, gpu: 4 }).split("\n").slice(2)).toEqual([
      "среднее качество (выбрано)",
      "холст 1440×900, экран ×1",
      "работа 2.3 мс, видеокарта 4.0 мс",
    ]);
  });
});
