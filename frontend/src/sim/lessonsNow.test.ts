import { describe, expect, it } from "vitest";
import { onDay, type ScheduleItem } from "../config/schedule";
import type { Room } from "../office/types";
import { countOf, floorOfRooms, lessonsNow, nextLessonOf, onAndSoon, type MapLesson } from "./lessonsNow";

/** hours of Yerevan */
const item = (roomName: string, group: string, from: string, to: string): ScheduleItem => ({
  _id: `${roomName}${from}`,
  roomType: "Classroom",
  roomName,
  startDate: `2026-09-01T${from}:00+04:00`,
  endDate: `2027-06-30T${to}:00+04:00`,
  studentEmployment: "Lesson",
  group,
  teacher: "Ани",
  repeatDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
});
const rooms = (...names: string[]) => ({ rooms: names.map((name) => ({ name }) as Room) });
const floorOf = floorOfRooms({ 1: rooms("Hall", "Hall", "", "Ada Lovelace", "Work Space"), 2: rooms("Alan Turing", "Work Space") });
const at = (hm: string): Date => new Date(`2026-12-15T${hm}:00+04:00`);
const lesson = (room: string, from: number, to: number): MapLesson => ({
  room, from, to, floor: 1, roomType: "", kind: "", group: "", teacher: "", once: false, numbers: null,
});

describe("floorOfRooms", () => {
  it("knows each name once, one on both floors as the first's", () =>
    expect([...floorOf]).toEqual([["Hall", 1], ["Ada Lovelace", 1], ["Work Space", 1], ["Alan Turing", 2]]));
});

describe("lessonsNow", () => {
  const items = [item("Alan Turing", "AI  1", "13:00", "15:00"), item("Elsewhere", "X", "13:00", "15:00"), item("Ada Lovelace", "AI-2", "09:00", "10:00")];
  const numbers = { day: "2026-12-15", groups: { "AI 1": { expected: 12, present: null } } };

  it("is null until the schedule has come", () => expect(lessonsNow(null, null, at("14:10"), floorOf, null)).toBeNull());
  it("has the map's rooms only, with their floors and the group's numbers", () => {
    const l = lessonsNow(items, null, at("14:10"), floorOf, numbers)!;
    expect(l).toMatchObject({ day: "2026-12-15", minutes: 850, picked: false });
    expect(l.list.map((o) => [o.room, o.floor, o.numbers])).toEqual([
      ["Ada Lovelace", 1, null],
      ["Alan Turing", 2, { expected: 12, present: null }],
    ]);
  });
  it("goes by the moment picked, and takes no other day's numbers", () => {
    const l = lessonsNow(items, new Date("2026-12-16T09:30:00+04:00"), at("14:10"), floorOf, numbers)!;
    expect(l).toMatchObject({ day: "2026-12-16", minutes: 570, picked: true });
    expect(l.list.every((o) => o.numbers === null)).toBe(true);
  });
  it("leaves the shared lessons as they are", () => {
    lessonsNow(items, null, at("14:10"), floorOf, numbers);
    expect(onDay(items, "2026-12-15").some((l) => "floor" in l || "numbers" in l)).toBe(false);
  });
});

describe("countOf", () => {
  it("finds a group whatever its spaces", () =>
    expect(countOf({ day: "d", groups: { "A B": { expected: 1, present: 1 } } }, "d", " A   B ")).toEqual({ expected: 1, present: 1 }));
  it("has nothing where nothing is known", () => {
    expect(countOf(null, "d", "A")).toBeNull();
    expect(countOf({ day: "d", groups: {} }, "d", "A")).toBeNull();
  });
});

describe("onAndSoon", () => {
  const names = (l: MapLesson[]): string[] => l.map((o) => o.room);
  it("puts the one that ends first first, then by the room", () =>
    expect(names(onAndSoon({ minutes: 600, list: [lesson("C", 540, 660), lesson("B", 550, 660), lesson("A", 560, 700), lesson("D", 500, 600)] }).now)).toEqual(["B", "C", "A"]));
  it("takes a lesson from its first minute, not at its last", () => {
    expect(names(onAndSoon({ minutes: 600, list: [lesson("A", 600, 660)] }).now)).toEqual(["A"]);
    expect(names(onAndSoon({ minutes: 660, list: [lesson("A", 600, 660)] }).now)).toEqual([]);
  });
  it("looks two hours ahead, one lesson a room, none for a room taken now", () => {
    const { next } = onAndSoon({
      minutes: 600,
      list: [lesson("A", 540, 660), lesson("A", 670, 700), lesson("B", 610, 650), lesson("B", 660, 700), lesson("C", 720, 780), lesson("D", 721, 780)],
    });
    expect(next.map((l) => [l.room, l.from])).toEqual([["B", 610], ["C", 720]]);
  });
  it("shows five at most", () =>
    expect(onAndSoon({ minutes: 600, list: [..."ABCDEFG"].map((r) => lesson(r, 610, 700)) }).next).toHaveLength(5));
});

describe("nextLessonOf", () => {
  const items = [item("Hall", "1", "10:00", "11:00"), item("Hall", "2", "12:00", "13:00")];
  it("is the first to begin after the moment", () => {
    expect(nextLessonOf(items, "Hall", at("10:00"))?.group).toBe("2");
    expect(nextLessonOf(items, "Hall", at("09:59"))?.group).toBe("1");
  });
  it("is null when there is none, or no schedule", () => {
    expect(nextLessonOf(items, "Hall", at("12:00"))).toBeNull();
    expect(nextLessonOf(items, "Kitchen", at("09:00"))).toBeNull();
    expect(nextLessonOf(null, "Hall", at("09:00"))).toBeNull();
  });
});
