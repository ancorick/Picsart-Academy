// The life of the building under everything the page can do to it, one thing after another by the dice: lessons one after
// another in the same rooms, the time box jumping, marks, names, the staff, the editor, the visitor. On the floors as the
// page makes them. STRESS=200 runs so many seeds instead of the few the suite has.
import { expect, test } from "vitest";
import { defaultItems, type FurnitureItem } from "../config/plan/items";
import { FLOORS, type FloorNo } from "../config/types";
import { buildFloor } from "../office/floor";
import type { FloorModel } from "../office/types";
import { Watch, lesson } from "./fixtures/watch";
import { createOfficeSim } from "./office";
import { createRng } from "./rng";
import type { FloorState, Soul } from "./state";
import type { Lesson, OfficeSim, StaffMember } from "./types";

const SEEDS = Number(process.env.STRESS) || 3,
  FIRST = Number(process.env.SEED) || 1,
  TURNS = process.env.STRESS ? 40 : 20;
const plain = Object.fromEntries(FLOORS.map((n) => [n, buildFloor(n)])) as Record<FloorNo, FloorModel>;
const TEACHERS = ["Vardan Grigoryan", "Ann A", "Bob B", "Cat C", "Dan D", "Nobody Known", ""];

/** How long each has been at what nobody should be at for long, seconds. */
class Rules {
  private readonly since = new Map<string, number>();
  private readonly count: number;
  constructor(
    readonly sim: OfficeSim,
    readonly watch: Watch,
  ) {
    this.count = sim.people.length;
  }
  private long(p: Soul, what: string, is: boolean, most: number): void {
    const key = `${p.uid} ${what}`;
    if (!is) return void this.since.delete(key);
    const from = this.since.get(key) ?? this.sim.time;
    this.since.set(key, from);
    if (this.sim.time - from <= most * 1000) return;
    this.watch.bad(`${what} for ${most} s, lesson ${p.lesson}, place ${p.place?.name} ${p.place?.kind}`, p);
    this.since.set(key, Infinity);
  }
  /** at every step */
  look(): void {
    const { sim, watch } = this,
      seats = new Map<unknown, Soul>(),
      me = sim.me();
    if (sim.people.filter((p) => !p.guest).length !== this.count + (me ? 1 : 0)) watch.faults.push(`${sim.people.length} people`);
    for (const p of sim.people as readonly Soul[]) {
      if (!p.place || p.place.exit || p.place.stairs || p.gone) continue;
      if (seats.has(p.place)) watch.bad(`one place with ${seats.get(p.place)!.id}`, p);
      if (p.place.by !== p.uid) watch.bad("a place not held", p);
      seats.set(p.place, p);
    }
  }
  /** every second */
  second(): void {
    const { sim } = this;
    for (const p of sim.people as readonly Soul[]) {
      const n = p.now.floor,
        rests = !p.moving && !p.gone && n !== 0;
      this.long(p, "gone, not absent", p.gone && !p.absent, 2);
      const f = n ? (sim.floors[n] as FloorState) : null,
        room = f?.L.byId.get(p.room),
        // (a room shut whole: who is in it gets out when they can)
        open = !!f && !f.places.shut.has(room?.name ?? ""),
        free = !!f && p.lesson !== null && !p.lessonTeacher && !f.places.shut.has(p.lesson) && f.places.list.some((q) => q.name === p.lesson && q.kind === "desk" && !q.teacher && q.by < 0);
      this.long(p, "stands at a chair", rests && !p.sitAt && p.place?.kind === "desk", 1);
      this.long(p, "has no place", rests && !p.place, 8);
      this.long(p, "a teacher rests in a classroom", open && rests && p.teacher && p.lesson === null && !!p.place && f.places.isClass(p.place.room), 5);
      this.long(p, "rests at another's lesson", open && rests && !p.post && !!p.place && f.live.has(p.place.name) && p.lesson !== p.place.name, 8);
      this.long(p, "stands by a free chair", rests && free && p.lesson === p.place?.name && !p.sitAt, 8);
      this.long(p, "does not come to the lesson", free && p.lesson !== p.place?.name && p.lesson !== room?.name, 60);
      this.long(p, "absent, not out", p.absent && !p.gone, 90);
      if ((p.me || p.guest) && (p.lesson !== null || p.absent || p.staff || p.called)) this.watch.bad("the visitor was taken", p);
      if (p.worker && (p.lesson !== null || p.absent || p.of !== p.born)) this.watch.bad("a worker was taken", p);
      if (p.staff && (p.lesson !== null || p.gone)) this.watch.bad("the staff was taken", p);
    }
  }
}

