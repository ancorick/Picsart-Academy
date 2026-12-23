// One label's picture: painted when it is first seen, when its words change, and again at each size it comes to rest at.
// While the zoom moves the last one is stretched: painting some thirty of them anew in every frame would cost more than
// the rest of the map.
import type { LabelAtlas, Sprite } from "./atlas";
import type { Shape } from "./paint";

/** stretched by no more than this, up or down */
const STRETCH = 1.15;
/** so many come to rest are painted anew in a frame, the others in the next ones */
const A_FRAME = 10;

/** What all the labels of a frame share. */
export interface Painting {
  readonly atlas: LabelAtlas;
  /** how many more may be painted only to be sharp */
  left: number;
}
export const newPainting = (atlas: LabelAtlas): Painting => ({ atlas, left: A_FRAME });
export const beginPainting = (p: Painting): void => void (p.left = A_FRAME);

export class Label {
  sprite: Sprite | null = null;
  /** the words or the colours are others */
  stale = false;
  /** the size asked for in the last frame */
  private asked = 0;

  /**
   * Has it to be painted for this size and scale (canvas px a CSS px)? Asked once a frame. The caller paints (put) at once.
   */
  wants(p: Painting, size: number, scale: number): boolean {
    const s = this.sprite,
      rests = this.asked === size;
    this.asked = size;
    if (this.stale || !p.atlas.good(s) || s.scale !== scale) return true;
    if (s.size === size) return false;
    const k = size / s.size;
    if (k > STRETCH || k < 1 / STRETCH) return true;
    if (!rests || p.left <= 0) return false;
    p.left--;
    return true;
  }
  /** max: the largest size it is ever seen at: its place on the canvas is taken for that one at once. */
  put(p: Painting, shape: Shape, size: number, scale: number, max: number): Sprite {
    this.stale = false;
    return (this.sprite = p.atlas.add(shape, size, scale, this.sprite, Math.max(1, max / size)));
  }
}
