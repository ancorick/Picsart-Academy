// Who is at which lesson. The same people at every visit: they are dealt by the group's and the teacher's name. Dealt
// anew only when something changed; who is at a lesson stays at it while it is on, whoever comes to the floor meanwhile.
import { FLOORS, type FloorNo } from "../config/types";
import { nameKey } from "../config/words";
import { lessonPlace, wanderPlace } from "./choose";
import { vanish } from "./flight";
import { hashString } from "./rng";
import { stairsEnd } from "./stairs";
import { type FloorState, RUSH, STUDENTS, type Soul, type Taught, type World } from "./state";
import { isVisitors, mayTravel, otherFloor, rename, shift, stop } from "./state";
import { toStairs } from "./turn";
import type { Lesson } from "./types";
import { put } from "./walk";

/** a name as the schedule has it, its spaces tidied (some are written with a space at the end) */
export const clean = (s: string | null | undefined): string => (s ?? "").split(/\s+/).filter(Boolean).join(" ");
const idOf = (l: Lesson): string => `${l.room}|${l.group}|${l.from}`;
const sizeOf = (l: Lesson): number => (Number.isFinite(l.expected) ? l.expected! : STUDENTS);

const same = (a: Lesson, b: Lesson | undefined): boolean =>
  !!b && a.room === b.room && a.group === b.group && a.teacher === b.teacher && a.from === b.from && a.to === b.to &&
  a.kind === b.kind && a.roomType === b.roomType && a.once === b.once && a.expected === b.expected && a.present === b.present;

/** The lessons at the moment shown, by room name: each floor takes those whose room it has. */
export function setLessons(w: World, live: ReadonlyMap<string, Lesson>): void {
  for (const n of FLOORS) {
    const f = w.floors[n],
      next = new Map<string, Lesson>();
    for (const [room, l] of live) if (f.places.rooms.includes(room)) next.set(room, l);
    if (next.size === f.wanted.size && [...next].every(([room, l]) => same(l, f.wanted.get(room)))) continue;
    f.wanted = next;
    w.dirty = true;
  }
}

/** One of the floor's people as its lessons see them: not somebody still on the flight to it. */
const isHere = (p: Soul, n: FloorNo): boolean => p.of === n && !(p.now.floor === 0 && p.moves);

/** Those at the lessons that are over are free again: before anybody is dealt, a teacher may go from one to the next. */
function endOver(w: World): void {
  const on = new Set<string>();
  for (const n of FLOORS) for (const l of w.floors[n].wanted.values()) on.add(`${n}|${idOf(l)}`);
  for (const p of w.people) {
    if (!p.lessonId || on.has(`${p.of}|${p.lessonId}`)) continue;
    p.lessonId = "";
    if (p.lesson !== null) attendNone(w, p);
  }
}
/** their lesson is over: they hurry out of its room */
function attendNone(w: World, p: Soul): void {
  p.leaving = true;
  p.lesson = null;
  p.wait = w.rng() * 2;
  lead(p, null);
}
/** Gives the lesson (by its teacher's name), or no longer. */
function lead(p: Soul, l: Lesson | null): void {
  p.lessonTeacher = !!l;
  p.lead = l ? clean(l.teacher) : "";
  rename(p);
}

/** The teacher of that name: the schedule has more of them than the plan has teachers, one of the others may have made
 * themselves on the map. */
const goesBy = (p: Soul, name: string): boolean => (p.teacher ? p.realName === name : isVisitors(p) && nameKey(p.person) === nameKey(name));

/** A named teacher of the other floor is wanted here: "coming", the one put here at once, or null: not to be had. */
function fetch(w: World, name: string, n: FloorNo): Soul | "coming" | null {
  for (const p of w.flyers) if (p.moves && p.of === n && goesBy(p, name)) return "coming";
  const from = otherFloor(n),
    p = w.people.find((q) => goesBy(q, name) && q.of === from && q.now.floor === from);
  if (!p || p.lesson !== null || p.gone) return null;
  // (a lesson of theirs at home at the same time comes first)
  for (const l of w.floors[from].wanted.values()) if (clean(l.teacher) === name) return null;
  if (w.seen) return (p.trip && p.called) || (mayTravel(p) && toStairs(w, w.floors[from], p, RUSH, "lesson", true)) ? "coming" : null;
  const at = stairsEnd(n);
  w.floors[from].places.release(p);
  stop(p);
  shift(w, p, from, n);
  p.of = p.now.floor = n;
  p.now.i = at.i;
  p.now.j = at.j;
  return p;
}

