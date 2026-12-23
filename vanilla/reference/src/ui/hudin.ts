// @ts-nocheck
// The buttons at the bottom in the map's first moments (FEATURES.hudIn): they come one group after another as the
// loading card fades, while the map is still being built (intro.js), not after it: in hand within a second. Each grows
// a little past its size and settles (style.css, .hud.hud-in). Without the first moments (FEATURES.intro off) they
// come at once, the same way. Not with "reduce motion", not for the checks.
import { FEATURES } from "../config/features";
import { SHOWN } from "../scene/intro";

const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** The loading card gone: the buttons come in turn. */
export function hudIn() {
  if (!FEATURES.hudIn || !SHOWN || calm.matches) return;
  const hud = /** @type {HTMLElement} */ (document.querySelector(".hud"));
  if (!hud) return;
  hud.style.setProperty("--hud-at", FEATURES.intro ? "250ms" : "120ms");
  hud.classList.add("hud-in");
  // (the last group in place: the buttons as they always are)
  const last = hud.querySelector(".group:last-of-type") || hud;
  const done = () => hud.classList.remove("hud-in");
  last.addEventListener("animationend", done, { once: true });
  setTimeout(done, 4500);
}
