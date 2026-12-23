// @ts-nocheck
// The first moments: a card over the map while the pictures the first frames ask for are on their way.
import { imgAsked, imgDone, releaseAhead } from "../scene/pictures";

// ---------- the first moments ----------
// A card over the map (index.html, #boot) while the pictures the first frames ask for are on their way: its bar fills
// as they come, and it fades when all are here and drawn (or after twelve seconds, whatever came).
export let boot = document.getElementById("boot"),
  bootQuiet = 0,
  bootFrames = 0,
  bootShown = -1;
const bootBar = document.getElementById("boot-bar"),
  bootStart = performance.now();
if (!boot) releaseAhead(); // (a page without the card: nothing held back)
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
    releaseAhead(); // (the pictures held back till now, pictures.js)
    el.classList.add("done");
    setTimeout(() => el.remove(), 700);
  }
}
