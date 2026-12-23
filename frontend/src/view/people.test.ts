import { describe, expect, it } from "vitest";
import { namedTeacher, nameOfPerson } from "./people";

const person = (o: Partial<Parameters<typeof nameOfPerson>[0]>): Parameters<typeof nameOfPerson>[0] => ({
  staff: null,
  me: false,
  guest: "",
  lessonTeacher: false,
  person: "",
  ...o,
});

describe("nameOfPerson", () => {
  it("gives the staff's own name before any other", () =>
    expect(nameOfPerson(person({ staff: { id: "s1", name: "Нарек", role: "HR" }, person: "Студент", me: true }))).toBe("Нарек"));
  it("names the visitor's own person", () => expect(nameOfPerson(person({ me: true, person: "Ани С" }))).toBe("Ани С"));
  it("names whoever holds a lesson", () =>
    expect(nameOfPerson(person({ lessonTeacher: true, person: "Мариам" }))).toBe("Мариам"));
  it("has no name for a student or a worker", () => expect(nameOfPerson(person({ person: "Клинер" }))).toBe(""));
});

describe("namedTeacher", () => {
  it("is not the visitor and not the staff", () => {
    expect(namedTeacher(person({ me: true, person: "Ани" }))).toBe(false);
    expect(namedTeacher(person({ staff: { id: "s", name: "Н", role: "" } }))).toBe(false);
  });
});
