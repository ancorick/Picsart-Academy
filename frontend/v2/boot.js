// The first moments: a card over the map while the pictures the first frames ask for are on their way.
import { imgAsked, imgDone } from "./pictures.js";
import { app } from "./state.js";
import { px } from "./projection.js";
import { FEATURES } from "./features.js";
import { SHOWN, introClock } from "./intro.js";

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
  if ((all && bootFrames > 3 && now - bootQuiet > 250) || now - bootStart > 12000) {
    const el = boot;
    boot = null;
    const turned = FEATURES.bootToFloor && turnToFloor(el);
    el.classList.add(turned ? "morph" : "done");
    setTimeout(() => el.remove(), turned ? 2500 : 700);
  }
}

// The card turns into the floor (FEATURES.bootToFloor): it grows to the floor's footprint on the screen, its corners
// moving to the floor's four corners, and fades as the floor comes up there (intro.js), the rest of the screen's cover
// going. Not with "reduce motion", not for the checks (no first moments there: the card just fades).
function turnToFloor(el) {
  const card = el.querySelector(".boot-card"),
    w = app.world;
  if (
    !card ||
    !w ||
    !SHOWN ||
    !FEATURES.intro ||
    !card.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return false;
  const rooms = w.L.rooms;
  if (!rooms.length) return false;
  const x0 = Math.min(...rooms.map(r => r.i0)),
    x1 = Math.max(...rooms.map(r => r.i0 + r.w)),
    y0 = Math.min(...rooms.map(r => r.j0)),
    y1 = Math.max(...rooms.map(r => r.j0 + r.d));
  const at = ([i, j]) => {
    const [x, y] = px(i, j, 0);
    return [app.W / 2 + (x - app.cam.x) * app.cam.z, app.H / 2 + (y - app.cam.y) * app.cam.z];
  };
  const pts = [at([x0, y0]), at([x1, y0]), at([x1, y1]), at([x0, y1])],
    bx0 = Math.min(...pts.map(p => p[0])),
    bx1 = Math.max(...pts.map(p => p[0])),
    by0 = Math.min(...pts.map(p => p[1])),
    by1 = Math.max(...pts.map(p => p[1])),
    r = card.getBoundingClientRect();
  if (bx1 - bx0 < 20 || by1 - by0 < 20) return false;
  const k = [(bx1 - bx0) / r.width, (by1 - by0) / r.height],
    d = [(bx0 + bx1) / 2 - (r.left + r.width / 2), (by0 + by1) / 2 - (r.top + r.height / 2)],
    poly = pts.map(p => `${((p[0] - bx0) / (bx1 - bx0)) * 100}% ${((p[1] - by0) / (by1 - by0)) * 100}%`).join(", ");
  // (the corners in the order of the box's own: the card's rectangle becomes the floor's four corners)
  const rect = "0% 0%, 100% 0%, 100% 100%, 0% 100%";
  card.animate(
    [
      { transform: "none", clipPath: `polygon(${rect})`, opacity: 1 },
      {
        transform: `translate(${d[0]}px, ${d[1]}px) scale(${k[0]}, ${k[1]})`,
        clipPath: `polygon(${poly})`,
        opacity: 0.9,
        offset: 0.7,
      },
      {
        transform: `translate(${d[0]}px, ${d[1]}px) scale(${k[0]}, ${k[1]})`,
        clipPath: `polygon(${poly})`,
        opacity: 0,
      },
    ],
    { duration: 900, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "forwards" },
  );
  // (not on its own clock: on the floor's, frame by frame, below)
  turning = card.getAnimations();
  for (const a of turning) a.pause();
  for (const c of card.children) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
  return true;
}
/** @type {Animation[] | null} */
let turning = null;
// when on the floor's clock the card gets to the floor's footprint: as the floor has grown to its size (intro.js: it
// begins at 320 ms and is as wide as it will be at about 490, as high a moment later), not before it
const THERE = 560;

/**
 * Once a frame, after it is drawn: the card turning into the floor kept on the floor's own clock, so the two go
 * together even when a frame is long (the first frames of the first moments are heavy).
 */
export function followFloor() {
  if (!turning) return;
  const t = introClock();
  if (t < 0) {
    for (const a of turning) a.currentTime = 900;
    turning = null;
    return;
  }
  const at = Math.max(0, Math.min(900, t + (630 - THERE)));
  for (const a of turning) a.currentTime = at;
  if (at >= 900) turning = null;
}
