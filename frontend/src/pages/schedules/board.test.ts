import { describe, expect, it } from "vitest";
import type { DayLesson, ScheduleItem } from "../../config/schedule";
import {
  boardOf,
  headline,
  kindOf,
  nowText,
  place,
  shortDate,
  shownDay,
  slotHint,
  slotText,
  weekHint,
  weekOf,
  weekPlace,
} from "./board";

const lesson = (room: string, from: number, to: number, more: Partial<DayLesson> = {}): DayLesson => ({
  room,
  roomType: "Classroom",
  kind: "Lesson",
  group: "AI-1",
  teacher: "Ани",
  from,
  to,
  once: false,
  ...more,
});
const A = { name: "A", type: "Classroom" },
  B = { name: "B", type: "Meetingroom" };

describe("the day's board", () => {
  it("puts overlapping lessons on lanes of their own, touching ones on one", () => {
    const shared = Object.freeze(
      [
        lesson("A", 600, 660),
        lesson("A", 630, 720),
        lesson("A", 660, 700),
        lesson("A", 690, 750),
        lesson("B", 610, 620),
      ].map(l => Object.freeze(l)),
    );
    const board = boardOf([A, B], shared);
    expect(board?.rows.map(r => [r.lanes, r.slots.map(s => s.lane)])).toEqual([
      [3, [0, 1, 0, 2]],
      [1, [0]],
    ]);
  });
  it("shows 9:00 to 21:00, wider for what is outside, and a row for an empty room", () => {
    expect(boardOf([A], [])).toBeNull();
    expect(boardOf([A, B], [lesson("A", 600, 660)])).toMatchObject({
      h0: 9,
      h1: 21,
      rows: [{ lanes: 1 }, { lanes: 1, slots: [] }],
    });
    expect(boardOf([A], [lesson("A", 510, 600), lesson("A", 1200, 1261)])).toMatchObject({ h0: 8, h1: 22 });
  });
  it("places a minute across the hours", () => {
    expect([540, 900, 1260].map(m => place({ h0: 9, h1: 21 }, m))).toEqual([0, 50, 100]);
    expect([400, 480, 930, 1380, 1430].map(weekPlace)).toEqual([0, 0, 50, 100, 100]);
  });
});

describe("the week", () => {
  const every: ScheduleItem = {
    _id: "1",
    roomType: "Classroom",
    roomName: "A",
    startDate: "2026-12-01T07:00:00.000Z",
    endDate: "2026-12-31T09:00:00.000Z",
    studentEmployment: "Lesson",
    group: "AI-1",
    teacher: "Ани",
    repeatDays: ["Tue", "Sun"],
  };
  it("is Monday to Sunday, whichever its day is asked by", () => {
    for (const key of ["2026-12-21", "2026-12-23", "2026-12-27"]) {
      const week = weekOf([every], key);
      expect([week[0].day, week[6].day]).toEqual(["2026-12-21", "2026-12-27"]);
      expect(week.map(d => d.lessons.length)).toEqual([0, 1, 0, 0, 0, 0, 1]);
    }
  });
});

describe("words", () => {
  it("shows today for a wrong ?date=", () => {
    expect(shownDay("2026-12-01", "2026-12-22")).toBe("2026-12-01");
    for (const asked of [null, "", "2026-13-45", "2026-02-30", "1.12.2026"])
      expect(shownDay(asked, "2026-12-22")).toBe("2026-12-22");
  });
  it("heads the page", () => {
    expect(headline("2026-12-22", 9, 14)).toBe("Вторник, 22 декабря. 9 помещений, 14 занятий за день.");
    expect(headline("2026-12-27", 1, 2)).toBe("Воскресенье, 27 декабря. 1 помещение, 2 занятия за день.");
    expect(shortDate("2026-12-01")).toBe("вт, 1 дек.");
  });
  it("tells what is on now", () => {
    const day = [lesson("A", 600, 660), lesson("B", 630, 700), lesson("B", 640, 700), lesson("A", 900, 960)];
    expect(nowText(650, day, 9)).toEqual({ time: "10:50", rest: ", идут 3 занятия в 2 из 9 помещений" });
    expect(nowText(day[0].from, day.slice(0, 1), 9).rest).toBe(", идёт 1 занятие в 1 из 9 помещений");
    expect(nowText(700, day, 9).rest).toBe(", сейчас свободно, следующее в 15:00 (A)");
    expect(nowText(960, day, 9).rest).toBe(", на сегодня занятия закончились");
    expect(nowText(605, [], 9)).toEqual({ time: "10:05", rest: ", на сегодня занятия закончились" });
  });
  it("names a lesson", () => {
    const l = lesson("A", 660, 780, { kind: "Exam", once: true });
    expect(slotText(l)).toBe("11:00–13:00, Ани");
    expect(slotHint(l)).toBe("AI-1\nАни\nЭкзамен, 11:00–13:00, разово");
    expect(weekHint(l)).toBe("AI-1, 11:00–13:00\nАни\nЭкзамен");
    expect([kindOf("Meeting").label, kindOf("").label, kindOf("Meeting").colour]).toEqual([
      "Meeting",
      "Другое",
      "var(--other)",
    ]);
  });
});
