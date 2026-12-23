// A panel grows out of the button that opens it and goes back into it. Opened, it is first no more than its button, lying
// over it, and from there widens to its place and size, what is in it coming up; shut, the same way back, quicker. Opened
// and shut again half way, it turns round where it is. Nothing is scaled: the panel is cut to a window (clip-path) that
// grows, and moved (translate), so its words stay sharp and its layout is its own from the first frame.
// Not for one who asked for less motion: there at once, gone at once.
import { FEATURES } from "../../config/features";
import { isCalm } from "../../view/calm";

export interface Timing {
  readonly duration: number;
  readonly easing: string;
}
export const IN: Timing = { duration: 280, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
  OUT: Timing = { duration: 190, easing: "cubic-bezier(0.4, 0, 0.8, 0.4)" };
/** px the window's last size is past the panel's own edges, so that its shadow is there too by the end */
const ROOM = 48;

export interface MorphHow {
  /** its button, the one on the screen now */
  from(): Element | null | undefined;
  /** what grows, where it is not the holder itself (the search: its card, in a shade) */
  pane?: HTMLElement | null;
  /** does it grow now? (the "more" menu is a menu on a narrow screen only) */
  when?(): boolean;
  /** the way back has ended: what is heavy in it may go */
  gone?(): void;
}
export interface Morph {
  /** Told once the holder is shown or hidden already: it looks where things are. */
  set(open: boolean): void;
  dispose(): void;
}
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}
interface Look {
  readonly translate: string;
  readonly clipPath: string;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const roundOf = (el: Element): number => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;

/** The window the size of the button, in the panel where it is nearest to the button; the panel moved so that it lies there. */
export function smallLook(button: Box, pane: Box, round: number): Look {
  const w = Math.min(button.width, pane.width),
    h = Math.min(button.height, pane.height),
    dx = button.left - pane.left,
    dy = button.top - pane.top,
    x = clamp(dx, 0, pane.width - w),
    y = clamp(dy, 0, pane.height - h);
  return {
    translate: `${dx - x}px ${dy - y}px`,
    clipPath: `inset(${y}px ${pane.width - x - w}px ${pane.height - y - h}px ${x}px round ${Math.min(round, h / 2)}px)`,
  };
}
const wholeLook = (round: number): Look => ({
  translate: "0px 0px",
  clipPath: `inset(${-ROOM}px ${-ROOM}px ${-ROOM}px ${-ROOM}px round ${round + ROOM}px)`,
});

/**
 * @param holder what is shown and hidden, by whoever does it
 * @param open is it shown now?
 */
export function createMorph(holder: HTMLElement, open: boolean, how: MorphHow): Morph {
  const pane = how.pane ?? holder;
  let run: Animation[] = [],
    want = open,
    display = open ? getComputedStyle(holder).display : "";

  // (shut, it is still on the screen while it goes back into its button: not to be pressed, not read out)
  const stay = (on: boolean): void => {
    holder.style.display = on ? display : "";
    holder.inert = on;
  };
  const drop = (): void => {
    for (const a of run) {
      a.onfinish = null;
      a.cancel();
    }
    run = [];
  };
  const clear = (): void => {
    stay(false);
    pane.style.animation = ""; // (its own entrance again, if this one is not played the next time)
  };
  const end = (): void => {
    drop();
    if (want) return;
    clear();
    how.gone?.();
  };

  const play = (opening: boolean): boolean => {
    if (!FEATURES.panelMorph || isCalm() || (how.when && !how.when())) return false;
    const button = how.from();
    if (!button?.getClientRects().length) return false;
    const p = pane.getBoundingClientRect();
    if (!p.width || !p.height) return false;
    const small = smallLook(button.getBoundingClientRect(), p, roundOf(button)),
      whole = wholeLook(roundOf(pane)),
      t: KeyframeAnimationOptions = { ...(opening ? IN : OUT), fill: "both" };
    pane.style.animation = "none"; // (its own small entrance, style.css: this one in its place)
    const first = pane.animate(opening ? [{ ...small }, { ...whole }] : [{ ...whole }, { ...small }], t);
    run = [first];
    // what is in it: there for the last two thirds of the way out, gone in the first half of the way back
    for (const kid of pane.children)
      run.push(
        kid.animate(
          opening
            ? [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }]
            : [{ opacity: 1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }],
          t,
        ),
      );
    // (the shade round the search's card comes and goes with it)
    if (pane !== holder) {
      const shade = getComputedStyle(holder).backgroundColor,
        none = "rgb(0 0 0 / 0)";
      run.push(holder.animate({ backgroundColor: opening ? [none, shade] : [shade, none] }, t));
    }
    first.onfinish = end;
    return true;
  };

  return {
    set(now) {
      if (now === want) return;
      want = now;
      // (a phone's sheet thrown down, sheet.ts: it has slid away already)
      if (!now && holder.dataset.flung !== undefined) return end();
      // (half way: round where it is)
      if (run[0]?.playState === "running") {
        stay(!now);
        for (const a of run) a.reverse();
        return;
      }
      // (ended, its word of it still on the way)
      if (run.length) {
        drop();
        clear();
      }
      if (now) {
        display = getComputedStyle(holder).display;
        play(true);
      } else {
        stay(true);
        if (!play(false)) end();
      }
    },
    dispose() {
      drop();
      clear();
    },
  };
}
