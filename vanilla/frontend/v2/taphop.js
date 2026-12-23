// @ts-check
// A person tapped or clicked (FEATURES.tapHop): they hop, a small hop after it, and the tip with their name pops out
// (style.css, .tip.pop). Drawn as always under a canvas moved up for the moment (building.js). The hop without "reduce
// motion" only.
import { FEATURES } from "./features.js";
import { app } from "./state.js";
import { ZPX } from "./projection.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  TIME = 460, // ms the hop takes (and half of it more for the small one after)
  HIGH = 0.6, // metres
  POP = 450; // ms the tip's pop takes (style.css, .tip.pop: 0.42 s)
// who hops, since when
const hops = new Map();
/** @type {any} */
let popped = 0;

/** A person tapped: their hop begun, the tip popping. @param {object} rb */
export function tapHop(rb) {
  if (!FEATURES.tapHop || calm.matches) return;
  hops.set(rb, performance.now());
  const tip = app.tip;
  if (!tip) return;
  tip.classList.remove("pop");
  void tip.offsetWidth; // (the animation begins again)
  tip.classList.add("pop");
  // (the pop is this tap's alone: left on the tip, it popped every time the tip was shown after, whoever for)
  clearTimeout(popped);
  popped = setTimeout(() => tip.classList.remove("pop"), POP);
}

/** How far up (camera pixels) a person is now in their hop: 0 for none. @param {object} rb */
export function hopLift(rb) {
  if (!hops.size) return 0;
  const at = hops.get(rb);
  if (at === undefined) return 0;
  const p = (performance.now() - at) / TIME;
  if (p >= 1.5) {
    hops.delete(rb);
    return 0;
  }
  return (p < 1 ? Math.sin(Math.PI * p) : 0.25 * Math.sin(Math.PI * (p - 1) * 2)) * HIGH * app.M * ZPX;
}
