// @ts-nocheck
// The settings: a round button at the top left and a small card under it, a list of what there is to set:
// - the picture's quality, on a page of its own in the same card: by itself (the device decides, features.js), high (the
//   full map on any device) or low (the light one on any device);
// - "my person" (FEATURES.profile): a panel over the whole screen, wardrobe.js.
// Without FEATURES.profile the card is the quality alone, no list.
import { LQ, quality, setQuality } from "../config/features";
import { morph } from "./morph";
import { PROFILE, profile, fullName } from "../sim/me";
import { openWardrobe } from "./wardrobe";

const CHOICES = [
  ["auto", "Авто", "Сайт сам выбирает по скорости устройства"],
  ["high", "Высокое", "Полная карта: повороты, анимации, снег"],
  ["low", "Низкое", "Облегчённая карта для слабых устройств"],
];
const btn = document.createElement("button");
btn.type = "button";
btn.className = "settings-btn";
btn.id = "settings-btn";
btn.title = "Настройки";
btn.setAttribute("aria-label", "Настройки");
btn.setAttribute("aria-expanded", "false");
btn.setAttribute("aria-controls", "settings");
btn.innerHTML =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

const card = document.createElement("section");
card.className = "settings";
card.id = "settings";
card.hidden = true;
card.setAttribute("aria-label", "Настройки");
/**
 * @param {string} tag @param {Record<string, string>} [attrs] @param {(Node | string)[]} kids
 * @returns {any}
 */
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const arrow = d =>
  `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// a page of the card: its title, with the way back to the list before it
function pageOf(id, title) {
  const top = h("div", { class: "st-top" });
  if (PROFILE) {
    const back = h("button", { type: "button", class: "st-back", "aria-label": "Назад к настройкам" });
    back.innerHTML = arrow("m12 4.5-5.5 5.5 5.5 5.5");
    back.addEventListener("click", () => open("list", id));
    top.append(back);
  }
  top.append(h("b", { class: "st-head" }, title));
  return h("div", { class: "st-page", "data-page": id }, top);
}
const list = document.createElement("div");
list.className = "st-list";
list.setAttribute("role", "radiogroup");
list.setAttribute("aria-label", "Качество картинки");
const note = document.createElement("p");
note.className = "st-note";
const qualityPage = pageOf("quality", "Качество картинки");
qualityPage.append(list, note);
card.append(qualityPage);
for (const [value, name, hint] of CHOICES) {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.quality = value;
  b.setAttribute("role", "radio");
  const t = document.createElement("span"),
    h = document.createElement("small");
  t.textContent = name;
  h.textContent = hint;
  b.append(t, h);
  b.addEventListener("click", () => {
    setQuality(/** @type {"auto" | "high" | "low"} */ (value));
    show();
  });
  list.append(b);
}

// ---------- the list ----------
const rows = h("div", { class: "st-list" }),
  listPage = h("div", { class: "st-page", "data-page": "list" }, h("b", { class: "st-head" }, "Настройки"), rows);
const rowOf = (id, name, go) => {
  const now = h("small"),
    b = h("button", { type: "button", class: "st-row", "data-open": id }, h("span", {}, name), now);
  b.insertAdjacentHTML("beforeend", arrow("m8 4.5 5.5 5.5L8 15.5"));
  b.addEventListener("click", go);
  rows.append(b);
  return now;
};
const qualityNow = rowOf("quality", "Качество картинки", () => open("quality")),
  meNow = rowOf("me", "Мой персонаж", () => {
    toggle(false);
    btn.focus(); // (where the focus comes back to, the panel shut)
    openWardrobe();
  });

card.prepend(listPage);

/** A page of the card opened. @param {string} id @param {string} [from] the page come back from: its row takes the focus */
function open(id, from) {
  for (const p of /** @type {NodeListOf<HTMLElement>} */ (card.querySelectorAll(".st-page")))
    p.hidden = p.dataset.page !== id;
  show();
  const to = from ? rows.querySelector(`[data-open="${from}"]`) : card.querySelector(`[data-page="${id}"] .st-back`);
  if (to) to.focus();
}

function show() {
  qualityNow.textContent = CHOICES.find(c => c[0] === quality)[1];
  const p = profile();
  meNow.textContent = p ? fullName(p) : "Добавить себя";
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (list.querySelectorAll("[data-quality]")))
    b.setAttribute("aria-checked", String(b.dataset.quality === quality));
  note.textContent = LQ ? "Сейчас показана облегчённая карта." : "Сейчас показана полная карта.";
}
// (one panel at a time, as the time box, the logs and the admin panel are, timebox.js: the card opened shuts the one of
// them open, by its own button, while the card is still shut; one of them opened shuts the card, below)
const PANELS = ":is([data-act=time], [data-act=logs], [data-act=admin])";
function toggle(on) {
  if (on) begin();
  if (on)
    for (const b of /** @type {NodeListOf<HTMLElement>} */ (
      document.querySelectorAll(`.hud ${PANELS}[aria-expanded="true"]`)
    ))
      b.click();
  card.hidden = !on;
  btn.setAttribute("aria-expanded", String(on));
  if (on) show();
}
/** The card opened: at its list. */
function begin() {
  for (const p of /** @type {NodeListOf<HTMLElement>} */ (card.querySelectorAll(".st-page")))
    p.hidden = p.dataset.page !== (PROFILE ? "list" : "quality");
}
btn.addEventListener("click", () => toggle(card.hidden));
// (a click or a tap elsewhere, or Escape, shuts the card)
addEventListener("pointerdown", e => {
  if (!card.hidden && !card.contains(/** @type {Node} */ (e.target)) && !btn.contains(/** @type {Node} */ (e.target)))
    toggle(false);
});
addEventListener("keydown", e => {
  if (e.key !== "Escape" || card.hidden) return;
  // (the focus inside the card: back on its button, not lost to the page)
  const back = card.contains(document.activeElement);
  toggle(false);
  if (back) btn.focus();
});
// (a panel's button pressed from the keyboard, no pointer down: the card shuts all the same)
addEventListener("click", e => {
  if (!card.hidden && /** @type {Element} */ (e.target).closest?.(PANELS)) toggle(false);
});
document.body.append(btn, card);
morph(card, { from: () => btn }); // (the card grows out of its button, morph.js)
