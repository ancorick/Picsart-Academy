// The life of the building as a whole: long runs of both floors with everything that comes and goes, every step of
// everybody looked at (fixtures/watch.ts). The numbers are the old site's (docs/port/11-sim.md).
import { describe, expect, test } from "vitest";
import type { FloorNo } from "../config/types";
import { fixtureFloor } from "./fixtures";
import { DOOR, SOFA, Watch, floorOf, lesson, lessonsOf } from "./fixtures/watch";
import { createOfficeSim } from "./office";
import { stairsEnd } from "./stairs";
import { type Lesson, type LifeEvent, type OfficeSim, type Person, POSE, type SimOptions } from "./types";

const make = (o: Partial<SimOptions> = {}): OfficeSim => createOfficeSim({ floors: { 1: floorOf(1), 2: floorOf(2) }, seed: 1, ...o });
/** as after the intro: everybody is seen, all is walked */
function alive(o: Partial<SimOptions> = {}, before?: (sim: OfficeSim) => void): { sim: OfficeSim; watch: Watch } {
  const sim = make(o);
  before?.(sim);
  sim.seen();
  return { sim, watch: new Watch(sim) };
}
const roomOf = (sim: OfficeSim, p: Person): string => (p.now.floor && sim.floors[p.now.floor].L.byId.get(p.room)?.name) || "";
const rests = (p: Person): boolean => !p.moving && !p.gone && p.now.floor !== 0;
const who = (sim: OfficeSim, id: string, born: FloorNo = 1): Person => sim.people.find((p) => p.id === id && p.born === born)!;
const names = (n1: string[], n2: string[]) => ({ 1: { names: n1 }, 2: { names: n2 } });
function heard(sim: OfficeSim, p: () => Person | null | undefined): string[] {
  const said: string[] = [];
  sim.onEvent((n: FloorNo, e: LifeEvent) => void (e.who === p() && said.push(`${n} ${e.type} ${e.from} > ${e.to} ${e.why}`)));
  return said;
}

describe("the people", () => {
  const sim = make();
  test("as many as there were, each on their floor", () => {
    expect(sim.people.length).toBe(103);
    expect(sim.people.map((p) => p.uid)).toEqual(sim.people.map((_, k) => k));
    for (const [n, all, teachers, workers] of [[1, 55, 8, 4], [2, 48, 5, 3]] as const) {
      const { robots } = sim.floors[n];
      expect([robots.length, robots.filter((p) => p.teacher).length, robots.filter((p) => p.worker).length]).toEqual([all, teachers, workers]);
    }
  });
  test("the teachers are dressed, as at every visit; nobody else is", () => {
    for (const p of sim.people) expect(p.wear.length > 0, p.id).toBe(p.teacher);
    expect(who(sim, "teacher-2", 2).wear).toEqual(["denim-jacket:sky", "curls:white"]);
    expect(make({ wearAll: ["cap:red"] }).people.every((p) => p.wear.join() === "cap:red")).toBe(true);
  });
  test("a teacher's clothes fit the name they are shown by, whoever gives the lesson", () => {
    const s = make(),
      hers = (p: Person) => p.wear.some((w) => /^(skirt|heart|wings|bangs):|:(pink|rose)$/.test(w)),
      t = who(s, "teacher-8");
    expect(hers(t)).toBe(false);
    const all = (name: string) => Array.from({ length: 8 }, (_, k) => `${name} ${k}`);
    s.setTeachers(names(all("Hayk"), []));
    expect(t.person).toMatch(/^Hayk/);
    expect(hers(t)).toBe(false);
    s.setTeachers(names(all("Tamara"), []));
    expect(t.person).toMatch(/^Tamara/);
    expect(hers(t)).toBe(true);
    // a lesson of somebody not on the map: one of them, or a student, bears that name for it
    const rooms = [...new Set(s.floors[1].L.rooms.map((r) => r.name))].slice(0, 11);
    s.setLessons(lessonsOf(...rooms.map((r, k) => lesson(r, `G${k}`, `Armen ${k}`, { expected: 1 }))));
    s.step();
    const leads = s.people.filter((p) => p.lessonTeacher);
    expect(leads.length).toBeGreaterThanOrEqual(rooms.length);
    expect(leads.some((p) => !p.teacher)).toBe(true);
    for (const p of leads) expect([p.person.slice(0, 5), p.wear.length > 0, hers(p)], p.id).toEqual(["Armen", true, false]);
    s.setLessons(lessonsOf());
    s.step();
    for (const p of s.people) expect(p.wear.length > 0, p.id).toBe(p.teacher);
    expect(hers(t)).toBe(true);
  });
  test("the office's staff and the resident by the sofa are there from the start", () => {
    const staff = sim.people.filter((p) => p.staff);
    expect(staff.map((p) => p.person).sort()).toEqual(["Rafayel Zakharyan", "Администратор", "Координатор", "Менеджер по обучению", "Методист"].sort());
    const { now } = staff.find((p) => p.post)!;
    expect(Math.hypot(now.i - SOFA[0], now.j - SOFA[1])).toBeLessThan(0.05);
    expect(Math.abs(now.way)).toBeLessThan(1e-9);
  });
  test("the group of a lesson is the same as on the old site", () => {
    const s = make();
    // (Rafayel's one is no student any more: as the old site, which had its staff by then)
    s.setLessons(lessonsOf(lesson("Ada Lovelace", "PA-1", "", { expected: 5 })));
    s.step();
    const group = s.floors[1].live.get("Ada Lovelace")!.students.map((p) => p.id),
      staff = new Set(s.people.filter((p) => p.staff && p.born === 1).map((p) => p.id)),
      gold = ["student-69", "student-79", "student-78", "student-61", "student-19"];
    expect(group.slice(0, gold.filter((id) => !staff.has(id)).length)).toEqual(gold.filter((id) => !staff.has(id)));
  });
});

