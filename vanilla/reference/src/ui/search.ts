// @ts-nocheck
// The search (FEATURES.search): Ctrl+K (⌘K, or the button with the glass at the bottom) opens a field at the top of the
// screen; what is typed finds the rooms of both floors and the people with names (the teachers, the staff), the
// first ones that begin with it, then those that have it inside. The arrows go through them, Enter or a click takes
// the camera there: to the room (its card open, looked at closely: focus.js) or to the person (followed). Escape or a
// click outside shuts it. app.js's state: state.js.
import { stage } from "../scene/stage";
import { sim } from "../view/session";
import { FEATURES } from "../config/features";
import { goRoom, trackPerson, nameOfPerson } from "../scene/names";
import { FOCUS, followPerson } from "../scene/focus";
import { adminOpen } from "./admin";
import { morph } from "./morph";

export const SEARCH = FEATURES.search;
const MAX = 8;
/** @type {HTMLElement} */
let box = null;
/** @type {HTMLInputElement} */
let field = null;
/** @type {HTMLElement} */
let list = null;
/** @typedef {{ kind: string, name: string, sub: string, color: string, go: () => void }} Found */
/** @type {Found[]} */
let found = [];
let at = 0,
  /** @type {Element | null} */
  before = null;

const key = s => s.toLowerCase().replace(/ё/g, "е").trim();
// what can be found now: the rooms of both floors (once each by name), the people with names
/** @returns {Found[]} */
function everything() {
  const out = [],
    rooms = new Set();
  for (const w of [...app.worlds.values()].sort((a, b) => a.n - b.n))
    for (const r of w.L.rooms) {
      if (!r.name || rooms.has(r.name)) continue;
      rooms.add(r.name);
      out.push({
        kind: "room",
        name: r.name,
        sub: `комната · ${w.n} этаж`,
        color: r.tint ? r.tint.slice(0, 7) : "#818cf8",
        go: () => goRoom(r.name),
      });
    }
  const people = new Set();
  for (const w of sim.worlds.values())
    for (const rb of [...w.robots, ...app.flyers.map(f => f.rb)]) {
      const name = !rb.ghost && !rb.gone && nameOfPerson(rb);
      if (!name || people.has(name)) continue;
      people.add(name);
      out.push({
        kind: "person",
        name,
        sub: rb.me ? "это вы" : rb.staff ? rb.staff.role : rb.lesson ? `учитель · ведёт ${rb.lesson}` : "учитель",
        color: rb.staff ? "#34d399" : rb.color || "#f59e0b",
        go: () => {
          if (trackPerson(rb) && FOCUS) followPerson(rb);
        },
      });
    }
  return out;
}
function look() {
  const q = key(field.value),
    all = everything();
  if (!q) found = all.filter(o => o.kind === "room").slice(0, MAX);
  else {
    const starts = all.filter(
        o =>
          key(o.name).startsWith(q) ||
          key(o.name)
            .split(/\s+/)
            .some(w => w.startsWith(q)),
      ),
      inside = all.filter(o => !starts.includes(o) && key(o.name).includes(q));
    found = [...starts, ...inside].slice(0, MAX);
  }
  at = 0;
  show();
}
function show() {
  list.replaceChildren(
    ...found.map((o, k) => {
      const li = document.createElement("li");
      li.id = `sr-${k}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(k === at));
      li.style.setProperty("--dot", o.color);
      li.append(
        Object.assign(document.createElement("b"), { textContent: o.name }),
        Object.assign(document.createElement("span"), { textContent: o.sub }),
      );
      li.addEventListener("pointerdown", e => e.preventDefault()); // (the field keeps the keys)
      li.addEventListener("click", () => pick(k));
      li.addEventListener("pointermove", () => {
        if (at !== k) {
          at = k;
          mark();
        }
      });
      return li;
    }),
  );
  if (!found.length)
    list.append(
      Object.assign(document.createElement("li"), { className: "sr-none", textContent: "Ничего не нашлось" }),
    );
  mark();
}
function mark() {
  for (const [k, li] of [...list.children].entries()) li.setAttribute("aria-selected", String(k === at));
  field.setAttribute("aria-activedescendant", found.length ? `sr-${at}` : "");
  list.children[at]?.scrollIntoView({ block: "nearest" });
}
function pick(k) {
  const o = found[k];
  if (!o) return;
  shut(false);
  o.go();
}

/** The search open? */
export const searching = () => !!box && !box.hidden;
export function openSearch() {
  if (!box || !stage.world || adminOpen()) return;
  before = document.activeElement;
  box.hidden = false;
  field.value = "";
  look();
  field.focus();
}
function shut(back = true) {
  if (!box || box.hidden) return;
  box.hidden = true;
  if (back && before instanceof HTMLElement) before.focus();
  before = null;
}

export function setupSearch() {
  if (!SEARCH) return;
  box = document.createElement("div");
  box.className = "search";
  box.hidden = true;
  box.innerHTML = `<div class="sr-card" role="dialog" aria-label="Поиск по офису">
  <label class="sr-field"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg><input type="text" placeholder="Комната или человек…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="sr-list" aria-autocomplete="list"><kbd>Esc</kbd></label>
  <ul class="sr-list" id="sr-list" role="listbox"></ul>
</div>`;
  document.body.append(box);
  // (the card grows out of the search's button, the one on the screen: at the bottom, or the "more" button where it
  // sits in that menu on a phone; morph.js)
  morph(box, {
    pane: /** @type {HTMLElement} */ (box.querySelector(".sr-card")),
    from: () =>
      [...document.querySelectorAll(".hud [data-act=search]"), document.getElementById("more-btn")].find(
        b => b && b.getClientRects().length,
      ),
  });
  field = box.querySelector("input");
  list = box.querySelector("ul");
  field.addEventListener("input", look);
  field.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (found.length) at = (at + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length;
      mark();
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(at);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      shut();
    }
  });
  // (a click outside the card shuts it)
  box.addEventListener("pointerdown", e => {
    if (e.target === box) shut();
  });
  addEventListener(
    "keydown",
    e => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === "KeyK") {
        e.preventDefault();
        if (searching()) shut();
        else openSearch();
      }
    },
    true,
  );
  // (the button at the bottom; on a phone the one in the "more" menu)
  for (const btn of document.querySelectorAll('[data-act="search"]')) {
    btn.removeAttribute("hidden");
    btn.addEventListener("click", () => (searching() ? shut() : openSearch()));
  }
}
