// @ts-nocheck
// The logs panel of v2 (as v1's "Logs"): how full each room is now and who is at which lesson, the day's lessons room by
// room with their times, and a feed of what people do (who went from which room to which and why, who left the
// building and who came in). Everything is read from the map itself: the floors' people (crowd.js), the schedule and the
// office's numbers (backend /api/office), at the moment the map shows (the time button; default now).
import { onDay, dayOf, minutesOf, hhmm } from "../config/schedule";

const MAX_EVENTS = 400;
const WHY = {
  lesson: "на урок",
  "lesson-end": "урок кончился",
  clear: "в комнате начался урок",
  absent: "отсутствует на уроке",
  walk: "",
};

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "style") n.style.cssText = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c);
  return n;
};
const clock = ms => new Date(ms).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const plural = (n, one, few, many) => {
  const a = n % 10,
    b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`;
};

// who a person is, as the logs name them
export function whoOf(rb) {
  if (rb.staff) return { kind: "staff", name: rb.staff.name, role: rb.staff.role };
  if (rb.worker) return { kind: "staff", name: rb.person, role: rb.person };
  if (rb.teacher || rb.lessonTeacher)
    return { kind: "teacher", name: rb.person && (rb.lessonTeacher || rb.realName) ? rb.person : `Учитель ${rb.no}` };
  return { kind: "student", name: rb.me ? rb.person : `Студент ${rb.no}` };
}

// src: { worlds() -> the floors, schedule() -> the schedule's items, moment() -> Date, office(day) -> { groups },
//        groupKey(group), exits: { floor: "главный вход" } }
export function createLogs(src) {
  const events = [];
  const TABS = [
    ["rooms", "Комнаты"],
    ["day", "Расписание"],
    ["feed", "Лента"],
  ];
  let tab = "rooms",
    /** @type {any} */
    timer = 0,
    /** @type {any} */
    pending = 0,
    shown = -1,
    onlyFloor = false,
    dayKey = "";
  const body = h("div", { class: "lg-body" });
  const tabs = TABS.map(([id, text]) => {
    const b = h("button", { type: "button", role: "tab", class: "lg-tab", "data-tab": id }, text);
    b.addEventListener("click", () => {
      tab = id;
      shown = -1;
      paint();
    });
    return b;
  });
  const close = h("button", { type: "button", class: "lg-close", "aria-label": "Закрыть логи" }, "×");
  const el = h(
    "section",
    { class: "logs", id: "logs", "aria-label": "Логи", hidden: true },
    h("div", { class: "lg-head" }, h("b", {}, "Логи"), h("div", { class: "lg-tabs", role: "tablist" }, tabs), close),
    body,
  );
  close.addEventListener("click", () => toggle(false));
  let button = null;

  // a person did something (crowd.js): kept, newest first
  function push(floor, e) {
    const who = whoOf(e.rb);
    events.unshift({
      at: Date.now(),
      floor,
      type: e.type,
      from: e.from,
      to: e.to,
      why: e.why,
      who,
      lesson: e.rb.lesson,
    });
    if (events.length > MAX_EVENTS) events.length = MAX_EVENTS;
    if (!el.hidden && tab === "feed" && !pending)
      pending = setTimeout(() => {
        pending = 0;
        if (!el.hidden && tab === "feed") paint();
      }, 500);
  }

  // (the floor shown first)
  const worlds = () => [...src.worlds()].sort((a, b) => +(b.n === src.floor()) - +(a.n === src.floor()) || a.n - b.n);
  const numbers = l => {
    const o = src.office(dayOf(src.moment()));
    return o && o.groups[src.groupKey(l.group)];
  };

  // ---- rooms: who is where now
  function rooms() {
    const out = [];
    const at = src.moment();
    out.push(
      h(
        "p",
        { class: "lg-note" },
        `На ${hhmm(minutesOf(at))}${dayOf(at) === dayOf(new Date()) ? "" : `, ${dayOf(at)}`}. Считаются люди на карте: кто стоит или сидит в комнате, включая проходящих.`,
      ),
    );
    for (const w of worlds()) {
      const live = w.crowd.lessons(),
        by = new Map(),
        names = [...new Set(w.L.rooms.map(r => r.name).filter(Boolean))];
      let away = 0;
      for (const rb of w.robots) {
        if (rb.gone) {
          away++;
          continue;
        }
        const name = (w.L.byId[rb.room] || {}).name;
        if (!name) continue;
        const c = by.get(name) || { n: 0, student: 0, teacher: 0, staff: 0, lesson: 0 };
        c.n++;
        c[whoOf(rb).kind]++;
        if (rb.lesson === name && !rb.lessonTeacher) c.lesson++;
        by.set(name, c);
      }
      const total = w.robots.length - away,
        peak = Math.max(1, ...[...by.values()].map(c => c.n));
      out.push(
        h(
          "h4",
          { class: "lg-floor" },
          `${w.n} этаж · ${plural(total, "человек", "человека", "человек")} в здании`,
          away ? h("small", {}, ` · ${away} ушли (отсутствуют на уроках)`) : null,
        ),
      );
      const list = names
        .map(name => ({ name, c: by.get(name) || { n: 0 }, l: live.get(name) }))
        .sort((a, b) => +!!b.l - +!!a.l || b.c.n - a.c.n || a.name.localeCompare(b.name));
      out.push(
        h(
          "ul",
          { class: "lg-rooms" },
          list.map(({ name, c, l }) => {
            const parts = [];
            if (c.teacher) parts.push(plural(c.teacher, "учитель", "учителя", "учителей"));
            if (c.student) parts.push(plural(c.student, "студент", "студента", "студентов"));
            if (c.staff) parts.push(plural(c.staff, "сотрудник", "сотрудника", "сотрудников"));
            let lesson = null;
            if (l) {
              const ls = l.lesson,
                g = numbers(ls),
                group = l.students.size + l.absent.size;
              const exp = g && Number.isFinite(g.expected) ? g.expected : group,
                came = l.students.size;
              lesson = h(
                "div",
                { class: "lg-lesson" },
                h("b", {}, ls.group || "Урок"),
                ` · ${hhmm(ls.from)}–${hhmm(ls.to)}`,
                ls.teacher ? ` · ${ls.teacher}` : "",
                h(
                  "div",
                  {},
                  `пришли ${came} из ${exp}`,
                  l.absent.size ? h("span", { class: "lg-off" }, ` · отсутствуют ${l.absent.size}`) : "",
                  ` · уже в комнате ${c.lesson || 0}`,
                ),
              );
            }
            return h(
              "li",
              { class: l ? "on" : "" },
              h(
                "div",
                { class: "lg-row" },
                h("span", { class: "lg-name" }, name),
                h("span", { class: "lg-num" }, String(c.n)),
              ),
              h("div", { class: "lg-bar" }, h("i", { style: `width:${(c.n / peak) * 100}%` })),
              parts.length ? h("div", { class: "lg-who" }, parts.join(" · ")) : null,
              lesson,
            );
          }),
        ),
      );
    }
    return out;
  }

  // ---- the day's lessons, room by room
  function day() {
    const at = src.moment(),
      key = dayOf(at),
      now = minutesOf(at),
      items = src.schedule();
    if (!items) return [h("p", { class: "lg-note" }, "Расписание ещё загружается…")];
    const floorOf = new Map();
    for (const w of worlds()) for (const r of w.L.rooms) if (r.name && !floorOf.has(r.name)) floorOf.set(r.name, w.n);
    const all = onDay(items, key).filter(l => floorOf.has(l.room)),
      by = new Map();
    for (const l of all) {
      if (!by.has(l.room)) by.set(l.room, []);
      by.get(l.room).push(l);
    }
    const out = [
      h(
        "p",
        { class: "lg-note" },
        `${key}, ${plural(all.length, "занятие", "занятия", "занятий")} в ${plural(by.size, "комнате", "комнатах", "комнатах")}. Время ереванское; отмечено то, что идёт в ${hhmm(now)}.`,
      ),
    ];
    if (!all.length) out.push(h("p", { class: "lg-note" }, "В этот день занятий нет."));
    const rooms = [...by].sort((a, b) => floorOf.get(a[0]) - floorOf.get(b[0]) || a[0].localeCompare(b[0]));
    for (const [room, list] of rooms) {
      const busy = list.some(l => l.from <= now && now < l.to);
      out.push(
        h(
          "article",
          { class: `lg-day${busy ? " on" : ""}` },
          h(
            "div",
            { class: "lg-row" },
            h("span", { class: "lg-name" }, room),
            h("small", {}, `${floorOf.get(room)} этаж · ${busy ? "занята" : "свободна"}`),
          ),
          h(
            "ol",
            {},
            list.map(l => {
              const state = l.to <= now ? "past" : l.from <= now ? "now" : "next",
                g = numbers(l);
              const count =
                g && Number.isFinite(g.expected)
                  ? ` · ${state === "now" && Number.isFinite(g.present) ? `${g.present}/` : ""}${g.expected} студ.`
                  : "";
              return h(
                "li",
                { class: state },
                h("time", {}, `${hhmm(l.from)}–${hhmm(l.to)}`),
                " ",
                h("b", {}, l.group || "—"),
                l.teacher ? ` · ${l.teacher}` : "",
                count,
              );
            }),
          ),
        ),
      );
    }
    return out;
  }

  // ---- the feed
  function feed() {
    const floor = worlds().find(w => w.n === src.floor())?.n;
    const list = onlyFloor ? events.filter(e => e.floor === floor) : events;
    const check = h(
      "label",
      { class: "lg-check" },
      h("input", { type: "checkbox", checked: onlyFloor }),
      " только этот этаж",
    );
    check.firstChild.addEventListener("change", e => {
      onlyFloor = e.target.checked;
      shown = -1;
      paint();
    });
    const head = h(
      "div",
      { class: "lg-row" },
      h("span", { class: "lg-note" }, `Последние ${list.length} (с открытия страницы).`),
      check,
    );
    if (!list.length)
      return [
        head,
        h(
          "p",
          { class: "lg-note" },
          "Пока никто не переходил между комнатами. Человечки начнут ходить через несколько секунд.",
        ),
      ];
    return [
      head,
      h(
        "ol",
        { class: "lg-feed" },
        list.slice(0, 250).map(e => {
          const who = h("b", { class: e.who.kind }, e.who.name),
            role = e.who.role ? h("small", {}, ` (${e.who.role})`) : null,
            exit = src.exits[e.floor] || "выход";
          const what =
            e.type === "move"
              ? [
                  " ",
                  h("span", {}, e.from || "?"),
                  h("span", { class: "arr" }, " → "),
                  h("span", {}, e.to),
                  WHY[e.why] ? h("small", {}, ` · ${WHY[e.why]}`) : null,
                ]
              : e.type === "out"
                ? [
                    h("span", { class: "lg-off" }, ` вышел из здания`),
                    ` через ${exit}`,
                    e.from ? h("small", {}, ` · из ${e.from}`) : null,
                    h("small", {}, " · отсутствует на уроке"),
                  ]
                : [h("span", { class: "lg-in" }, ` вошёл в здание`), ` через ${exit}`];
          return h(
            "li",
            {},
            h("time", {}, clock(e.at)),
            h("span", { class: "lg-fl" }, `${e.floor} эт`),
            " ",
            who,
            role,
            ...what,
          );
        }),
      ),
    ];
  }

  function paint() {
    for (const b of tabs) b.setAttribute("aria-selected", String(b.dataset.tab === tab));
    if (tab === "feed" && shown === events.length && events.length) return;
    // (the day's lessons change with the minute, the day picked, the floor shown and the schedule: built again only then)
    if (tab === "day") {
      const at = src.moment(),
        items = src.schedule(),
        key = `${dayOf(at)}|${minutesOf(at)}|${src.floor()}|${items ? items.length : -1}|${(src.office(dayOf(at)) || {}).at || 0}`;
      if (key === dayKey && body.firstChild) return;
      dayKey = key;
    } else dayKey = "";
    const top = body.scrollTop;
    body.replaceChildren(...(tab === "feed" ? feed() : tab === "day" ? day() : rooms()));
    body.scrollTop = top;
    shown = tab === "feed" ? events.length : -1;
  }
  function toggle(open = el.hidden) {
    // (shut with the focus inside it, by Escape or its ×: the focus back on the button that opens it, or on the "more"
    // button where that one sits in its shut menu on a phone, not lost to the page)
    const back = !open && el.contains(document.activeElement);
    el.hidden = !open;
    if (button) button.setAttribute("aria-expanded", String(open));
    if (back && button)
      (button.getClientRects().length ? button : document.getElementById("more-btn") || button).focus();
    clearInterval(timer);
    if (open) {
      shown = -1;
      dayKey = "";
      paint();
      timer = setInterval(() => {
        if (tab !== "feed") paint();
      }, 1000);
    }
  }
  const setButton = b => {
    button = b;
    b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => toggle());
  };
  return {
    el,
    push,
    toggle,
    setButton,
    refresh: () => {
      shown = -1;
      if (!el.hidden) paint();
    },
  };
}