describe("an hour without lessons", () => {
  const { sim, watch } = alive();
  let sit = 0,
    walk = 0,
    all = 0,
    moves = 0,
    trips = 0,
    drift = 0;
  sim.onEvent((_, e) => {
    if (e.type !== "move") return;
    moves++;
    if (e.to.startsWith("лестница")) trips++;
  });
  watch.run(3600, () => {
    for (const p of sim.people) {
      all++;
      if (p.sitAt) sit++;
      if (p.moving) walk++;
    }
    for (const n of [1, 2] as const) drift = Math.max(drift, Math.abs(sim.floors[n].robots.length - (n === 1 ? 55 : 48)));
  });
  test("nobody teleports, walks through a wall or a thing, or takes another's place", () => expect(watch.faults).toEqual([]));
  test("they sit, stand and walk as much as they did", () => {
    expect(sit / all).toBeGreaterThan(0.68);
    expect(sit / all).toBeLessThan(0.82);
    expect(walk / all).toBeGreaterThan(0.1);
    expect(walk / all).toBeLessThan(0.25);
    expect(moves / 60).toBeGreaterThan(35);
    expect(moves / 60).toBeLessThan(95);
  });
  test("some take the stairs, and the floors stay about as full", () => {
    expect(trips).toBeGreaterThan(10);
    expect(drift).toBeLessThanOrEqual(6);
  });
  test("the resident never left", () => {
    const p = sim.people.find((q) => q.post)!;
    expect(Math.hypot(p.now.i - SOFA[0], p.now.j - SOFA[1])).toBeLessThan(0.05);
  });
});

