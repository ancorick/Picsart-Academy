// @ts-nocheck
// The schedule: which lesson is on in which room at the moment shown, and the lesson's people sent there.
// app.js's state: state.js.
import { app } from "../scene/context";
import { liveLessons, dayOf } from "../config/schedule";
import { BACKEND } from "../config/backend";
import { groupKey, nameKey } from "../config/words";

// ---------- the schedule: people go to the lessons ----------
// The rooms' schedule (the office's schedule service, or the Academy's classrooms service) says which lesson is on in
// which room; a room keeps the name it has at the Academy, so a lesson finds its room by name. The floor's people
// (crowd.js) wander freely; a lesson's own ten students and its teacher go to its room and stay there while it is on,
// everybody else keeps out of it. The room's plate shows the group, when it ends and the teacher.
// The office's own numbers (backend /api/office, its database; nothing without the backend): per day, per group how
// many students it has and how many came (the teacher's marks), and the staff on site. Today's are asked again every
// minute, another day's once.
export const office = new Map(); // day -> { at, groups, staff }
// what the teachers and the staff wrote to show over their characters (the admin page's "Надпись над персонажем"):
// the person's name in small letters -> the line. Today's answer brings them, so a new one shows within a minute.
export let says = new Map();
const officeAsked = new Map(); // day -> the request on its way
const officeFailed = new Map(); // day -> when the service last failed to answer
function officeOf(day) {
  if (!BACKEND) return Promise.resolve(null);
  const had = office.get(day),
    today = day === dayOf(new Date());
  if (had && (!today || Date.now() - had.at < 60_000)) return Promise.resolve(had);
  // (one request per day at a time: the time slider dragged asked for the same day again at every step)
  // (the service not answering: asked again a minute later, not at every check of the lessons)
  if (Date.now() - (officeFailed.get(day) || 0) < 60_000) return Promise.resolve(had || null);
  let ask = officeAsked.get(day);
  if (!ask) {
    ask = fetchOffice(day, had, today);
    officeAsked.set(day, ask);
    ask.finally(() => officeAsked.delete(day));
  }
  return ask;
}
async function fetchOffice(day, had, today) {
  try {
    const res = await fetch(`${BACKEND}/api/office?date=${day}`);
    if (!res.ok) throw new Error(String(res.status));
    const o = await res.json();
    office.set(day, { at: Date.now(), groups: o.groups || {}, staff: o.staff || [] });
    if (today)
      says = new Map(Object.entries(o.says || {}).map(([name, text]) => [groupKey(name).toLowerCase(), String(text)]));
    officeFailed.delete(day);
    if (today || !staffNow) placeStaff(o.staff || []);
    return office.get(day);
  } catch (e) {
    officeFailed.set(day, Date.now());
    if (had) had.at = Date.now();
    return had || null;
  }
}
// the staff on the floors: each on the floor given (with none: the one their id falls to); again at every lesson check
// (a floor rebuilt by the admin panel has new people)
// The people who live on the map always, with their own avatars (AVATARS), the office's list or not: one of the
// floor's people for good, as one of the staff; not when the list or the schedule's teachers have them already.
// (stay: where they always are, standing: "sofa", by the hall's yellow sofa)
const RESIDENTS = [
  { id: "resident:rafayel-zakharyan", name: "Rafayel Zakharyan", roleLabel: "", floor: 1, stay: "sofa" },
];
// The staff the map always has at least (the office's list and the residents counted), and those who make them up when
// the list is short: no one's name, their work instead
const STAFF_MIN = 5;
const OFFICE_STAFF = [
  { id: "office:admin", name: "Администратор", roleLabel: "Персонал", floor: 1 },
  { id: "office:coordinator", name: "Координатор", roleLabel: "Персонал", floor: 2 },
  { id: "office:manager", name: "Менеджер по обучению", roleLabel: "Персонал", floor: 1 },
  { id: "office:methodist", name: "Методист", roleLabel: "Персонал", floor: 2 },
];
// a resident's place on the floor w: { i, j, flip, back, stand } (which way they look: v1's flip and back)
function stayOn(w, p) {
  const s = p.stay === "sofa" && w.L.bySofa;
  if (!s) return null;
  const [fi, fj] = s.face,
    flip = Math.abs(fi) > Math.abs(fj);
  return { i: s.i, j: s.j, flip, back: (flip ? fi : fj) < 0, stand: true };
}
let staffNow = null;
function placeStaff(list) {
  staffNow = list;
  const has = new Set(list.map(p => nameKey(p.name)));
  for (const w of app.worlds.values())
    for (const rb of w.robots) if (rb.realName && !rb.ghost) has.add(nameKey(rb.realName));
  const all = [...list, ...RESIDENTS.filter(p => !has.has(nameKey(p.name)))];
  // (fewer than STAFF_MIN in all: the office's own, named by their work, make up the rest)
  all.push(...OFFICE_STAFF.slice(0, Math.max(0, STAFF_MIN - all.length)));
  const fl = p => p.floor || ([...String(p.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 2) + 1;
  for (const w of app.worlds.values())
    w.crowd.setStaff(all.filter(p => fl(p) === w.n).map(p => (p.stay ? { ...p, stay: stayOn(w, p) } : p)));
}
// On both floors. atOnce: the lessons are put in place at once (only when the page opens and the schedule first comes);
// else a lesson's people hurry to it and the others hurry out.
export function syncLessons(atOnce = false) {
  const at = app.pickedAt || new Date(),
    now = app.schedule ? liveLessons(app.schedule, at) : new Map();
  // (each lesson with its group's numbers, when the office has them: how many students, how many came)
  const o = office.get(dayOf(at));
  for (const l of now.values()) {
    const g = o && o.groups[groupKey(l.group)];
    l.expected = g ? g.expected : undefined;
    l.present = g ? g.present : undefined;
  }
  placeStaff(staffNow || []);
  officeOf(dayOf(at)).then(x => {
    if (x && x !== o) syncLessons();
  });
  for (const w of app.worlds.values()) {
    const names = new Set(w.L.rooms.map(r => r.name));
    w.live = new Map([...now].filter(([room]) => names.has(room)));
    w.crowd.setLessons(w.live, atOnce);
  }
}
