// The map's extras, each switched on here: false turns one off, and the map is then as it was before it came.
export const FEATURES = {
  // the floors change gently: the upper one comes down from above, or rises away showing the one under it (floorfade.js)
  floorFade: true,
  // a floor built piece by piece when the floors change, the first staying under the second (floorbuild.js); false:
  // the frames fade into one another, as floorFade says
  floorBuild: true,
  // the small map in the corner, with the frame of what is on the screen, while the whole floor is not (minimap.js)
  minimap: true,
  // steam over the kitchen's coffee, the plants swaying, the open laptops' screens alive (life.js)
  life: true,
  // a lesson beginning: a wave of hops runs along its room's tables and people, its plate jumps (lessonwave.js)
  lessonWave: true,
  // a person tapped or clicked hops, the tip with their name popping out (taphop.js)
  tapHop: true,
  // the buttons at the bottom come one group after another once the map is built (hudin.js)
  hudIn: true,
  // in the first moments the stairs are built from the bottom up, a few steps after a few steps (intro.js)
  stairSteps: true,
  // a thin pale rim round the floor's outer edge: the building's outline reads clearer (view.js)
  floorRim: true,
  // a closed (Staff Only) room under a seamed roof, not a plain grey block (roof.js)
  roofs: true,
  // the first moments: the floor, the walls, the furniture, the people and the plates come one after another, each
  // growing a little past its size and springing back (intro.js)
  intro: true,
};

// The light version, for slow devices: the floor is one picture, made once and only moved and scaled with the camera
// (not turned); the people walk over it, only the places round those moving drawn anew (building.js). None of the
// moving extras; about 30 frames a second. At the same address as the full one. Which of the two:
// - as chosen in the settings (settings.js: high or low, kept), on any device;
// - else by itself: the light one at once on a device that says it is small (2 GB of memory or two cores at most) or
//   one found slow before (kept for a week, then looked at again), and while the map runs (app.js) when the full
//   version's frames come slower than about 30 a second for a while: the map goes over to it as it stands.
// ?lq (and /lq) asks for the light version, ?lq=0 for the full one, this once, whatever is chosen or found.
const KEPT = "office-v2-light",
  CHOSEN = "office-v2-quality",
  WEEK = 7 * 24 * 3600 * 1000;
const kept = key => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key, v) => {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, v);
  } catch {
    /* not kept */
  }
};
const asked = (() => {
  try {
    const q = new URLSearchParams(location.search);
    // (the site's checks, ?test: the full version unless they ask, so a slow machine does not change what they look at;
    // ?lq=auto: chosen by itself all the same)
    if (q.get("lq") === "auto") return null;
    return q.has("lq") ? q.get("lq") !== "0" : q.has("test") ? false : null;
  } catch {
    return null;
  }
})();
/** @type {"auto" | "high" | "low"} what the settings say */
export let quality = kept(CHOSEN) === "high" ? "high" : kept(CHOSEN) === "low" ? "low" : "auto";
export let LQ = false;
/** may the map go over to the light version by itself? (not when the address or the settings say which) */
export let lightByItself = asked === null && quality === "auto";
const light = () => {
  LQ = true;
  for (const k of Object.keys(FEATURES)) if (!["minimap", "roofs", "floorRim"].includes(k)) FEATURES[k] = false;
};
const onLight = [];
/** what to do when the map goes over to the light version as it stands (app.js: its canvas, its buttons) */
export const whenLight = fn => onLight.push(fn);
/** the light version from now on; found: the device found slow, so also at the next visits */
export function goLight(found = true) {
  if (LQ) return;
  light();
  if (found) keep(KEPT, String(Date.now()));
  for (const fn of onLight) fn();
}
/**
 * The settings' choice, kept. To the light version the map goes as it stands; back to the full one the page is loaded
 * anew (its extras are made as the page starts).
 * @param {"auto" | "high" | "low"} v
 */
export function setQuality(v) {
  quality = v;
  keep(CHOSEN, v === "auto" ? null : v);
  // (the address no longer says which)
  const url = new URL(location.href);
  url.searchParams.delete("lq");
  const again = () => location.replace(url.href);
  if (v === "low") {
    lightByItself = false;
    history.replaceState(null, "", url.href);
    return goLight(false);
  }
  if (v === "high") keep(KEPT, null);
  if (LQ) return again();
  history.replaceState(null, "", url.href);
  lightByItself = v === "auto";
}
(() => {
  if (asked !== null) {
    if (asked) light();
    return;
  }
  if (quality !== "auto") {
    if (quality === "low") light();
    return;
  }
  const found = Date.now() - Number(kept(KEPT) || 0) < WEEK,
    nav = /** @type {any} */ (globalThis.navigator || {});
  if (found || nav.deviceMemory <= 2 || nav.hardwareConcurrency <= 2) light();
})();
