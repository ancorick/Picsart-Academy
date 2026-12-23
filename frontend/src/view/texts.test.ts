import { describe, expect, it } from "vitest";
import type { Room } from "../office/types";
import { type Body, type Lesson, type Person, POSE } from "../sim/types";
import { cardRows, type CardFacts, countIn, doing, floorName, peopleCount, personPlate, plateTag, tipOf } from "./texts";

const body = (pose: Body["pose"] = POSE.stand): Body => ({ floor: 1, i: 0, j: 0, z: 0, s: 0, way: 0, gone: 0, pose });
function person(more: Partial<Person> = {}): Person {
  return {
    uid: 0, id: "p", born: 1, no: 0, person: "", color: "", wear: [], teacher: false, worker: false, me: false, guest: "", of: 1, base: 0,
    realName: null, staff: null, post: null, was: body(), now: body(), room: "k", place: null, sitAt: null, bench: -1,
    moving: false, path: new Float64Array(0), pathN: 0, pathAt: 0, pathRev: 0, speed: 0, why: "", wait: 0, cup: false, lesson: null,
    lessonId: "", lessonTeacher: false, absent: false, gone: false, yields: false, leaving: false, trip: false, called: false, turnBack: false,
    fresh: false, ...more,
  };
}
const names: Record<string, string> = { k: "Kitchen", l: "Laguna", bare: "" };
const rooms = (id: string): Room | undefined => (id in names ? ({ id, name: names[id]! } as Room) : undefined);
const place = (room: string): NonNullable<Person["place"]> => ({
  id: 0, kind: "stand", room, i: 0, j: 0, flip: false, back: false, teacher: false, standing: true, sofa: false, laptops: [],
});

describe("a person's words", () => {
  it("says what they do", () => {
    expect(doing(person(), rooms)).toBe("Kitchen");
    expect(doing(person({ room: "" }), rooms)).toBe("");
    expect(doing(person({ moving: true, place: place("l") }), rooms)).toBe("идёт в Laguna");
    expect(doing(person({ moving: true, place: place("k") }), rooms)).toBe("идёт");
    expect(doing(person({ moving: true, place: place("bare"), lesson: "x" }), rooms)).toBe("идёт");
    expect(doing(person({ lesson: "x", sitAt: place("k") }), rooms)).toBe("на уроке");
    expect(doing(person({ sitAt: place("k") }), rooms)).toBe("сидит");
  });

  it("puts who before it, unless their name is over them already", () => {
    const p = person();
    expect(personPlate(p, rooms)).toBe("Студент · Kitchen");
    p.moving = true;
    expect(personPlate(p, rooms)).toBe("Студент · идёт");
    p.moving = false;
    p.room = "";
    expect(personPlate(p, rooms)).toBe("Студент");
    expect(personPlate(person({ teacher: true }), rooms)).toBe("Учитель · Kitchen");
    expect(personPlate(person({ teacher: true, realName: "Анна", person: "Анна" }), rooms)).toBe("Kitchen");
    expect(personPlate(person({ me: true, person: "Я Сам", room: "" }), rooms)).toBe("");
    expect(personPlate(person({ worker: true, person: "Клинер" }), rooms)).toBe("Клинер · Kitchen");
    expect(personPlate(person({ staff: { id: "s", name: "Офис", role: "Персонал" } }), rooms)).toBe("Офис · Kitchen");
  });

  it("labels the one under the pointer", () => {
    expect(tipOf(person({ lesson: "x", moving: true }), rooms)).toEqual({ dot: "#818cf8", title: "Студент", text: "Kitchen · на уроке · идёт" });
    expect(tipOf(person({ teacher: true }), rooms)).toEqual({ dot: "#f59e0b", title: "Учитель", text: "Kitchen" });
    expect(tipOf(person({ teacher: true, color: "#123456", realName: "Анна", person: "Анна" }), rooms)).toMatchObject({ dot: "#123456", title: "Анна" });
    expect(tipOf(person({ worker: true, person: "Техник" }), rooms)).toMatchObject({ dot: "#818cf8", title: "Техник" });
    expect(tipOf(person({ me: true, person: "Я Сам", color: "#6366f1" }), rooms)).toEqual({ dot: "#6366f1", title: "Я Сам", text: "это вы · Kitchen" });
    expect(tipOf(person({ staff: { id: "s", name: "Офис", role: "Персонал" }, moving: true }), rooms)).toEqual({ dot: "#34d399", title: "Офис", text: "Персонал · Kitchen" });
    expect(tipOf(person({ staff: { id: "s", name: "Офис", role: "Персонал" }, room: "" }), rooms).text).toBe("Персонал");
  });
});

describe("plates", () => {
  it("tags a room with a lesson", () => {
    expect([plateTag({ to: 690 }), plateTag({ to: 545 }), plateTag({ to: 690 }), plateTag(undefined)]).toEqual(["до 11:30", "до 09:05", "до 11:30", ""]);
  });
  it("counts who is in the building by floors", () => {
    expect([floorName(2), peopleCount(48)]).toEqual(["2 этаж", "48 чел."]);
    expect(countIn([person(), person({ gone: true }), person({ absent: true }), person({ now: body(POSE.out) }), person({ moving: true })])).toBe(2);
  });
});

describe("the card of a room", () => {
  const lesson: Lesson = { room: "Alan Turing", roomType: "Classroom", kind: "Lesson", group: " SMM 12 ", teacher: "Анна П. ", from: 600, to: 690, once: false };
  const none: CardFacts = { lesson: null, next: null, inside: { student: 0, teacher: 0, staff: 0 }, minute: 630 };
  const text = (plan: string, f: Partial<CardFacts>): string[] =>
    cardRows({ name: "Alan Turing", plan }, { ...none, ...f }).rows.map((r) => (r.kind === "rule" ? "-" : r.text));

  it("tells of the lesson on", () => {
    expect(text("Аудитория 3", { lesson: { ...lesson, expected: 12, present: 9 }, inside: { student: 21, teacher: 1, staff: 2 } })).toEqual([
      "Аудитория 3", "-", "Идёт урок · 10:00–11:30", "SMM 12", "Учитель: Анна П.", "Пришли 9 из 12",
      "Сейчас внутри: 21 студент, 1 учитель, 2 сотрудника",
    ]);
    expect(text("Alan Turing", { lesson: { ...lesson, group: "", teacher: "", expected: 12 } })).toEqual([
      "-", "Идёт урок · 10:00–11:30", "Пришли 12 из 12", "Сейчас внутри: никого",
    ]);
  });
  it("or of the next one", () => {
    expect(text("", { next: { from: 840, group: " A 1", teacher: "Б" } })).toEqual(["-", "Свободна · следующий урок в 14:00", "A 1 · Б", "Сейчас внутри: никого"]);
    expect(text("", { next: { from: 840, group: "", teacher: "Б" } })).toEqual(["-", "Свободна · следующий урок в 14:00", "Сейчас внутри: никого"]);
    expect(text("", { inside: { student: 5, teacher: 0, staff: 0 } })).toEqual(["-", "Сейчас внутри: 5 студентов"]);
  });
  it("shows how much of it has gone", () => {
    const done = (minute: number): number | null => cardRows({ name: "", plan: "" }, { ...none, lesson, minute }).done;
    expect([done(600), done(645), done(690), done(700)]).toEqual([0, 0.5, 1, 1]);
    expect(cardRows({ name: "", plan: "" }, none).done).toBeNull();
  });
});
