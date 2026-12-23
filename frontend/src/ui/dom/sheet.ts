// A phone's panels as sheets: the lessons, the logs, the time box. Each is pulled by the grip on its top edge or by its
// head, following the finger:
// - a tall one (the lessons, the logs) has two heights: it opens at the lower (about half the screen, or less if what is
//   in it is less), is pulled up to the whole screen and back down; a short one (the time box) has its own only;
// - pulled down from the lower height, or thrown down, it slides away and is shut;
// - let go between, it goes to the nearer height, or to the one it was thrown towards.
// While a sheet is open the camera is told how much of the screen's foot it covers: it looks at the middle of what is left.
// The heights are the style's (style.css: .sheet, .sheet.full); between them, under the finger, the height is set here,
// and below the lower one the sheet is moved down, not shortened.
import { FEATURES } from "../../config/features";
import { isCalm } from "../../view/calm";
import { commands } from "../../view/commands";
import { PHONE } from "../panels";

/** ms: the sheet to its height once let go (style.css: .sheet.settle) */
const SETTLE = 260;
/** px a ms: thrown */
const FAST = 0.5;

export interface Heights {
  /** px: the lower height */
  readonly half: number;
  /** px: the whole screen's; the same as the lower if all of it is seen there */
  readonly top: number;
}
/** What is seen of it, px from its foot, pulled to `p`: past the top it gives a little, as an edge does; below, till it is away. */
export const pulledTo = (p: number, top: number, gap: number): number =>
  p > top ? top + (p - top) * 0.2 : Math.max(-gap, p);
/** Let go at `p`, moving `v` px a ms down: the height it goes to, 0: away. */
export function landing(p: number, v: number, { half, top }: Heights): number {
  if (v > FAST) return p > half + 24 ? half : 0;
  if (v < -FAST) return p > half ? top : half;
  if (p < half - Math.min(90, half * 0.25)) return 0;
  return p > (half + top) / 2 ? top : half;
}
export interface Sample {
  readonly y: number;
  readonly t: number;
}
/** px a ms down, over the last 120 ms of the pull. */
export function speedOf(at: readonly Sample[]): number {
  const last = at.at(-1);
  if (!last) return 0;
  const from = at.find((s) => last.t - s.t < 120) ?? last;
  return last.t > from.t ? (last.y - from.y) / (last.t - from.t) : 0;
}

export interface SheetHow {
  /** what it is pulled by: its grip and its head */
  handles: readonly HTMLElement[];
  /** Shuts it, at once: it is hidden when this returns (it has slid away). */
  shut(): void;
  /** two heights */
  tall?: boolean;
  /** it is at the whole screen's height, or back at the lower one */
  onFull?(full: boolean): void;
}
export interface SheetHandle {
  readonly full: boolean;
  /** Down to the lower height: the camera is taken to a room, one wants to see the map over the sheet. */
  lower(): void;
}
export interface Sheet extends SheetHandle {
  /** Told once it is shown or hidden already. */
  set(open: boolean): void;
  dispose(): void;
}
interface Drag {
  readonly id: number;
  /** where the finger was and how much of the sheet was seen when the pull began */
  y: number;
  h: number;
  readonly gap: number;
  heights: Heights;
  readonly at: Sample[];
  pulled: boolean;
}

/** the sheets open: px of the screen's foot under each */
const covers = new Map<HTMLElement, number>();
const tell = (): void => commands.cover(Math.max(0, ...covers.values()));

