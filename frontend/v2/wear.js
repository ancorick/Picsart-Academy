// What the white robots (masterwalk.js: everyone on the map) can wear, each thing a layer of its own over the robot's pictures
// (masterwalk.js): piecesV2/<the picture's name>.<the thing's id>.webp, of the picture's size and anchor, with the
// thing's soft shadow on the robot in it, and nothing of it where the robot hides it. Put on and taken off apart.
// A new thing is one line here: its id (its layers' files, ?wear=, its function in robots/master3d/tools/wear.py),
// its name, the place on the body it is fixed to (body, head), its turn over the others (the greater the higher).
// (the tools read these lines as they stand: robots/master3d/tools/wear.py)
export const WEAR = [
  { id: "tuxedo", name: "Смокинг", on: "body", over: 1 },
  { id: "headphones", name: "Наушники", on: "head", over: 2 },
];

/** What of `ids` there is, in the order it is laid over the robot. */
export const inOrder = ids => WEAR.filter(w => ids.includes(w.id)).sort((a, b) => a.over - b.over);

/** What people have on, dealt to them in turn (floor.js): in a tuxedo, in nothing, in headphones, in both. */
export const OUTFITS = [["tuxedo"], [], ["headphones"], ["tuxedo", "headphones"]];

// The page's address may dress everyone in the same: ?wear=tuxedo,headphones (?wear= : in nothing).
const ASKED = new URLSearchParams(location.search).get("wear"),
  SAME = ASKED === null ? null : inOrder(ASKED.split(",")).map(w => w.id);
/** What each of `robots` has on, kept with them. */
export function dressAll(robots) {
  robots.forEach((rb, k) => (rb.wear = SAME || inOrder(OUTFITS[k % OUTFITS.length]).map(w => w.id)));
}

/** The file of a thing's layer, by the file of the robot's picture it lies over. */
export const layerFile = (file, id) => file.replace(/\.webp$/, `.${id}.webp`);

/**
 * The robot's picture with the layers on it, one picture: laid at their own size, not each scaled for the screen by
 * itself, or the edges would not meet.
 * @param {HTMLImageElement} im
 * @param {HTMLImageElement[]} layers
 */
export function dress(im, layers) {
  const c = document.createElement("canvas");
  c.width = im.naturalWidth;
  c.height = im.naturalHeight;
  const g = c.getContext("2d");
  for (const l of [im, ...layers]) g.drawImage(l, 0, 0);
  return c;
}
