import { describe, expect, it } from "vitest";
import { addDays, dayOf, hhmm, isDayKey, liveLessons, minutesOf, onDay, roomsOf, type ScheduleItem, TZ, weekdayOf } from "./schedule";

const item = (o: Partial<ScheduleItem>): ScheduleItem => ({
  _id: "1",
  roomType: "Classroom",
  roomName: "Ada Lovelace",
  startDate: "2026-12-01T06:00:00.000Z",
  endDate: "2026-12-31T08:00:00.000Z",
  studentEmployment: "Lesson",
  group: "G1",
  teacher: "T",
  repeatDays: ["Tue"],
  isOneTime: false,
  ...o,
});

describe("days and minutes", () => {
  it("are Yerevan's, as the browser's own calendar has them", () => {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }),
      hm = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    for (let t = Date.UTC(2012, 0, 1); t < Date.UTC(2032, 0, 1); t += 7.37 * 86400_000) {
      const d = new Date(t),
        p = Object.fromEntries(day.formatToParts(d).map((x) => [x.type, x.value]));
      expect(dayOf(d)).toBe(`${p.year}-${p.month}-${p.day}`);
      expect(hhmm(minutesOf(d))).toBe(hm.format(d));
    }
  });
  it("change at eight in the evening of UTC", () => {
    expect(dayOf(new Date("2026-12-22T19:59:59Z"))).toBe("2026-12-22");
    expect(minutesOf(new Date("2026-12-22T19:59:59Z"))).toBe(1439);
    expect(dayOf(new Date("2026-12-22T20:00:00Z"))).toBe("2026-12-23");
    expect(minutesOf(new Date("2026-12-22T20:00:00Z"))).toBe(0);
  });
  it("go over months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(weekdayOf("2026-12-22")).toBe("Tue");
    expect(hhmm(545)).toBe("09:05");
  });
  it("only a day there is is one", () => {
    expect(isDayKey("2026-12-22")).toBe(true);
    for (const s of ["2026-13-45", "2026-02-30", "2026-2-3", "", "today", "2026-12-22T00:00"]) expect(isDayKey(s), s).toBe(false);
  });
});

describe("a day's lessons", () => {
  it("repeat on their days, from the first to the last, both included", () => {
    const items = [item({})];
    const days = ["2026-11-24", "2026-12-01", "2026-12-02", "2026-12-29", "2027-01-05"].map((d) => onDay(items, d).length);
    expect(days).toEqual([0, 1, 0, 1, 0]);
    expect(onDay(items, "2026-12-01")[0]).toEqual({
      room: "Ada Lovelace", roomType: "Classroom", kind: "Lesson", group: "G1", teacher: "T", from: 600, to: 720, once: false,
    });
  });
  it("once: on its first day only, whatever its days say", () => {
    const items = [item({ isOneTime: true, repeatDays: [] })];
    expect(onDay(items, "2026-12-01").map((l) => l.once)).toEqual([true]);
    expect(onDay(items, "2026-12-08")).toEqual([]);
  });
  it("leave out what cannot be, and go by their beginning", () => {
    const items = [
      item({ _id: "bad", startDate: "?" }),
      item({ _id: "back", endDate: "2026-12-31T05:00:00.000Z" }),
      item({ _id: "no days", repeatDays: undefined }),
      item({ _id: "late", group: "late", startDate: "2026-12-01T07:00:00.000Z" }),
      item({ _id: "early", group: "early" }),
    ];
    expect(onDay(items, "2026-12-08").map((l) => l.group)).toEqual(["early", "late"]);
  });
  it("are worked out once for a copy of the schedule", () => {
    const items = [item({})],
      first = onDay(items, "2026-12-01");
    expect(onDay(items, "2026-12-01")).toBe(first);
    expect(onDay([...items], "2026-12-01")).not.toBe(first);
    for (let k = 0; k < 60; k++) onDay(items, addDays("2026-12-01", k));
    expect(onDay(items, "2026-12-01")).toEqual(first);
  });
  it("on now: from its first minute to before its last", () => {
    const items = [item({}), item({ _id: "2", group: "G2", startDate: "2026-12-01T07:00:00.000Z" }), item({ _id: "3", roomName: "Turing", group: "G3" })];
    const at = (utc: string): string[] => [...liveLessons(items, new Date(`2026-12-01T${utc}Z`))].map(([room, l]) => `${room} ${l.group}`);
    expect(at("05:59:59")).toEqual([]);
    expect(at("06:00:00")).toEqual(["Ada Lovelace G1", "Turing G3"]);
    expect(at("07:30:00")).toEqual(["Ada Lovelace G1", "Turing G3"]);
    expect(at("08:00:00")).toEqual([]);
  });
  it("the rooms: classrooms first, then by name", () => {
    const items = [
      item({ roomName: "Zoom", roomType: "Meetingroom" }), item({ roomName: "Turing" }), item({ roomName: "" }), item({ roomName: "Ada" }), item({ roomName: "Ada", roomType: "Meetingroom" }),
    ];
    expect(roomsOf(items)).toEqual([{ name: "Ada", type: "Classroom" }, { name: "Turing", type: "Classroom" }, { name: "Zoom", type: "Meetingroom" }]);
  });
});
