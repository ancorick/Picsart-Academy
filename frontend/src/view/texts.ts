// What is written over the map: plates, the card of a room, the label at the pointer, the plate of the one followed.
// Words only, the same for the scene and the panels; where and how they are drawn is theirs.
import { tr } from "../config/lang";
import { hhmm } from "../config/schedule";
import type { FloorNo } from "../config/types";
import { ru } from "../config/words";
import type { PlateInfo, Room } from "../office/types";
import { POSE, type Lesson, type Person } from "../sim/types";
import { isMade, namedTeacher } from "./people";
import type { Tip } from "./store";

type RoomById = (id: string) => Room | undefined;

/** The teachers shown by name; the others are just "Учитель". */
const byName = (p: Person): boolean => namedTeacher(p) && p.person !== "";

// ---- the rooms' plates
const till: string[] = [];
/** The green tag of a room with a lesson on; "" without one. Asked for every plate in every frame: kept by the minute. */
export const plateTag = (l: { readonly to: number } | null | undefined): string =>
  l ? (till[l.to] ??= tr("до {0}", hhmm(l.to))) : "";

// ---- both floors at once: a plate by each
export const floorName = (n: FloorNo): string => tr("{0} этаж", n);
export const peopleCount = (n: number): string => tr("{0} чел.", n);
/** How many of a floor's people are in the building: not those marked absent, though they may still be on their way out. */
export function countIn(people: readonly Person[]): number {
  let n = 0;
  for (let k = 0; k < people.length; k++) {
    const p = people[k]!;
    if (p.now.pose !== POSE.out && !p.gone && !p.absent) n++;
  }
  return n;
}

// ---- the one followed: a plate over their head
/** What they are at, in a word or two; "" when there is nothing to say. */
export function doing(p: Person, roomById: RoomById): string {
  const here = roomById(p.room);
  if (p.moving) {
    const to = p.place ? roomById(p.place.room) : undefined;
    return to && to.name && (!here || to.name !== here.name) ? tr("идёт в {0}", to.name) : tr("идёт");
  }
  if (p.lesson) return tr("на уроке");
  if (p.sitAt) return tr("сидит");
  return here ? here.name : "";
}
// The last answer and what it was made of: the plate is asked for in every frame, the words change now and then.
const last = {
  who: null as Person | null,
  person: "",
  staff: null as Person["staff"],
  floor: 0,
  room: "",
  place: null as Person["place"],
  sitAt: null as Person["sitAt"],
  lesson: null as string | null,
  moving: false,
  byName: false,
  text: "",
};
/** "" : no plate. Those with their name over their head already have only what they do on it. */
export function personPlate(p: Person, roomById: RoomById): string {
  const named = isMade(p) || byName(p);
  if (
    last.who === p &&
    last.person === p.person &&
    last.staff === p.staff &&
    last.floor === p.now.floor &&
    last.room === p.room &&
    last.place === p.place &&
    last.sitAt === p.sitAt &&
    last.lesson === p.lesson &&
    last.moving === p.moving &&
    last.byName === named
  )
    return last.text;
  last.who = p;
  last.person = p.person;
  last.staff = p.staff;
  last.floor = p.now.floor;
  last.room = p.room;
  last.place = p.place;
  last.sitAt = p.sitAt;
  last.lesson = p.lesson;
  last.moving = p.moving;
  last.byName = named;
  const does = doing(p, roomById),
    who = p.staff ? p.staff.name : p.worker || named ? p.person : tr("Студент");
  return (last.text = named ? does : does ? `${who} · ${does}` : who);
}

// ---- the label at the pointer
const DOT = { staff: "#34d399", teacher: "#f59e0b", other: "#818cf8" } as const;
export function tipOf(p: Person, roomById: RoomById): Tip {
  const room = roomById(p.room)?.name ?? "";
  if (p.staff) return { dot: DOT.staff, title: p.staff.name, text: `${p.staff.role}${room ? ` · ${room}` : ""}` };
  return {
    dot: isMade(p) || p.lessonTeacher ? p.color || DOT.teacher : DOT.other,
    title: p.worker || isMade(p) || namedTeacher(p) ? p.person : tr("Студент"),
    text: `${p.me ? `${tr("это вы ·")} ` : ""}${room}${p.lesson ? ` ${tr("· на уроке")}` : ""}${p.moving ? ` ${tr("· идёт")}` : ""}`,
  };
}

// ---- the card a room's plate opens into
export type CardRow =
  | { kind: "plan" | "tag" | "group" | "teacher" | "came" | "free" | "next" | "inside"; text: string }
  | { kind: "rule" };
export interface CardFacts {
  /** the lesson on in the room at the moment shown (SimFloor.live) */
  lesson: Lesson | null | undefined;
  /** without one: the day's next there (sim/lessonsNow.ts nextLessonOf) */
  next: { readonly from: number; readonly group: string; readonly teacher: string } | null | undefined;
  /** who is in it now (sim/roomStats.ts insideOf) */
  inside: { readonly student: number; readonly teacher: number; readonly staff: number };
  /** the minute of the day of the moment shown */
  minute: number;
}
/** The rows under the room's name, from top to foot. done: how much of the lesson has gone, 0..1; null: no lesson on. */
export function cardRows(room: Pick<PlateInfo, "name" | "plan">, f: CardFacts): { rows: CardRow[]; done: number | null } {
  const rows: CardRow[] = [],
    l = f.lesson,
    next = f.next;
  if (room.plan && room.plan !== room.name) rows.push({ kind: "plan", text: room.plan });
  rows.push({ kind: "rule" });
  if (l) {
    rows.push({ kind: "tag", text: tr("Идёт урок · {0}–{1}", hhmm(l.from), hhmm(l.to)) });
    if (l.group) rows.push({ kind: "group", text: l.group.trim() });
    if (l.teacher) rows.push({ kind: "teacher", text: tr("Учитель: {0}", l.teacher.trim()) });
    if (l.expected !== undefined && Number.isFinite(l.expected))
      rows.push({ kind: "came", text: tr("Пришли {0} из {1}", l.present ?? l.expected, l.expected) });
  } else if (next) {
    // (none left today: nothing is said)
    rows.push({ kind: "free", text: tr("Свободна · следующий урок в {0}", hhmm(next.from)) });
    if (next.group)
      rows.push({ kind: "next", text: `${next.group.trim()}${next.teacher ? ` · ${next.teacher.trim()}` : ""}` });
  }
  rows.push({ kind: "inside", text: tr("Сейчас внутри: {0}", whoIsIn(f.inside)) });
  return { rows, done: l ? Math.max(0, Math.min(1, (f.minute - l.from) / Math.max(1, l.to - l.from))) : null };
}
function whoIsIn(c: CardFacts["inside"]): string {
  const who: string[] = [];
  if (c.student) who.push(ru(c.student, "студент", "студента", "студентов"));
  if (c.teacher) who.push(ru(c.teacher, "учитель", "учителя", "учителей"));
  if (c.staff) who.push(ru(c.staff, "сотрудник", "сотрудника", "сотрудников"));
  return who.length ? who.join(", ") : tr("никого");
}
