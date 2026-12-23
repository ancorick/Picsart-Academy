// Whose names people bear: the schedule's teachers, the office's staff, the residents.
import { dayOf, type ScheduleItem } from "../config/schedule";
import { FLOORS, type FloorNo } from "../config/types";
import { nameKey } from "../config/words";
import type { FloorModel } from "../office/types";
import { clean } from "./lessons";
import { floorOfRooms } from "./lessonsNow";
import { stay } from "./giveWay";
import { hashString } from "./rng";
import { type FloorState, type Soul, type Spot, type World, apart, isVisitors, mayTravel, rename } from "./state";
import type { StaffMember } from "./types";
import { put } from "./walk";

export interface FloorTeachers {
  /** the floor's own teachers, the busiest first */
  names: string[];
  /** the rooms named after a teacher, who is at home there */
  homes: string[];
}
/**
 * The teachers of each floor by the schedule: one is of the floor where most of their lessons still to come are; whose
 * name a room bears, of that room's floor. today: "2026-12-23".
 */
export function teachersOf(
  items: readonly ScheduleItem[],
  today: string,
  floors: Readonly<Record<FloorNo, Pick<FloorModel, "rooms">>>,
): Record<FloorNo, FloorTeachers> {
  const floorOf = floorOfRooms(floors),
    count = new Map<string, Record<FloorNo, number>>(),
    ever = new Set<string>();
  for (const it of items) {
    const name = clean(it.teacher),
      n = floorOf.get(it.roomName),
      end = new Date(it.endDate);
    if (name) ever.add(name);
    if (!name || !n || name === "Students" || isNaN(+end) || dayOf(end) < today) continue;
    const c = count.get(name) ?? { 1: 0, 2: 0 };
    c[n]++;
    count.set(name, c);
  }
  const home = new Map<string, FloorNo>();
  for (const [room, n] of floorOf)
    if (ever.has(room)) {
      home.set(room, n);
      if (!count.has(room)) count.set(room, { 1: 0, 2: 0 });
    }
  const all = [...count].map(([name, c]) => ({ name, n: home.get(name) ?? (c[2] > c[1] ? 2 : 1), lessons: c[1] + c[2] }));
  all.sort((a, b) => +home.has(b.name) - +home.has(a.name) || b.lessons - a.lessons || a.name.localeCompare(b.name));
  const of = (n: FloorNo): FloorTeachers => ({
    names: all.filter((t) => t.n === n).map((t) => t.name),
    homes: [...home].filter(([, m]) => m === n).map(([room]) => room),
  });
  return { 1: of(1), 2: of(2) };
}

/** Each teacher bears a name for good: who has one still wanted keeps it, wherever they are; the others get the rest. */
export function setTeachers(w: World, t: Readonly<Record<FloorNo, { names: readonly string[]; homes: readonly string[] }>>): void {
  // (a named one on the other floor is still their own floor's)
  const baseOf = (p: Soul): FloorNo => (p.realName && p.base ? p.base : p.of);
  let changed = false;
  for (const n of FLOORS) {
    const teachers = w.people.filter((p) => p.teacher && baseOf(p) === n),
      want = t[n].names.map(clean).filter(Boolean),
      kept = new Set(teachers.map((p) => p.realName).filter((name) => name && want.includes(name))),
      left = want.filter((name) => !kept.has(name));
    teachers.sort((a, b) => hashString(a.id) - hashString(b.id));
    for (const p of teachers) {
      p.base = n;
      if (p.realName && kept.has(p.realName)) continue;
      const name = left.shift() ?? null;
      if (name === p.realName) continue;
      p.realName = name;
      rename(p);
      changed = true;
    }
    const homes = new Map<string, Soul>();
    for (const room of t[n].homes) {
      const p = teachers.find((q) => q.realName === clean(room));
      if (p) homes.set(room, p);
    }
    w.floors[n].homes = homes;
  }
  if (!changed) return;
  w.dirty = true;
  w.version++;
}