describe("lessons", () => {
  test("fill at once by walking, keep their people, and empty when over", () => {
    const { sim, watch } = alive();
    watch.run(20);
    const on = lessonsOf(lesson("Ada Lovelace", "PA-1", "Ann A", { expected: 12 }), lesson("David Blackwell", "PA-2", "Bob B", { expected: 10 }), lesson("Alan Turing", "PA-3", "Cat C", { expected: 10 }), lesson("Claude Shannon", "PA-4", "Dan D", { expected: 9 }));
    sim.setLessons(on);
    watch.run(40);
    const at = (room: string) => (sim.floors[1].live.get(room) ?? sim.floors[2].live.get(room))!;
    const before = [...on.keys()].map((room) => at(room).students.map((p) => p.uid).join());
    for (const room of on.keys()) {
      const l = at(room);
      expect(l.students.length, room).toBe(on.get(room)!.expected);
      expect(l.teacher?.person, room).toBe(on.get(room)!.teacher);
      expect([...l.students, l.teacher!].filter((p) => roomOf(sim, p) !== room), room).toEqual([]);
      expect(l.students.filter((p) => p.moving), room).toEqual([]);
    }
    // nobody else stops in a room with a lesson, whatever the schedule is asked again
    const inside = new Map<Person, number>();
    watch.run(180, (s) => {
      if (s % 4 === 0) sim.setLessons(new Map(on));
      for (const p of sim.people) {
        const alien = rests(p) && on.has(roomOf(sim, p)) && p.lesson !== roomOf(sim, p);
        inside.set(p, alien ? (inside.get(p) ?? 0) + 1 : 0);
        if (inside.get(p)! > 4) watch.faults.push(`${p.id} stays at a lesson`);
      }
    });
    expect([...on.keys()].map((room) => at(room).students.map((p) => p.uid).join())).toEqual(before);
    const were = [...on.keys()].map((room) => [room, [...at(room).students, at(room).teacher!]] as const);
    sim.setLessons(new Map());
    watch.run(30);
    for (const [room, people] of were) expect(people.filter((p) => rests(p) && roomOf(sim, p) === room && !p.staff && p.why === "lesson"), room).toEqual([]);
    expect(sim.people.filter((p) => p.lesson !== null || p.lessonTeacher || p.lessonId)).toEqual([]);
    expect(watch.faults).toEqual([]);
  });

  test("one lesson right after another in the same room: who came before the chairs were free sits down when they are", () => {
    const { sim, watch } = alive();
    sim.setLessons(lessonsOf(lesson("Alan Turing", "PA-1", "Ann A", { expected: 10 })));
    watch.run(60);
    sim.setLessons(lessonsOf(lesson("Alan Turing", "PA-2", "Bob B", { from: 660, to: 720, expected: 10 })));
    watch.run(60);
    const l = sim.floors[2].live.get("Alan Turing")!;
    expect(l.students.length).toBe(10);
    expect(l.students.filter((p) => !p.sitAt || roomOf(sim, p) !== "Alan Turing")).toEqual([]);
    expect(watch.faults).toEqual([]);
  });

  test("before anybody is seen all are put at once", () => {
    const sim = make();
    sim.setLessons(lessonsOf(lesson("Ada Lovelace", "PA-1", "Ann A", { expected: 8, present: 6 })));
    sim.seen();
    const l = sim.floors[1].live.get("Ada Lovelace")!;
    expect([l.students.length, l.absent.length]).toEqual([6, 2]);
    for (const p of [...l.students, l.teacher!]) expect([rests(p), roomOf(sim, p)]).toEqual([true, "Ada Lovelace"]);
    for (const p of l.absent) expect([p.gone, p.now.pose]).toEqual([true, POSE.out]);
    for (const p of sim.people) if (p.lesson === null && !p.gone) expect(roomOf(sim, p)).not.toBe("Ada Lovelace");
  });

  test("more people than a room holds: nobody stands on another, and the floor short of students calls the other", () => {
    const { sim, watch } = alive();
    const rooms = ["Alan Turing", "Donald Knuth", "Claude Shannon", "William Shockley"];
    sim.setLessons(lessonsOf(lesson("Proxima", "PX", "Pam P", { expected: 14 }), ...rooms.map((room, k) => lesson(room, `G${k}`, `T${k}`, { expected: 11 }))));
    let called = 0;
    sim.onEvent((n, e) => void (n === 1 && e.why === "lesson" && e.to === "лестница, на 2 этаж" && called++));
    watch.run(150);
    expect(watch.faults).toEqual([]);
    expect(called).toBeGreaterThan(5);
    let short = 0;
    for (const { lesson: l, students } of sim.floors[2].live.values()) short += l.expected! - students.length;
    expect(short).toBeLessThanOrEqual(4);
    sim.setLessons(new Map());
    expect(watch.run(120).faults).toEqual([]);
  });

  test("the absent go out of the main door and come in at it again; from the second floor by the stairs", () => {
    const { sim, watch } = alive();
    const full = { a: lesson("Ada Lovelace", "PA-1", "Ann A", { expected: 6 }), b: lesson("Alan Turing", "PA-3", "Cat C", { expected: 6 }) },
      less = lessonsOf({ ...full.a, present: 5 }, { ...full.b, present: 5 });
    sim.setLessons(lessonsOf(full.a, full.b));
    watch.run(40);
    let low: Person | undefined, high: Person | undefined;
    const lowSaid = heard(sim, () => low),
      highSaid = heard(sim, () => high);
    sim.setLessons(less);
    sim.step();
    watch.look();
    low = sim.floors[1].live.get("Ada Lovelace")!.absent[0]!;
    high = sim.floors[2].live.get("Alan Turing")!.absent[0]!;
    watch.run(60);
    expect([low.gone, high.gone, high.of, high.now.pose]).toEqual([true, true, 2, POSE.out]);
    expect(sim.floors[2].robots).toContain(high);
    expect(lowSaid.filter((s) => s.includes(" out "))).toEqual(["1 out Hall >  absent"]);
    expect(highSaid.filter((s) => s.includes(" out "))).toEqual(["2 out Аудитория 22 >  absent", "1 out Hall >  absent"]);
    lowSaid.length = highSaid.length = 0;
    sim.setLessons(lessonsOf(full.a, full.b));
    watch.run(80);
    for (const p of [low, high]) expect([p.gone, p.absent, p.lesson !== null, rests(p), roomOf(sim, p)]).toEqual([false, false, true, true, p.lesson]);
    expect(lowSaid[0]).toBe("1 in  > Hall ");
    expect(highSaid[0]).toBe("1 in  > Hall ");
    expect(highSaid).toContain("1 move Hall > лестница, на 2 этаж absent");
    // the mark taken back half way: on the flight, on the first floor
    for (const wait of [4, 9, 14]) {
      sim.setLessons(less);
      watch.run(wait);
      sim.setLessons(lessonsOf(full.a, full.b));
      watch.run(70);
      const l = sim.floors[2].live.get("Alan Turing")!;
      expect(l.students.map((p) => roomOf(sim, p))).toEqual(Array(6).fill("Alan Turing"));
    }
    expect(watch.faults).toEqual([]);
  });
});

