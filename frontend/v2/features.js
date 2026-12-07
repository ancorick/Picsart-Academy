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

// The light version (/lq, ?lq), for slow devices: the floor is one picture, made once and only moved and scaled with
// the camera (not turned); the people walk over it, only the places round those moving drawn anew (building.js). None
// of the moving extras; about 30 frames a second.
export const LQ = (() => {
  try {
    return new URLSearchParams(location.search).has("lq");
  } catch {
    return false;
  }
})();
if (LQ) for (const k of Object.keys(FEATURES)) if (!["minimap", "roofs", "floorRim"].includes(k)) FEATURES[k] = false;
