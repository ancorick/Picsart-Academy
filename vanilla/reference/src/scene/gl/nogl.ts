// @ts-nocheck
// Where WebGL does not work (none given, lost and not given back, a shader the card cannot make: gl.js's toOld), the
// page is loaded anew as the map's former version (?old) with a word left for it (sessionStorage, NO_GL); this card,
// on that page, says so once, the map built: the card of a first visit's look and place (style.css's .hello,
// hello.js), shut by its button, the cross, Escape, or by itself. (Why the page anew and not the 2D map in this one:
// a page with WebGL draws its 2D map as a layer over WebGL's, without the turns made ahead, view.js, and the rest it
// leaves to WebGL; loaded anew with ?old, it is the former version whole.)
export const NO_GL = "office-v2-nogl";
const STAY = 15000; // how long it stays when not shut, ms

/** The word left by gl.js: there, and now taken away (said once). */
export function noGlLeft() {
  try {
    const left = sessionStorage.getItem(NO_GL) === "1";
    if (left) sessionStorage.removeItem(NO_GL);
    return left;
  } catch {
    return false;
  }
}

/** The card: WebGL does not work here, the map's former version is shown. */
export function sayNoGl() {
  const card = document.createElement("section");
  card.className = "hello";
  card.setAttribute("role", "status");
  card.setAttribute("aria-label", "WebGL недоступен");
  const head = document.createElement("div");
  head.className = "hl-head";
  const title = document.createElement("b");
  title.textContent = "WebGL недоступен";
  const x = document.createElement("button");
  x.type = "button";
  x.className = "hl-x";
  x.setAttribute("aria-label", "Закрыть");
  x.textContent = "×";
  head.append(title, x);
  const text = document.createElement("p");
  text.className = "hl-foot";
  text.textContent = "В этом браузере не работает WebGL, поэтому открыта прежняя версия карты.";
  const ok = document.createElement("button");
  ok.type = "button";
  ok.className = "hl-ok";
  ok.textContent = "Понятно";
  card.append(head, text, ok);

  let gone = false;
  const shut = () => {
    if (gone) return;
    gone = true;
    removeEventListener("keydown", onKey);
    card.classList.remove("on");
    card.addEventListener("transitionend", () => card.remove(), { once: true });
    setTimeout(() => card.remove(), 600);
  };
  const onKey = (/** @type {KeyboardEvent} */ e) => {
    if (e.key === "Escape") shut();
  };
  x.addEventListener("click", shut);
  ok.addEventListener("click", shut);
  addEventListener("keydown", onKey);
  // (the pointer on it: it waits while it is read)
  let timer = setTimeout(shut, STAY);
  card.addEventListener("pointerenter", () => clearTimeout(timer));
  card.addEventListener("pointerleave", () => {
    clearTimeout(timer);
    timer = setTimeout(shut, STAY / 2);
  });
  document.body.append(card);
  setTimeout(() => card.classList.add("on"), 600);
}
