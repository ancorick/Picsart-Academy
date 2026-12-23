// @ts-nocheck
// A phone's panels as sheets (FEATURES.sheets): the lessons, the logs, the time box. Each has a grip on its top edge
// and is pulled by it or by its head, following the finger:
// - a long one (the lessons, the logs) has two heights: it opens at the lower (about half the screen, or less if what
//   is in it is less), is pulled up to the whole screen and back down; a short one (the time box) has its own only;
// - pulled down from the lower height, or thrown down, it slides away and is shut (its × and its button shut it as
//   they did);
// - let go between, it goes to the nearer height, or to the one it was thrown towards.
// While a sheet is open the camera looks at the middle of what is left of the map above it (camera.js: cover), so a
// room it is taken to, or one looked at when the sheet came, is over the sheet, not under it.
// One sheet at a time: one opened, those who asked (opened()) shut theirs.
// Its heights are the style's (style.css: .sheet, .sheet.full); between them, under the finger, the height is set
// here, and below the lower one the sheet is moved down, not shortened.
// Not for one who asked for less motion in the moving only: the sheet goes to its height at once. false: the lessons'
// sheet as it was (pulled down to shut, place.js), the logs and the time box cards over the buttons.
import { stage } from "../scene/stage";
import { FEATURES } from "../config/features";

const ON = FEATURES.sheets;
const narrow = matchMedia("(max-width: 600px)"),
  calm = matchMedia("(prefers-reduced-motion: reduce)");
const SETTLE = 260; // ms: the sheet to its height once let go (style.css: .sheet.settle)
const FAST = 0.5; // px a ms: thrown

/** @type {Map<HTMLElement, number>} the sheets open: px of the screen's bottom under each */
const covers = new Map();
const tell = () => {
  if (stage.camera && stage.camera.cover) stage.camera.cover(Math.max(0, ...covers.values()));
};
/** @type {((el: HTMLElement) => void)[]} */
const heard = [];
/** A sheet is opened: `fn(its panel)` is called (to shut the others). */
export function opened(fn) {
  heard.push(fn);
}
/** @type {{ on: () => boolean, beside?: () => void }[]} */
const all = [];
/** A tap on the map beside a sheet that is shut by one: it is shut; false: there was none. */
export function tapBeside() {
  let any = false;
  for (const s of all)
    if (s.beside && s.on()) {
      s.beside();
      any = true;
    }
  return any;
}

/**
 * The panel `el` is a sheet on a phone from now on. null: sheets are off.
 * @param {HTMLElement} el
 * @param {object} how
 * @param {HTMLElement[]} how.handles  what it is pulled by, besides its grip (its head)
 * @param {() => boolean} how.shown  is it open?
 * @param {() => void} how.shut  shut it, at once (it has slid away)
 * @param {boolean} [how.tall]  two heights
 * @param {() => void} [how.beside]  a tap on the map beside it: shut it (left out: not shut by one here)
 * @param {(full: boolean) => void} [how.snapped]  it is at the whole screen's height, or back at the lower one
 * @returns {{ full: boolean, lower: () => void } | null}
 */
