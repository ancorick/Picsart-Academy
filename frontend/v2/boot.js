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
    if (now - lying.at < LIE - EARLY) return;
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
const AWAY = 480, // ms the card takes to draw away to a tile
  LIE = AWAY + 400, // … and to turn and grow into the small outline of the floor
  EARLY = 260; // ms before that the first moments begin (the floor waits a little before it comes: not after the turn)
/** @type {{ at: number, grow: () => void } | null} */
let lying = null;

// The card turns into the floor (FEATURES.bootToFloor). With the screen still covered: its words go and the card draws
// away to a small white tile at the point the floor grows from; the tile then grows a little as it turns and leans
// into a small outline of the floor lying there (the card's rectangle itself, under one transform: the floor's outline
// on the screen is a rectangle turned and leant, so nothing folds over on the way). Then the floor opens out of it to
// its end by its spring of the first moments, white as the card was, taking its colours as it settles (intro.js
// paints that: the floor's real outline). Not with "reduce motion", not for the checks (no first moments there: the
// card fades). Gives what lets the floor come, or false.
function lieDown(el) {
  const card = /** @type {HTMLElement} */ (el.querySelector(".boot-card")),
    w = app.world;
  if (!card || !w || !SHOWN || !FEATURES.intro || !card.animate) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !w.L.rooms.length) return false;
  const rooms = w.L.rooms,
    x0 = Math.min(...rooms.map(r => r.i0)),
    x1 = Math.max(...rooms.map(r => r.i0 + r.w)),
    y0 = Math.min(...rooms.map(r => r.j0)),
    y1 = Math.max(...rooms.map(r => r.j0 + r.d));
  const at = (i, j) => {
    const [x, y] = px(i, j, 0);
    return [app.W / 2 + (x - app.cam.x) * app.cam.z, app.H / 2 + (y - app.cam.y) * app.cam.z];
  };
  // the floor's outline on the screen: its middle, its two sides (one going down to the right, one down to the left)
  const o = at(x0, y0),
    p1 = at(x1, y0),
    p2 = at(x0, y1),
    far = at(x1, y1),
    mid = at(w.centre[0], w.centre[1]),
    sides = [
      [p1[0] - o[0], p1[1] - o[1]],
      [p2[0] - o[0], p2[1] - o[1]],
    ].map(v => (v[1] < 0 ? [-v[0], -v[1]] : v)),
    u = sides.find(v => v[0] > 0),
    v = sides.find(v => v[0] <= 0),
    r = card.getBoundingClientRect();
  if (!u || !v || Math.hypot(...u) < 40 || Math.hypot(...v) < 40) return false;
  // the card drawn away: a tile SX by SY of it, at the floor's middle
  const SX = 0.16,
    SY = 0.1,
    cx = r.left + r.width / 2,
    cy = r.top + r.height / 2,
    small = `matrix(${SX}, 0, 0, ${SY}, ${mid[0] - cx}, ${mid[1] - cy})`;
  // the small outline of the floor: about as wide as the card was, placed as the floor will be round its middle
  const k = Math.min(0.5, (r.width * 1.05) / (Math.abs(u[0]) + Math.abs(v[0]))),
    hx = mid[0] + k * ((o[0] + far[0]) / 2 - mid[0]),
    hy = mid[1] + k * ((o[1] + far[1]) / 2 - mid[1]),
    lain = `matrix(${(k * u[0]) / r.width}, ${(k * u[1]) / r.width}, ${(k * v[0]) / r.height}, ${(k * v[1]) / r.height}, ${hx - cx}, ${hy - cy})`;
  for (const c of card.children) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" });
  card.style.boxShadow = "none";
  card.style.background = "#f4f5f8";
  card.animate(
    [
      { transform: "matrix(1, 0, 0, 1, 0, 0)", easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
      { transform: small, offset: AWAY / LIE, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      { transform: lain },
    ],
    { duration: LIE, fill: "forwards" },
  );
  return () => {
    whiteFloor();
    // (the small outline stays till the white floor has grown past it, then it is the floor)
    card.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], {
      duration: EARLY + 430,
      fill: "forwards",
    });
  };
}
