// What a person is called on the map: by the names over their heads, by the search, by the links, by the logs.
import type { Person } from "../sim/types";

type Named = Pick<Person, "staff" | "me" | "teacher" | "lessonTeacher" | "realName" | "person">;

/** Is their name written over them as a teacher's: one with a name of the schedule, or who holds a lesson now. */
export const namedTeacher = (p: Named): boolean => p.lessonTeacher || (p.teacher && !!p.realName);

/** The name shown for a person: one of the staff's, a teacher's, the visitor's own; "" for anybody else. */
export const nameOfPerson = (p: Named): string => (p.staff ? p.staff.name : p.me || namedTeacher(p) ? p.person : "");
