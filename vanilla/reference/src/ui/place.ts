// @ts-nocheck
// A place on v2's map by a link, and the lessons on now.
// The link: ?room=<a room's name> takes the camera to that room (its floor shown, its plate opened); ?who=<a name> to
// that person, a teacher or one of the staff (the names come with the schedule and the office's list: it waits for
// them a while), and keeps them in view. Whatever the camera is taken to from here goes into the address, so the
// address is a link to it (the "link" buttons copy it; on a phone they open the system's Share with it, appmode.js).
// The panel: the lessons going on at the moment the map shows (the time button; default now) and the next ones of the
// next two hours, each with its room, floor, teacher and time; a lesson's row takes the camera to its room, the
// teacher's name to the teacher. Folded to a pill by its head; kept folded or open in this browser.
// app.js gives the map (officeMap.js): ready(), lessons(), goRoom(name), goPerson(name).
import { hhmm } from "../config/schedule";
import { canShare } from "./appmode";
import { officeMap } from "../view/officeMap";
import { sheet as asSheet } from "./sheet";

const map = () => officeMap;
const narrow = matchMedia("(max-width: 600px)");
const SOON = 120; // minutes ahead the panel looks for the next lessons
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c);
  return n;
};
const clean = s => (s ? String(s).split(/\s+/).filter(Boolean).join(" ") : "");

// ---- the address
function linkTo(kind, name) {
  const u = new URL(location.href);
  u.searchParams.delete("room");
  u.searchParams.delete("who");
  if (kind) u.searchParams.set(kind, name);
  return u;
}
function remember(kind, name) {
  try {
    history.replaceState(history.state, "", linkTo(kind, name));
  } catch (e) {
    /* a file:// page */
  }
}
const LINK = () => (canShare() ? "Поделиться ссылкой" : "Скопировать ссылку");
async function copy(text, btn, name) {
  // (a phone: the system's Share, to whatever the person sends things with; shut without sending: nothing more)
  if (canShare())
    try {
      await navigator.share({ title: name ? `${name} · Picsart Academy` : document.title, url: text });
      return;
    } catch (e) {
      if (e && /** @type {any} */ (e).name === "AbortError") return;
      /* the Share would not open: copied, as on a computer */
    }
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch (e) {
    /* no clipboard: the address bar has it */
  }
  if (!btn) return;
  btn.classList.add(ok ? "done" : "fail");
  btn.title = ok ? "Ссылка скопирована" : "Не вышло скопировать: ссылка в адресной строке";
  setTimeout(() => {
    btn.classList.remove("done", "fail");
    btn.title = LINK();
  }, 1600);
}
// (on a phone the panel folds once the camera is on its way: the map is what one wants to see then)
function went(kind, got) {
  if (!got) return got;
  remember(kind, got);
  // (a sheet with heights, sheet.js: it stays, at its lower height, the room over it)
  if (narrow.matches && open) sh ? sh.lower() : shut();
  return got;
}
function goRoom(name) {
  return went("room", map().goRoom(name));
}
function goPerson(name) {
  return went("who", map().goPerson(name));
}

// the link the page was opened with: once the map is up (a person: as soon as their name is known, for half a minute)
// (a page opened again, the refresh button: the map as it opens by itself, and the place out of the address; the
// address is a link to the place for whoever it is sent to, not where this page starts for good)
const asked = new URL(location.href).searchParams;
let again = false;
try {
  again = /** @type {PerformanceNavigationTiming} */ (performance.getEntriesByType("navigation")[0]).type === "reload";
} catch (e) {
  /* no such API: as a first visit */
}
if (again && (asked.has("room") || asked.has("who"))) remember(null);
const wantRoom = again ? "" : clean(asked.get("room")),
  wantWho = again ? "" : clean(asked.get("who"));
if (wantRoom || wantWho) {
  const start = performance.now();
  const boot = () => !document.getElementById("boot");
  const tryNow = () => {
    const m = map();
    if (m && m.ready() && boot()) {
      if (wantWho ? m.goPerson(wantWho) : m.goRoom(wantRoom)) return;
      if (!wantWho) return; // (no such room: the map stays as it opened)
    }
    if (performance.now() - start < 30000) setTimeout(tryNow, 500);
  };
  setTimeout(tryNow, 300);
}

