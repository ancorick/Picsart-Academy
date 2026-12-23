// What is allowed to differ between the old site and the new one: named, with the reason, and printed at every run, so that
// none of it is forgotten and the list does not grow by itself. Nothing comes here to make a run pass: only what is decided
// (docs/port/90-gaps-contradictions.md, PROGRESS.md) or cannot be equal.

/** @type {{ scene: RegExp, what: RegExp, why: string }[]} what: matched with the report's own line, "numbers: words ..." */
export const KNOWN = [
  {
    scene: /^ui-logs/,
    what: /^(numbers: (words|focus|box .*data-)|panels: )/,
    why: "the logs tell of the life, and the new sim lives another one from the same seed (17-checks.md 2.5)",
  },
  {
    scene: /^(room-card|focus-)/,
    what: /^numbers: plate .*: "" -> /,
    why: "the open room's card is the page's own now, its plate keeps its words under it (90-gaps-contradictions.md 7.4)",
  },
  {
    scene: /^evening/,
    what: /^numbers: plate .*, middle, height, width: /,
    why: "a room's green dot goes out with the new sim's next step, and life stands here; with life going it does so within a second",
  },
  {
    scene: /^ui-admin/,
    what: /^numbers: person /,
    why: "the old page makes the floor anew as the editor opens, and those given their places by hand lose them; with life going nobody gets up in either",
  },
];

export const knownWhy = (scene, line) => KNOWN.find(k => k.scene.test(scene) && k.what.test(line))?.why ?? null;
