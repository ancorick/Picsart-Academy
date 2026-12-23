import { expect, test } from "vitest";
import type { ScheduleItem } from "../config/schedule";
import { SimClock } from "./clock";
import { floorOf } from "./fixtures/watch";
import { hashString } from "./rng";
import { teachersOf } from "./roster";

const item = (teacher: string, roomName: string, endDate = "2027-03-01T12:00:00Z"): ScheduleItem => ({
  ...{ _id: teacher + roomName, roomName, roomType: "", group: "G", teacher, startDate: "2026-09-01T10:00:00Z", endDate },
  ...{ repeatDays: ["Mon"], isOneTime: false, studentEmployment: "Lesson" },
});

test("the teachers of each floor: at home first, then the busiest, then by name; a tie is the lower floor's", () => {
  const items = [
    item("Vardan Grigoryan", "Alan Turing", "2020-01-01T00:00:00Z"), // (over long ago: still at home in their room)
    ...["Zed Z", "Zed Z", "Ann A", "Bob  B "].map((t) => item(t, "Ada Lovelace")),
    item("Ann A", "Alan Turing"), // a tie
    ...["Cat C", "Cat C"].map((t) => item(t, "Donald Knuth")),
    item("Cat C", "Ada Lovelace"),
    item("Students", "Ada Lovelace"),
    item("Past P", "Ada Lovelace", "2026-12-22T10:00:00Z"),
    item("Last Day", "Alan Turing", "2026-12-23T01:00:00Z"),
    item("Else Where", "No Such Room"),
    item("", "Ada Lovelace"),
  ];
  expect(teachersOf(items, "2026-12-23", { 1: floorOf(1), 2: floorOf(2) })).toEqual({
    1: { names: ["Vardan Grigoryan", "Ann A", "Zed Z", "Bob B"], homes: ["Vardan Grigoryan"] },
    2: { names: ["Cat C", "Last Day"], homes: [] },
  });
});

test("the hash is the old one", () => {
  expect([hashString("student-1"), hashString("PA-1student-3")]).toEqual([2762408754, 3565402663]);
});

test("the clock: five steps at most, never back", () => {
  const world = { time: 0, step: () => void (world.time += 100) },
    clock = new SimClock(world);
  expect([clock.advance(0.05), clock.advance(0.06), clock.advance(3), clock.advance(-1), clock.advance(NaN)]).toEqual([0, 1, 5, 0, 0]);
  let last = clock.renderTime;
  for (const d of [0.016, 0.3, 0.001, 7, 0.016, 0.016]) {
    clock.advance(d);
    expect(clock.renderTime).toBeGreaterThanOrEqual(last);
    expect(clock.alpha).toBeLessThan(1);
    last = clock.renderTime;
  }
});
