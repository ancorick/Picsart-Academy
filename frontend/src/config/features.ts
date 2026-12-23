// The map's extras, each switched on here: false turns one off for good, and the map is then as it was before it came.
// A table and nothing else: what the picture's quality, less motion or the address turn off is asked where it is used.

const TABLE = {
  /** the first moments: floor, walls, furniture, people, plates come one after another */
  intro: true,
  /** in them the stairs are built from the bottom up, a few steps after a few steps */
  stairSteps: true,
  /** the buttons at the bottom come one group after another once the map is built */
  hudIn: true,
  /** a first visit on a computer: a card says how the map is handled, once */
  hello: true,
  /** the floors change gently: the old picture fades into the new one */
  floorFade: true,
  /** a floor is built piece by piece when the floors change; false: they only fade */
  floorBuild: true,
  /** both floors at once, the second lifted off the first: "1+2", the key 3, the wheel on out */
  both: true,
  /** a closed (Staff Only) room under a seamed roof, not a plain grey block */
  roofs: true,
  /** a soft light from behind the house, all round it, on every floor and on both */
  backGlow: true,
  /** a lesson beginning: a wave of hops along its room, its plate jumps */
  lessonWave: true,
  /** a person tapped or clicked hops */
  tapHop: true,
  /** small live scenes: two people standing together talk, a teacher at their lesson writes */
  scenes: true,
  /** steam over the kitchen's coffee, plants swaying, the open laptops' screens alive */
  life: true,
  /** the small map in the corner while the whole floor is not on the screen */
  minimap: true,
  /** the search: Ctrl+K or the button with the glass */
  search: true,
  /** the map's edge gives under the hand and comes back calmly; false: the edge is a wall, the glide short */
  rubberEdge: true,
  /** a phone: two fingers turn the building, a second tap held and dragged zooms */
  twist: true,
  /** a panel grows out of the button that opens it and goes back into it */
  panelMorph: true,
  /** a phone: the lessons, the logs and the time box are sheets pulled by the grip on their edge */
  sheets: true,
  /** who else looks at the map now: «Смотрят: N» and their dots; false: the service is not called for it */
  viewers: true,
  /** the map as an app of the home screen: manifest, icons, the system's Share */
  appMode: true,
};
export type FeatureId = keyof typeof TABLE;
export const FEATURES: Readonly<Record<FeatureId, boolean>> = TABLE;
