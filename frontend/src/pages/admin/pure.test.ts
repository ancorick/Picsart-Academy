import { describe, expect, it } from "vitest";
import type { DayLesson } from "../../config/schedule";
import type { Course, Mark, Meta, Person } from "../../events/api/types";
import { countText, groupsOfDay, presentField } from "./attendance/mark";
import { splitName } from "./teachers/name";
import { draftOf, inputOf, roleName, rolesFor } from "./people/person";
import { left, matches, sayNote, stepMark } from "./say/say";

const person = (part: Partial<Person>): Person => ({
  id: "p",
  name: "Ани",
  kind: "staff",
  role: "hr",
  floor: null,
  email: "",
  note: "",
  active: true,
  source: "manual",
  externalId: null,
  updatedAt: "",
  ...part,
});

describe("say", () => {
  const now = Date.parse("2026-12-22T10:00:00Z"),
    after = (min: number): string => left(new Date(now + min * 60_000).toISOString(), now);
  it("the time left", () => {
    expect([-5, 0.2, 59, 60, 61, 119.6, 120].map(after)).toEqual([
      "1 мин",
      "1 мин",
      "59 мин",
      "1 ч",
      "1 ч 1 мин",
      "2 ч",
      "2 ч",
    ]);
  });
  it("the note", () => {
    const s = { name: "Ани", text: "", until: null, max: 80, hours: 2 },
      rest = " · Ани. До 80 знаков, держится 2 часа; на карте появится в течение минуты.";
    expect(sayNote({ ...s, name: "" })).toBe("Выберите, чья это надпись.");
    expect(sayNote(s)).toBe(`Сейчас надписи нет${rest}`);
    expect(sayNote(s, "Надпись убрана")).toBe(`Надпись убрана${rest}`);
    expect(sayNote({ ...s, text: "x", until: new Date(Date.now() + 1_800_000).toISOString() })).toBe(
      `Сейчас на карте, ещё 30 мин${rest}`,
    );
  });
  it("the names", () => {
    const all = ["Ани К.", "Анна", "Марк"].map(name => person({ name }));
    const names = (typed: string): string[] => matches(all, typed).map(p => p.name);
    expect(names(" ")).toHaveLength(3);
    expect(names("АН")).toEqual(["Ани К.", "Анна"]);
    expect(names("марк ")).toHaveLength(3); // somebody's whole name
    expect(names("х")).toEqual([]);
  });
  it("the arrows go round the ends", () => {
    expect([stepMark(-1, "ArrowDown", 3), stepMark(2, "ArrowDown", 3)]).toEqual([0, 0]);
    expect([stepMark(-1, "ArrowUp", 3), stepMark(0, "ArrowUp", 3), stepMark(2, "ArrowUp", 3)]).toEqual([2, 2, 1]);
    expect([stepMark(-1, "ArrowUp", 0), stepMark(-1, "ArrowDown", 0)]).toEqual([-1, -1]);
  });
});

describe("attendance", () => {
  const mark = (part: Partial<Mark>): Mark => ({
    expected: 3,
    enrolled: 3,
    present: 3,
    absent: [],
    marked: true,
    markedBy: "",
    markedAt: null,
    group: "g",
    date: "2026-12-22",
    roster: ["a", "b", "c"].map(id => person({ id, kind: "student" })),
    ...part,
  });
  it("one's groups of the day, by the first lesson", () => {
    const lesson = (group: string, from: number): DayLesson => ({
      room: "Turing",
      roomType: "Classroom",
      kind: "Lesson",
      group,
      teacher: "",
      from,
      to: from + 60,
      once: false,
    });
    const mine = ["[1] AI", "[2] QA"].map(key => ({ key }) as Course);
    const got = groupsOfDay(mine, [
      lesson("[2] QA", 600),
      lesson("[1]  AI", 660),
      lesson("", 700),
      lesson("[3] X", 720),
      lesson("[1] AI", 900),
    ]);
    expect([...got].map(([k, l]) => [k, l.from])).toEqual([
      ["[2] QA", 600],
      ["[1] AI", 660],
    ]);
  });
  it("the words", () => {
    expect(countText(mark({ present: 2 }))).toBe("Присутствуют 2 из 3");
    expect(countText(mark({ marked: false }))).toBe("Присутствуют 3 из 3 (не отмечено: считаются все)");
    expect(countText(mark({ expected: null, present: null }))).toBe(
      "Число студентов группы не задано (вкладка «Курсы»)",
    );
  });
  it("the number is shown only when it is not what the list gives", () => {
    expect(presentField(mark({ marked: false }))).toBe("");
    expect(presentField(mark({}))).toBe(""); // all here: "3" would be sent back and win over the next tick taken off
    expect(presentField(mark({ absent: ["a"], present: 2 }))).toBe("");
    expect(presentField(mark({ absent: ["a"], present: 1 }))).toBe("1");
    expect(presentField(mark({ present: 0 }))).toBe("0");
    expect(presentField(mark({ roster: [], present: 3 }))).toBe("3");
    expect(presentField(mark({ expected: null, present: null }))).toBe("");
  });
});

describe("people", () => {
  const meta: Meta = {
    kinds: { staff: "Персонал", teacher: "Учитель", student: "Студент" },
    roles: { director: "Директор", hr: "HR" },
    demo: false,
  };
  it("a role nobody named is kept", () => {
    const p = person({ role: "chef", floor: 2 });
    expect(roleName(p, meta)).toBe("chef");
    expect(rolesFor("chef", meta).at(-1)).toEqual(["chef", "chef"]);
    expect(rolesFor("hr", meta)).toHaveLength(2);
    expect(inputOf(draftOf(p, "teacher", meta))).toMatchObject({ kind: "staff", role: "chef", floor: 2 });
  });
  it("a new one is of the filter's kind", () => {
    expect(inputOf(draftOf(null, "student", meta))).toEqual({
      name: "",
      kind: "student",
      role: "student",
      floor: null,
      email: "",
      note: "",
      active: true,
    });
    expect(draftOf(null, "staff", meta).role).toBe("director");
  });
});

it("a name typed whole is the name and the rest", () => {
  expect(splitName("  Hayk   Darbinyan ")).toEqual({ first: "Hayk", last: "Darbinyan" });
  expect(splitName("Мария де ла Крус")).toEqual({ first: "Мария", last: "де ла Крус" });
  expect(splitName("Nuard").last).toBe("");
});
