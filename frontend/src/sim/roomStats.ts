// Who is in which room now, counted: for the logs, and for a room's card (view/texts.ts). Only reads the sim.
import { POSE, type Person, type SimFloor } from "./types";

export type WhoKind = "staff" | "teacher" | "student";
/** Somebody as the logs call them. */
export interface Who {
  kind: WhoKind;
  name: string;
  role?: string;
}
type Named = Pick<Person, "staff" | "worker" | "teacher" | "lessonTeacher" | "realName" | "person" | "me" | "guest" | "no">;

const kindOf = (p: Pick<Person, "staff" | "worker" | "teacher" | "lessonTeacher">): WhoKind =>
  p.staff || p.worker ? "staff" : p.teacher || p.lessonTeacher ? "teacher" : "student";

export function whoOf(p: Named): Who {
  const kind = kindOf(p);
  if (p.staff) return { kind, name: p.staff.name, role: p.staff.role };
  if (p.worker) return { kind, name: p.person, role: p.person };
  if (kind === "teacher")
    return { kind, name: p.person && (p.lessonTeacher || p.realName) ? p.person : `Учитель ${p.no}` };
  return { kind, name: p.me || p.guest ? p.person : `Студент ${p.no}` };
}

/** The lesson on in a room, with those at it: the group's own size is the office's to say (sim/lessonsNow.ts). */
export interface LessonStat {
  group: string;
  teacher: string;
  from: number;
  to: number;
  came: number;
  absent: number;
}
export interface RoomStat {
  name: string;
  n: number;
  student: number;
  teacher: number;
  staff: number;
  /** of the lesson's students, in the room already */
  there: number;
  lesson: LessonStat | null;
}
export interface FloorStat {
  n: SimFloor["n"];
  /** in the building, on this floor */
  inside: number;
  /** left it: marked absent at their lesson */
  away: number;
  /** each name once (the hall is several pieces), as the plan has them */
  rooms: RoomStat[];
}

export function roomStats(floor: Pick<SimFloor, "n" | "L" | "robots" | "live">): FloorStat {
  const by = new Map<string, RoomStat>();
  for (const { name } of floor.L.rooms) {
    if (!name || by.has(name)) continue;
    const on = floor.live.get(name);
    by.set(name, {
      name,
      n: 0,
      student: 0,
      teacher: 0,
      staff: 0,
      there: 0,
      lesson: on
        ? {
            group: on.lesson.group,
            teacher: on.lesson.teacher,
            from: on.lesson.from,
            to: on.lesson.to,
            came: on.students.length,
            absent: on.absent.length,
          }
        : null,
    });
  }
  let away = 0,
    inside = 0;
  for (const p of floor.robots) {
    if (p.gone) {
      if (!p.yields) away++;
      continue;
    }
    inside++;
    const room = by.get(floor.L.byId.get(p.room)?.name ?? "");
    if (!room) continue;
    room.n++;
    room[kindOf(p)]++;
    if (p.lesson === room.name && !p.lessonTeacher) room.there++;
  }
  return { n: floor.n, inside, away, rooms: [...by.values()] };
}

/** Who is in a room now, for its card. (The old card counted the cleaner and the technician as students.) */
export function insideOf(floor: Pick<SimFloor, "L" | "robots">, name: string): Record<WhoKind, number> {
  const count = { student: 0, teacher: 0, staff: 0 };
  for (const p of floor.robots)
    if (!p.gone && p.now.pose !== POSE.out && floor.L.byId.get(p.room)?.name === name) count[kindOf(p)]++;
  return count;
}
