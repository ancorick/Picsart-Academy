// The life of the whole building: its two floors with their people, the stairs between them, who gives which lesson
// where, the staff, the visitor's own person. It knows of no page, no React and no three.js: it is given the floors
// (office/floor.ts), the schedule and the office's numbers (events/), and stepped by its clock (clock.ts).
import { dayOf, liveLessons, type ScheduleItem } from "../config/schedule";
import { groupKey, nameKey } from "../config/words";
import { EXITS, FLIGHT, M } from "../office/storeys";
import type { FloorModel, FloorNo } from "../office/types";
import { createCrowd } from "./crowd";
import { createFlights } from "./flights";
import { peopleOf } from "./people";
import type { Lesson, LifeEvent, Person, Place, World } from "./types";

/** Somebody of the office's list, or one the map has always. */
export interface StaffMember {
  id: string;
  name: string;
  role?: string;
  roleLabel?: string;
  floor?: number;
  /** where they always are: by the hall's sofa */
  stay?: "sofa";
}
/** The office's numbers of a day: per group how many students it has and how many came; the staff on site. */
export interface OfficeDay {
  groups: Record<string, { expected?: number; present?: number }>;
  staff: StaffMember[];
}

// The people who live on the map always, the office's list or not: one of the floor's people for good, as one of the
// staff; not when the list or the schedule's teachers have them already.
const RESIDENTS: StaffMember[] = [
  { id: "resident:rafayel-zakharyan", name: "Rafayel Zakharyan", roleLabel: "", floor: 1, stay: "sofa" },
];
// The staff the map always has at least (the office's list and the residents counted), and those who make them up when
// the list is short: no one's name, their work instead
const STAFF_MIN = 5;
const OFFICE_STAFF: StaffMember[] = [
  { id: "office:admin", name: "Администратор", roleLabel: "Персонал", floor: 1 },
  { id: "office:coordinator", name: "Координатор", roleLabel: "Персонал", floor: 2 },
  { id: "office:manager", name: "Менеджер по обучению", roleLabel: "Персонал", floor: 1 },
  { id: "office:methodist", name: "Методист", roleLabel: "Персонал", floor: 2 },
];

// a resident's place on the floor w, and which way they look there
function stayOn(w: World, p: StaffMember): Partial<Place> | null {
  const s = p.stay === "sofa" ? w.L.bySofa : undefined;
  if (!s) return null;
  const [fi, fj] = s.face,
    flip = Math.abs(fi) > Math.abs(fj);
  return { i: s.i, j: s.j, flip, back: (flip ? fi : fj) < 0, stand: true };
}

export interface OfficeSimOptions {
  rng?: () => number;
  /** told of what people do: the logs */
  onEvent?: (floor: FloorNo, e: LifeEvent) => void;
}