export function sheet(el, { handles, shown, shut, tall = false, beside, snapped }) {
  if (!ON) return null;
  el.classList.add("sheet");
  const grip = document.createElement("div");
  grip.className = "sh-grip";
  grip.setAttribute("aria-hidden", "true");
  el.prepend(grip);
  const on = () => narrow.matches && shown();
  all.push({ on, beside });
  let full = false,
    /** @type {any} */
    timer = 0;
  const setFull = v => {
    if (full === v) return;
    full = v;
    el.classList.toggle("full", v);
    if (snapped) snapped(v);
  };
  const loose = () => {
    el.style.height = el.style.maxHeight = el.style.transform = "";
    el.classList.remove("pull", "settle");
  };
  // (under the sheet: itself at its lower height, and what is under it down to the screen's foot, the buttons' row)
  const gap = () => parseFloat(getComputedStyle(el).bottom) || 0;
  const cover = () => {
    if (!on()) covers.delete(el);
    else if (!full) covers.set(el, Math.min(innerHeight * 0.62, el.offsetHeight + gap()));
    tell();
  };
  // its two heights, as the style has them for what is in it now (one, if all of it is seen at the lower)
  const heights = () => {
    loose();
    el.classList.remove("full");
    const half = el.offsetHeight;
    let top = half;
    if (tall) {
      el.classList.add("full");
      top = el.offsetHeight;
    }
    el.classList.toggle("full", full);
    return { half, top: top - half < 24 ? half : top };
  };
  // so much of it is seen (px, from its foot up): taller than the lower height by its height, less by being moved down
  const show = (p, { half }) => {
    el.style.maxHeight = "none";
    el.style.height = `${Math.max(p, half)}px`;
    el.style.transform = p < half ? `translateY(${half - p}px)` : "";
  };
  // let go: to a height, or away
  const settle = (to, hs) => {
    clearTimeout(timer);
    const done = () => {
      timer = 0;
      if (to <= 0) {
        // (slid away: not back into its button as well, morph.js)
        el.classList.add("flung");
        shut();
        setTimeout(() => el.classList.remove("flung"), 0);
        setFull(false);
        loose();
      } else {
        setFull(to > hs.half);
        loose();
      }
      cover();
    };
    el.classList.remove("pull");
    if (calm.matches) return done();
    el.classList.add("settle");
    void el.offsetHeight; // (from where the finger left it)
    show(to <= 0 ? -gap() - 24 : to, hs);
    timer = setTimeout(done, SETTLE + 20);
  };

  /** @type {{ id: number, y: number, h: number, gap: number, hs: { half: number, top: number }, at: { y: number, t: number }[], pulled: boolean } | null} */
  let drag = null;
  let pulled = false;
  const down = e => {
    if (!on() || drag || (e.pointerType === "mouse" && e.button)) return;
    // (its × and whatever else is pressed in its head are pressed, not pulled)
    const press = /** @type {Element} */ (e.target).closest("button, a, input, select");
    if (press && press !== e.currentTarget) return;
    // (still coming out of its button, morph.js, or up from the bottom: it is where it will not be, not pulled yet;
    // on its way to a height after a pull, it is caught where it is)
    if (!timer && el.getAnimations && el.getAnimations().some(a => a.playState === "running")) return;
    drag = { id: e.pointerId, y: e.clientY, h: 0, gap: gap(), hs: { half: 0, top: 0 }, at: [], pulled: false };
  };
  const seen = d => {
    // (past the whole screen's height it gives a little, as an edge does; below, as far as away)
    const p = d.h - (d.at[d.at.length - 1].y - d.y);
    return p > d.hs.top ? d.hs.top + (p - d.hs.top) * 0.2 : Math.max(-d.gap, p);
  };
  const move = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const now = { y: e.clientY, t: performance.now() };
    if (!drag.pulled) {
      if (Math.abs(now.y - drag.y) < 6) return;
      // (it is pulled from here on: where it was half way to a height, from there)
      clearTimeout(timer);
      timer = 0;
      const r = el.getBoundingClientRect(),
        was = innerHeight - drag.gap - r.top;
      drag.hs = heights();
      drag.h = was;
      drag.y = now.y;
      drag.pulled = pulled = true;
      el.classList.add("pull");
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* the finger is gone already */
      }
    }
    drag.at.push(now);
    if (drag.at.length > 6) drag.at.shift();
    show(seen(drag), drag.hs);
  };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.pulled) return;
    // (the click that follows a pull is not a tap on the head)
    setTimeout(() => (pulled = false), 0);
    const { half, top } = d.hs,
      p = seen(d),
      a = d.at.find(s => d.at[d.at.length - 1].t - s.t < 120) || d.at[0],
      b = d.at[d.at.length - 1],
      v = b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0; // px a ms, down: more than 0
    let to;
    if (v > FAST)
      to = p > half + 24 ? half : 0; // thrown down: a height down
    else if (v < -FAST)
      to = p > half ? top : half; // thrown up: a height up
    else if (p < half - Math.min(90, half * 0.25)) to = 0;
    else to = p > (half + top) / 2 ? top : half;
    settle(to, d.hs);
  };
  for (const hnd of [grip, ...handles]) {
    hnd.classList.add("sh-handle");
    hnd.addEventListener("pointerdown", down);
    hnd.addEventListener("pointermove", move);
    hnd.addEventListener("pointerup", up);
    hnd.addEventListener("pointercancel", up);
    // (the tap a pull ends with is not one: the lessons' head would shut the sheet by it)
    hnd.addEventListener(
      "click",
      e => {
        if (!pulled) return;
        e.stopImmediatePropagation();
        e.preventDefault();
      },
      true,
    );
  }

  // opened and shut by whoever does it: at its lower height when it comes, the camera told of it
  let was = on();
  const look = () => {
    const now = on();
    if (now === was) return;
    was = now;
    clearTimeout(timer);
    timer = 0;
    drag = null;
    setFull(false);
    loose();
    cover();
    if (now) for (const fn of heard) fn(el);
  };
  new MutationObserver(look).observe(el, { attributes: true, attributeFilter: ["hidden", "class"] });
  narrow.addEventListener("change", look);
  // (what is in it grown or shrunk, a tab of the logs chosen, the lessons painted anew: the camera told of its height)
  if (typeof ResizeObserver === "function")
    new ResizeObserver(() => {
      if (on() && !drag && !timer) cover();
    }).observe(el);
  if (was) cover();
  return {
    get full() {
      return full;
    },
    // down to the lower height (the camera is taken to a room: the map over the sheet is what one wants to see)
    lower() {
      if (!on() || !full || drag) return;
      const hs = heights();
      if (calm.matches) return settle(hs.half, hs);
      show(hs.top, hs);
      settle(hs.half, hs);
    },
  };
}