describe("teachers", () => {
  const { sim, watch } = alive({}, (s) => s.setTeachers(names(["Vardan Grigoryan", "Ann A", "Bob B"], ["Cat C", "Dan D"])));
  const named = (name: string): Person[] => sim.people.filter((p) => p.person === name);
  test("go where they like between lessons: over many rooms, the classrooms and the other floor too, whoever a room is named after", () => {
    const vardan = named("Vardan Grigoryan")[0]!,
      his = new Set<string>(),
      all = new Set<string>();
    let over = 0;
    watch.run(3600, () => {
      for (const p of sim.people) {
        if (!p.teacher || !rests(p)) continue;
        const room = roomOf(sim, p);
        if (p === vardan) his.add(room);
        all.add(room);
        if (p.of !== p.born) over++;
      }
    });
    expect(his.size).toBeGreaterThan(5);
    expect(all.has("Ada Lovelace")).toBe(true);
    expect(over).toBeGreaterThan(0);
    expect(watch.faults).toEqual([]);
  });
  test("go to the other floor for a lesson of theirs and are free after it, the name on one person all the way", () => {
    const [p] = named("Cat C") as [Person];
    const once = (): void => {
      if (named("Cat C").length !== 1) watch.faults.push("the name is on " + named("Cat C").length);
    };
    sim.setLessons(lessonsOf(lesson("Ada Lovelace", "PA-1", "Cat C ", { expected: 6 })));
    watch.run(80, once);
    expect([p.of, p.base, p.lesson, p.lessonTeacher, roomOf(sim, p)]).toEqual([1, 2, "Ada Lovelace", true, "Ada Lovelace"]);
    // (walks about in front of the class)
    const seen = new Set<string>();
    watch.run(200, () => (once(), rests(p) && seen.add(`${p.now.i},${p.now.j}`)));
    expect(seen.size).toBeGreaterThan(2);
    sim.setLessons(new Map());
    watch.run(300, once);
    expect([p.lesson, p.lessonTeacher, p.base]).toEqual([null, false, 2]);
    // a new list: who is still wanted keeps the name
    sim.setTeachers(names(["Ann A", "Eve E"], ["Cat C"]));
    expect(named("Cat C")).toEqual([p]);
    expect(named("Eve E").length).toBe(1);
    expect(named("Dan D").length + named("Bob B").length).toBe(0);
    expect(watch.run(60).faults).toEqual([]);
  });
});

describe("staff", () => {
  test("those of the list are people of their floor, those struck off it are plain again; the resident walks to a new post", () => {
    const { sim, watch } = alive();
    const was = new Set(sim.people.filter((p) => p.staff).map((p) => p.uid));
    sim.setStaff([{ id: "7", name: "Анна", role: "Куратор", floor: 2 }, { id: "8", name: "Rafayel Zakharyan", role: "CEO", floor: 1 }]);
    const staff = sim.people.filter((p) => p.staff);
    expect(staff.length).toBe(5);
    expect(staff.find((p) => p.staff!.id === "7")).toMatchObject({ person: "Анна", of: 2, staff: { role: "Куратор" } });
    expect(sim.people.filter((p) => p.person === "Rafayel Zakharyan").length).toBe(1);
    for (const p of sim.people) if (was.has(p.uid) && !p.staff) expect(p.person).toMatch(/^(Student|Студент)/);
    sim.setStaff([]);
    watch.run(60);
    const p = sim.people.find((q) => q.post)!;
    expect([p.person, rests(p)]).toEqual(["Rafayel Zakharyan", true]);
    expect(Math.hypot(p.now.i - SOFA[0], p.now.j - SOFA[1])).toBeLessThan(0.05);
    expect(watch.faults).toEqual([]);
  });
});

