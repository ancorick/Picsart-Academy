import { describe, expect, it } from "vitest";
import type { MapLesson } from "../../sim/lessonsNow";
import type { RoomStat } from "../../sim/roomStats";
import { byLife, byRoom, countText, people, stateOf, whoText, whyText } from "./logText";

const room = (name: string, n: number, on = false): RoomStat => ({
  ...{ name, n, student: 0, teacher: 0, staff: 0, there: 0 },
  lesson: on ? { group: "", teacher: "", from: 0, to: 1, came: 0, absent: 0 } : null,
});
const lesson = (name: string, floor: 1 | 2, from: number, to: number): MapLesson => ({
  ...{ room: name, floor, from, to, roomType: "", kind: "", group: "", teacher: "", once: false, numbers: null },
});

describe("the logs' words", () => {
  it("counts people", () => {
    expect([1, 3, 11, 91].map(people)).toEqual(["1 человек", "3 человека", "11 человек", "91 человек"]);
    expect(whoText({ teacher: 1, student: 22, staff: 5 })).toBe("1 учитель · 22 студента · 5 сотрудников");
    expect(whoText({ teacher: 0, student: 0, staff: 0 })).toBe("");
  });
  it("puts the rooms with lessons first, then the fuller, then by name", () => {
    const list = [room("Hall", 2), room("Turing", 0, true), room("Sirius", 5), room("Ada", 2)];
    expect(list.sort(byLife).map((r) => r.name)).toEqual(["Turing", "Sirius", "Ada", "Hall"]);
  });
  it("tells a lesson's state, ends not included", () => {
    expect([599, 600, 689, 690].map((m) => stateOf({ from: 600, to: 690 }, m))).toEqual(["next", "now", "now", "past"]);
  });
  it("says how many came only of a lesson on now", () => {
    expect(countText({ expected: 12, present: 9 }, "now")).toBe(" · 9/12 студ.");
    expect(countText({ expected: 12, present: null }, "now")).toBe(" · 12 студ.");
    expect(countText({ expected: 12, present: 9 }, "past")).toBe(" · 12 студ.");
    expect(countText({ expected: null, present: 9 }, "now") + countText(null, "now")).toBe("");
  });
  it("lays the day out by rooms, floor by floor", () => {
    const days = byRoom([lesson("Turing", 2, 540, 600), lesson("Hall", 1, 550, 560), lesson("Turing", 2, 600, 660), lesson("Ada", 1, 700, 710)], 600);
    expect(days.map((d) => [d.room, d.floor, d.busy, d.lessons.length])).toEqual([
      ["Ada", 1, false, 1],
      ["Hall", 1, false, 1],
      ["Turing", 2, true, 2],
    ]);
  });
  it("gives no reason for a walk", () => {
    expect(whyText("lesson")).toBe(" · на урок");
    expect(whyText("walk") + whyText("")).toBe("");
  });
});
