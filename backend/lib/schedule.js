// What the schedule means: every entry is a course in one room (from its first to its last date, on some weekdays, at the
// start and end times of its dates) or a one-time event. All of it is read in Yerevan time (the service keeps UTC).
export const TZ = "Asia/Yerevan";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const hmFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export const dayOf = d => dayFmt.format(d); // "2026-11-26"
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
export const isDayKey = s =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T12:00:00Z"));

// the lessons of one day, by start: { room, roomType, kind, group, teacher, from, to (minutes), once }
// (worked out once per copy of the schedule and day, and kept: the map asks every few seconds; the list is shared, not
// to be changed by who asks)
const days = new WeakMap();
export function onDay(items, key) {
  let kept = days.get(items);
  if (!kept) days.set(items, (kept = new Map()));
  let list = kept.get(key);
  if (!list) {
    if (kept.size > 60) kept.clear();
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
    if (Number.isNaN(+a) || Number.isNaN(+b)) continue;
    const first = dayOf(a),
      last = dayOf(b);
    const on = s.isOneTime ? first === key : first <= key && key <= last && (s.repeatDays || []).includes(wd);
    if (!on) continue;
    const from = minutesOf(a),
      to = minutesOf(b);
    if (to <= from) continue;
    out.push({
      id: s._id,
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
  return out.sort((p, q) => p.from - q.from || String(p.room).localeCompare(String(q.room)));
}

// every room that appears in the schedule: { name, type }, classrooms first
export function roomsOf(items) {
  const type = new Map();
  for (const s of items) if (s.roomName && !type.has(s.roomName)) type.set(s.roomName, s.roomType);
  return [...type]
    .map(([name, t]) => ({ name, type: t }))
    .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "Classroom" ? -1 : 1));
}

// where every room stands at a moment: what is on, what is next today
export function statusAt(items, date = new Date()) {
  const key = dayOf(date),
    now = minutesOf(date),
    lessons = onDay(items, key);
  const rooms = roomsOf(items).map(r => {
    const mine = lessons.filter(l => l.room === r.name);
    return {
      ...r,
      now: mine.find(l => l.from <= now && now < l.to) || null,
      next: mine.find(l => l.from > now) || null,
      today: mine.length,
    };
  });
  return { date: key, minutes: now, rooms };
}
