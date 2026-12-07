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
// moving extras; about 30 frames a second. At the same address as the full one, chosen by itself:
// - at once, on a device that says it is small (2 GB of memory or two cores at most), or one found slow before (kept
//   for a week, then looked at again);
// - while the map runs (app.js): the full version's frames coming slower than about 30 a second for a while, the map
//   goes over to the light one as it stands.
// ?lq (and /lq) asks for the light version, ?lq=0 for the full one whatever the device (and forgets what was found).
const KEPT = "office-v2-light",
  WEEK = 7 * 24 * 3600 * 1000;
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
export let LQ = false;
/** may the map go over to the light version by itself? (not when the address says which) */
export const lightByItself = asked === null;
const light = () => {
  LQ = true;
  for (const k of Object.keys(FEATURES)) if (!["minimap", "roofs", "floorRim"].includes(k)) FEATURES[k] = false;
};
/** the device found slow: the light version from now on, and at the next visits */
export function goLight() {
  if (LQ) return;
  light();
  try {
    localStorage.setItem(KEPT, String(Date.now()));
  } catch {
    /* not kept */
  }
}
(() => {
  if (asked !== null) {
    if (asked) light();
    else
      try {
        localStorage.removeItem(KEPT);
      } catch {
        /* nothing kept */
      }
    return;
  }
  let found = false;
  try {
    found = Date.now() - Number(localStorage.getItem(KEPT) || 0) < WEEK;
  } catch {
    /* nothing kept */
  }
  const nav = /** @type {any} */ (globalThis.navigator || {});
  if (found || nav.deviceMemory <= 2 || nav.hardwareConcurrency <= 2) light();
})();
