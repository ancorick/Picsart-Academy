// Those seen closely are drawn from cells of their own, dressed at the pictures' full size by the worker: a few dozen
// layers, the one not drawn for the longest goes first. Until a cell is here the half-size way is drawn: nobody waits.
import { FRAME_COUNT, type FrameNo } from "../../config/robotFrames";
import { type Levels, OUTFIT_MAX, type RobotFeed } from "../../view/robots/types";

/** cells asked for in one frame */
const ASKS = 2;

export class CloseCells {
  private readonly keys: Int32Array;
  private readonly used: Float64Array;
  /** asked for; false: what they wear has changed since, it is not to be shown */
  private readonly coming = new Map<number, boolean>();
  private readonly row = new Uint16Array(OUTFIT_MAX);
  private tick = 0;
  private asked = 0;

  constructor(
    readonly count: number,
    private readonly feed: Pick<RobotFeed, "cell">,
    private readonly put: (levels: Levels, layer: number) => void,
  ) {
    this.keys = new Int32Array(count).fill(-1);
    this.used = new Float64Array(count);
  }
  /** A new frame. */
  begin(): void {
    this.tick++;
    this.asked = 0;
  }
  /** The layer somebody is on in this frame of theirs; -1: not made yet, it is asked for. outfits: all the rows. */
  layer(uid: number, frame: FrameNo, outfits: Uint16Array): number {
    const key = uid * FRAME_COUNT + frame;
    for (let k = 0; k < this.count; k++)
      if (this.keys[k] === key) {
        this.used[k] = this.tick;
        return k;
      }
    if (this.asked < ASKS && !this.coming.has(key)) {
      for (let k = 0; k < OUTFIT_MAX; k++) this.row[k] = outfits[uid * OUTFIT_MAX + k]!;
      this.asked++;
      if (this.feed.cell(key, frame, this.row)) this.coming.set(key, true);
    }
    return -1;
  }
  /** One of those asked for. */
  come(key: number, levels: Levels): void {
    const good = this.coming.get(key);
    this.coming.delete(key);
    if (!good) return;
    let to = 0;
    for (let k = 1; k < this.count; k++) if (this.used[k]! < this.used[to]!) to = k;
    // (all of them are on the screen now: one more would only push another out)
    if (this.used[to]! >= this.tick - 1 && this.keys[to]! >= 0) return;
    this.keys[to] = key;
    this.used[to] = this.tick;
    this.put(levels, to);
  }
  /** What they wear is another thing now. */
  forget(uid: number): void {
    const from = uid * FRAME_COUNT,
      to = from + FRAME_COUNT;
    for (let k = 0; k < this.count; k++) if (this.keys[k]! >= from && this.keys[k]! < to) this.drop(k);
    for (const key of this.coming.keys()) if (key >= from && key < to) this.coming.set(key, false);
  }
  /** The graphics card forgot them all. */
  clear(): void {
    for (let k = 0; k < this.count; k++) this.drop(k);
  }
  private drop(k: number): void {
    this.keys[k] = -1;
    this.used[k] = 0;
  }
}
