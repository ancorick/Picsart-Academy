// The map's extras, each switched on here: false turns one off, and the map is then as it was before it came.
export const FEATURES = {
  // everyone is the white robot rendered from its 3D model (masterwalk.js), bare or in a tuxedo, in headphones, in both
  // (wear.js). false: each their own drawn robot (v1's pictures), the white one only among the floor's workers
  whiteRobots: true,
  // a student's own person, made in the settings: a name and a surname, what they have on; one more of the building's
  // people, kept in this browser only (me.js, settings.js). false: the settings are the picture's quality alone
  profile: true,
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
  // a first visit on a computer: a card at the bottom left says how the map is handled, once (hello.js)
  hello: true,
  // a room or a person looked at closely (focus.js): a click on a room's plate dims the rest of the floor and keeps the
  // room's card open beside it; a click on a person sets the camera on them, their way dotted on the floor. false: gone
  focus: true,
  // both floors at once (both.js): the second lifted off the first, the whole of each seen, people on the stairs
  // between them; the "1+2" button, the key 3, or the wheel on out past the furthest zoom. false: gone
  both: true,
  // small live scenes, calm and now and then (scenes.js): the cleaner sweeps, the technician repairs, two people
  // standing near each other talk, a teacher at their lesson writes. false: gone
  scenes: true,
  // the search (search.js): Ctrl+K or the button with the glass, a room or a person found and the camera taken there
  search: true,
  // the panels and the buttons in dark glass, at any hour (dusk.js); false: the old pale ones
  nightGlass: true,
  // the map's edge gives under the hand and comes back calmly, with no bounce; the glide after a throw longer and
  // softer (camera.js). false: the edge is a wall, the glide short, as they were
  rubberEdge: true,
  // a phone: two fingers turned turn the building with them, and let go it goes on to the nearest quarter (a short
  // buzz as it passes into the next one, where the phone can); a second tap held and dragged zooms with one finger,
  // down closer, up further (input.js, camera.js). false: two fingers pinch and move only, as they did
  twist: true,
  // a panel grows out of the button that opens it and goes back into it: the time box, the logs, the admin panel,
  // the settings, the search, a phone's "more" menu (morph.js). false: each just comes, as it did
  panelMorph: true,
  // a phone: the lessons, the logs and the time box are sheets pulled by the grip on their top edge: the long ones up
  // to the whole screen and back, any of them down and away; the camera looks at what is left of the map over the
  // sheet (sheet.js, camera.js). false: the lessons' sheet pulled down to shut only, the others cards, as they were
  sheets: true,
  // who else is looking at the map now: a dot each where they look, with no names, and how many, «Смотрят: N»; the
  // pill is the "eye" that hides the others here and this page from them (viewers.js; the service: backend's
  // /api/live). false: nothing of it, and the service is not called
  viewers: true,
  // the map as an app: an icon on the home screen and a window of its own (manifest.json, icons/), three ways in by a
  // long press on the icon, a phone's "link" buttons opening the system's Share (appmode.js). No offline copy.
  // false: the page's head as it was (no manifest, no icons), the "link" buttons copy
  appMode: true,
};

// What came after the WebGL map became the one shown: not in its former version (?old, the 2D canvas's), which stays as
// it was. (The light version, below, has none of them either: it keeps only what it names.)
const NOT_IN_OLD = ["rubberEdge", "twist", "panelMorph", "sheets", "viewers", "appMode"];
try {
  if (new URLSearchParams(location.search).has("old")) for (const k of NOT_IN_OLD) FEATURES[k] = false;
} catch {
  /* no address to read: as it is */
}

// The light version, for slow devices: the floor is one picture, made once and only moved and scaled with the camera
// (not turned); the people walk over it, only the places round those moving drawn anew (building.js). None of the
// moving extras. At the same address as the full one. A page shows one of the two from its start to its end, and
// makes and draws nothing of the other: a change of version loads the page anew. Which of the two:
// - as chosen in the settings (settings.js: high or low, kept), on any device;
// - else by itself: the light one on a device that says it is small (2 GB of memory or two cores at most) or one found
//   slow before (kept for a week, then looked at again); the full version looks at its frames while it runs (app.js)
//   and, when they come slower than about 30 a second for a while, the page is loaded anew as the light one.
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
export const quality = kept(CHOSEN) === "high" ? "high" : kept(CHOSEN) === "low" ? "low" : "auto";
/**
 * ?stress: the building with many times its people, to measure the page by (with ?perf): ?stress=5, 2 to 10; ?stress alone
 * 10; 1: as usual. Linked from nowhere, kept nowhere.
 */
export const CROWD = (() => {
  try {
    const n = new URLSearchParams(location.search).get("stress");
    return n === null ? 1 : Math.max(2, Math.min(10, Math.round(+n) || 10));
  } catch {
    return 1;
  }
})();
/**
 * may the full version find the device slow and give way to the light one? (not when the address or the settings say
 * which, nor with ?stress: found slow is kept for a week, and a crowd is not the device's usual pace)
 */
export const lightByItself = asked === null && quality === "auto" && CROWD === 1;
// the page anew, the address no longer saying which version
const again = () => {
  const url = new URL(location.href);
  url.searchParams.delete("lq");
  location.replace(url.href);
};
/** the device found slow (app.js): the light version, now and at the next visits */
export function goLight() {
  keep(KEPT, String(Date.now()));
  again();
}
/**
 * The settings' choice, kept; the page is loaded anew with it.
 * @param {"auto" | "high" | "low"} v
 */
export function setQuality(v) {
  if (v === quality && asked === null) return;
  keep(CHOSEN, v === "auto" ? null : v);
  if (v === "high") keep(KEPT, null); // (found slow before: looked at again once the choice is "by itself")
  again();
}
/** the light version? */
export const LQ = (() => {
  if (asked !== null) return asked;
  if (quality !== "auto") return quality === "low";
  const found = Date.now() - Number(kept(KEPT) || 0) < WEEK,
    nav = /** @type {any} */ (globalThis.navigator || {});
  return found || nav.deviceMemory <= 2 || nav.hardwareConcurrency <= 2;
})();
// (the light version keeps what costs its frames nothing: the small map, the roofs and the rim, which are in its one
// picture of the floor, the first visit's card, one's own person, a room or a person looked at closely, the search and the glass by the
// hour)
if (LQ)
  for (const k of Object.keys(FEATURES))
    if (
      !["whiteRobots", "profile", "minimap", "roofs", "floorRim", "hello", "focus", "search", "nightGlass"].includes(k)
    )
      FEATURES[k] = false;
