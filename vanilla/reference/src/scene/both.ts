// @ts-nocheck
// Both floors at once (FEATURES.both): the building taken apart. The second floor is lifted off the first far enough
// for the whole of each to be seen, one over the other, the camera fitted to the two; the people of both go on living,
// and those on the stairs between the floors are seen walking the first floor's flight. A plate by each floor says
// which it is and how many people are on it; a click on a floor goes to it.
// In: the "1+2" button, the key 3 (or B), or the wheel turned on out past the furthest zoom. Out: a click on a floor,
// the floors' buttons and keys, Escape (back to the floor it was entered from).
// Coming from the second floor it rises off the first; coming from the first it comes down from over the screen; going
// back each leaves the way it came. Not in the light version (one picture of one floor), not with the admin panel.
// app.js's state: state.js; the two floors drawn: building.js.
import { fadeFrame } from "./floors";
import { stage } from "./stage";
import { sim } from "../view/session";
import { FEATURES } from "../config/features";
import { bothGeom, swapShown, busy } from "./building";
import { unfocus } from "./focus";
import { adminOpen } from "../ui/admin";

export const BOTH = FEATURES.both;
const TIME = 760, // ms the floors take to part or to come together
  calm = matchMedia("(prefers-reduced-motion: reduce)"),
  ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
// (its button is in the page, hidden where there is no such thing)
if (BOTH) for (const b of document.querySelectorAll('[data-floor="both"]')) b.removeAttribute("hidden");
let on = false, // the two floors asked for
  e = 0, // how far apart they are, 0 (one floor shown as ever) .. 1
  style = 2, // 2: the second floor rises off the first; 1: it comes down from over the screen (and back the same way)
  far = 0, // (style 1) how far over its place the second floor starts, camera pixels
  clock = 0,
  over = 0; // the floor under the pointer

/** both floors asked for (the camera is fitted to the two) */
export const bothOn = () => on;
/** the floors are apart, or still parting or coming together */
export const bothShown = () => on || e > 0;

/** The gap between the floors now, over a storey's height (camera pixels); null: one floor shown as ever. */
export function bothLift() {
  if (!bothShown()) return null;
  const k = ease(e),
    { full } = bothGeom(null);
  return style === 2 ? full * k : full + (1 - k) * far;
}
/** The box of the two floors apart, for the camera to fit and to keep to (camera space); null: not asked for. */
export function bothBox() {
  if (!on || !stage.view) return null;
  const { b1, b2 } = bothGeom(null);
  return [Math.min(b1[0], b2[0]), Math.min(b1[1], b2[1]), Math.max(b1[2], b2[2]), Math.max(b1[3], b2[3])];
}
// the floors' buttons say what is shown
function mark() {
  for (const b of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll("[data-floor]")))
    b.setAttribute("aria-selected", String(on ? b.dataset.floor === "both" : +b.dataset.floor === stage.world.n));
}
const farNow = () => {
  const { b2 } = bothGeom(null);
  return (1.15 * stage.H) / Math.min(stage.cam.z, stage.camera.homeZ()) + (b2[3] - b2[1]) * 0.5;
};

/** The two floors apart. */
export function enterBoth() {
  if (!BOTH || on || !stage.world || !stage.view || adminOpen() || busy() || sim.worlds.size < 2) return;
  unfocus();
  style = stage.world.n;
  // (the first floor under the second was only its part seen through the void: now the whole of it, the frames
  // fading into one another)
  if (style === 2 && e <= 0) fadeFrame();
  if (style === 1) far = farNow();
  on = true;
  if (calm.matches) e = 1;
  clock = performance.now();
  stage.tip.hidden = true;
  stage.plateHover = null;
  stage.camera.fitView(calm.matches);
  mark();
}
/** Back to one floor: n (the one it was entered from when not said). */
export function leaveBoth(n = style) {
  if (!on) return;
  const lift = bothLift();
  on = false;
  over = 0;
  if (n !== stage.world.n) {
    swapShown(n, lift);
    try {
      localStorage.setItem("office-v2-floor", String(n));
    } catch {
      /* not kept */
    }
  }
  // (the way back is the floor it goes to: the second comes down on to the first, or rises away from over it)
  if (n === 1) far = farNow();
  style = n;
  if (calm.matches) e = 0;
  clock = performance.now();
  stage.cv.style.cursor = "";
  stage.camera.fitView(calm.matches);
  mark();
}
/** At once, with no way back shown (the floor is changed or a place is flown to): one floor, the frames fading. */
export function endBoth() {
  if (!bothShown()) return;
  fadeFrame();
  on = false;
  e = 0;
  over = 0;
  mark();
}
/** The key or the button: in, or back out. */
export const toggleBoth = () => (on ? leaveBoth() : enterBoth());