interface Post extends StaffMember {
  /** where they always are: by the hall's sofa */
  stay?: "sofa";
}
/** Those who live on the map always, the office's list or not. */
const RESIDENTS: readonly Post[] = [{ id: "resident:rafayel-zakharyan", name: "Rafayel Zakharyan", role: "", floor: 1, stay: "sofa" }];
/** The staff there always is at least, and who makes it up when the list is short: nobody's name, their work instead. */
const STAFF_MIN = 5;
const OFFICE_STAFF: readonly Post[] = [
  { id: "office:admin", name: "Администратор", role: "Персонал", floor: 1 },
  { id: "office:coordinator", name: "Координатор", role: "Персонал", floor: 2 },
  { id: "office:manager", name: "Менеджер по обучению", role: "Персонал", floor: 1 },
  { id: "office:methodist", name: "Методист", role: "Персонал", floor: 2 },
];
const floorOf = (p: Post): FloorNo => p.floor ?? ([...p.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 2 ? 2 : 1);

/** A resident's place on the floor as it is now. */
export function postOf(f: FloorState): Spot | null {
  const s = f.L.bySofa;
  if (!s) return null;
  const [fi, fj] = s.face,
    flip = Math.abs(fi) > Math.abs(fj);
  return f.places.make(s.i, s.j, f.roomAt(s.i, s.j)?.id ?? "", { flip, back: (flip ? fi : fj) < 0, stay: true });
}

/** The office's staff, each one of their floor's people for good; those no longer listed are plain people again. */
export function placeStaff(w: World): void {
  const has = new Set(w.staff.map((p) => nameKey(p.name)));
  for (const p of w.people) if (p.realName) has.add(nameKey(p.realName));
  const all: Post[] = [...w.staff, ...RESIDENTS.filter((p) => !has.has(nameKey(p.name)))];
  all.push(...OFFICE_STAFF.slice(0, Math.max(0, STAFF_MIN - all.length)));
  const key = (n: FloorNo, id: string): string => `${n}|${id}`,
    want = new Map(all.map((p) => [key(floorOf(p), p.id), p]));
  let changed = false;
  for (const p of w.people) {
    if (!p.staff) continue;
    const s = want.get(key(p.of, p.staff.id));
    if (s) {
      want.delete(key(p.of, s.id));
      if (s.name === p.staff.name && s.role === p.staff.role) continue;
      p.staff = { id: s.id, name: s.name, role: s.role };
    } else {
      p.staff = null;
      if (p.post) p.wait = 0;
      p.post = null;
    }
    rename(p);
    changed = true;
  }
  w.staffShort = false;
  for (const s of want.values()) {
    const f = w.floors[floorOf(s)],
      post = s.stay ? postOf(f) : null,
      p = freeFor(f, s.id, post);
    if (!p) {
      w.staffShort = true;
      continue;
    }
    if (p.yields) stay(w, p);
    p.staff = { id: s.id, name: s.name, role: s.role };
    p.post = post;
    rename(p);
    changed = true;
    if (!post) continue;
    if (w.seen) p.wait = 0;
    else put(w, f, p, post);
  }
  if (!changed) return;
  w.dirty = true;
  w.version++;
}
/** more than any way over a floor and any hash */
const LAST = 2 ** 40;
/** Somebody free of the floor: a resident is the one nearest their place, else by the id. Last those who left it to a real one. */
function freeFor(f: FloorState, id: string, post: Spot | null): Soul | null {
  let best: Soul | null = null,
    least = Infinity;
  for (const p of f.robots) {
    if (p.teacher || isVisitors(p) || p.next || !(p.yields || mayTravel(p))) continue;
    const s = (post ? apart(p.now, post) : hashString(id + p.id)) + (p.yields ? LAST : 0);
    if (s >= least) continue;
    least = s;
    best = p;
  }
  return best;
}
