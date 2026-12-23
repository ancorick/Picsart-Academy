// @ts-nocheck
// The rooms' schedule from the Academy's classrooms service (https://classrooms.picsartacademy.am/api/schedules):
// every entry is a course in one room (from its first to its last date, on some days of the week, at the times of its
// start and end) or a one-time event. Shown in Yerevan time: today's board (rooms down, hours across, a line at the
// present moment) and the week (Monday to Sunday) under it. ?date=YYYY-MM-DD shows another day and its week.
import { loadSchedule } from "../events/schedule";
import { onDay, roomsOf, dayOf, minutesOf, addDays, hhmm } from "../config/schedule";
const KIND = {
  Lesson: ["Урок", "var(--lesson)"],
  Lecture: ["Лекция", "var(--lecture)"],
  Practice: ["Практика", "var(--practice)"],
  Exam: ["Экзамен", "var(--exam)"],
  Interview: ["Собеседование", "var(--interview)"],
  Other: ["Другое", "var(--other)"],
};
const kindOf = k => KIND[k] || [k || "Другое", "var(--other)"];
const $ = id => document.getElementById(id);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === "class") n.className = v;
    else if (k === "style") n.style.cssText = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.filter(k => k != null && k !== false));
  return n;
};

const longDate = key =>
  new Date(key + "T12:00:00Z").toLocaleDateString("ru-RU", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
const shortDate = key =>
  new Date(key + "T12:00:00Z").toLocaleDateString("ru-RU", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });

const TYPE = { Classroom: "аудитория", Meetingroom: "переговорная" };
const roomList = items => roomsOf(items).map(r => ({ name: r.name, type: TYPE[r.type] || r.type }));

// slots that overlap in time go on separate lanes of their room's row
function lanes(slots) {
  const ends = [];
  for (const s of slots) {
    let k = ends.findIndex(e => e <= s.from);
    if (k < 0) {
      k = ends.length;
      ends.push(0);
    }
    ends[k] = s.to;
    s.lane = k;
  }
  return Math.max(1, ends.length);
}

function renderDay(rooms, slots, key, today) {
  const board = $("board");
  board.replaceChildren();
  if (!slots.length) {
    board.append(el("p", { class: "empty" }, "В этот день занятий нет."));
    return null;
  }
  // the hours shown: from the first start to the last end, whole hours, at least 9:00 to 21:00
  const h0 = Math.min(9, Math.floor(Math.min(...slots.map(s => s.from)) / 60)),
    h1 = Math.max(21, Math.ceil(Math.max(...slots.map(s => s.to)) / 60));
  const span = (h1 - h0) * 60,
    x = m => ((m - h0 * 60) / span) * 100;
  board.style.setProperty("--cols", String(h1 - h0));
  const scale = el("div", { class: "scale" });
  // (the first hour's label starts at its line, the last one ends at it, so neither sticks out of the board)
  for (let h = h0; h <= h1; h++)
    scale.append(
      el(
        "span",
        { style: `left:${x(h * 60)}%;transform:translateX(${h === h0 ? 0 : h === h1 ? -100 : -50}%)` },
        `${h}:00`,
      ),
    );
  board.append(el("div", { class: "hours" }, el("div"), scale));
  const now = today ? minutesOf(new Date()) : -1;
  for (const r of rooms) {
    const mine = slots.filter(s => s.room === r.name),
      n = lanes(mine),
      lane = el("div", { class: "lane" });
    for (const s of mine) {
      const [label, c] = kindOf(s.kind),
        state = now >= s.to ? "past" : now >= s.from ? "live" : "";
      lane.append(
        el(
          "div",
          {
            class: `slot ${state}`.trim(),
            style: `--c:${c};left:${x(s.from)}%;width:calc(${x(s.to) - x(s.from)}% - 3px);top:${4 + s.lane * 50}px;height:46px`,
            title: `${s.group}\n${s.teacher}\n${label}, ${hhmm(s.from)}–${hhmm(s.to)}${s.once ? ", разово" : ""}`,
          },
          el("b", {}, s.group),
          el("span", {}, `${hhmm(s.from)}–${hhmm(s.to)}, ${s.teacher}`),
        ),
      );
    }
    board.append(
      el(
        "div",
        { class: "row", style: `min-height:${8 + n * 50}px` },
        el("div", { class: "room" }, el("b", {}, r.name), el("small", {}, r.type)),
        lane,
      ),
    );
  }
  if (today && now >= h0 * 60 && now <= h1 * 60) {
    // the present moment: a line across the rooms (its left edge sits where the hours begin)
    board.append(
      el("div", { class: "nowline", style: `left:calc(var(--room-w) + (100% - var(--room-w)) * ${x(now) / 100})` }),
    );
  }
  return now;
}