describe("the floor remade", () => {
  test("the same floor: nobody is moved, no lesson changes; a chair away: only its person gets up", () => {
    const { sim, watch } = alive();
    sim.setLessons(lessonsOf(lesson("Ada Lovelace", "PA-1", "Ann A", { expected: 8 })));
    watch.run(100);
    const at = (): string => sim.people.map((p) => `${p.uid} ${p.now.i} ${p.now.j} ${p.now.pose} ${p.lesson} ${p.lessonId} ${p.moving}`).join("\n");
    const before = at();
    sim.setFloor(fixtureFloor(1));
    expect(at()).toBe(before);
    watch.run(30);
    const p = sim.floors[1].robots.find((q) => q.sitAt && q.lesson === null && !q.staff && q.wait > 5)!,
      { i, j } = p.now,
      up = new Set(sim.floors[1].robots.filter((q) => q.sitAt && q.wait > 5 && q !== p));
    sim.setFloor(fixtureFloor(1, (o) => Math.hypot(o.i - i, o.j - j) < 0.35 && /place|chair/.test(o.piece)));
    watch.run(1);
    expect([p.moving, p.sitAt]).toEqual([true, null]);
    expect([...up].filter((q) => q.moving)).toEqual([]);
    watch.run(60);
    // back and forth while people are everywhere: on their way, at the stairs, on them
    for (let k = 0; k < 40; k++) {
      sim.setFloor(fixtureFloor(k % 2 ? 2 : 1));
      watch.run(3.7);
    }
    expect(watch.faults).toEqual([]);
  });
  test("a thing put across the stairs or a door: they live on, and nobody is moved", () => {
    const { sim, watch } = alive();
    const { objects } = floorOf(1),
      wall = objects.find((o) => o.solid && o.drawn)!,
      box = (ci: number, cj: number, L: number, D: number) => ({ ...wall, piece: "box", ci, cj, L, D });
    watch.run(60);
    sim.setFloor(fixtureFloor(1, undefined, [box(27.24, 27.6, 3, 3)]));
    watch.run(300);
    // (who stood where it was put comes out of it)
    expect(watch.faults.filter((s) => !s.includes("in a thing"))).toEqual([]);
    watch.faults.length = 0;
    sim.setFloor(floorOf(1));
    expect(watch.run(300).faults).toEqual([]);
  });
});

describe("a thing of the editor's in the way", () => {
  const box = (n: FloorNo, ci: number, cj: number, L: number, D: number) => ({ ...floorOf(n).objects.find((o) => o.solid && o.drawn)!, piece: "box", ci, cj, L, D });
  test("across the only door of a class: its people pass it there, not the wall", () => {
    const { sim, watch } = alive(),
      room = sim.floors[2].L.rooms.find((r) => r.name === "Alan Turing")!,
      across = room.doors.map((d) => {
        const alongJ = d.side === "i0" || d.side === "i1",
          i = d.side === "i0" ? room.i0 : d.side === "i1" ? room.i0 + room.w : room.i0 + d.at,
          j = d.side === "j0" ? room.j0 : d.side === "j1" ? room.j0 + room.d : room.j0 + d.at,
          wide = d.half * 2 + 1.5;
        return box(2, i, j, alongJ ? 1 : wide, alongJ ? wide : 1);
      });
    sim.setFloor(fixtureFloor(2, undefined, across));
    sim.setLessons(lessonsOf(lesson("Alan Turing", "PA-1", "Ann A", { expected: 8 })));
    watch.run(90);
    const l = sim.floors[2].live.get("Alan Turing")!;
    expect(l.students.filter((p) => roomOf(sim, p) !== "Alan Turing" || p.moving)).toEqual([]);
    sim.setLessons(new Map());
    watch.run(60);
    expect(l.students.filter((p) => rests(p) && roomOf(sim, p) === "Alan Turing")).toEqual([]);
    expect(watch.faults).toEqual([]);
  });
  test("on the stairs' top: the absent of the second floor still walk out of the main door", () => {
    const { sim, watch } = alive(),
      { i, j } = stairsEnd(2);
    sim.setFloor(fixtureFloor(2, undefined, [box(2, i, j, 3, 3), box(2, i + 0.3, j, 6, 6)]));
    const full = lesson("Alan Turing", "PA-3", "Cat C", { expected: 6 });
    sim.setLessons(lessonsOf({ ...full, present: 3 }));
    watch.run(120);
    const { absent } = sim.floors[2].live.get("Alan Turing")!;
    expect(absent.map((p) => p.gone)).toEqual([true, true, true]);
    expect(watch.faults.filter((s) => !s.includes("in a thing"))).toEqual([]);
  });
});

