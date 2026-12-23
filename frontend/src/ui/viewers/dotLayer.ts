// The others' dots over the map: where each stands on the screen now. Where they are on the floor is events/live.ts's,
// here they glide there and go with the camera. Written by hand, not by React: it changes with every frame.
import type { FloorNo, Vec2 } from "../../config/types";
import { STILL_S, type Dot } from "../../events/live";

/** What a dot is on the screen: an element, or whatever a test puts in its place. */
export interface Mark {
  move(x: number, y: number): void;
  still(on: boolean): void;
  /** it fades, then it is taken out */
  leave(): void;
  /** taken out at once */
  remove(): void;
}
/** The connection as the dots need it (events/live.ts makes one). */
export interface DotSource {
  readonly dots: ReadonlyMap<number, Dot>;
  readonly floor: FloorNo | 0;
}
let source: DotSource | null = null;
/** Whose dots are drawn from now on; null: nobody's. Given by app/live.ts. */
export function showDotsOf(s: DotSource | null): void {
  source = s;
}
export const dotSource = (): DotSource | null => source;

/** What a frame is drawn by. */
export interface DotFrame {
  /** performance.now() */
  now: number;
  /** false: the dots are not to be seen now (both floors shown, another floor, the eye off, no connection) */
  shown: boolean;
  /** less motion wanted: no gliding */
  calm: boolean;
  /** the picture's version: another one, the same tile is elsewhere on the screen */
  version: number;
  project(i: number, j: number, out: Vec2): boolean;
}
/** a dot is this long, about, on its way to where it was heard of (seconds) */
const GLIDE_S = 0.14,
  STEP_MAX_S = 0.1,
  /** tiles: nearer than that it has come */
  NEAR = 0.002;

interface Drawn {
  dot: Dot;
  mark: Mark;
  still: boolean;
  fresh: boolean;
}
export class DotLayer {
  private readonly drawn = new Map<number, Drawn>();
  private readonly at: Vec2 = [0, 0];
  private last = 0;
  private version = -1;

  constructor(private readonly make: (id: number) => Mark) {}

  get size(): number {
    return this.drawn.size;
  }
  /** Once a frame. Nobody else looking (nearly always): it costs nothing. */
  frame(dots: ReadonlyMap<number, Dot>, f: DotFrame): void {
    if (!f.shown) {
      if (this.drawn.size) this.clear();
      return;
    }
    if (!dots.size && !this.drawn.size) return;
    const dt = Math.min(STEP_MAX_S, Math.max(0, (f.now - this.last) / 1000)),
      k = f.calm ? 1 : 1 - Math.exp(-dt / GLIDE_S),
      turned = f.version !== this.version;
    this.last = f.now;
    this.version = f.version;
    for (const d of this.drawn.values())
      if (dots.get(d.dot.id) !== d.dot) {
        this.drawn.delete(d.dot.id);
        d.mark.leave();
      }
    for (const dot of dots.values()) {
      let d = this.drawn.get(dot.id);
      if (!d) this.drawn.set(dot.id, (d = { dot, mark: this.make(dot.id), still: false, fresh: true }));
      const di = dot.tx - dot.x,
        dj = dot.ty - dot.y,
        far = di * di + dj * dj > NEAR * NEAR;
      if (far) {
        dot.x += di * k;
        dot.y += dj * k;
      }
      if ((far || turned || d.fresh) && f.project(dot.x, dot.y, this.at)) {
        d.fresh = false;
        d.mark.move(this.at[0], this.at[1]);
      }
      const still = f.now - dot.at > STILL_S * 1000;
      if (still !== d.still) d.mark.still((d.still = still));
    }
  }
  /** All taken out at once. */
  clear(): void {
    for (const d of this.drawn.values()) d.mark.remove();
    this.drawn.clear();
  }
}

/** the fade of `.viewer-dots i.out` */
const FADE_MS = 250;
/** A dot's element in the layer. The colour is of its number: the golden angle keeps neighbours apart. */
export function dotElement(layer: HTMLElement, id: number): Mark {
  const el = document.createElement("i");
  el.style.setProperty("--h", String(Math.round((id * 137.508) % 360)));
  layer.append(el);
  return {
    move(x, y) {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    },
    still(on) {
      el.classList.toggle("still", on);
    },
    leave() {
      el.classList.add("out");
      setTimeout(() => el.remove(), FADE_MS);
    },
    remove() {
      el.remove();
    },
  };
}