/** A frame begins: the floors a little further apart, or closer. */
export function bothTick() {
  const now = performance.now(),
    dt = Math.min(100, now - clock);
  clock = now;
  if (on && e < 1) e = Math.min(1, e + dt / TIME);
  else if (!on && e > 0) {
    e = Math.max(0, e - dt / TIME);
    // (together again: the first floor under the second is its part once more, the frames fading into one another)
    if (e <= 0 && style === 2) fadeFrame();
  }
}

// a floor's box on the screen
const onScreen = b => {
  const { cam, W, H } = stage;
  return [
    W / 2 + (b[0] - cam.x) * cam.z,
    H / 2 + (b[1] - cam.y) * cam.z,
    W / 2 + (b[2] - cam.x) * cam.z,
    H / 2 + (b[3] - cam.y) * cam.z,
  ];
};
/** The floor at a point of the screen (the second is over the first where they meet); 0: neither. */
export function floorAt(sx, sy) {
  if (!on) return 0;
  const { b1, b2 } = bothGeom(bothLift()),
    inside = b => {
      const [x0, y0, x1, y1] = onScreen(b);
      return sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1;
    };
  return inside(b2) ? 2 : inside(b1) ? 1 : 0;
}
/** The pointer over the two floors: which of them is under it. */
export function bothHover(sx, sy) {
  over = floorAt(sx, sy);
  stage.cv.style.cursor = over ? "pointer" : "";
}

/** After the frame: a plate by each floor (which floor, how many people on it), in screen pixels. */
export function drawBothPlates() {
  // (going back to one floor its rooms' plates are there again: these are gone at once)
  if (!on) return;
  const a = ease(e);
  if (a <= 0.02) return;
  const g = stage.ctx,
    { b1, b2 } = bothGeom(bothLift()),
    font = (w, px) => `${w} ${px}px "Golos Text", Inter, "Segoe UI", sans-serif`,
    small = stage.W < 700;
  g.save();
  g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  g.textBaseline = "middle";
  g.textAlign = "left";
  for (const [n, b] of /** @type {[number, number[]][]} */ ([
    [2, b2],
    [1, b1],
  ])) {
    const w = sim.worlds.get(n);
    if (!w) continue;
    const [x0, y0, , y1] = onScreen(b),
      people = w.robots.filter(r => !r.out && !r.gone && !r.absent).length,
      name = `${n} этаж`,
      more = `${people} чел.`,
      f = small ? 12 : 14,
      pad = f * 0.85,
      h = f * 2.1;
    g.font = font(700, f);
    const wn = g.measureText(name).width;
    g.font = font(500, f - 1);
    const wm = g.measureText(more).width,
      pw = pad + wn + f * 0.7 + wm + pad,
      // (over the floor's left corner, clear of its edge; kept on the screen at the sides)
      x = Math.max(10, Math.min(stage.W - pw - 10, x0 - pw * 0.45)),
      y = (y0 + y1) / 2 - h - Math.max(36, (y1 - y0) * 0.2);
    g.globalAlpha = a;
    g.beginPath();
    g.roundRect(x, y, pw, h, h / 2);
    g.fillStyle = over === n ? "rgba(30, 41, 70, 0.96)" : "rgba(15, 23, 42, 0.82)";
    g.fill();
    g.strokeStyle = over === n ? "rgba(165, 180, 252, 0.9)" : "rgba(148, 163, 184, 0.35)";
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = "#f8fafc";
    g.font = font(700, f);
    g.fillText(name, x + pad, y + h / 2 + 0.5);
    g.fillStyle = "rgba(203, 213, 225, 0.9)";
    g.font = font(500, f - 1);
    g.fillText(more, x + pad + wn + f * 0.7, y + h / 2 + 0.5);
  }
  g.restore();
}
