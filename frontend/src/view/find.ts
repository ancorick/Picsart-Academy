// What the search finds: the rooms of both floors and the people with names.
import { tr } from "../config/lang";
import type { FloorNo } from "../config/types";
import type { OfficeSim, Person } from "../sim/types";
import { isGuests, nameOfPerson } from "./people";

export interface Found {
  kind: "room" | "person";
  name: string;
  sub: string;
  /** of its dot */
  color: string;
  go: { room: string; floor: FloorNo } | { person: Person };
}
const STAFF = "#34d399",
  TEACHER = "#f59e0b",
  ROOM = "#818cf8";
/** so many are shown */
export const MOST = 8;

/** All that can be found now, each name once: the rooms as the plans have them, then the people. */
export function findables(sim: Pick<OfficeSim, "floors" | "flyers">): Found[] {
  const out: Found[] = [],
    rooms = new Set<string>(),
    people = new Set<string>();
  for (const { n, L } of [sim.floors[1], sim.floors[2]])
    for (const { name, color } of L.rooms) {
      if (!name || rooms.has(name)) continue;
      rooms.add(name);
      out.push({ kind: "room", name, sub: tr("комната · {0} этаж", n), color: color ? color.slice(0, 7) : ROOM, go: { room: name, floor: n } });
    }
  for (const list of [sim.floors[1].robots, sim.flyers, sim.floors[2].robots])
    for (const p of list) {
      const name = p.gone ? "" : nameOfPerson(p);
      if (!name || people.has(name)) continue;
      people.add(name);
      out.push({ kind: "person", name, sub: workOf(p), color: p.staff ? STAFF : p.color || TEACHER, go: { person: p } });
    }
  return out;
}
const workOf = (p: Person): string =>
  p.me ? tr("это вы") : isGuests(p) && !p.teacher && !p.lessonTeacher ? tr("персонаж студента") : p.staff ? p.staff.role : p.lesson ? tr("учитель · ведёт {0}", p.lesson) : tr("учитель");

const key = (s: string): string => s.toLowerCase().replace(/ё/g, "е").trim();
/** First those whose name or a word of it begins so, then those that have it inside. Nothing typed: the first rooms. */
export function find(all: readonly Found[], query: string, most = MOST): Found[] {
  const q = key(query);
  if (!q) return all.filter((o) => o.kind === "room").slice(0, most);
  const starts: Found[] = [],
    inside: Found[] = [];
  for (const o of all) {
    const name = key(o.name);
    if (name.startsWith(q) || name.split(/\s+/).some((word) => word.startsWith(q))) starts.push(o);
    else if (name.includes(q)) inside.push(o);
  }
  return [...starts, ...inside].slice(0, most);
}
