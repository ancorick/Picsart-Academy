// @ts-check
// The panels and buttons by the hour (FEATURES.nightGlass): pale glass by day, dark glass at night, as the light over
// the map goes (light.js: the moment chosen with the time button, else now). The page's <html> gets the class "night"
// while the sun is low; the stylesheet changes the glass's colours over a second.
import { FEATURES } from "./features.js";

const ON = 0.12, // the sun under this: night (a little over it again: day), so it does not flicker at dusk
  OFF = 0.2;
let night = false;

/** A frame: the glass as the hour's light says (sun: light.js, 0 night .. 1 full day). @param {number} sun */
export function duskTick(sun) {
  if (!FEATURES.nightGlass) return;
  const now = night ? sun < OFF : sun < ON;
  if (now === night) return;
  night = now;
  document.documentElement.classList.toggle("night", night);
}