describe("the visitor", () => {
  test("comes in at the door, lives as anybody, is dressed anew, and goes", () => {
    const { sim, watch } = alive();
    const said = heard(sim, () => sim.me());
    const p = sim.putMe({ person: "Ann Lee", wear: ["cap:red"] }, true);
    expect([p.uid, p.id, p.me, p.now.i, p.now.j, p.color]).toEqual([103, "me", true, ...DOOR, "#6366f1"]);
    expect(sim.people.at(-1)).toBe(p);
    expect(said).toEqual(["1 in  > Hall "]);
    const { wear } = p;
    sim.putMe({ person: "Ann Lee", wear: ["cap:blue"] }, true);
    expect(p.wear).toEqual(["cap:blue"]);
    expect(p.wear).not.toBe(wear);
    expect(sim.putMe({ person: "Ann Ray", wear: [] }, true)).toBe(p);
    sim.setLessons(lessonsOf(lesson("Ada Lovelace", "A", "x", { expected: 40 }), lesson("Alan Turing", "B", "y", { expected: 40 })));
    const places = new Set<unknown>();
    watch.run(900, () => {
      places.add(p.place);
      if (p.lesson !== null || p.staff || p.called || p.absent || p.person !== "Ann Ray") watch.faults.push("the visitor was taken");
    });
    expect(places.size).toBeGreaterThan(4);
    expect(watch.faults).toEqual([]);
    sim.removeMe();
    expect([sim.me(), sim.people.length]).toEqual([null, 103]);
    expect(sim.floors[1].robots.concat(sim.floors[2].robots, sim.flyers).some((q) => q.me)).toBe(false);
    expect(watch.run(60).faults).toEqual([]);
  });
  test("opened again: is somewhere on the first floor at once", () => {
    const { sim, watch } = alive();
    const p = sim.putMe({ person: "Ann Lee", wear: [] }, false);
    expect([p.now.floor, p.place !== null, p.moving]).toEqual([1, true, false]);
    expect(watch.run(60).faults).toEqual([]);
  });
  const guest = (id: string, person = id, wear: string[] = []) => ({ id, person, wear });
  const guests = (sim: OfficeSim): string[] => sim.people.filter((q) => q.guest && !q.me).map((q) => q.person);
  test("the others' people come in at the door one by one, are dressed anew, go, and no lesson takes them", () => {
    const { sim, watch } = alive();
    const list = Array.from({ length: 12 }, (_, k) => guest(`g${k}`));
    const said: string[] = [];
    sim.onEvent((n, e) => e.type === "in" && said.push(`${n} ${e.who.person}`));
    sim.setGuests(list);
    expect(guests(sim)).toEqual([]);
    watch.run(4);
    expect(said).toEqual(["1 g0", "1 g1", "1 g2"]);
    watch.run(16);
    expect(guests(sim)).toEqual(list.map((g) => g.person));
    expect(new Set(sim.people.map((p) => p.uid)).size).toBe(sim.people.length);
    sim.setLessons(lessonsOf(lesson("Ada Lovelace", "A", "x", { expected: 40 }), lesson("Alan Turing", "B", "y", { expected: 40 })));
    watch.run(300, () => {
      for (const p of sim.people) if (p.guest && (p.lesson !== null || p.staff || p.called || p.absent)) watch.faults.push(`${p.person} was taken`);
    });
    const third = sim.people.find((p) => p.guest === "g3")!,
      at = { ...third.now };
    sim.setGuests([guest("g3", "Ann L.", ["cap:red"]), guest("new")]);
    expect([guests(sim), third.wear, third.now]).toEqual([["Ann L."], ["cap:red"], at]);
    watch.run(4);
    expect(guests(sim)).toEqual(["Ann L.", "new"]);
    expect(new Set(sim.people.map((p) => p.uid)).size).toBe(sim.people.length);
    sim.setGuests([]);
    expect(sim.people.length).toBe(103);
    expect(watch.run(60).faults).toEqual([]);
  });
  test("one's own and another's change places where they stand", () => {
    const { sim, watch } = alive();
    sim.setGuests([guest("a", "A A."), guest("b", "B B.")]);
    const own = sim.putMe({ id: "a", person: "A A", wear: [] }, true); // (waited at the door as one of the others)
    watch.run(20);
    expect([own.me, guests(sim)]).toEqual([true, ["B B."]]);
    const was = sim.people.map((p) => ({ ...p.now }));
    sim.freeMe();
    const other = sim.putMe({ id: "b", person: "B B", wear: [] }, true);
    expect([sim.me(), other.color, own.me, own.color]).toEqual([other, "#6366f1", false, "#0ea5e9"]);
    expect(sim.people.map((p) => p.now)).toEqual(was);
    // (one nobody else knows of does not stay)
    sim.removeMe();
    sim.putMe({ person: "C", wear: [] }, false);
    sim.freeMe();
    expect([sim.me(), guests(sim)]).toEqual([null, ["A A"]]);
    expect(watch.run(60).faults).toEqual([]);
  });
  test("there before anybody looks: on both floors, inside", () => {
    const { sim, watch } = alive({}, (s) => s.setGuests("abcdefgh".split("").map((c) => guest(c))));
    const floors = sim.people.filter((p) => p.guest).map((p) => p.now.floor);
    expect([floors.length, new Set(floors).size]).toEqual([8, 2]);
    expect(watch.run(60).faults).toEqual([]);
  });
});

