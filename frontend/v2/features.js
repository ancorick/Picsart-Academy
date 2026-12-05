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
  // a lesson's doorway lit while its students come in, "5/10" over its plate (arrivals.js)
  arrivals: true,
  // after a turn of the camera the walls that rose go a little past their height and settle (wallbounce.js)
  wallBounce: true,
  // a lesson beginning: a wave of hops runs along its room's tables and people, its plate jumps (lessonwave.js)
  lessonWave: true,
  // a person tapped or clicked hops, the tip with their name popping out (taphop.js)
  tapHop: true,
  // the buttons at the bottom come one group after another once the map is built (hudin.js)
  hudIn: true,
  // in the first moments the stairs are built from the bottom up, a few steps after a few steps (intro.js)
  stairSteps: true,
  // a closed (Staff Only) room under a seamed roof, not a plain grey block (roof.js)
  roofs: true,
  // while it snows the closed rooms' roofs whiten little by little, and now and then the snow slides off (roofsnow.js)
  roofSnow: true,
  // in the evening the lights go on room after room in a wave, and out the same way at the day's end (roomlights.js)
  roomLights: true,
  // the first moments: the floor, the walls, the furniture, the people and the plates come one after another, each
  // growing a little past its size and springing back (intro.js)
  intro: true,
};
