// The first moments: a card over the map while the pictures the first frames ask for are on their way.
import { imgAsked, imgDone } from "./pictures.js";
import { app } from "./state.js";
import { px } from "./projection.js";
import { FEATURES } from "./features.js";
import { SHOWN, floorSize, floorTimes } from "./intro.js";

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
    setTimeout(() => el.remove(), turned ? 1500 : 700);
  }
}

// The card turns into the floor (FEATURES.bootToFloor). First it lies down: its rectangle becomes the floor's own
// outline on the screen, as small as the card, where the floor's middle is. Then it grows as the floor does in the
// first moments (intro.js: the same spring, a little past its size and back, its height a moment behind its width),
// the floor coming up under it, and the white goes from it as it grows: the card is the floor. The rest of the
// screen's cover goes meanwhile. Not with "reduce motion", not for the checks (no first moments there: the card fades).
function turnToFloor(el) {
  const card = el.querySelector(".boot-card"),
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
  // (lying down it is about as wide as the card was)
  const k0 = Math.min(0.6, (r.width * 1.15) / bw),
    poly = q =>
      `polygon(${q.map(p => `${(((p[0] - bx) / bw) * 100).toFixed(2)}% ${(((p[1] - by) / bh) * 100).toFixed(2)}%`).join(", ")})`,
    // (the card's own corners, as the small outline's box has them: from them it lies down)
    back = p => [mid[0] + (p[0] - mid[0]) / k0, mid[1] + (p[1] - mid[1]) / k0],
    rect = [
      [r.left, r.top],
      [r.right, r.top],
      [r.right, r.bottom],
      [r.left, r.bottom],
    ].map(back);
  // (its corners go to the nearest of the floor's: the upper left one to the outline's upper left …)
  const top = pts.reduce((m, p, n) => (p[1] < pts[m][1] ? n : m), 0),
    turn = pts[(top + 1) % 4][0] > pts[(top + 3) % 4][0] ? 1 : 3,
    ring = [0, 1, 2, 3].map(n => pts[(top + n * turn) % 4]), // top, right, bottom, left
    to = [ring[3], ring[0], ring[1], ring[2]]; // upper left -> left, upper right -> top, lower right -> right …
  const tile = document.createElement("div");
  tile.className = "boot-tile";
  tile.style.cssText = `left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px;transform-origin:${mid[0] - bx}px ${mid[1] - by}px`;
  el.append(tile);
  card.style.visibility = "hidden";
  const [begin, end] = floorTimes(),
    LIE = begin, // ms it takes to lie down: till the floor begins
    frames = [
      {
        offset: 0,
        transform: `scale(${k0})`,
        clipPath: poly(rect),
        opacity: 1,
        easing: "cubic-bezier(0.3, 0, 0.2, 1)",
      },
      { offset: LIE / end, transform: `scale(${k0})`, clipPath: poly(to), opacity: 1 },
    ];
  for (let ms = LIE + 25; ms <= end; ms += 25) {
    const [sx, sy] = floorSize(ms),
      p = (ms - LIE) / (end - LIE);
    frames.push({
      offset: Math.min(1, ms / end),
      transform: `scale(${k0 + (1 - k0) * sx}, ${k0 + (1 - k0) * sy})`,
      clipPath: poly(to),
      opacity: Math.max(0, Math.min(1, (0.8 - p) / 0.55)),
    });
  }
  frames[frames.length - 1].offset = 1;
  tile.animate(frames, { duration: end, fill: "forwards" });
  return true;
}