export function createOfficeSim({ rng = Math.random, onEvent = () => {} }: OfficeSimOptions = {}) {
  /** both floors, made once and kept: their people live on whichever floor is shown */
  const worlds = new Map<FloorNo, World>();
  const flights = createFlights({ worlds, M, FLIGHT, logEvent: onEvent });
  let schedule: ScheduleItem[] | null = null,
    picked: Date | null = null,
    day: OfficeDay | null = null,
    staff: StaffMember[] = [];

  const crowdOf = (L: World["L"], robots: Person[], n: FloorNo) =>
    createCrowd(L, robots, rng, EXITS[n], (e: LifeEvent) => onEvent(n, e), flights.stairsOf(n));

  /** A floor and the people it begins with. */
  function settle(model: FloorModel): World {
    const robots = peopleOf(model.L, model.n, rng),
      w: World = { ...model, robots, crowd: crowdOf(model.L, robots, model.n) };
    worlds.set(model.n, w);
    return w;
  }

  /**
   * The floor made anew by the admin panel, the same people going on. quick: an item is being dragged, they keep the
   * old floor's places and paths meanwhile; else they take the new one's, whoever sits or stands somewhere staying there
   * while the place is there still (crowd.ts).
   */
  function remake(model: FloorModel, quick: boolean): World {
    const old = worlds.get(model.n);
    if (!old) return settle(model);
    const w: World = { ...model, robots: old.robots, crowd: old.crowd, live: old.live };
    worlds.set(model.n, w); // (before the names and the lessons are given: to this floor's people, not the old's)
    if (!quick) {
      w.crowd = crowdOf(w.L, w.robots, w.n);
      if (schedule) nameTeachers();
      w.crowd.setLessons(w.live ?? new Map());
    }
    return w;
  }

  // The teachers' names, from the schedule: a teacher belongs to the floor where most of their lessons still to come are
  // (one whose name a room bears, as Vardan Grigoryan's studio, to that room's floor: the room is theirs); each floor's
  // teachers take its busiest ones' names for good.
  function nameTeachers(): void {
    const items = schedule ?? [],
      today = dayOf(new Date()),
      floorOf = new Map<string, FloorNo>(),
      count = new Map<string, Map<FloorNo, number>>(),
      home = new Map<string, FloorNo>();
    for (const w of worlds.values())
      for (const r of w.L.rooms) if (r.name && !floorOf.has(r.name)) floorOf.set(r.name, w.n);
    for (const it of items) {
      const t = groupKey(it.teacher),
        n = floorOf.get(it.roomName),
        end = new Date(it.endDate);
      if (!t || !n || t === "Students" || isNaN(+end) || dayOf(end) < today) continue;
      const c = count.get(t) ?? new Map<FloorNo, number>();
      c.set(n, (c.get(n) ?? 0) + 1);
      count.set(t, c);
    }
    for (const [room, n] of floorOf)
      if (count.has(room) || items.some(it => groupKey(it.teacher) === room)) home.set(room, n);
    const byFloor = new Map<FloorNo, [string, number][]>([...worlds.keys()].map(n => [n, []]));
    for (const [t, c] of count) {
      const n = home.get(t) ?? [...c].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0];
      byFloor.get(n)?.push([t, [...c.values()].reduce((a, b) => a + b, 0)]);
    }
    for (const [t, n] of home) if (!byFloor.get(n)?.some(([x]) => x === t)) byFloor.get(n)?.push([t, 0]);
    for (const w of worlds.values()) {
      const list = (byFloor.get(w.n) ?? [])
        .sort((a, b) => +home.has(b[0]) - +home.has(a[0]) || b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([t]) => t);
      w.crowd.setTeachers(list, new Map([...home].filter(([, n]) => n === w.n).map(([room]) => [room, room])));
    }
  }

  // The staff on the floors: each on the floor given (with none: the one their id falls to); again at every lesson check
  // (a floor rebuilt by the admin panel has new people).
  function placeStaff(): void {
    const has = new Set(staff.map(p => nameKey(p.name)));
    for (const w of worlds.values())
      for (const rb of w.robots) if (rb.realName && !rb.ghost) has.add(nameKey(rb.realName));
    const all = [...staff, ...RESIDENTS.filter(p => !has.has(nameKey(p.name)))];
    // (fewer than STAFF_MIN in all: the office's own, named by their work, make up the rest)
    all.push(...OFFICE_STAFF.slice(0, Math.max(0, STAFF_MIN - all.length)));
    const floorOf = (p: StaffMember) =>
      p.floor || ([...String(p.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 2) + 1;
    for (const w of worlds.values())
      w.crowd.setStaff(all.filter(p => floorOf(p) === w.n).map(p => ({ ...p, stay: p.stay ? stayOn(w, p) : null })));
  }

  /**
   * Who is at which lesson at the moment shown, on both floors. atOnce: the lessons' people are put in their places at
   * once (only while nobody is seen yet); else they hurry there and the others hurry out.
   */
  function syncLessons(atOnce = false): void {
    const at = picked ?? new Date(),
      now: Map<string, Lesson> = schedule ? liveLessons(schedule, at) : new Map();
    // (each lesson with its group's numbers, when the office has them: how many students, how many came)
    for (const l of now.values()) {
      const g = day?.groups[groupKey(l.group)];
      l.expected = g?.expected;
      l.present = g?.present;
    }
    placeStaff();
    for (const w of worlds.values()) {
      const names = new Set(w.L.rooms.map(r => r.name));
      w.live = new Map([...now].filter(([room]) => names.has(room)));
      w.crowd.setLessons(w.live, atOnce);
    }
  }

  return {
    worlds: worlds as ReadonlyMap<FloorNo, World>,
    flyers: flights.flyers,
    flights,
    settle,
    remake,
    syncLessons,
    /** The rooms' schedule, come or come anew. */
    setSchedule(items: ScheduleItem[], atOnce = false): void {
      schedule = items;
      nameTeachers();
      syncLessons(atOnce);
    },
    schedule: () => schedule,
    /** The moment shown: null, now. */
    setMoment(at: Date | null): void {
      picked = at;
    },
    moment: (): Date => picked ?? new Date(),
    picked: () => picked,
    /** The office's numbers of the day shown (null: it has none). */
    setDay(d: OfficeDay | null): void {
      day = d;
    },
    /** The staff on site. */
    setStaff(list: StaffMember[]): void {
      staff = list;
      placeStaff();
    },
    /** Somebody new comes in: at the main door, or is somewhere on the first floor already. */
    join(rb: Person, door: boolean): boolean {
      const w = worlds.get(1);
      w?.crowd.join(rb, door);
      return !!w;
    },
    /** Somebody gone from the building, wherever they are. */
    remove(rb: Person): void {
      for (const w of worlds.values()) if (w.robots.includes(rb)) w.crowd.take(rb);
      const k = flights.flyers.findIndex(f => f.rb === rb); // (on the stairs)
      if (k >= 0) flights.flyers.splice(k, 1);
    },
    /** dt seconds of life. */
    step(dt: number): void {
      for (const w of worlds.values()) w.crowd.step(dt);
      flights.flightSteps(dt);
    },
  };
}
export type OfficeSim = ReturnType<typeof createOfficeSim>;
