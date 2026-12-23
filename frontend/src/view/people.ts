// What a person is called on the map: by the names over their heads, by the search, by the links, by the logs.
import type { Person } from "../sim/types";

type Named = Pick<Person, "staff" | "me" | "guest" | "teacher" | "lessonTeacher" | "realName" | "person">;

/** Is their name written over them as a teacher's: one with a name of the schedule, or who holds a lesson now. */
export const namedTeacher = (p: Named): boolean => p.lessonTeacher || (p.teacher && !!p.realName);

/** Made by another visitor of the site. (A teacher or one of the staff who dressed themselves is shown as they were.) */
export const isGuests = (p: Pick<Person, "guest" | "teacher" | "staff">): boolean => !!p.guest && !p.teacher && !p.staff;
/** Made by a visitor of the site, this one or another: they go by the name they were given. */
export const isMade = (p: Pick<Person, "me" | "guest" | "person" | "teacher" | "staff">): boolean => (p.me || isGuests(p)) && p.person !== "";

/** The name shown for a person: one of the staff's, a teacher's, one a visitor made; "" for anybody else. */
export const nameOfPerson = (p: Named): string => (p.staff ? p.staff.name : isMade(p) || namedTeacher(p) ? p.person : "");