function renderWeek(rooms, list, key, todayKey) {
  const week = $("week"),
    mon = addDays(key, -((new Date(key + "T12:00:00Z").getUTCDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, k) => addDays(mon, k)),
    per = days.map(d => onDay(list, d));
  week.replaceChildren(el("div"));
  for (const d of days) week.append(el("div", { class: `dh${d === todayKey ? " today" : ""}` }, shortDate(d)));
  const h0 = 8 * 60,
    span = 15 * 60,
    x = m => Math.max(0, Math.min(100, ((m - h0) / span) * 100));
  for (const r of rooms) {
    week.append(el("div", { class: "rn" }, r.name));
    days.forEach((d, k) => {
      const mine = per[k].filter(s => s.room === r.name),
        mini = el("div", { class: "mini" });
      for (const s of mine) {
        const [label, c] = kindOf(s.kind);
        mini.append(
          el("i", {
            style: `--c:${c};left:${x(s.from)}%;width:${x(s.to) - x(s.from)}%`,
            title: `${s.group}, ${hhmm(s.from)}–${hhmm(s.to)}\n${s.teacher}\n${label}`,
          }),
        );
      }
      week.append(
        el(
          "div",
          { class: `cell${d === todayKey ? " today" : ""}` },
          mini,
          el(
            "span",
            { class: "n" },
            mine.length ? `${mine.length} ${plural(mine.length, "занятие", "занятия", "занятий")}` : "свободна",
          ),
        ),
      );
    });
  }
}
const plural = (n, one, few, many) =>
  n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many;

function renderLegend() {
  $("legend").replaceChildren(...Object.values(KIND).map(([label, c]) => el("li", { style: `--c:${c}` }, label)));
}

async function main() {
  renderLegend();
  const asked = new URLSearchParams(location.search).get("date"),
    todayKey = dayOf(new Date());
  const key = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : todayKey,
    isToday = key === todayKey;
  let list;
  try {
    list = (await loadSchedule()).items;
  } catch (e) {
    $("when").replaceChildren(
      el(
        "span",
        { class: "error" },
        `Не удалось загрузить расписание с classrooms.picsartacademy.am (${e.message}). Обновите страницу.`,
      ),
    );
    return;
  }
  const rooms = roomList(list),
    slots = onDay(list, key);
  $("when").textContent =
    `${longDate(key)[0].toUpperCase()}${longDate(key).slice(1)}. ${rooms.length} ${plural(rooms.length, "помещение", "помещения", "помещений")}, ${slots.length} ${plural(slots.length, "занятие", "занятия", "занятий")} за день.`;
  $("day-title").textContent = isToday ? "Сегодня" : shortDate(key);
  const tell = () => {
    const now = renderDay(rooms, slots, key, isToday);
    if (!isToday) {
      $("now").textContent = "";
      return;
    }
    const live = slots.filter(s => now >= s.from && now < s.to),
      next = slots.find(s => s.from > now);
    $("now").replaceChildren(
      el("b", {}, hhmm(now)),
      live.length
        ? `, идут ${live.length} ${plural(live.length, "занятие", "занятия", "занятий")} в ${new Set(live.map(s => s.room)).size} из ${rooms.length} помещений`
        : next
          ? `, сейчас свободно, следующее в ${hhmm(next.from)} (${next.room})`
          : ", на сегодня занятия закончились",
    );
  };
  tell();
  if (isToday) setInterval(tell, 60_000);
  // on a narrow screen the board opens at the present moment (today) or at the day's first lesson
  const wrap = $("board").parentElement,
    board = $("board");
  if (slots.length && wrap.scrollWidth > wrap.clientWidth + 4) {
    /** @type {HTMLElement | null} */
    const line = board.querySelector(".nowline"),
      /** @type {HTMLElement | null} */
      first = board.querySelector(".slot");
    const at = line
      ? line.offsetLeft
      : first
        ? first.getBoundingClientRect().left - board.getBoundingClientRect().left
        : 0;
    wrap.scrollLeft = Math.max(0, at - wrap.clientWidth / 2);
  }
  renderWeek(rooms, list, key, todayKey);
}
main();
