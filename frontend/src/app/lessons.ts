// What the office says of itself, brought to the map: the schedule (at the start and every five minutes), the office's
// numbers of the day shown, the staff on site and the lines the teachers wrote (today's again every minute). All of it
// goes into the store for the panels; the lessons on at the moment shown, the teachers' names and the staff go to the
// sim, which sends its people there.
// Nobody answers: the office lives on without lessons, as it was. The office's service asleep: it answers when it has
// woken, up to a minute and a half later, and the people walk to the lessons then.
import { dayOf, liveLessons, type ScheduleItem } from "../config/schedule";
import { askDay, knownDay, loadSchedule, type OfficeNews, type OfficeStaff } from "../events/schedule";
import { countOf, type DayNumbers } from "../sim/lessonsNow";
import { teachersOf } from "../sim/roster";
import type { Lesson, StaffMember } from "../sim/types";
import { theOffice } from "../view/session";
import { office, setOffice, useOffice, type GroupNumbers } from "../view/store";

/** the numbers of the day shown are looked after so often (events/schedule.ts keeps from asking for them more than once
 * a minute) */
const CHECK_MS = 4000,
  RELOAD_MS = 5 * 60_000;

/** The lessons on at a moment, by room, each with its group's numbers of that day. The schedule's own lessons are shared. */
export function lessonsAt(items: readonly ScheduleItem[] | null, at: Date, numbers: DayNumbers | null): Map<string, Lesson> {
  const on = new Map<string, Lesson>();
  if (!items) return on;
  const day = dayOf(at);
  for (const [room, l] of liveLessons(items, at)) {
    const count = countOf(numbers, day, l.group);
    on.set(room, { ...l, expected: count?.expected ?? undefined, present: count?.present ?? undefined });
  }
  return on;
}
/** The office's list as the sim knows people: what is shown of their work is its label. */
export const staffOf = (list: readonly OfficeStaff[]): (StaffMember & Pick<OfficeStaff, "floor">)[] =>
  list.map((p) => ({ id: String(p.id), name: p.name, role: p.roleLabel || p.role || "", floor: p.floor }));

/** Are these the same numbers? Today's come anew every minute: the panels are not to be drawn again for nothing. */
export function sameNumbers(a: GroupNumbers | null, b: GroupNumbers | null): boolean {
  if (!a || !b || a.day !== b.day) return a === b;
  const keys = Object.keys(a.groups);
  return (
    keys.length === Object.keys(b.groups).length &&
    keys.every((k) => {
      const x = a.groups[k],
        y = b.groups[k];
      return !!x && !!y && x.expected === y.expected && x.present === y.present;
    })
  );
}
const sameLines = (a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean =>
  a.size === b.size && [...a].every(([name, text]) => b.get(name) === text);

/** After startSession(). The function given back ends it. */
export function startLessons(): () => void {
  const { sim, floors } = theOffice(),
    shownAt = (): Date => office().moment ?? new Date();
  let over = false,
    staff: ReturnType<typeof staffOf> = [],
    checks: ReturnType<typeof setInterval> | undefined,
    reloads: ReturnType<typeof setInterval> | undefined;

  const news: OfficeNews = {
    onStaff(list) {
      if (over) return;
      staff = staffOf(list);
      sim.setStaff(staff);
    },
    onSays(says) {
      if (!over && !sameLines(says, office().says)) setOffice({ says });
    },
  };
  /** What is known of the moment shown, to the store and the sim. */
  function show(): void {
    const at = shownAt(),
      known = knownDay(dayOf(at)),
      numbers = known && { day: known.day, groups: known.groups };
    // (numbers of another day are never left standing: none until its own have come)
    if (!sameNumbers(numbers, office().numbers)) setOffice({ numbers });
    sim.setLessons(lessonsAt(office().schedule, at, numbers));
  }
  function ask(): void {
    const day = dayOf(shownAt()),
      had = knownDay(day);
    void askDay(day, news).then((got) => {
      if (!over && got && got !== had && day === dayOf(shownAt())) show();
    });
  }
  async function reload(): Promise<void> {
    try {
      const { items } = await loadSchedule();
      if (over) return;
      setOffice({ schedule: items });
      sim.setTeachers(teachersOf(items, dayOf(new Date()), floors));
    } catch {
      /* no schedule: the office goes on as it was, asked again in five minutes */
    }
    if (over) return;
    // (after the teachers: one of the office's own people may be among them, then they are not there twice)
    sim.setStaff(staff);
    show();
    ask();
  }

  const offMoment = useOffice.subscribe((s, was) => {
    if (s.moment === was.moment && s.minute === was.minute) return;
    show();
    ask();
  });
  void reload().then(() => {
    if (over) return;
    checks = setInterval(ask, CHECK_MS);
    reloads = setInterval(reload, RELOAD_MS);
  });
  return () => {
    over = true;
    offMoment();
    clearInterval(checks);
    clearInterval(reloads);
  };
}
