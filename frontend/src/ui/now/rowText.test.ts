import { describe, expect, it } from "vitest";
import { groupText, passed, rowKeys, teacherOf, whenText } from "./rowText";

const at = { from: 600, to: 690 },
  of = (teacher: string, group: string, expected: number | null = null, present: number | null = null) => ({
    teacher,
    group,
    numbers: { expected, present },
  });

describe("a lesson's row", () => {
  it("says till when, in how long, at what time", () => {
    expect(whenText(at, true, 610)).toBe("до 11:30");
    expect(whenText(at, false, 541)).toBe("через 59 мин");
    expect(whenText(at, false, 540)).toBe("в 10:00");
  });
  it("names the group after the teacher's button, and who came only while it is on", () => {
    expect(groupText(of("Ани  Саргсян", " AI-1 ", 12, 9), true)).toBe(" · AI-1 · 9/12");
    expect(groupText(of("Ани Саргсян", "AI-1", 12, 9), false)).toBe(" · AI-1");
    expect(groupText(of("Ани Саргсян", "AI-1", 12), true)).toBe(" · AI-1 · ?/12");
    expect(groupText(of("Ани Саргсян", "AI-1"), true)).toBe(" · AI-1");
    expect(groupText(of("Ани Саргсян", ""), true)).toBe("");
    expect(groupText({ teacher: "Students", group: "AI-1", numbers: null }, true)).toBe("AI-1");
  });
  it("has no button for the schedule's word for nobody", () => {
    expect(teacherOf({ teacher: "Students" })).toBe("");
    expect(teacherOf({ teacher: " Ани  Саргсян " })).toBe("Ани Саргсян");
  });
  it("has a key of its own, the same lesson twice in the schedule too", () => {
    const l = { room: "Alan Turing", from: 780, group: "AI-1" },
      other = { ...l, room: "Ada Lovelace" };
    expect(new Set(rowKeys([l, other, l, { ...l }])).size).toBe(4);
    // (the row stays the one it was when another before it is over)
    expect(rowKeys([other, l])[1]).toBe(rowKeys([l])[0]);
  });
  it("fills its bar from the lesson's beginning to its end", () => {
    expect([600, 645, 690, 700].map((m) => passed(at, m))).toEqual([0, 50, 100, 100]);
    expect(passed({ from: 600, to: 600 }, 600)).toBe(0);
  });
});
