// @ts-nocheck
// The office's management panel: talks to the backend (config.js BACKEND; its /api/... addresses, backend/lib/office.js).
// An admin manages the people (staff, teachers, students), the groups' numbers and students, the attendance and the
// accounts; a teacher sees their own groups: their students and who is absent. The token of a login is kept in this
// browser (localStorage) until "Выйти".
import { BACKEND } from "../config/backend";

const KEY = "office-admin-token";
const $ = s => document.querySelector(s),
  $$ = s => [...document.querySelectorAll(s)];
const h = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
};
// "2026-12-22" (put together of its parts: some Safaris write this language's date as 12/22/2026)
const today = () => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yerevan", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date())
      .map(x => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
};
let token = null,
  me = null,
  meta = { kinds: {}, roles: {} };
try {
  token = localStorage.getItem(KEY);
} catch {
  /* storage blocked */
}

async function api(method, path, body) {
  let res;
  try {
    res = await fetch(BACKEND + path, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Сервис офиса не отвечает: проверьте связь и попробуйте ещё раз");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/api/auth/login") {
    signOut();
    throw new Error("Сессия закончилась, войдите снова");
  }
  if (!res.ok) throw new Error(data.error || `Ошибка ${res.status}`);
  return data;
}
// (a button of a list whose request failed, a list that did not load: said, not lost in the console)
addEventListener("unhandledrejection", e => {
  e.preventDefault();
  alert(e.reason && e.reason.message ? e.reason.message : String(e.reason));
});
const said = (form, e) => {
  const p = form.querySelector(".error");
  if (p) p.textContent = e ? e.message || String(e) : "";
};
const enc = encodeURIComponent;

// ---------- signing in and out
function signOut() {
  if (token)
    fetch(BACKEND + "/api/auth/logout", { method: "POST", headers: { authorization: `Bearer ${token}` } }).catch(
      () => {},
    );
  token = null;
  me = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  show();
}
$("#login").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.currentTarget;
  try {
    said(f);
    const out = await api("POST", "/api/auth/login", { login: f.login.value, password: f.password.value });
    token = out.token;
    try {
      localStorage.setItem(KEY, token);
    } catch {
      /* ignore */
    }
    f.reset();
    await start();
  } catch (err) {
    said(f, err);
  }
});
// the demo's quick way in (when the backend has it on, /api/meta demo): as the first admin, no password
$("#demo-login").addEventListener("click", async () => {
  const f = $("#login");
  try {
    said(f);
    const out = await api("POST", "/api/auth/demo");
    token = out.token;
    try {
      localStorage.setItem(KEY, token);
    } catch {
      /* ignore */
    }
    await start();
  } catch (err) {
    said(f, err);
  }
});
$("#logout").addEventListener("click", signOut);

function show() {
  $("#boot").hidden = true;
  $("#login").hidden = !!me;
  $("#panel").hidden = !me;
  $("#logout").hidden = !me;
  $("#who").textContent = me ? `${me.account.name} · ${me.account.role === "admin" ? "администратор" : "учитель"}` : "";
}

async function start() {
  if (!BACKEND) {
    $("#boot").textContent =
      "Сервис офиса (backend) не подключён: впишите его адрес в frontend/config.js (PUBLISHED) или откройте страницу с ?backend=https://…";
    return;
  }
  try {
    meta = await api("GET", "/api/meta");
  } catch (e) {
    $("#boot").textContent = `Сервис офиса не отвечает (${BACKEND}): ${e.message}`;
    return;
  }
  $("#demo").hidden = !meta.demo;
  me = null;
  if (token) {
    try {
      me = await api("GET", "/api/auth/me");
    } catch {
      me = null;
    }
  }
  show();
  if (!me) return;
  const admin = me.account.role === "admin";
  for (const b of $$("[data-admin]")) b.hidden = !admin;
  startSay(admin);
  tab(admin ? "people" : "attendance");
}

// ---------- the line over one's character on the map (a teacher: their own; an admin: anybody's, by name). A line
// stays two hours at most; those showing now are listed under the form, each with a button that takes it away.
const sf = $("#say"),
  sayWho = $("#say-who"),
  sayList = $("#say-list");
let sayPeople = [],
  sayNow = [],
  sayAt = -1,
  /** @type {any} */
  sayTimer = 0;