test("the same seed and the same commands are the same life; another seed is another", () => {
  const life = (seed: number): string => {
    const sim = make({ seed });
    sim.seen();
    for (let k = 0; k < 6000; k++) {
      if (k === 1000) sim.setLessons(lessonsOf(lesson("Ada Lovelace", "PA-1", "Ann A")));
      if (k === 2000) sim.putMe({ person: "A", wear: [] }, true);
      sim.step();
    }
    return JSON.stringify(sim.people.map((p) => p.now));
  };
  expect(life(3)).toBe(life(3));
  expect(life(3)).not.toBe(life(4));
});

test("the crowd three times over", () => {
  const { sim, watch } = alive({ times: 3 });
  expect(sim.people.length).toBe(309);
  // (the copies begin on the spots of those they copy, and there are more people than places to stand apart)
  watch.run(120);
  expect(watch.faults.filter((s) => !s.includes("in one place"))).toEqual([]);
});

describe("a working day of four hours, everything at once", () => {
  const { sim } = alive({ seed: 7 }, (s) => s.setTeachers(names(["Vardan Grigoryan", "Ann A", "Bob B"], ["Cat C", "Dan D"])));
  const took: number[] = [];
  const inner = sim.step.bind(sim);
  const timed: OfficeSim = Object.create(sim, { step: { value: () => { const t = performance.now(); inner(); took.push(performance.now() - t); } } }) as OfficeSim;
  const w = new Watch(timed);
  let dice = 5;
  const roll = (n: number): number => (dice = (Math.imul(dice, 48271) >>> 0) % 2147483647) % n;
  const rooms = ["Ada Lovelace", "David Blackwell", "Grace Hopper", "Kitchen", "Alan Turing", "Donald Knuth", "Claude Shannon", "Proxima", "Sirius", "Аудитория 20"],
    teachers = ["Ann A", "Cat C", "Dan D", "Nobody Known", "Vardan Grigoryan", ""];
  const on = new Map<string, Lesson>();
  for (let k = 0; k < 480; k++) {
    const room = rooms[roll(rooms.length)]!;
    if (k % 4 === 0) {
      if (on.has(room)) on.delete(room);
      else if (on.size < 5) on.set(room, lesson(room, `G${roll(9)}`, teachers[roll(teachers.length)]!, { from: 600 + k, expected: 4 + roll(9) }));
    } else if (k % 4 === 1) for (const [r, l] of on) on.set(r, { ...l, present: l.expected! - roll(3) });
    if (k % 60 === 20) sim.putMe({ person: "Ann Lee", wear: [] }, true);
    if (k % 60 === 50) sim.removeMe();
    if (k % 90 === 45) sim.setFloor(fixtureFloor(k % 180 === 45 ? 1 : 2));
    sim.setLessons(new Map(on));
    w.run(30);
  }
  on.clear();
  sim.setLessons(on);
  w.run(400);
  test("not one fault in 144 000 steps", () => {
    expect(w.faults).toEqual([]);
    expect(sim.people.length).toBe(103);
  });
  test("when all is over everybody is free and in the building", () => {
    expect(sim.people.filter((p) => p.gone || p.absent || p.lesson !== null || p.lessonTeacher)).toEqual([]);
  });
  test("a step takes less than 0.3 ms (95 of 100)", () => {
    took.sort((a, b) => a - b);
    expect(took[Math.floor(took.length * 0.95)]).toBeLessThan(0.3);
  });
});

describe("the nameless go as the real ones come", () => {
  const many = (n: number) => Array.from({ length: n }, (_, k) => ({ id: `g${k}`, person: `G ${k}`, wear: [] }));
  const nameless = (sim: OfficeSim): Person[] => sim.people.filter((p) => !p.teacher && !p.staff && !p.worker && !p.me && !p.guest);
  const inside = (sim: OfficeSim): number => nameless(sim).filter((p) => !p.gone).length;
  test("nobody real: all of them; before anybody looks one is not there for each real one", () => {
    const all = inside(make());
    const { sim, watch } = alive({}, (s) => {
      s.putMe({ person: "Ann Lee", wear: [] }, false);
      s.setGuests(many(10));
    });
    expect(inside(sim)).toBe(all - 11);
    const left = [1, 2].map((n) => nameless(sim).filter((p) => !p.gone && p.of === n).length);
    expect(Math.abs(left[0]! - left[1]!)).toBeLessThanOrEqual(1);
    expect(watch.run(120).faults).toEqual([]);
    expect(inside(sim)).toBe(all - 11);
  });
  test("seen: they walk out of the door, one for each who comes, and come back when a real one is gone", () => {
    const { sim, watch } = alive(),
      all = inside(sim),
      out: string[] = [];
    sim.onEvent((_, e) => e.type === "out" && out.push(e.why));
    sim.setGuests(many(6));
    expect(inside(sim)).toBe(all);
    expect(watch.run(90).faults).toEqual([]);
    expect([inside(sim), new Set(out)]).toEqual([all - 6, new Set(["home"])]);
    sim.setGuests(many(2));
    expect(watch.run(90).faults).toEqual([]);
    expect(inside(sim)).toBe(all - 2);
  });
  test("a lesson keeps its students to the end; with more real ones than nameless none is left", () => {
    const { sim, watch } = alive({}, (s) => s.setLessons(lessonsOf(lesson("Ada Lovelace", "A", "x", { expected: 12 }))));
    const at = sim.floors[1].live.get("Ada Lovelace")!.students.map((p) => p.id);
    sim.setGuests(many(80));
    watch.run(200);
    expect(sim.floors[1].live.get("Ada Lovelace")!.students.map((p) => p.id)).toEqual(at);
    expect(inside(sim)).toBe(at.length);
    sim.setLessons(new Map());
    expect(watch.run(120).faults).toEqual([]);
    expect(inside(sim)).toBe(0);
    // (one of the staff more is still found)
    sim.setStaff(["a", "b", "c", "d", "e", "f"].map((id) => ({ id, name: id, role: "", floor: 1 })));
    expect(watch.run(60).faults).toEqual([]);
    expect(sim.people.filter((p) => p.staff && !p.gone).length).toBe(7);
  });
});