export function createSheet(el: HTMLElement, how: SheetHow): Sheet {
  const phone = matchMedia(PHONE),
    off = new AbortController();
  let open = false,
    full = false,
    timer: ReturnType<typeof setTimeout> | undefined,
    drag: Drag | null = null,
    /** the click that ends a pull is not a tap */
    pulled = false;
  const on = (): boolean => FEATURES.sheets && phone.matches && open;

  const stopTimer = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };
  const setFull = (now: boolean): void => {
    if (full === now) return;
    full = now;
    el.classList.toggle("full", now);
    how.onFull?.(now);
  };
  const loose = (): void => {
    el.style.height = el.style.maxHeight = el.style.transform = "";
    el.classList.remove("pull", "settle");
  };
  // (from its foot down to the screen's: the buttons' row)
  const gapUnder = (): number => parseFloat(getComputedStyle(el).bottom) || 0;
  const cover = (): void => {
    if (!on()) covers.delete(el);
    else if (!full) covers.set(el, Math.min(innerHeight * 0.62, el.offsetHeight + gapUnder()));
    tell();
  };
  /** Its two heights, as the style has them for what is in it now. */
  const heightsNow = (): Heights => {
    loose();
    el.classList.remove("full");
    const half = el.offsetHeight;
    let top = half;
    if (how.tall) {
      el.classList.add("full");
      top = el.offsetHeight;
    }
    el.classList.toggle("full", full);
    return { half, top: top - half < 24 ? half : top };
  };
  /** So much of it is seen, px from its foot: more than the lower height by its height, less by being moved down. */
  const show = (p: number, half: number): void => {
    el.style.maxHeight = "none";
    el.style.height = `${Math.max(p, half)}px`;
    el.style.transform = p < half ? `translateY(${half - p}px)` : "";
  };
  const settle = (to: number, heights: Heights): void => {
    stopTimer();
    const done = (): void => {
      timer = undefined;
      if (to <= 0) {
        // (slid away: not back into its button as well, morph.ts)
        el.dataset.flung = "";
        how.shut();
        delete el.dataset.flung;
        setFull(false);
      } else setFull(to > heights.half);
      loose();
      cover();
    };
    el.classList.remove("pull");
    if (isCalm()) return done();
    el.classList.add("settle");
    void el.offsetHeight; // (from where the finger left it)
    show(to <= 0 ? -gapUnder() - 24 : to, heights.half);
    timer = setTimeout(done, SETTLE + 20);
  };

  const down = (e: PointerEvent, handle: HTMLElement): void => {
    // (a pull broken off, the phone turned under the finger, had no end of its own: the next tap is a tap)
    if (!drag) pulled = false;
    if (!on() || drag || (e.pointerType === "mouse" && e.button)) return;
    // (its × and whatever else is pressed in its head are pressed, not pulled; the head itself may be a button)
    const press = e.target instanceof Element ? e.target.closest("button, a, input, select") : null;
    if (press && press !== handle) return;
    // (still coming out of its button, or up from the bottom: it is where it will not be, not pulled yet; on its way to a
    // height after a pull, it is caught where it is)
    if (timer === undefined && el.getAnimations().some((a) => a.playState === "running")) return;
    drag = { id: e.pointerId, y: e.clientY, h: 0, gap: gapUnder(), heights: { half: 0, top: 0 }, at: [], pulled: false };
  };
  const seen = (d: Drag, y: number): number => pulledTo(d.h - (y - d.y), d.heights.top, d.gap);
  const move = (e: PointerEvent, handle: HTMLElement): void => {
    if (!drag || e.pointerId !== drag.id) return;
    const y = e.clientY;
    if (!drag.pulled) {
      if (Math.abs(y - drag.y) < 6) return;
      // (it is pulled from here on: where it was half way to a height, from there)
      stopTimer();
      drag.h = innerHeight - drag.gap - el.getBoundingClientRect().top;
      drag.heights = heightsNow();
      drag.y = y;
      drag.pulled = pulled = true;
      el.classList.add("pull");
      try {
        handle.setPointerCapture(e.pointerId);
      } catch {
        /* the finger is gone already */
      }
    }
    drag.at.push({ y, t: performance.now() });
    if (drag.at.length > 6) drag.at.shift();
    show(seen(drag, y), drag.heights.half);
  };
  const up = (e: PointerEvent): void => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag,
      last = d.at.at(-1);
    drag = null;
    if (!last) return;
    setTimeout(() => (pulled = false), 0);
    settle(landing(seen(d, last.y), speedOf(d.at), d.heights), d.heights);
  };

  const listen = { signal: off.signal };
  for (const handle of how.handles) {
    handle.addEventListener("pointerdown", (e) => down(e, handle), listen);
    handle.addEventListener("pointermove", (e) => move(e, handle), listen);
    handle.addEventListener("pointerup", up, listen);
    handle.addEventListener("pointercancel", up, listen);
    // (the lessons' head would shut the sheet by it)
    handle.addEventListener(
      "click",
      (e) => {
        if (!pulled) return;
        e.stopImmediatePropagation();
        e.preventDefault();
      },
      { capture: true, signal: off.signal },
    );
  }

  // opened, shut, the window made a phone's or not: at its lower height, the camera told
  let was = false;
  const look = (): void => {
    const now = on();
    if (now === was) return;
    was = now;
    stopTimer();
    drag = null;
    setFull(false);
    loose();
    cover();
  };
  phone.addEventListener("change", look, listen);
  // (what is in it grown or shrunk: a tab of the logs chosen, the lessons drawn anew)
  const size = new ResizeObserver(() => {
    if (on() && !drag && timer === undefined) cover();
  });
  size.observe(el);

  return {
    get full() {
      return full;
    },
    lower() {
      if (!on() || !full || drag) return;
      const heights = heightsNow();
      if (!isCalm()) show(heights.top, heights.half);
      settle(heights.half, heights);
    },
    set(now) {
      open = now;
      look();
    },
    dispose() {
      off.abort();
      size.disconnect();
      stopTimer();
      loose();
      el.classList.remove("full");
      if (covers.delete(el)) tell();
    },
  };
}
