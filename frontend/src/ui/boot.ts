// The loading card: it stands in the page's HTML (seen before any script runs) and goes when the map can be shown.
import { FEATURES } from "../config/features";
import { isCalm } from "../view/calm";
import { byPieces } from "../view/intro";
import { loading } from "../view/loading";
import { office, setOffice } from "../view/store";

/** all here for so long, and more than so many frames drawn: what the first frames ask for has been asked for */
const QUIET_MS = 250,
  FRAMES = 3,
  /** whatever has come by then */
  PATIENCE_MS = 12_000,
  /** the card's fade is 0.4 s (style.css, .boot) */
  FADE_MS = 700;

export interface BootRule {
  /** The bar's width, % of what was asked for. */
  share(asked: number, done: number): number;
  /** Once a frame: may the card go? */
  look(now: number, asked: number, done: number, frames: number): boolean;
}
export function bootRule(start: number): BootRule {
  let quiet = 0;
  return {
    share: (asked, done) => Math.max(4, asked > 0 ? Math.round((100 * done) / asked) : 0),
    look(now, asked, done, frames) {
      const all = asked > 0 && done >= asked;
      if (!all || quiet === 0) quiet = now;
      return (all && frames > FRAMES && now - quiet > QUIET_MS) || now - start > PATIENCE_MS;
    },
  };
}

const START = performance.now();

/** Watches view/loading until the card goes; onOpen: in the very frame its fade begins. Gives the stop. */
export function watchBoot(onOpen: () => void): () => void {
  const card = document.getElementById("boot"),
    bar = document.getElementById("boot-bar"),
    rule = bootRule(START);
  let shown = -1,
    frame = 0;
  const open = (): void => {
    setOffice({ boot: card ? "fading" : "gone" });
    card?.classList.add("done");
    onOpen();
    if (card)
      setTimeout(() => {
        card.remove();
        setOffice({ boot: "gone" });
      }, FADE_MS);
  };
  if (office().boot !== "on") return () => {};
  const look = (now: number): void => {
    const { asked, done, frames } = loading,
      share = rule.share(asked, done);
    if (bar && share !== shown) bar.style.width = `${(shown = share)}%`;
    // (no map to wait for: the panels work without it)
    if (!card || office().nogl !== null || rule.look(now, asked, done, frames)) open();
    else frame = requestAnimationFrame(look);
  };
  frame = requestAnimationFrame(look);
  return () => cancelAnimationFrame(frame);
}

/** The first moments of the buttons: group after group, while the map is still being built. The class goes by itself. */
export function hudIn(): void {
  if (!FEATURES.hudIn || !byPieces("intro", new URLSearchParams(location.search), isCalm())) return;
  const hud = document.querySelector<HTMLElement>(".hud");
  if (!hud) return;
  hud.style.setProperty("--hud-at", FEATURES.intro ? "250ms" : "120ms");
  // (put by hand: "hud" is all React knows of it, so it leaves the class alone)
  hud.classList.add("hud-in");
  const done = (): void => hud.classList.remove("hud-in");
  hud.querySelector(".group:last-of-type")?.addEventListener("animationend", done, { once: true });
  setTimeout(done, 4500);
}
