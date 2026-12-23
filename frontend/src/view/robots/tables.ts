// The numbers the map's shader dresses the robots with: small tables, a texture each, the same as dress.ts goes by. All
// lengths are in px of the robot's half-size picture ("half px"), from its top left corner.
import { CELL_AX, CELL_AY, CELL_H, CELL_W, OUTFIT_MAX } from "./types";
import { DEPTH, SOFT, keepOf } from "./dress";
import { FRAMES, FRAME_COUNT, isBehind, isSeatedFrame, type FrameNo } from "../../config/robotFrames";
import { colorIndex, linearOf, secondOf, shadeOf, WEAR, wearIndex } from "../../config/wear";

/** colours a thing comes in */
export const COLOURS = 5;
/** Ends an outfit's row. */
export const NO_THING = 0xffff;
/** A depth's step from "hidden" to "seen", as uKeep and the depth in uAux are: 0..1. */
export const SOFT_UNIT = SOFT / DEPTH;

/** Where the corner of the robot's own full-size picture lies in a close cell: its point p is at corner + p there. */
export function cellCorner(f: FrameNo): readonly [x: number, y: number] {
  const { ax, ay } = FRAMES[f];
  return [Math.round(CELL_AX - ax), Math.round(CELL_AY - ay)];
}
/** Is a rectangle of the robot's full-size picture wholly in its close cell? */
export function fitsCell(f: FrameNo, x: number, y: number, w: number, h: number): boolean {
  const [cx, cy] = cellCorner(f);
  return cx + x >= 0 && cy + y >= 0 && cx + x + w <= CELL_W && cy + y + h <= CELL_H;
}

/**
 * RGBA32F, 88 x 2, a column a frame. Row 0: w, h of the robot's picture, ax, ay of its point on the floor, half px.
 * Row 1: x, y of cellCorner in half px (a point p of the picture is in a close cell at (corner + p) * 2 px) | 1: seen
 * from behind | 1: seated.
 */
export const infoTable = (): Float32Array<ArrayBuffer> => {
  const o = new Float32Array(FRAME_COUNT * 2 * 4);
  FRAMES.forEach(({ w, h, ax, ay }, f) => {
    const [cx, cy] = cellCorner(f);
    o.set([Math.ceil(w / 2), Math.ceil(h / 2), ax / 2, ay / 2], f * 4);
    o.set([cx / 2, cy / 2, +isBehind(f), +isSeatedFrame(f)], (FRAME_COUNT + f) * 4);
  });
  return o;
};

/** RGBA32F, 10 x 53, a row a thing: for each of its colours the light of the paint, then of its second paint. */
export const paintTable = (): Float32Array<ArrayBuffer> => {
  const o = new Float32Array(WEAR.length * COLOURS * 2 * 4);
  WEAR.forEach((t, k) =>
    t.colors.forEach((c, n) => {
      o.set(linearOf(shadeOf(t, c)), (k * COLOURS + n) * 8);
      o.set(linearOf(secondOf(t, c)), (k * COLOURS + n) * 8 + 4);
    }),
  );
  return o;
};

/**
 * R32F, 53 x 106: at (thing, the one under it), 53 rows lower when seen from behind: what `thing's depth - near` must
 * be over (with a minus) for the thing to be seen. v = (depth - near + it) / SOFT_UNIT: hidden at 0, whole at 1.
 */
export const keepTable = (): Float32Array<ArrayBuffer> => {
  const n = WEAR.length,
    o = new Float32Array(n * n * 2);
  for (const behind of [0, 1])
    WEAR.forEach((u, y) =>
      WEAR.forEach((t, x) => (o[((y + behind * n) * n + x)] = keepOf(t, u, behind === 1) / DEPTH + SOFT_UNIT)),
    );
  return o;
};

/**
 * What somebody wears ("hoodie:red", in the list's order, as config/wear.ts keeps it) as a row of uOutfits: thing + 256 *
 * colour each, NO_THING to the row's end. `has`: a thing it is not true of is left out.
 */
export function writeOutfit(wear: readonly string[], has: (t: number) => boolean, out: Uint16Array, at = 0): void {
  let n = at;
  const end = at + OUTFIT_MAX;
  for (const w of wear) {
    const cut = w.indexOf(":"),
      t = wearIndex(cut < 0 ? w : w.slice(0, cut));
    if (t < 0 || n === end || !has(t)) continue;
    out[n++] = t + 256 * colorIndex(WEAR[t], cut < 0 ? "" : w.slice(cut + 1));
  }
  out.fill(NO_THING, n, end);
}
/** The things' numbers of what somebody wears, for RobotFeed.need and come. */
export const thingsOf = (wear: readonly string[]): number[] =>
  wear.map((w) => wearIndex(w.split(":")[0])).filter((t) => t >= 0);
/** By how many px of the full-size picture one stands higher in it (wheels), when not seated. */
export const liftOf = (wear: readonly string[]): number => Math.max(0, ...thingsOf(wear).map((t) => WEAR[t].lift ?? 0));
