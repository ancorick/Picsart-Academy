// Where the clothes' frames lie in the pages. A thing's rectangles stand in shelves, a shelf takes whole rows of one page:
// so a thing nobody wears any more leaves whole rows for another, and nothing has ever to be moved.
import { FRAMES } from "../../config/robotFrames";
import type { Box } from "./dress";
import { PAGE, RECT_TEXELS } from "./types";

/** a rectangle's corner stands at a multiple of it: one texel of the deepest level */
const STEP = 8;
export const up = (n: number): number => Math.ceil(n / STEP) * STEP;

/** One rectangle of a thing: its shine or, `second`, its second paint, with the depth to both. */
export interface Item {
  readonly frame: number;
  readonly at: Box;
  readonly second: boolean;
  /** its left edge in the page; its top is the shelf's */
  readonly x: number;
}
export interface Shelf {
  readonly h: number;
  readonly items: readonly Item[];
}
/** A thing's shelves, of its half-size places ("front-stand": box). The same places give the same shelves always. */
export function shelvesOf(places: Readonly<Record<string, Box>>): Shelf[] {
  const all: Omit<Item, "x">[] = [];
  FRAMES.forEach(({ name }, frame) => {
    const at = places[name.slice("master3d-".length)];
    if (!at) return;
    all.push({ frame, at, second: false });
    if ((at[10] ?? -1) >= 0) all.push({ frame, at, second: true });
  });
  all.sort((a, b) => up(b.at[3]) - up(a.at[3]) || up(b.at[2]) - up(a.at[2]));
  const shelves: { x: number; h: number; items: Item[] }[] = [];
  for (const it of all) {
    const w = up(it.at[2]);
    let s = shelves.find((q) => q.x + w <= PAGE);
    if (!s) shelves.push((s = { x: 0, h: up(it.at[3]), items: [] }));
    s.items.push({ ...it, x: s.x });
    s.x += w;
  }
  return shelves;
}

/** Rows of a page. */
export interface Rows {
  readonly page: number;
  readonly y: number;
  readonly h: number;
}
/** The pages' free rows. */
export class Pages {
  private readonly free: { y: number; h: number }[][] = [];
  constructor(count: number) {
    this.add(count);
  }
  get count(): number {
    return this.free.length;
  }
  add(count: number): void {
    for (let k = 0; k < count; k++) this.free.push([{ y: 0, h: PAGE }]);
  }
  /** Rows for each of these heights, in the first gaps they go in; null: they do not all go in, nothing is taken. */
  take(heights: readonly number[]): Rows[] | null {
    const got: Rows[] = [];
    for (const h of heights) {
      const page = this.free.findIndex((gaps) => gaps.some((g) => g.h >= h));
      if (page < 0) {
        this.give(got);
        return null;
      }
      const gaps = this.free[page],
        k = gaps.findIndex((g) => g.h >= h),
        g = gaps[k];
      got.push({ page, y: g.y, h });
      if (g.h === h) gaps.splice(k, 1);
      else gaps[k] = { y: g.y + h, h: g.h - h };
    }
    return got;
  }
  give(rows: readonly Rows[]): void {
    for (const { page, y, h } of rows) {
      const gaps = this.free[page],
        k = gaps.findIndex((g) => g.y > y),
        at = k < 0 ? gaps.length : k,
        before = gaps[at - 1],
        after = gaps[at],
        gap = { y, h };
      let from = at,
        many = 0;
      if (before && before.y + before.h === y) {
        gap.y = before.y;
        gap.h += before.h;
        from--;
        many++;
      }
      if (after && y + h === after.y) {
        gap.h += after.h;
        many++;
      }
      gaps.splice(from, many, gap);
    }
  }
}

/** A thing's row of uFrames (types.ts, RobotSink.thing). */
export function rectsOf(shelves: readonly Shelf[], rows: readonly Rows[]): Int16Array<ArrayBuffer> {
  const o = new Int16Array(FRAMES.length * RECT_TEXELS * 4);
  shelves.forEach(({ items }, k) => {
    const { page, y } = rows[k];
    for (const { frame, at, second, x } of items) {
      const q = (frame * RECT_TEXELS + (second ? 2 : 1)) * 4;
      if (!second) o.set(at.slice(0, 4), frame * RECT_TEXELS * 4);
      o.set([page, x, y, second ? 1 : 0], q);
    }
  });
  return o;
}