const isAdmin = () => me && me.account.role === "admin";
const left = until => {
  const m = Math.max(1, Math.round((Date.parse(until) - Date.now()) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60 ? `${m % 60} мин` : ""}`.trim() : `${m} мин`;
};
const sayNote = (out, done) => {
  $("#say-note").textContent = !out.name
    ? "Выберите, чья это надпись."
    : `${done || (out.text ? `Сейчас на карте, ещё ${left(out.until)}` : "Сейчас надписи нет")} · ${out.name}. До ${out.max} знаков, держится ${out.hours} часа; на карте появится в течение минуты.`;
};
async function loadSay() {
  const name = isAdmin() ? sf.name.value.trim() : "";
  const out = await api("GET", `/api/say${name ? `?name=${enc(name)}` : ""}`);
  if (isAdmin() && !sf.name.value) sf.name.value = out.name || "";
  sf.text.value = out.text || "";
  sf.text.maxLength = out.max;
  sayNote(out);
}
// the lines showing now
async function loadSays() {
  sayNow = await api("GET", "/api/says");
  $("#say-now").replaceChildren(
    ...sayNow.map(s => {
      const del = h("button", {
        type: "button",
        className: "say-del",
        title: "Убрать надпись",
        ariaLabel: `Убрать надпись: ${s.name}`,
        textContent: "×",
      });
      del.addEventListener("click", async () => {
        try {
          said(sf);
          await api("DELETE", `/api/say?name=${enc(s.name)}`);
          if (sf.name.value.trim().toLowerCase() === s.name.toLowerCase() || !isAdmin()) {
            sf.text.value = "";
            sayNote({ name: s.name, text: "", max: sf.text.maxLength, hours: 2 }, "Надпись убрана");
          }
          await loadSays();
        } catch (err) {
          said(sf, err);
        }
      });
      const row = h(
        "li",
        {},
        h("b", { textContent: s.name }),
        h("span", { className: "say-text", textContent: `«${s.text}»` }),
        h("small", { textContent: `ещё ${left(s.until)}` }),
        del,
      );
      if (isAdmin()) {
        row.firstChild.tabIndex = 0;
        row.firstChild.title = "Изменить эту надпись";
        row.firstChild.addEventListener("click", () => {
          sf.name.value = s.name;
          loadSay().catch(err => said(sf, err));
          sf.text.focus();
        });
      }
      return row;
    }),
  );
  paintList();
}
async function saveSay(text) {
  try {
    said(sf);
    const out = await api("PUT", "/api/say", { text, ...(isAdmin() ? { name: sf.name.value } : {}) });
    sf.text.value = out.text;
    sayNote(out, out.text ? `Показано на карте на ${out.hours} часа` : "Надпись убрана");
    await loadSays();
  } catch (err) {
    said(sf, err);
  }
}
function startSay(admin) {
  sayWho.hidden = !admin;
  sf.name.value = "";
  said(sf);
  closeList();
  loadSay().catch(err => said(sf, err));
  loadSays().catch(() => {});
  clearInterval(sayTimer);
  sayTimer = setInterval(() => {
    if (me) loadSays().catch(() => {});
  }, 60_000); // (the time left, the lines that ran out)
  // (an admin picks anybody: the teachers and the staff by name)
  if (admin)
    Promise.all(["teacher", "staff"].map(k => api("GET", `/api/people?kind=${k}`)))
      .then(l => {
        sayPeople = l.flat().sort((a, b) => a.name.localeCompare(b.name));
        paintList();
      })
      .catch(() => {});
}
sf.addEventListener("submit", e => {
  e.preventDefault();
  closeList();
  saveSay(sf.text.value);
});

// the list of names under the field: what is typed narrows it, the arrows and Enter pick, Escape and a click away shut it
function matches() {
  const t = sf.name.value.trim().toLowerCase(),
    exact = sayPeople.some(p => p.name.toLowerCase() === t);
  return !t || exact ? sayPeople : sayPeople.filter(p => p.name.toLowerCase().includes(t));
}
function paintList() {
  if (sayList.hidden) return;
  const list = matches(),
    has = new Set(sayNow.map(s => s.name.toLowerCase())),
    cur = sf.name.value.trim().toLowerCase();
  sayAt = Math.min(sayAt, list.length - 1);
  sayList.replaceChildren(
    ...(list.length
      ? list.map((p, k) => {
          const li = h(
            "li",
            {
              role: "option",
              id: `say-opt-${k}`,
              className: `${k === sayAt ? "at" : ""}${p.name.toLowerCase() === cur ? " on" : ""}`,
            },
            h("span", { className: "combo-name", textContent: p.name }),
            has.has(p.name.toLowerCase()) ? h("i", { className: "combo-dot", title: "Надпись сейчас на карте" }) : null,
            h("small", { textContent: p.kind === "staff" ? meta.roles[p.role] || "Персонал" : "Учитель" }),
          );
          li.setAttribute("aria-selected", String(k === sayAt));
          li.addEventListener("pointerdown", e => {
            e.preventDefault();
            pick(p.name);
          });
          return li;
        })
      : [h("li", { className: "combo-none", textContent: "Никого с таким именем" })]),
  );
  sf.name.setAttribute("aria-activedescendant", sayAt >= 0 ? `say-opt-${sayAt}` : "");
  const at = sayList.querySelector(".at");
  if (at) at.scrollIntoView({ block: "nearest" });
}
function openList() {
  if (!sayList.hidden) return;
  sayList.hidden = false;
  sf.name.setAttribute("aria-expanded", "true");
  sayAt = -1;
  paintList();
  const on = sayList.querySelector(".on");
  if (on) on.scrollIntoView({ block: "center" });
}
function closeList() {
  sayList.hidden = true;
  sf.name.setAttribute("aria-expanded", "false");
  sayAt = -1;
}
function pick(name) {
  sf.name.value = name;
  closeList();
  loadSay().catch(err => said(sf, err));
  sf.text.focus();
}
sf.name.addEventListener("focus", openList);
sf.name.addEventListener("click", openList);
sf.name.addEventListener("input", () => {
  sayList.hidden = false;
  sf.name.setAttribute("aria-expanded", "true");
  sayAt = sf.name.value.trim() ? 0 : -1;
  paintList();
});
sf.name.addEventListener("keydown", e => {
  const list = matches();
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (sayList.hidden) openList();
    sayAt = list.length
      ? (sayAt + (e.key === "ArrowDown" ? 1 : -1) + list.length + (sayAt < 0 && e.key === "ArrowUp" ? 1 : 0)) %
        list.length
      : -1;
    paintList();
  } else if (e.key === "Enter" && !sayList.hidden && sayAt >= 0 && list[sayAt]) {
    e.preventDefault();
    pick(list[sayAt].name);
  } else if (e.key === "Escape" && !sayList.hidden) {
    e.preventDefault();
    closeList();
  }
});
sf.name.addEventListener("blur", () => {
  closeList();
  if (sf.name.value.trim()) loadSay().catch(err => said(sf, err));
});
sayWho.querySelector(".combo-arrow").addEventListener("pointerdown", e => {
  e.preventDefault();
  if (sayList.hidden) {
    sf.name.focus();
    openList();
  } else closeList();
});

// ---------- the tabs
const loaders = { people: loadPeople, courses: loadCourses, attendance: loadAttendance, accounts: loadAccounts };
function tab(name) {
  for (const b of $$(".tabs button")) b.setAttribute("aria-selected", String(b.dataset.tab === name));
  for (const s of $$("section.tab")) s.hidden = s.dataset.tab !== name;
  document.body.dataset.tab = name; // (each tab has its own colour, admin.css)
  loaders[name]().catch(err => alert(err.message));
}
for (const b of $$(".tabs button")) b.addEventListener("click", () => tab(b.dataset.tab));

// ---------- people
const pf = $("#p-form");
const roleOptions = (sel, kind, value) => {
  const roles = kind === "staff" ? meta.roles : { [kind]: meta.kinds[kind] };
  sel.replaceChildren(
    ...Object.entries(roles).map(([k, v]) => h("option", { value: k, textContent: v, selected: k === value })),
  );
  sel.closest("label").hidden = kind !== "staff";
};
pf.kind.addEventListener("change", () => roleOptions(pf.role, pf.kind.value));
let editing = null;
function openPerson(p = null) {
  editing = p;
  pf.hidden = false;
  said(pf);
  $("#p-form-title").textContent = p ? `Изменить: ${p.name}` : "Новый человек";
  pf.name.value = p?.name || "";
  pf.kind.value = p?.kind || $("#p-kind").value || "staff";
  pf.floor.value = p?.floor ?? "";
  pf.email.value = p?.email || "";
  pf.note.value = p?.note || "";
  pf.active.checked = p ? p.active : true;
  roleOptions(pf.role, pf.kind.value, p?.role);
  pf.name.focus();
}
$("#p-new").addEventListener("click", () => openPerson());
$("#p-cancel").addEventListener("click", () => {
  pf.hidden = true;
});
pf.addEventListener("submit", async e => {
  e.preventDefault();
  const body = {
    name: pf.name.value,
    kind: pf.kind.value,
    role: pf.kind.value === "staff" ? pf.role.value : pf.kind.value,
    floor: pf.floor.value ? +pf.floor.value : null,
    email: pf.email.value,
    note: pf.note.value,
    active: pf.active.checked,
  };
  try {
    said(pf);
    await api(editing ? "PATCH" : "POST", editing ? `/api/people/${editing.id}` : "/api/people", body);
    pf.hidden = true;
    await loadPeople();
  } catch (err) {
    said(pf, err);
  }
});
/** @type {any} */
let searchTimer = 0;
for (const el of ["#p-kind", "#p-all"]) $(el).addEventListener("change", () => loadPeople());
$("#p-q").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadPeople, 250);
});
const SOURCE = { manual: "вручную", classrooms: "из расписания", api: "по API" };
let peopleAsk = 0;
async function loadPeople() {
  const ask = ++peopleAsk;
  const kind = $("#p-kind").value,
    list = await api(
      "GET",
      `/api/people?kind=${enc(kind)}&q=${enc($("#p-q").value)}${$("#p-all").checked ? "&all=1" : ""}`,
    );
  if (ask !== peopleAsk) return; // (typed on meanwhile: a later answer is on its way)
  $("#p-list").replaceChildren(
    ...(list.length
      ? list.map(p =>
          h(
            "tr",
            { className: p.active ? "" : "off" },
            h(
              "td",
              {},
              h("b", { textContent: p.name }),
              p.email ? h("div", { className: "muted", textContent: p.email }) : null,
            ),
            h("td", { textContent: p.kind === "staff" ? meta.roles[p.role] || p.role : meta.kinds[p.kind] }),
            h("td", { textContent: p.floor ?? "—" }),
            h("td", {}, h("span", { className: "tag", textContent: SOURCE[p.source] || p.source })),
            h(
              "td",
              { className: "act" },
              h("button", {
                type: "button",
                className: "ghost small",
                textContent: p.active ? "Убрать с места" : "Вернуть",
                onclick: async () => {
                  await api("PATCH", `/api/people/${p.id}`, { active: !p.active });
                  loadPeople();
                },
              }),
              " ",
              h("button", {
                type: "button",
                className: "ghost small",
                textContent: "Изменить",
                onclick: () => openPerson(p),
              }),
              " ",
              h("button", {
                type: "button",
                className: "danger small",
                textContent: "Удалить",
                onclick: async () => {
                  if (confirm(`Удалить «${p.name}» совсем? (Из групп и посещаемости тоже)`)) {
                    await api("DELETE", `/api/people/${p.id}`);
                    loadPeople();
                  }
                },
              }),
            ),
          ),
        )
      : [
          h(
            "tr",
            {},
            h("td", { colSpan: 5, className: "muted", textContent: "Никого. «+ Добавить» — новый человек." }),
          ),
        ]),
  );
}

// ---------- courses
let courses = [],
  rosterOf = null;
$("#c-q").addEventListener("input", drawCourses);
$("#c-all").addEventListener("change", () => loadCourses());
async function loadCourses() {
  courses = await api("GET", `/api/courses${$("#c-all").checked ? "?all=1" : ""}`);
  drawCourses();
}
function drawCourses() {
  const t = $("#c-q").value.trim().toLowerCase();
  const list = courses.filter(c => !t || [c.key, ...c.teachers, ...c.rooms].some(x => x.toLowerCase().includes(t)));
  $("#c-list").replaceChildren(
    ...list.map(c => {
      const exp = h("input", {
        type: "number",
        min: 0,
        max: 1000,
        value: c.expected ?? "",
        placeholder: c.enrolled ? String(c.enrolled) : "—",
        title: "Сколько студентов в группе (пусто: по списку)",
      });
      exp.addEventListener("change", async () => {
        try {
          await api("PATCH", `/api/courses/${enc(c.key)}`, { expected: exp.value === "" ? null : +exp.value });
          await loadCourses();
        } catch (err) {
          alert(err.message);
        }
      });
      const t0 = c.today;
      return h(
        "tr",
        { className: c.active ? "" : "off" },
        h("td", {}, h("b", { textContent: c.key }), h("div", { className: "muted", textContent: c.kinds.join(", ") })),
        h("td", { textContent: c.teachers.join(", ") || "—" }),
        h("td", { textContent: c.rooms.join(", ") }),
        h("td", {}, exp, h("div", { className: "muted", textContent: `по списку: ${c.enrolled}` })),
        h(
          "td",
          {},
          t0.expected != null
            ? h("span", { className: `tag ${t0.marked ? "on" : ""}`, textContent: `${t0.present}/${t0.expected}` })
            : "—",
        ),
        h(
          "td",
          { className: "act" },
          h("button", {
            type: "button",
            className: "ghost small",
            textContent: "Студенты",
            onclick: () => openRoster(c.key),
          }),
        ),
      );
    }),
  );
}
const rf = $("#r-add");
async function openRoster(key) {
  rosterOf = key;
  $("#roster").hidden = false;
  $("#r-group").textContent = key;
  said(rf);
  const [list, known] = await Promise.all([
    api("GET", `/api/courses/${enc(key)}/students`),
    api("GET", "/api/people?kind=student"),
  ]);
  const ids = new Set(list.map(p => p.id));
  $("#r-known").replaceChildren(...known.filter(p => !ids.has(p.id)).map(p => h("option", { value: p.name })));
  rf.known = known;
  $("#r-list").replaceChildren(
    ...(list.length
      ? list.map(p =>
          h(
            "li",
            {},
            h("span", { textContent: p.name + (p.active ? "" : " (неактивен)") }),
            h("button", {
              type: "button",
              className: "danger small",
              textContent: "Убрать",
              onclick: async () => {
                await api("DELETE", `/api/courses/${enc(key)}/students/${p.id}`);
                await openRoster(key);
                loadCourses();
              },
            }),
          ),
        )
      : [h("li", { className: "muted", textContent: "Список пуст: добавьте студентов по имени." })]),
  );
  $("#roster").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
rf.addEventListener("submit", async e => {
  e.preventDefault();
  const name = rf.name.value.trim(),
    same = (rf.known || []).find(p => p.name.toLowerCase() === name.toLowerCase());
  try {
    said(rf);
    await api("POST", `/api/courses/${enc(rosterOf)}/students`, same ? { personId: same.id } : { name });
    rf.reset();
    await openRoster(rosterOf);
    loadCourses();
  } catch (err) {
    said(rf, err);
  }
});
$("#r-close").addEventListener("click", () => {
  $("#roster").hidden = true;
});

// ---------- attendance: the date, a group with a lesson that day, who is absent
const af = $("#a-form");
$("#a-date").value = today();
$("#a-date").addEventListener("change", () => loadAttendance());
$("#a-group").addEventListener("change", () => loadMark());
async function loadAttendance() {
  const day = $("#a-date").value || today();
  const [mine, sched] = await Promise.all([api("GET", "/api/courses?all=1"), api("GET", `/api/day?date=${day}`)]);
  const clean = s =>
    String(s || "")
      .split(/\s+/)
      .filter(Boolean)
      .join(" ");
  const own = new Set(mine.map(c => c.key)),
    seen = new Map();
  for (const l of sched.lessons) {
    const k = clean(l.group);
    if (own.has(k) && !seen.has(k)) seen.set(k, l);
  }
  const was = $("#a-group").value;
  $("#a-group").replaceChildren(
    ...[...seen].map(([k, l]) =>
      h("option", { value: k, textContent: `${hm(l.from)}–${hm(l.to)} · ${k} · ${l.room}`, selected: k === was }),
    ),
  );
  $("#a-note").textContent = seen.size ? "" : "В этот день у ваших групп нет занятий.";
  af.hidden = !seen.size;
  if (seen.size) await loadMark();
}
const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
let mark = null;
let markAsk = 0;
async function loadMark() {
  const day = $("#a-date").value || today(),
    key = $("#a-group").value,
    ask = ++markAsk;
  if (!key) return;
  const got = await api("GET", `/api/attendance/${enc(key)}/${day}`);
  if (ask !== markAsk) return; // (another group or day picked meanwhile)
  mark = got;
  said(af);
  $("#a-title").textContent = `${key} · ${day}`;
  drawCount();
  const absent = new Set(mark.absent);
  $("#a-roster").replaceChildren(
    ...mark.roster.map(p => {
      const box = h("input", { type: "checkbox", checked: !absent.has(p.id), value: p.id });
      const lab = h("label", { className: absent.has(p.id) ? "absent" : "" }, box, h("span", { textContent: p.name }));
      box.addEventListener("change", () => {
        lab.className = box.checked ? "" : "absent";
      });
      return lab;
    }),
  );
  // with a list: who is here is ticked; the number of those who came can always be given instead (it wins: a list may
  // hold only some of the group)
  $("#a-num-text").textContent = mark.roster.length ? "Или просто число пришедших" : "Пришло студентов";
  af.present.value =
    mark.marked && mark.present != null && !(mark.roster.length && mark.absent.length) ? mark.present : "";
  af.present.placeholder = mark.expected != null ? String(mark.expected) : "";
}
function drawCount() {
  $("#a-count").textContent =
    mark.expected != null
      ? `Присутствуют ${mark.present} из ${mark.expected}${mark.marked ? "" : " (не отмечено: считаются все)"}`
      : "Число студентов группы не задано (вкладка «Курсы»)";
}
af.addEventListener("submit", async e => {
  e.preventDefault();
  const day = $("#a-date").value || today(),
    key = $("#a-group").value;
  const body = {
    absent: $$("#a-roster input")
      .filter(b => !b.checked)
      .map(b => b.value),
    present: af.present.value === "" ? null : +af.present.value,
  };
  try {
    said(af);
    mark = { ...mark, ...(await api("PUT", `/api/attendance/${enc(key)}/${day}`, body)) };
    drawCount();
  } catch (err) {
    said(af, err);
  }
});
$("#a-reset").addEventListener("click", async () => {
  const day = $("#a-date").value || today(),
    key = $("#a-group").value;
  try {
    await api("DELETE", `/api/attendance/${enc(key)}/${day}`);
    await loadMark();
  } catch (err) {
    said(af, err);
  }
});

// ---------- accounts
const uf = $("#u-form");
async function loadAccounts() {
  const [list, people] = await Promise.all([api("GET", "/api/accounts"), api("GET", "/api/people?all=1")]);
  const opts = people
    .filter(p => p.kind !== "student")
    .map(p =>
      h("option", {
        value: p.id,
        textContent: `${p.name} (${p.kind === "staff" ? meta.roles[p.role] || p.role : meta.kinds[p.kind]})`,
      }),
    );
  uf.personId.replaceChildren(h("option", { value: "", textContent: "—" }), ...opts);
  $("#u-list").replaceChildren(
    ...list.map(a =>
      h(
        "tr",
        { className: a.active ? "" : "off" },
        h("td", {}, h("b", { textContent: a.login })),
        h("td", { textContent: a.role === "admin" ? "Администратор" : "Учитель" }),
        h("td", { textContent: a.personName || a.name || "—" }),
        h(
          "td",
          {},
          h("span", { className: `tag ${a.active ? "on" : ""}`, textContent: a.active ? "активен" : "выключен" }),
        ),
        h(
          "td",
          { className: "act" },
          h("button", {
            type: "button",
            className: "ghost small",
            textContent: "Новый пароль",
            onclick: async () => {
              const pw = prompt(`Новый пароль для ${a.login} (от 8 символов):`);
              if (pw) {
                try {
                  await api("PATCH", `/api/accounts/${a.id}`, { password: pw });
                  alert("Пароль изменён");
                } catch (err) {
                  alert(err.message);
                }
              }
            },
          }),
          " ",
          h("button", {
            type: "button",
            className: "ghost small",
            textContent: a.active ? "Выключить" : "Включить",
            onclick: async () => {
              try {
                await api("PATCH", `/api/accounts/${a.id}`, { active: !a.active });
                loadAccounts();
              } catch (err) {
                alert(err.message);
              }
            },
          }),
          " ",
          h("button", {
            type: "button",
            className: "danger small",
            textContent: "Удалить",
            disabled: a.id === me.account.id,
            onclick: async () => {
              if (confirm(`Удалить аккаунт ${a.login}?`)) {
                try {
                  await api("DELETE", `/api/accounts/${a.id}`);
                  loadAccounts();
                } catch (err) {
                  alert(err.message);
                }
              }
            },
          }),
        ),
      ),
    ),
  );
}
uf.addEventListener("submit", async e => {
  e.preventDefault();
  try {
    said(uf);
    await api("POST", "/api/accounts", {
      login: uf.login.value,
      password: uf.password.value,
      role: uf.role.value,
      personId: uf.personId.value || null,
    });
    uf.reset();
    await loadAccounts();
  } catch (err) {
    said(uf, err);
  }
});

start();