function life(seed: number, turns: number): string[] {
  const rng = createRng(seed * 7919),
    roll = (n: number): number => Math.floor(rng() * n),
    one = <T>(list: readonly T[]): T => list[roll(list.length)]!;
  const sim = createOfficeSim({ floors: plain, seed }),
    rooms = FLOORS.flatMap((n) => [...new Set(plain[n].rooms.filter((r) => r.classroom).map((r) => r.name))]),
    on = new Map<string, Lesson>(),
    items: Record<FloorNo, FurnitureItem[]> = { 1: defaultItems(1), 2: defaultItems(2) };
  let k = 0;
  const begin = (room: string): void => {
    const expected = one([undefined, 3, 8, 12, 25]);
    on.set(room, lesson(room, `G${roll(9)}`, one(TEACHERS), { from: 600 + k, expected, present: expected && rng() < 0.5 ? roll(expected + 1) : undefined }));
  };
  const names = (): void => sim.setTeachers({ 1: { names: TEACHERS.slice(0, 1 + roll(3)), homes: ["Vardan Grigoryan"] }, 2: { names: ["Cat C", "Dan D"], homes: [] } });
  if (seed % 2) names();
  // (a lesson already on as the page opens)
  for (let q = 0; q < seed % 4; q++) begin(one(rooms));
  sim.setLessons(new Map(on));
  for (let q = roll(30); q > 0; q--) sim.step();
  sim.seen();
  const watch = new Watch(sim),
    rules = new Rules(sim, watch);
  const deeds: (() => void)[] = [
    () => begin(one(rooms)),
    () => begin(one(rooms)),
    // the next lesson in the same room, at once
    () => { for (const room of [...on.keys()]) if (rng() < 0.6) begin(room); },
    () => { for (const room of [...on.keys()]) if (rng() < 0.6) on.delete(room); },
    // the time box dragged: another set of lessons every few steps
    () => {
      for (let q = 0; q < 8; q++) {
        on.clear();
        for (let r = roll(6); r > 0; r--) begin(one(rooms));
        sim.setLessons(new Map(on));
        for (let s = roll(12); s > 0; s--) step();
      }
    },
    () => { for (const [room, l] of on) on.set(room, { ...l, present: l.expected === undefined ? undefined : roll(l.expected + 1) }); },
    names,
    () => {
      const list: StaffMember[] = Array.from({ length: roll(8) }, (_, id) => ({ id: String(id), name: `S${id}`, role: "", floor: one([1, 2, null] as const) }));
      sim.setStaff(list);
    },
    () => { if (sim.me()) sim.removeMe(); else sim.putMe({ person: "Me", wear: [] }, rng() < 0.7); },
    () => sim.setGuests([...Array(roll(30))].map(() => ({ id: `g${roll(40)}`, person: "G", wear: [] })).filter((g, k, all) => all.findIndex((o) => o.id === g.id) === k)),
    () => {
      // the editor: chairs and tables moved, one taken away, all put back
      const n = one(FLOORS);
      if (rng() < 0.3) items[n] = defaultItems(n);
      else for (let q = 0; q < 4; q++) {
        const it = one(items[n]);
        if (rng() < 0.2) items[n].splice(items[n].indexOf(it), 1);
        else Object.assign(it, { x: it.x + rng() * 3 - 1.5, y: it.y + rng() * 3 - 1.5 });
      }
      sim.setFloor(buildFloor(n, items[n]));
    },
  ];
  let steps = 0;
  function step(): void {
    sim.step();
    watch.look();
    rules.look();
    if (++steps % 10 === 0) rules.second();
  }
  for (; k < turns && watch.faults.length < 6; k++) {
    one(deeds)();
    sim.setLessons(new Map(on));
    for (let s = one([20, 100, 400, 900]); s > 0; s--) step();
  }
  return watch.faults.map((f) => `seed ${seed}: ${f}`);
}

test("nobody jumps, is stuck, lost or doubled, whatever happens", { timeout: 6e5 }, () => {
  const faults: string[] = [];
  for (let seed = FIRST; seed < FIRST + SEEDS; seed++) faults.push(...life(seed, TURNS));
  if (SEEDS > 20) console.log(faults.length + "\n" + faults.slice(0, 60).join("\n"));
  expect(faults).toEqual([]);
});