describe("a teacher who made themselves on the map is there once", () => {
  const ann = (id: string, wear: string[]) => ({ id, person: "Ann  lee", wear });
  const called = (sim: OfficeSim): Person[] => sim.people.filter((p) => p.person.toLowerCase().replace(/\s+/g, " ") === "ann lee");
  const count = make().people.length;
  test("the schedule's one puts on what they chose, gives the lessons, and is as before when it is deleted", () => {
    const { sim, watch } = alive({}, (s) => s.setTeachers(names(["Ann Lee", "Bob B"], [])));
    const teacher = called(sim)[0]!,
      [was, color, at] = [teacher.wear.join(), teacher.color, { ...teacher.now }];
    const me = sim.putMe(ann("a", ["cap:red"]), true);
    expect([me === teacher, me.me, me.wear, me.now, sim.people.length]).toEqual([true, true, ["cap:red"], at, count]);
    sim.setLessons(lessonsOf(lesson("Ada Lovelace", "A", "Ann Lee", { expected: 5 })));
    expect(watch.run(60).faults).toEqual([]);
    expect(sim.floors[1].live.get("Ada Lovelace")!.teacher).toBe(me);
    expect([called(sim).length, me.wear]).toEqual([1, ["cap:red"]]);
    // (another of the account's gone by now: they are as any other's)
    sim.freeMe();
    sim.setGuests([ann("a", ["cap:blue"])]);
    expect([sim.me(), teacher.guest, teacher.wear, teacher.color]).toEqual([null, "a", ["cap:blue"], color]);
    sim.setGuests([]);
    expect([teacher.guest, teacher.wear.join(), teacher.color, sim.people.length]).toEqual(["", was, color, count]);
  });
  test("the names come later, and change", () => {
    const { sim, watch } = alive({}, (s) => {
      s.putMe(ann("a", ["cap:red"]), false);
      s.setGuests([{ id: "b", person: "Bob B", wear: [] }]);
    });
    expect(sim.people.length).toBe(count + 2);
    sim.setTeachers(names(["Ann Lee"], ["Bob B"]));
    expect([sim.people.length, called(sim).length, sim.me()!.teacher, sim.me()!.wear]).toEqual([count, 1, true, ["cap:red"]]);
    sim.setTeachers(names(["Cat C"], ["Bob B"]));
    expect([sim.people.length, called(sim).length, sim.me()!.teacher]).toEqual([count + 1, 1, false]);
    expect(watch.run(60).faults).toEqual([]);
  });
  test("one the plan has no teacher for gives their lesson themselves", () => {
    const { sim, watch } = alive({}, (s) => s.putMe(ann("a", []), false));
    sim.setLessons(lessonsOf(lesson("Ada Lovelace", "A", "Ann Lee", { expected: 5 })));
    watch.run(60);
    expect([sim.floors[1].live.get("Ada Lovelace")!.teacher, called(sim).length]).toEqual([sim.me(), 1]);
    sim.removeMe();
    expect(watch.run(60).faults).toEqual([]);
    expect(sim.floors[1].live.get("Ada Lovelace")!.teacher).not.toBe(null);
  });
  test("one of the staff too", () => {
    const { sim } = alive({}, (s) => s.setStaff([{ id: "7", name: "Ann Lee", role: "Куратор", floor: 2 }]));
    const me = sim.putMe(ann("a", ["cap:red"]), true);
    expect([me.staff?.id, me.wear, called(sim).length]).toEqual(["7", ["cap:red"], 1]);
    sim.setStaff([]);
    expect([called(sim).length, sim.me()!.staff]).toEqual([1, null]);
  });
});
