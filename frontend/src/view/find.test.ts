import { describe, expect, it } from "vitest";
import type { FloorNo } from "../config/types";
import type { FloorModel } from "../office/types";
import type { Person, SimFloor } from "../sim/types";
import { find, findables, type Found } from "./find";

const person = (o: Partial<Person>): Person => ({ staff: null, realName: null, person: "", color: "#123456", ...o }) as Person;
const floor = (n: FloorNo, rooms: [string, string?][], robots: Person[] = []): SimFloor =>
  ({ n, L: { rooms: rooms.map(([name, color = ""]) => ({ name, color })) } as unknown as FloorModel, robots }) as unknown as SimFloor;
const room = (name: string): Found => ({ kind: "room", name, sub: "", color: "", go: { room: name, floor: 1 } });
const names = (l: readonly Found[]): string[] => l.map((o) => o.name);

describe("findables", () => {
  it("has the rooms of both floors, each name once, then the people: floor 1, the stairs, floor 2", () => {
    const all = findables({
      floors: {
        1: floor(1, [["Hall", "#aabbcc"], ["Hall"], [""], ["Work Space"]], [
          person({ teacher: true, realName: "Ани", person: "Ани" }),
          person({ person: "Студент" }),
          person({ teacher: true, realName: "Нет", person: "Нет", gone: true }),
        ]),
        2: floor(2, [["Work Space"], ["Alan Turing"]], [person({ staff: { id: "s", name: "Нарек", role: "HR" } }), person({ teacher: true, realName: "Ани", person: "Ани" })]),
      },
      flyers: [person({ lessonTeacher: true, person: "Давид", lesson: "Alan Turing" })],
    });
    expect(names(all)).toEqual(["Hall", "Work Space", "Alan Turing", "Ани", "Давид", "Нарек"]);
    expect(all.map((o) => o.sub)).toEqual(["комната · 1 этаж", "комната · 1 этаж", "комната · 2 этаж", "учитель", "учитель · ведёт Alan Turing", "HR"]);
    expect(all.map((o) => o.color)).toEqual(["#aabbcc", "#818cf8", "#818cf8", "#123456", "#123456", "#34d399"]);
    expect(all[2]!.go).toEqual({ room: "Alan Turing", floor: 2 });
  });
  it("says who the visitor is", () =>
    expect(findables({ floors: { 1: floor(1, [], [person({ me: true, person: "Ани С" })]), 2: floor(2, []) }, flyers: [] })[0]).toMatchObject({ kind: "person", name: "Ани С", sub: "это вы" }));
});

describe("find", () => {
  const all = [room("Ada Lovelace"), room("Hall"), room("Vardan Grigoryan"), room("Darth Vader"), { ...room("Артём Лазарев"), kind: "person" as const }];
  it("puts the words that begin so before those that have it inside", () => {
    expect(names(find(all, "va"))).toEqual(["Vardan Grigoryan", "Darth Vader"]);
    expect(names(find(all, "a"))).toEqual(["Ada Lovelace", "Hall", "Vardan Grigoryan", "Darth Vader"]);
    expect(names(find(all, "l"))).toEqual(["Ada Lovelace", "Hall"]);
  });
  it("takes ё for е, whatever the case and the spaces round it", () => {
    expect(names(find(all, " АРТЕМ "))).toEqual(["Артём Лазарев"]);
    expect(names(find(all, "артём"))).toEqual(["Артём Лазарев"]);
  });
  it("shows the first rooms while nothing is typed", () => {
    expect(names(find(all, "  "))).toEqual(["Ada Lovelace", "Hall", "Vardan Grigoryan", "Darth Vader"]);
    expect(find(Array.from({ length: 12 }, (_, k) => room(`R${k}`)), "")).toHaveLength(8);
  });
  it("shows eight at most, or nothing", () => {
    expect(names(find(Array.from({ length: 12 }, (_, k) => room(`R${k}`)), "r"))).toEqual(["R0", "R1", "R2", "R3", "R4", "R5", "R6", "R7"]);
    expect(find(all, "zz")).toEqual([]);
  });
});
