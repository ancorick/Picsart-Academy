// The first moments: a card over the map while the pictures the first frames ask for are on their way.
import { imgAsked, imgDone } from "./pictures.js";
import { app } from "./state.js";
import { px } from "./projection.js";
import { FEATURES } from "./features.js";
import { SHOWN, whiteFloor } from "./intro.js";

// ---------- the first moments ----------
// A card over the map (index.html, #boot) while the pictures the first frames ask for are on their way: its bar fills
// as they come, and it fades when all are here and drawn (or after twelve seconds, whatever came).
export let boot = document.getElementById("boot"),
  bootQuiet = 0,
  bootFrames = 0,
  bootShown = -1;
const bootBar = document.getElementById("boot-bar"),
  bootStart = performance.now();
export function bootStep(now) {
  bootFrames++;
  const all = imgAsked > 0 && imgDone >= imgAsked,
    share = imgAsked ? Math.round((100 * imgDone) / imgAsked) : 0;
  if (bootBar && share !== bootShown) {
    bootShown = share;
    bootBar.style.width = `${Math.max(4, share)}%`;
  }
  if (!all || !bootQuiet) bootQuiet = now;
  if (lying) {
    // (drawn in to a tile: the cover goes, the first moments begin, the floor grows out of it)
    if (now - lying.at < LIE) return;
    const el = boot;
    boot = null;
    lying.grow();
    el.classList.add("morph");
    setTimeout(() => el.remove(), 1600);
    return;
  }
  if ((all && bootFrames > 3 && now - bootQuiet > 250) || now - bootStart > 12000) {
    const grow = FEATURES.bootToFloor && lieDown(boot);
    if (grow) {
      lying = { at: now, grow };
      return;
    }
    const el = boot;
    boot = null;
    el.classList.add("done");
    setTimeout(() => el.remove(), 700);
  }
}
const LIE = 750; // ms the card takes to draw in to a tile
/** @type {{ at: number, grow: () => void } | null} */
let lying = null;

// The card turns into the floor (FEATURES.bootToFloor). With the screen still covered its words go and the card draws
// in to a small white tile at the point the floor grows from; then the cover goes and the floor grows out of that tile
// by its own spring of the first moments, white as the card was, taking its colours as it settles (intro.js paints
// it: the floor's real outline, no shape of the page's laid over it). Not with "reduce motion", not for the checks (no
// first moments there: the card fades). Gives what lets the floor come, or false.
function lieDown(el) {
  const card = /** @type {HTMLElement} */ (el.querySelector(".boot-card")),
    w = app.world;
  if (!card || !w || !SHOWN || !FEATURES.intro || !card.animate) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const [x, y] = px(w.centre[0], w.centre[1], 0),
    mid = [app.W / 2 + (x - app.cam.x) * app.cam.z, app.H / 2 + (y - app.cam.y) * app.cam.z],
    r = card.getBoundingClientRect(),
    dx = mid[0] - (r.left + r.width / 2),
    dy = mid[1] - (r.top + r.height / 2),
    small = `translate(${dx}px, ${dy}px) scale(0.16, 0.1)`;
  for (const c of card.children) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
  card.style.boxShadow = "none";
  card.style.background = "#f4f5f8";
  card.animate([{ transform: "none" }, { transform: "none", offset: 0.25 }, { transform: small }], {
    duration: LIE,
    easing: "cubic-bezier(0.5, 0, 0.3, 1)",
    fill: "forwards",
  });
  return () => {
    whiteFloor();
    // (the tile stays till the white floor has grown past it, then it is the floor)
    card.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 520, fill: "forwards" });
  };
}
