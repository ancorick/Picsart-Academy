// @ts-nocheck
// The first visit on a computer (FEATURES.hello): a card at the bottom left, slid in a while after the map is built,
// says how the map is handled (drag, wheel, Q / E, the floors' keys, the whole floor, the tip over a person). Once: shut
// by its button or the cross, by Escape, or by itself after a while, and kept as seen on the device. Not on a phone or
// a tablet (no mouse), not for the site's checks (?test); ?hello shows it again, whether seen or not.
// Its place: where the small map comes (minimap.js), so it rises above it while that is shown, and above the buttons at
// the bottom where the window is too narrow for both in a row (style.css).
import { FEATURES, LQ } from "../config/features";

const SEEN = "office-v2-hello",
  STAY = 25000; // how long it stays when not shut, ms

const asked = new URLSearchParams(location.search);
const mouse = matchMedia("(hover: hover) and (pointer: fine)");

const seen = () => {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return false;
  }
};
const keepSeen = () => {
  try {
    localStorage.setItem(SEEN, "1");
  } catch {
    /* not kept: shown again next time */
  }
};

// [the keys or the hand, what they do] (the light version is one picture of the floor, not turned: no Q and E there)
/** @type {[string[], string][]} */
const ROWS = [
  [["Мышь"], "тяни, чтобы двигать карту"],
  [["Колесо"], "приблизить и отдалить"],
  ...(LQ ? [] : /** @type {[string[], string][]} */ ([[["Q", "E"], "повернуть здание"]])),
  [["1", "2"], "этаж"],
  // (both floors at once, both.js: not in the light version)
  ...(FEATURES.both ? /** @type {[string[], string][]} */ ([[["3"], "оба этажа сразу"]]) : []),
  [["F"], "весь этаж"],
  ...(FEATURES.search ? /** @type {[string[], string][]} */ ([[["Ctrl", "K"], "поиск"]]) : []),
];

/** The map built and its buttons come: the card, a little after them, on a first visit. */
export function sayHello() {
  const force = asked.has("hello");
  if (!force && (!FEATURES.hello || asked.has("test") || seen() || !mouse.matches || innerWidth <= 600)) return;
  const card = document.createElement("section");
  card.className = "hello";
  card.setAttribute("role", "status");
  card.setAttribute("aria-label", "Как управлять картой");
  const head = document.createElement("div");
  head.className = "hl-head";
  const title = document.createElement("b");
  title.textContent = "Как управлять картой";
  const x = document.createElement("button");
  x.type = "button";
  x.className = "hl-x";
  x.setAttribute("aria-label", "Закрыть");
  x.textContent = "×";
  head.append(title, x);
  const list = document.createElement("ul");
  for (const [keys, what] of ROWS) {
    const li = document.createElement("li"),
      k = document.createElement("span");
    k.className = "hl-keys";
    for (const key of keys) {
      const kbd = document.createElement("kbd");
      kbd.textContent = key;
      k.append(kbd);
    }
    const t = document.createElement("span");
    t.textContent = what;
    li.append(k, t);
    list.append(li);
  }
  const foot = document.createElement("p");
  foot.className = "hl-foot";
  foot.textContent = "Наведи на человечка — узнаешь, кто это. Кнопка «Сейчас» покажет уроки в любой день и час.";
  const ok = document.createElement("button");
  ok.type = "button";
  ok.className = "hl-ok";
  ok.textContent = "Понятно";
  card.append(head, list, foot, ok);

  let gone = false;
  const shut = () => {
    if (gone) return;
    gone = true;
    keepSeen();
    removeEventListener("keydown", onKey);
    document.removeEventListener("click", onPanel);
    card.classList.remove("on");
    card.addEventListener("transitionend", () => card.remove(), { once: true });
    setTimeout(() => card.remove(), 600);
  };
  const onKey = e => {
    if (e.key === "Escape") shut();
  };
  // (a panel opened, the time, the logs or the admin panel, shuts it too: one card at a time over the map)
  const onPanel = e => {
    if (/** @type {Element} */ (e.target).closest("[data-act=time], [data-act=logs], [data-act=admin]")) shut();
  };
  x.addEventListener("click", shut);
  ok.addEventListener("click", shut);
  addEventListener("keydown", onKey);
  document.addEventListener("click", onPanel);
  // (the pointer on it: it waits while it is read)
  let timer = setTimeout(shut, STAY);
  card.addEventListener("pointerenter", () => clearTimeout(timer));
  card.addEventListener("pointerleave", () => {
    clearTimeout(timer);
    timer = setTimeout(shut, STAY / 2);
  });
  document.body.append(card);
  // (after the buttons at the bottom have come: hudin.js)
  setTimeout(() => card.classList.add("on"), force ? 300 : 3200);
}
