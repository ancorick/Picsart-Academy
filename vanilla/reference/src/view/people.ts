// What a person is called on the map: by the names over their heads, by the search, by the links.
import { SHOW_TEACHER_NAMES } from "../config/features";
import type { Person } from "../sim/types";

/** The name shown for a person: a teacher's, one of the staff's, the visitor's own; "" for anybody else. */
export const nameOfPerson = (rb: Person): string =>
  rb.staff ? rb.staff.name : (rb.me || rb.lessonTeacher || (rb.teacher && rb.realName)) && rb.person ? rb.person : "";

/** Is the person's name to be written over them as a teacher's? */
export const namedTeacher = (rb: Person): boolean =>
  SHOW_TEACHER_NAMES && !!(rb.lessonTeacher || (rb.teacher && rb.realName));
