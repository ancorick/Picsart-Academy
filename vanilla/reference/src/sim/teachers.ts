// @ts-nocheck
// The teachers' names, from the schedule (a teacher belongs to the floor where most of their lessons are), and the
// schedule taken again every few minutes (watchSchedule). app.js's state: state.js.
import { app } from "../scene/context";
import { loadSchedule, dayOf } from "../config/schedule";
import { boot } from "../ui/boot";
import { nobodyYet } from "../scene/intro";

// The teachers' names, from the schedule: a teacher belongs to the floor where most of their lessons still to come are
// (one whose name a room bears, as Vardan Grigoryan's studio, to that room's floor: the room is theirs); each floor's
// teachers take its busiest ones' names for good.
export function nameTeachers() {
  const clean = t => (t ? String(t).split(/\s+/).filter(Boolean).join(" ") : "");
  const today = dayOf(new Date()),
    floorOf = new Map(),
    count = new Map(),
    home = new Map();
  for (const w of app.worlds.values())
    for (const r of w.L.rooms) if (r.name && !floorOf.has(r.name)) floorOf.set(r.name, w.n);
  for (const it of app.schedule || []) {
    const t = clean(it.teacher),
      n = floorOf.get(it.roomName),
      end = new Date(it.endDate);
    if (!t || !n || t === "Students" || isNaN(+end) || dayOf(end) < today) continue;
    const c = count.get(t) || new Map();
    c.set(n, (c.get(n) || 0) + 1);
    count.set(t, c);
  }
  for (const [room, n] of floorOf)
    if (count.has(room) || [...(app.schedule || [])].some(it => clean(it.teacher) === room)) home.set(room, n);
  const byFloor = new Map([...app.worlds.keys()].map(n => [n, []]));
  for (const [t, c] of count) {
    const n = home.has(t) ? home.get(t) : [...c].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    byFloor.get(n)?.push([t, [...c.values()].reduce((a, b) => a + b, 0)]);
  }
  for (const [t, n] of home) if (!byFloor.get(n).some(([x]) => x === t)) byFloor.get(n).push([t, 0]);
  for (const w of app.worlds.values()) {
    const list = byFloor
      .get(w.n)
      .sort((a, b) => +home.has(b[0]) - +home.has(a[0]) || b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([t]) => t);
    w.crowd.setTeachers(list, new Map([...home].filter(([, n]) => n === w.n).map(([room]) => [room, room])));
  }
}

export async function watchSchedule() {
  const reload = async () => {
    try {
      const first = !app.schedule;
      app.schedule = (await loadSchedule()).items;
      nameTeachers();
      // (the lessons' people put in their places at once only while nobody is seen yet; the schedule come later, they walk)
      app.syncLessons(first && (!!boot || nobodyYet()));
    } catch (e) {
      /* no schedule: the office goes on as it was */
    }
  };
  await reload();
  setInterval(() => app.syncLessons(), 4_000);
  setInterval(reload, 5 * 60_000);
}
