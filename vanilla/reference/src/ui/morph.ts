// @ts-nocheck
// A panel grows out of the button that opens it and goes back into it (FEATURES.panelMorph): the time box, the logs,
// the admin panel, the settings' card, the search, a phone's "more" menu, the wardrobe. Opened, the panel is first no more than its
// button, lying over it, and from there widens to its place and its size (what is in it comes up as it widens); shut,
// the same way back, quicker. Opened and shut again half way, it turns round where it is. Nothing is scaled: the panel
// is cut to a window (clip-path) that grows, and moved (translate), so its words stay sharp and its place and its
// layout are its own from the first frame; the map under it stays the hand's all the while.
// Not for one who asked for less motion: the panel is there at once, as without this. false: the panels' own small
// entrances (style.css: pop, pop-up, more-in) as they were.
import { FEATURES } from "../config/features";

const ON = FEATURES.panelMorph,
  calm = matchMedia("(prefers-reduced-motion: reduce)");
const IN = { duration: 280, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
  OUT = { duration: 190, easing: "cubic-bezier(0.4, 0, 0.8, 0.4)" };
// (the window's last size: past the panel's own edges, so that its shadow is there too by the end)
const ROOM = 48;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * The panel `holder` grows out of its button from now on, whoever shows and hides it.
 * @param {HTMLElement} holder  what is shown and hidden: by its `hidden` (a dialog: its `open`), or as `shown` says
 * @param {object} how
 * @param {() => (Element | null | undefined)} how.from  its button, the one on the screen now
 * @param {HTMLElement} [how.pane]  what grows, where it is not the holder itself (the search: its card, in a shade)
 * @param {() => boolean} [how.shown]  is it shown?
 * @param {() => boolean} [how.when]  does it grow now? (the "more" menu is a menu on a narrow screen only)
 */
export function morph(holder, { from, pane = holder, shown = () => !holder.hidden, when = () => true }) {
  if (!ON) return;
  /** @type {Animation[] | null} */
  let run = null;
  let want = shown(),
    display = "";
  const stay = on => {
    // (shut, it is still on the screen while it goes back into its button: not to be pressed, not read out)
    holder.style.display = on ? display : "";
    holder.inert = on;
  };
  const gone = () => {
    stay(false);
    pane.style.animation = ""; // (its own entrance again, if this one is not played the next time)
  };
  const end = () => {
    for (const a of run || []) a.cancel();
    run = null;
    if (!want) gone();
  };
  const play = open => {
    const btn = from();
    if (!btn || !btn.getClientRects().length || calm.matches || !when()) return false;
    const b = btn.getBoundingClientRect(),
      p = pane.getBoundingClientRect();
    if (!p.width || !p.height) return false;
    // the window the size of the button, in the panel where it is nearest to the button; the panel moved so that the
    // window lies on the button
    const w = Math.min(b.width, p.width),
      h = Math.min(b.height, p.height),
      x = clamp(b.left - p.left, 0, p.width - w),
      y = clamp(b.top - p.top, 0, p.height - h),
      round = el => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const small = {
        translate: `${b.left - p.left - x}px ${b.top - p.top - y}px`,
        clipPath: `inset(${y}px ${p.width - x - w}px ${p.height - y - h}px ${x}px round ${Math.min(round(btn), h / 2)}px)`,
      },
      whole = {
        translate: "0px 0px",
        clipPath: `inset(${-ROOM}px ${-ROOM}px ${-ROOM}px ${-ROOM}px round ${round(pane) + ROOM}px)`,
      },
      t = { ...(open ? IN : OUT), fill: /** @type {FillMode} */ ("both") };
    pane.style.animation = "none"; // (its own small entrance, style.css: this one in its place)
    run = [pane.animate(open ? [small, whole] : [whole, small], t)];
    // what is in it: there for the last two thirds of the way out, gone in the first half of the way back
    for (const kid of pane.children)
      run.push(
        kid.animate(
          open
            ? [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }]
            : [{ opacity: 1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }],
          t,
        ),
      );
    // (the shade round the search's card comes and goes with it)
    if (pane !== holder) {
      const shade = getComputedStyle(holder).backgroundColor,
        clear = "rgb(0 0 0 / 0)";
      run.push(holder.animate({ backgroundColor: open ? [clear, shade] : [shade, clear] }, t));
    }
    run[0].onfinish = end;
    return true;
  };
  new MutationObserver(() => {
    const now = shown();
    if (now === want) return;
    want = now;
    // (a phone's sheet thrown down, sheet.js: it has slid away already)
    if (!now && holder.classList.contains("flung")) return run ? end() : gone();
    // (half way: round where it is)
    if (run && run[0].playState === "running") {
      stay(!now);
      for (const a of run) a.reverse();
      return;
    }
    if (run) end();
    if (now) {
      display = getComputedStyle(holder).display;
      play(true);
    } else {
      stay(true);
      if (!play(false)) gone();
    }
  }).observe(holder, { attributes: true, attributeFilter: ["hidden", "class", "open"] });
}
