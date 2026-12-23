// All the labels' pictures on one canvas and in one texture. A label is painted once for each size it is seen at; only
// what was painted since the last frame goes to the graphics card.
import { Box2, CanvasTexture, LinearFilter, NoColorSpace, type WebGLRenderer } from "three";
import type { Shape } from "./paint";

/** A picture on the canvas. All in the canvas's px but w and h: the shape's, CSS px. */
export interface Sprite {
  /** where the picture is, and how large */
  x: number;
  y: number;
  pw: number;
  ph: number;
  /** from the picture's corner to the shape's */
  ox: number;
  oy: number;
  w: number;
  h: number;
  /** canvas px for one CSS px */
  scale: number;
  /** the writing's size it was painted at */
  size: number;
  /** the place it has on the canvas: another picture of the same label may be painted there */
  cw: number;
  ch: number;
  /** of the canvas's life it belongs to */
  gen: number;
}
interface Shelf {
  y: number;
  h: number;
  x: number;
}
/** px between pictures: a stretched one is read half a px past its edge */
const GUTTER = 2;
const MAX_SIDE = 4096;
/** more changed places than this in a frame go up as one box */
const MANY = 12;

export class LabelAtlas {
  readonly texture: CanvasTexture<HTMLCanvasElement>;
  readonly g: CanvasRenderingContext2D;
  /** +1 when everything was wiped off: the pictures of before are no more */
  gen = 1;
  /** pictures painted, ever: how the layer knows it was busy */
  painted = 0;
  private readonly canvas: HTMLCanvasElement;
  /** the same canvas, never drawn with: what the changed places are copied from */
  private readonly source: CanvasTexture<HTMLCanvasElement>;
  private readonly shelves: Shelf[] = [];
  private foot = 0;
  /** changed places: x0, y0, x1, y1 of each */
  private readonly changed: number[] = [];
  private readonly box = new Box2();
  private wiped = false;

  constructor(side: number) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = Math.min(MAX_SIDE, side);
    // (never on the screen, only sent on: kept in the main memory, no reading back)
    const g = this.canvas.getContext("2d", { willReadFrequently: true });
    if (!g) throw new Error("scene/labels/atlas.ts: no 2D canvas");
    this.g = g;
    const make = (): CanvasTexture<HTMLCanvasElement> => {
      const t = new CanvasTexture(this.canvas);
      t.flipY = false;
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = t.magFilter = LinearFilter;
      t.colorSpace = NoColorSpace;
      return t;
    };
    this.texture = make();
    this.source = make();
  }
  get side(): number {
    return this.canvas.width;
  }
  /** Is it still what was painted? */
  good(s: Sprite | null | undefined): s is Sprite {
    return !!s && s.gen === this.gen;
  }
  /**
   * Paints a shape. into: a picture not needed any more, whose place is taken if there is room in it. spare: the place
   * taken is so many times larger, for larger ones to come. When the canvas is full all is wiped off it (gen changes).
   */
  add(shape: Shape, size: number, scale: number, into?: Sprite | null, spare = 1): Sprite {
    const ox = Math.ceil(shape.side * scale),
      oy = Math.ceil(shape.above * scale),
      pw = ox + Math.ceil((shape.w + shape.side) * scale),
      ph = oy + Math.ceil((shape.h + shape.below) * scale);
    let s: Sprite;
    if (this.good(into) && into.cw >= pw && into.ch >= ph) s = into;
    else {
      const cw = Math.min(this.side, Math.ceil(pw * spare)),
        ch = Math.min(this.side, Math.ceil(ph * spare));
      s = { x: 0, y: 0, pw: 0, ph: 0, ox: 0, oy: 0, w: 0, h: 0, scale, size, cw, ch, gen: this.gen };
      if (!this.place(s)) {
        this.wipe(true);
        this.place(s);
      }
    }
    s.pw = Math.min(pw, s.cw);
    s.ph = Math.min(ph, s.ch);
    s.ox = ox;
    s.oy = oy;
    s.w = shape.w;
    s.h = shape.h;
    s.scale = scale;
    s.size = size;
    const g = this.g;
    g.save();
    g.beginPath();
    g.rect(s.x, s.y, s.cw, s.ch);
    g.clip();
    g.clearRect(s.x, s.y, s.cw, s.ch);
    g.setTransform(scale, 0, 0, scale, s.x + ox, s.y + oy);
    g.textAlign = "left";
    g.textBaseline = "middle";
    shape.paint(g);
    g.restore();
    if (!this.wiped) this.changed.push(s.x, s.y, s.x + s.cw, s.y + s.ch);
    this.painted++;
    return s;
  }
  private place(s: Sprite): boolean {
    const w = s.cw + GUTTER,
      h = s.ch + GUTTER,
      side = this.side;
    let on: Shelf | null = null;
    for (const shelf of this.shelves)
      if (shelf.h >= h && shelf.h <= h * 1.35 && shelf.x + w <= side && (!on || shelf.h < on.h)) on = shelf;
    if (!on) {
      if (this.foot + h > side || w > side) return false;
      on = { y: this.foot, h, x: 0 };
      this.foot += h;
      this.shelves.push(on);
    }
    s.x = on.x;
    s.y = on.y;
    s.gen = this.gen;
    on.x += w;
    return true;
  }
  /** Everything off it: full, or painted for another screen. grow: it was too small, a larger one if there may be. */
  wipe(grow = false): void {
    this.gen++;
    this.shelves.length = 0;
    this.foot = 0;
    this.changed.length = 0;
    this.wiped = true;
    // (wiped twice before a frame was over: what is seen at once does not fit)
    if (grow && this.wipes++ > 0 && this.side < MAX_SIDE) {
      this.canvas.width = this.canvas.height = this.side * 2;
      this.texture.dispose();
    } else this.g.clearRect(0, 0, this.side, this.side);
  }
  private wipes = 0;

  /** Once a frame, before it is drawn: what is new goes to the graphics card. */
  flush(gl: WebGLRenderer): void {
    this.wipes = 0;
    const c = this.changed;
    if (this.wiped) {
      // (all of it: the first time, after a wipe; a lost graphics card asks for all by itself)
      this.texture.needsUpdate = true;
      this.wiped = false;
      c.length = 0;
      return;
    }
    if (!c.length) return;
    if (c.length > MANY * 4) {
      for (let k = 4; k < c.length; k += 4) {
        c[0] = Math.min(c[0]!, c[k]!);
        c[1] = Math.min(c[1]!, c[k + 1]!);
        c[2] = Math.max(c[2]!, c[k + 2]!);
        c[3] = Math.max(c[3]!, c[k + 3]!);
      }
      c.length = 4;
    }
    for (let k = 0; k < c.length; k += 4) {
      this.box.min.set(c[k]!, c[k + 1]!);
      this.box.max.set(c[k + 2]!, c[k + 3]!);
      gl.copyTextureToTexture(this.source, this.texture, this.box, this.box.min);
    }
    c.length = 0;
  }
  dispose(): void {
    this.texture.dispose();
    this.source.dispose();
    this.canvas.width = this.canvas.height = 0;
  }
}
