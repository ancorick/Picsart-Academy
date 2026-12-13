// @ts-check
// The settings: a round button at the top left and a small card under it. For now the picture's quality: by itself
// (the device decides, features.js), high (the full map on any device) or low (the light one on any device).
import { LQ, quality, setQuality } from "./features.js";
import { morph } from "./morph.js";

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
const head = document.createElement("b");
head.className = "st-head";
head.textContent = "Качество картинки";
const list = document.createElement("div");
list.className = "st-list";
list.setAttribute("role", "radiogroup");
list.setAttribute("aria-label", "Качество картинки");
const note = document.createElement("p");
note.className = "st-note";
card.append(head, list, note);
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
function show() {
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (list.querySelectorAll("[data-quality]")))
    b.setAttribute("aria-checked", String(b.dataset.quality === quality));
  note.textContent = LQ ? "Сейчас показана облегчённая карта." : "Сейчас показана полная карта.";
}
// (one panel at a time, as the time box, the logs and the admin panel are, timebox.js: the card opened shuts the one of
// them open, by its own button, while the card is still shut; one of them opened shuts the card, below)
const PANELS = ":is([data-act=time], [data-act=logs], [data-act=admin])";
function toggle(open) {
  if (open)
    for (const b of /** @type {NodeListOf<HTMLElement>} */ (
      document.querySelectorAll(`.hud ${PANELS}[aria-expanded="true"]`)
    ))
      b.click();
  card.hidden = !open;
  btn.setAttribute("aria-expanded", String(open));
  if (open) show();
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