interface Asked {
  p: Soul;
  first: number;
  hash: number;
}
/** Deals a floor's lessons to its people. */
function deal(w: World, f: FloorState): void {
  const here = w.people.filter((p) => isHere(p, f.n)),
    students = here.filter((p) => !p.teacher && !p.staff && !p.worker && !isVisitors(p) && !p.yields),
    teachers = here.filter((p) => p.teacher),
    // (not one called to the other floor: that lesson waits for them)
    spare = teachers.filter((p) => !p.called),
    nameless = spare.filter((p) => !p.realName),
    on = new Set([...f.wanted.values()].map(idOf)),
    busy = new Set<Soul>(),
    next = new Map<string, Taught>();
  const pick = (list: readonly Soul[], key: string, n: number, id: string): Soul[] => {
    const asked: Asked[] = [];
    for (const p of list)
      if (!busy.has(p) && (p.lessonId === id || !on.has(p.lessonId)))
        // (who is at it already, those who came before those marked absent; then by the group's name)
        asked.push({ p, first: p.lessonId !== id ? 2 : p.absent ? 1 : 0, hash: hashString(key + p.id) });
    asked.sort((a, b) => a.first - b.first || a.hash - b.hash);
    return asked.slice(0, Math.max(0, n)).map((a) => a.p);
  };
  for (const [room, lesson] of f.wanted) {
    const id = idOf(lesson),
      name = clean(lesson.teacher),
      own = name ? here.find((p) => goesBy(p, name) && !busy.has(p)) ?? fetch(w, name, f.n) : null;
    // the teacher: the one so named, else who gives it already (a student too: no teacher takes over half way), else one
    // picked by the name, who bears it for the lesson
    const teacher =
      own === "coming"
        ? null
        : (own ??
          here.find((p) => p.lessonTeacher && p.lessonId === id && !busy.has(p)) ??
          pick(nameless, lesson.teacher || room, 1, id)[0] ??
          pick(spare, lesson.teacher || room, 1, id)[0] ??
          pick(students, `t:${lesson.teacher}`, 1, id)[0] ??
          null);
    if (teacher) busy.add(teacher);
    // the group: as many as it has, the first `present` of them here, the rest absent
    const group = pick(students, lesson.group || room, sizeOf(lesson), id),
      came = Number.isFinite(lesson.present) ? Math.min(lesson.present!, group.length) : group.length;
    for (const p of group) busy.add(p);
    next.set(room, { lesson, students: group.slice(0, came), absent: group.slice(came), teacher });
    // (put here at once from the other floor: not among those taken before)
    if (teacher && !here.includes(teacher)) here.push(teacher);
  }
  f.live = next;
  const at = new Map<Soul, Taught>(),
    off = new Map<Soul, Taught>();
  for (const l of next.values()) {
    for (const p of l.absent) off.set(p, l);
    for (const p of l.students) at.set(p, l);
    if (l.teacher) at.set(l.teacher, l);
  }
  for (const p of here) tell(w, p, at.get(p) ?? null, off.get(p) ?? null);
}

/** What a person has to do now, with the lesson they are at, or are absent from. */
function tell(w: World, p: Soul, l: Taught | null, off: Taught | null): void {
  const away = !!off || p.yields;
  if (away !== p.absent) {
    p.absent = away;
    p.wait = Math.min(p.wait, w.rng() * 1.5);
    if (p.moving) p.turnBack = true;
  }
  const of = l ?? off;
  p.lessonId = of ? idOf(of.lesson) : "";
  if (!l) {
    if (p.lesson !== null) attendNone(w, p);
    return;
  }
  const { room } = l.lesson,
    leads = l.teacher === p;
  if (p.lesson !== room || p.lessonTeacher !== leads) {
    // a lesson begins for them: they turn to it at once, wherever they are
    p.leaving = false;
    p.lesson = room;
    p.wait = w.rng() * 0.5;
    if (p.moving) p.turnBack = true;
  }
  lead(p, leads ? l.lesson : null);
}

/** The lessons as given now, on both floors. */
export function assign(w: World): void {
  w.dirty = false;
  endOver(w);
  for (const n of FLOORS) deal(w, w.floors[n]);
  for (const n of FLOORS) {
    const f = w.floors[n];
    if (!w.seen) settle(w, f);
    else
      for (const p of f.robots)
        if (p.lesson === null && !p.moving && p.place && f.live.has(p.place.name)) p.wait = Math.min(p.wait, w.rng() * 3);
  }
  w.version++;
}

/** Everybody at once where the lessons want them. Only while nobody is seen. */
function settle(w: World, f: FloorState): void {
  for (const p of [...f.robots]) {
    if (p.lesson !== null || p.absent || p.gone) continue;
    if (!f.live.has(p.place?.name ?? "") && !f.live.has(f.L.byId.get(p.room)?.name ?? "")) continue;
    f.places.release(p);
    const to = wanderPlace(w, f, p);
    if (to) put(w, f, p, to);
  }
  for (const l of f.live.values()) for (const p of l.absent) if (!p.gone) vanish(w, p);
  for (const [room, l] of f.live)
    for (const p of l.teacher ? [l.teacher, ...l.students] : l.students) {
      if (p.place?.name === room && !p.moving && p.now.floor === f.n && !p.gone) continue;
      const to = lessonPlace(w, f, p, room);
      if (to) put(w, f, p, to);
    }
}

/** Every so often a floor whose lessons are short of students calls some from the other, who run. */
const CALL_MOST = 4;
export function callOver(w: World): void {
  for (const n of FLOORS) {
    let short = 0;
    for (const { lesson, students, absent } of w.floors[n].live.values())
      short += Math.max(0, sizeOf(lesson) - students.length - absent.length);
    if (!short) continue;
    let coming = 0;
    for (const p of w.people) {
      if (canCome(p) && p.of === n) coming++; // (one of its own, free)
      else if (p.now.floor === 0 && p.hurry && p.moves && p.of === n) coming++;
      else if (p.called && p.trip && !p.teacher && p.of !== n) coming++;
    }
    const from = w.floors[otherFloor(n)];
    let want = Math.min(CALL_MOST, short - coming);
    for (const p of from.robots) {
      if (want <= 0) break;
      if (p.of === from.n && canCome(p) && toStairs(w, from, p, RUSH, "lesson", true)) want--;
    }
  }
}
const canCome = (p: Soul): boolean => !p.teacher && !isVisitors(p) && !p.trip && !p.next && mayTravel(p);
