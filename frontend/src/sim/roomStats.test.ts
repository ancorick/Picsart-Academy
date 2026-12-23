import { describe, expect, it } from "vitest";
import type { FloorModel, Room } from "../office/types";
import { insideOf, roomStats, whoOf } from "./roomStats";
import { POSE, type Lesson, type Person, type SimFloor } from "./types";

const room = (id: string, name: string): Room => ({ id, name }) as Room;
let uid = 0;
const person = (o: Partial<Person>): Person =>
  ({ uid: uid++, no: uid, person: "", room: "", staff: null, realName: null, now: { pose: POSE.stand }, ...o }) as Person;
const rooms = [room("hall-1", "Hall"), room("hall-2", "Hall"), room("ada", "Ada Lovelace"), room("void", "")];
const lesson: Lesson = { room: "Ada Lovelace", roomType: "Classroom", kind: "", group: "AI-2", teacher: "Давид", from: 600, to: 700, once: false };

function floorOf(robots: Person[], students: Person[] = [], absent: Person[] = []): SimFloor {
  return {
    n: 1,
    L: { rooms, byId: new Map(rooms.map((r) => [r.id, r])) } as unknown as FloorModel,
    robots,
    live: new Map(students.length + absent.length ? [["Ada Lovelace", { lesson, students, absent, teacher: null }]] : []),
    roomAt: () => null,
  };
}

describe("whoOf", () => {
  it("calls the staff and the workers by their names, with what they do", () => {
    expect(whoOf(person({ staff: { id: "s", name: "Нарек", role: "Администратор" } }))).toEqual({ kind: "staff", name: "Нарек", role: "Администратор" });
    expect(whoOf(person({ worker: true, person: "Клинер" }))).toEqual({ kind: "staff", name: "Клинер", role: "Клинер" });
  });
  it("calls a teacher by name once there is one, else by number", () => {
    expect(whoOf(person({ teacher: true, realName: "Ани", person: "Ани", no: 3 })).name).toBe("Ани");
    expect(whoOf(person({ teacher: true, person: "t", no: 3 }))).toEqual({ kind: "teacher", name: "Учитель 3" });
    expect(whoOf(person({ lessonTeacher: true, person: "Мариам", no: 9 }))).toEqual({ kind: "teacher", name: "Мариам" });
  });
  it("calls a student by number, the visitor by their name", () => {
    expect(whoOf(person({ no: 12, person: "x" }))).toEqual({ kind: "student", name: "Студент 12" });
    expect(whoOf(person({ me: true, person: "Ани С" }))).toEqual({ kind: "student", name: "Ани С" });
  });
});

describe("roomStats", () => {
  it("counts a room of several pieces once, in the plan's order", () => {
    const s = roomStats(floorOf([person({ room: "hall-1" }), person({ room: "hall-2", teacher: true }), person({ room: "ada", worker: true })]));
    expect(s.rooms.map((r) => [r.name, r.n, r.student, r.teacher, r.staff])).toEqual([
      ["Hall", 2, 1, 1, 0],
      ["Ada Lovelace", 1, 0, 0, 1],
    ]);
    expect(s).toMatchObject({ n: 1, inside: 3, away: 0 });
  });
  it("leaves out who has left the building, and counts them as away", () => {
    const s = roomStats(floorOf([person({ room: "ada", gone: true }), person({ room: "void" })]));
    expect(s).toMatchObject({ inside: 1, away: 1 });
    expect(s.rooms.every((r) => r.n === 0)).toBe(true);
  });
  it("tells a lesson's students from those in the room already", () => {
    const there = person({ room: "ada", lesson: "Ada Lovelace" }),
      coming = person({ room: "hall-1", lesson: "Ada Lovelace" }),
      teacher = person({ room: "ada", lesson: "Ada Lovelace", lessonTeacher: true });
    const ada = roomStats(floorOf([there, coming, teacher], [there, coming], [person({})])).rooms[1]!;
    expect(ada).toMatchObject({ n: 2, there: 1, lesson: { group: "AI-2", teacher: "Давид", from: 600, to: 700, came: 2, absent: 1 } });
  });
});

describe("insideOf", () => {
  it("counts who is seen there, the workers among the staff", () =>
    expect(
      insideOf(
        floorOf([
          person({ room: "hall-1" }),
          person({ room: "hall-2", worker: true }),
          person({ room: "hall-1", gone: true }),
          person({ room: "hall-1", now: { pose: POSE.out } as Person["now"] }),
          person({ room: "ada" }),
        ]),
        "Hall",
      ),
    ).toEqual({ student: 1, teacher: 0, staff: 1 }));
});
