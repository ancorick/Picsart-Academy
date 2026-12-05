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
const AWAY = 750, // ms the card takes to draw away to a tile
  LIE = AWAY + 600; // … and to turn and grow into the small outline of the floor
/** @type {{ at: number, grow: () => void } | null} */
let lying = null;

// The card turns into the floor (FEATURES.bootToFloor). With the screen still covered: its words go and the card draws
// away to a small white tile at the point the floor grows from; the tile then grows a little as it turns, its corners
// going round to the floor's own (a small outline of the floor lying there). Then the cover goes and the floor opens
// out of it to its end by its spring of the first moments, white as the card was, taking its colours as it settles
// (intro.js paints that: the floor's real outline). Not with "reduce motion", not for the checks (no first moments
// there: the card fades). Gives what lets the floor come, or false.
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
  // the floor's outline on the screen, the box round it, the point the floor grows from
  const pts = [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)],
    bx = Math.min(...pts.map(p => p[0])),
    by = Math.min(...pts.map(p => p[1])),
    bw = Math.max(...pts.map(p => p[0])) - bx,
    bh = Math.max(...pts.map(p => p[1])) - by,
    mid = at(w.centre[0], w.centre[1]),
    r = card.getBoundingClientRect();
  if (bw < 40 || bh < 40) return false;
  // the card drawn away: a tile SX by SY of it, at the floor's middle
  const SX = 0.16,
    SY = 0.1,
    small = `translate(${mid[0] - (r.left + r.width / 2)}px, ${mid[1] - (r.top + r.height / 2)}px) scale(${SX}, ${SY})`,
    hw = (r.width * SX) / 2,
    hh = (r.height * SY) / 2;
  // the small outline of the floor it turns into: a little bigger than the tile
  const k = Math.min(0.5, (r.width * 1.05) / bw),
    poly = q =>
      `polygon(${q.map(p => `${(((p[0] - bx) / bw) * 100).toFixed(2)}% ${(((p[1] - by) / bh) * 100).toFixed(2)}%`).join(", ")})`,
    back = p => [mid[0] + (p[0] - mid[0]) / k, mid[1] + (p[1] - mid[1]) / k],
    rect = [
      [mid[0] - hw, mid[1] - hh],
      [mid[0] + hw, mid[1] - hh],
      [mid[0] + hw, mid[1] + hh],
      [mid[0] - hw, mid[1] + hh],
    ].map(back);
  // (it turns: each corner goes round to the next of the floor's, the upper left one to the floor's top …)
  const top = pts.reduce((m, p, n) => (p[1] < pts[m][1] ? n : m), 0),
    way = pts[(top + 1) % 4][0] > pts[(top + 3) % 4][0] ? 1 : 3,
    to = [0, 1, 2, 3].map(n => pts[(top + n * way) % 4]); // top, right, bottom, left
  const tile = document.createElement("div");
  tile.className = "boot-tile";
  tile.style.cssText = `left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px;transform-origin:${mid[0] - bx}px ${mid[1] - by}px;transform:scale(${k});clip-path:${poly(to)};opacity:0`;
  el.append(tile);
  for (const c of card.children) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
  card.style.boxShadow = "none";
  card.style.background = "#f4f5f8";
  const away = AWAY / LIE;
  card.animate(
    [
      { transform: "none", opacity: 1, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
      { transform: "none", opacity: 1, offset: away * 0.25, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
      { transform: small, opacity: 1, offset: away, easing: "steps(1, start)" },
      { transform: small, opacity: 0, offset: 1 },
    ],
    { duration: LIE, fill: "forwards" },
  );
  tile.animate(
    [
      { clipPath: poly(rect), opacity: 0, easing: "steps(1, end)" },
      { clipPath: poly(rect), opacity: 1, offset: away, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      { clipPath: poly(to), opacity: 1, offset: 1 },
    ],
    { duration: LIE, fill: "forwards" },
  );
  return () => {
    whiteFloor();
    // (the small outline stays till the white floor has grown past it, then it is the floor)
    tile.animate([{ opacity: 1 }, { opacity: 1, offset: 0.62 }, { opacity: 0, offset: 0.8 }, { opacity: 0 }], {
      duration: 520,
      fill: "forwards",
    });
  };
}
