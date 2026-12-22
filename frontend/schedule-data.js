// The rooms' schedule for the pages: loaded from the office's schedule service (backend/), and if that is not running
// from the Academy's classrooms service itself, then read the same way the service reads it (Yerevan time: the data is in
// UTC). Used by the schedule page and by the map (people go to the lessons).
import { BACKEND, CLASSROOMS } from "./config.js";

export const TZ = "Asia/Yerevan";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const hmFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
// "2026-12-22" (put together of its parts: some Safaris write this language's date as 12/22/2026)
export const dayOf = d => {
  const p = Object.fromEntries(dayFmt.formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};
export const minutesOf = d => {
  const [h, m] = hmFmt.format(d).split(":").map(Number);
  return h * 60 + m;
};
export const weekdayOf = key => DAYS[new Date(key + "T12:00:00Z").getUTCDay()];
export const addDays = (key, n) => {
  const d = new Date(key + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// the lessons of one day: { room, roomType, kind, group, teacher, from, to (minutes), once }
// (asked many times a minute by the map, the plates and the logs: a day's list is worked out once per copy of the
// schedule and kept; the list is shared, not to be changed by who asks)
const days = new WeakMap();
export function onDay(items, key) {
  let kept = days.get(items);
  if (!kept) days.set(items, (kept = new Map()));
  let list = kept.get(key);
  if (!list) {
    if (kept.size > 40) kept.clear();
    kept.set(key, (list = dayList(items, key)));
  }
  return list;
}
function dayList(items, key) {
  const wd = weekdayOf(key),
    out = [];
  for (const s of items) {
    const a = new Date(s.startDate),
      b = new Date(s.endDate);
    if (isNaN(+a) || isNaN(+b)) continue;
    const first = dayOf(a),
      last = dayOf(b);
    const on = s.isOneTime ? first === key : first <= key && key <= last && (s.repeatDays || []).includes(wd);
    if (!on) continue;
    const from = minutesOf(a),
      to = minutesOf(b);
    if (to <= from) continue;
    out.push({
      room: s.roomName,
      roomType: s.roomType,
      kind: s.studentEmployment,
      group: s.group,
      teacher: s.teacher,
      from,
      to,
      once: !!s.isOneTime,
    });
  }
  return out.sort((p, q) => p.from - q.from);
}

// the rooms: classrooms first, then meeting rooms, each by name
export function roomsOf(items) {
  const type = new Map();
  for (const s of items) if (s.roomName && !type.has(s.roomName)) type.set(s.roomName, s.roomType);
  return [...type]
    .map(([name, t]) => ({ name, type: t }))
    .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "Classroom" ? -1 : 1));
}

// what is on in each room at a moment: Map(room name -> lesson)
export function liveLessons(items, date = new Date()) {
  const now = minutesOf(date),
    live = new Map();
  for (const l of onDay(items, dayOf(date))) if (l.from <= now && now < l.to && !live.has(l.room)) live.set(l.room, l);
  return live;
}

// every entry, page by page (the classrooms service gives 200 by default)
async function fetchPaged(api) {
  const out = [],
    seen = new Set(),
    size = 500;
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${api}?page=${page}&limit=${size}`);
    if (!res.ok) throw new Error(`сервер ответил ${res.status}`);
    const list = await res.json();
    if (!Array.isArray(list)) throw new Error("пришли не те данные");
    for (const s of list)
      if (!seen.has(s._id)) {
        seen.add(s._id);
        out.push(s);
      }
    if (list.length < size) break;
  }
  return out;
}
async function fetchBackend() {
  const res = await fetch(`${BACKEND}/api/schedules`);
  if (!res.ok) throw new Error(`сервис расписания ответил ${res.status}`);
  const list = await res.json();
  if (!Array.isArray(list)) throw new Error("сервис расписания прислал не те данные");
  return list;
}

// { items, from }: from is "backend" or "classrooms", so the page can say where its data came from
export async function loadSchedule() {
  let err;
  if (BACKEND) {
    try {
      return { items: await fetchBackend(), from: "backend" };
    } catch (e) {
      err = e;
    }
  }
  try {
    return { items: await fetchPaged(CLASSROOMS), from: "classrooms" };
  } catch (e) {
    throw err || e;
  }
}