// ---- the panel
let open = true;
try {
  open = localStorage.getItem("office-now-open") !== "0";
} catch (e) {
  /* storage blocked */
}
if (narrow.matches) open = false; // (a phone: folded at first, the map first)
const count = h("span", { class: "nw-count" });
const title = h("span", { class: "nw-title" }, "Сейчас идёт");
const head = h(
  "button",
  { type: "button", class: "nw-head", "aria-expanded": String(open), "aria-controls": "now-list" },
  h("i", { class: "nw-live", "aria-hidden": "true" }),
  title,
  count,
  h("span", { class: "nw-fold", "aria-hidden": "true" }, "▾"),
);
const list = h("div", { class: "nw-body", id: "now-list" });
// (a phone: open, the panel is a sheet up from the bottom over a shade on the map; the grip on its top edge)
const grip = h("div", { class: "nw-grip", "aria-hidden": "true" });
const panel = h("section", { class: "now", "aria-label": "Уроки сейчас" }, grip, head, list);
panel.classList.toggle("open", open);
const shade = h("div", { class: "nw-shade", "aria-hidden": "true" });
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const sheet = () => narrow.matches && open;
// (the shade on the map: with the sheet's two heights, sheet.js, under the whole screen's one only; at the lower the
// map over the sheet is live, and a tap on it shuts the sheet)
let sh = null;
const shaded = () => sheet() && (!sh || sh.full);
shade.hidden = !shaded();
document.body.append(shade, panel);
function setOpen(v) {
  open = v;
  panel.classList.toggle("open", open);
  panel.classList.remove("shut");
  panel.style.transform = "";
  shade.hidden = !shaded();
  head.setAttribute("aria-expanded", String(open));
  try {
    localStorage.setItem("office-now-open", open ? "1" : "0");
  } catch (e) {
    /* ignore */
  }
  shown = "";
  paint();
}
// the sheet shut on a phone: it slides down first (from where a finger left it)
function shut() {
  if (!sheet() || calm.matches) return setOpen(false);
  panel.classList.add("shut");
  panel.style.transform = "";
  shade.classList.add("shut");
  setTimeout(() => {
    shade.classList.remove("shut");
    setOpen(false);
  }, 200);
}
let dragged = false;
head.addEventListener("click", () => {
  if (dragged) return; // (the end of a pull, not a tap)
  if (open) shut();
  else setOpen(true);
});
shade.addEventListener("click", () => open && shut());
narrow.addEventListener("change", () => (shade.hidden = !shaded()));
sh = asSheet(panel, {
  handles: [head],
  shown: () => open,
  shut: () => setOpen(false),
  tall: true,
  beside: () => shut(),
  snapped: () => (shade.hidden = !shaded()),
});
if (sh) grip.remove();
// pulled down by its top (the grip or the head): it follows the finger, and shuts if let go low enough or fast
// (without the sheets' heights, sheet.js)
if (!sh) {
  let from = null;
  const down = e => {
    if (!sheet()) return;
    from = { y: e.clientY, t: performance.now(), id: e.pointerId };
    dragged = false;
    // (held from the start: the finger soon leaves the head it pulls)
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = e => {
    if (!from || e.pointerId !== from.id) return;
    const dy = Math.max(0, e.clientY - from.y);
    if (dy > 6 && !dragged) {
      dragged = true;
      panel.classList.add("pull");
    }
    if (dragged) panel.style.transform = `translateY(${dy}px)`;
  };
  const up = e => {
    if (!from || e.pointerId !== from.id) return;
    const dy = Math.max(0, e.clientY - from.y),
      fast = dy / Math.max(1, performance.now() - from.t) > 0.6;
    from = null;
    panel.classList.remove("pull");
    if (dragged && (dy > panel.offsetHeight * 0.25 || dy > 90 || fast)) shut();
    else panel.style.transform = "";
    // (the click that follows a pull is not a tap)
    setTimeout(() => (dragged = false), 0);
  };
  for (const el of [grip, head]) {
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }
}

// (a chain link, drawn: the button that copies the link to a room)
const ICON =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.6 2.6 0 0 1 3.7 3.7L10.7 8.2M9 11.5l-1.2 1.2a2.6 2.6 0 0 1-3.7-3.7l1.2-1.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
function linkBtn(kind, name) {
  const b = h("button", {
    type: "button",
    class: "nw-link",
    title: LINK(),
    "aria-label": `${LINK()}: ${name}`,
    onclick: e => {
      e.stopPropagation();
      copy(linkTo(kind, name).href, e.currentTarget, name);
    },
  });
  b.innerHTML = ICON;
  return b;
}

function row(l, live, minutes) {
  const left = live ? l.to - minutes : l.from - minutes;
  const when = live ? `до ${hhmm(l.to)}` : left <= 0 ? "сейчас" : left < 60 ? `через ${left} мин` : `в ${hhmm(l.from)}`;
  const teacher = clean(l.teacher),
    group = clean(l.group),
    n = l.numbers;
  const came =
    live && n && Number.isFinite(n.expected) ? ` · ${Number.isFinite(n.present) ? n.present : "?"}/${n.expected}` : "";
  const main = h(
    "button",
    { type: "button", class: "nw-main", title: `Показать ${l.room}`, onclick: () => goRoom(l.room) },
    h("span", { class: "nw-room" }, l.room, h("small", { class: "nw-fl" }, `${l.floor} эт.`)),
    h("time", { class: live ? "nw-when live" : "nw-when" }, when),
  );
  const who =
    teacher && teacher !== "Students"
      ? h(
          "button",
          {
            type: "button",
            class: "nw-who",
            title: `Найти: ${teacher}`,
            onclick: () => {
              if (!goPerson(teacher)) goRoom(l.room);
            },
          },
          teacher,
        )
      : null;
  const sub = h("div", { class: "nw-sub" }, who, h("span", {}, `${who && group ? " · " : ""}${group}${came}`));
  const it = h("li", { class: live ? "nw-row on" : "nw-row" }, main, sub, linkBtn("room", l.room));
  // (a lesson nearly over: its bar almost full)
  if (live)
    it.style.setProperty(
      "--done",
      `${Math.round(100 * Math.min(1, Math.max(0, (minutes - l.from) / Math.max(1, l.to - l.from))))}%`,
    );
  return it;
}

let shown = "";
function paint() {
  const m = map(),
    data = m && m.ready() ? m.lessons() : null;
  if (!data) {
    count.textContent = "";
    if (shown !== "wait") {
      shown = "wait";
      list.replaceChildren(h("p", { class: "nw-note" }, "Расписание ещё загружается…"));
    }
    return;
  }
  const { minutes, picked, at } = data;
  const now = data.list
    .filter(l => l.from <= minutes && minutes < l.to)
    .sort((a, b) => a.to - b.to || a.room.localeCompare(b.room));
  const busy = new Set(now.map(l => l.room)),
    seen = new Set();
  const next = data.list
    .filter(
      l => l.from > minutes && l.from - minutes <= SOON && !busy.has(l.room) && !seen.has(l.room) && seen.add(l.room),
    )
    .slice(0, 5);
  title.textContent = picked ? `В ${hhmm(minutes)} идёт` : "Сейчас идёт";
  count.textContent = String(now.length);
  panel.classList.toggle("quiet", !now.length);
  const key = JSON.stringify([
    open,
    minutes,
    picked,
    at.toDateString(),
    now.map(l => [l.room, l.teacher, l.group, l.numbers]),
    next.map(l => [l.room, l.from]),
  ]);
  if (key === shown) return;
  shown = key;
  if (!open) {
    list.replaceChildren();
    return;
  }
  const kids = [];
  if (now.length)
    kids.push(
      h(
        "ul",
        { class: "nw-list" },
        now.map(l => row(l, true, minutes)),
      ),
    );
  else kids.push(h("p", { class: "nw-note" }, picked ? "В это время уроков нет." : "Сейчас уроков нет."));
  if (next.length)
    kids.push(
      h("p", { class: "nw-sec" }, "Скоро"),
      h(
        "ul",
        { class: "nw-list" },
        next.map(l => row(l, false, minutes)),
      ),
    );
  list.replaceChildren(...kids);
}
paint();
setInterval(paint, 3000);
