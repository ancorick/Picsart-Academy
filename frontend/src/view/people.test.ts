import { describe, expect, it } from "vitest";
import { namedTeacher, nameOfPerson } from "./people";

const person = (o: Partial<Parameters<typeof nameOfPerson>[0]>): Parameters<typeof nameOfPerson>[0] => ({
  staff: null,
  me: false,
  guest: "",
  teacher: false,
  lessonTeacher: false,
  realName: null,
  person: "",
  ...o,
});

describe("nameOfPerson", () => {
  it("gives the staff's own name before any other", () =>
    expect(nameOfPerson(person({ staff: { id: "s1", name: "Нарек", role: "HR" }, person: "Студент", me: true }))).toBe("Нарек"));
  it("names the visitor's own person", () => expect(nameOfPerson(person({ me: true, person: "Ани С" }))).toBe("Ани С"));
  it("names a teacher only once the schedule has given them a name", () => {
    expect(nameOfPerson(person({ teacher: true, person: "teacher-1" }))).toBe("");
    expect(nameOfPerson(person({ teacher: true, realName: "Давид", person: "Давид" }))).toBe("Давид");
  });
  it("names whoever holds a lesson, a student standing in too", () =>
    expect(nameOfPerson(person({ lessonTeacher: true, person: "Мариам" }))).toBe("Мариам"));
  it("has no name for a student or a worker", () => expect(nameOfPerson(person({ person: "Клинер" }))).toBe(""));
});

describe("namedTeacher", () => {
  it("is not the visitor and not the staff", () => {
    expect(namedTeacher(person({ me: true, person: "Ани" }))).toBe(false);
    expect(namedTeacher(person({ staff: { id: "s", name: "Н", role: "" } }))).toBe(false);
  });
});
