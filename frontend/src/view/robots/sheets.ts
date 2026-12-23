// The files the robots' pictures are made of, asked for once each and kept: the robot's own 88 pictures, and of each
// thing they wear where its frames lie (json), the half-size sheet of all frames, the full-size sheets by side. Kept as
// they came, packed: some 3 MB for a floor; whoever needs their pixels unpacks them for a while (openSheets.ts).
import { SITE_ROOT } from "../../config/backend";
import { FRAMES, ROBOT_SIDES, type FrameNo } from "../../config/robotFrames";
import { STAMP } from "../../config/stamp";
import { WEAR } from "../../config/wear";
import type { Places } from "./dress";

/** late: it did not come at first (a phone loses its network for a moment), asked for again meanwhile. gone: for good. */
export type FileState = "asked" | "late" | "here" | "gone";
/** ms after which it is asked for again, each time it does not come; then it is given up */
const AGAIN: readonly number[] = [1500, 4000, 10000];

/** A file asked for. `late` is told too: the loading card does not wait for a second try. */
export class Asked<T> {
  state: FileState = "asked";
  value: T | null = null;
  private readonly told = new Set<() => void>();
  constructor(readonly file: string) {}
  /** Called at every change of its state from now on. Gives what ends that. */
  onChange(fn: () => void): () => void {
    this.told.add(fn);
    return () => this.told.delete(fn);
  }
  set(state: FileState, value: T | null = null): void {
    if (this.state === state) return;
    this.state = state;
    this.value = value;
    for (const fn of [...this.told]) fn();
  }
}

export interface SheetsOptions {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  /** waits so many ms */
  wait: (ms: number) => Promise<void>;
  address: (file: string) => string;
}
const ON_THE_PAGE: SheetsOptions = {
  fetch: (url, init) => fetch(url, init),
  wait: (ms) => new Promise((then) => setTimeout(then, ms)),
  // (SITE_ROOT is known only once the page is: asked for at every address)
  address: (file) => `${SITE_ROOT}piecesV2/${file}${STAMP}`,
};
/** (the full-size sheets of a thing: its eight standing frames in one, the other frames of a side in one each) */
const FULL = 1 + ROBOT_SIDES.length;
const fullOf = (f: FrameNo): number => (FRAMES[f].pose === "stand" ? 0 : 1 + FRAMES[f].side);

export class Sheets {
  private readonly o: SheetsOptions;
  private readonly robots: (Asked<Blob> | undefined)[] = [];
  private readonly lists: (Asked<Places> | undefined)[] = [];
  private readonly smalls: (Asked<Blob> | undefined)[] = [];
  private readonly fulls: (Asked<Blob> | undefined)[] = [];
  constructor(o: Partial<SheetsOptions> = {}) {
    this.o = { ...ON_THE_PAGE, ...o };
  }
  /** One of the robot's own pictures. Without it there is nobody to see: whatever the answer, it is asked for again. */
  robot(f: FrameNo): Asked<Blob> {
    return (this.robots[f] ??= this.ask(`${FRAMES[f].name}.webp`, (r) => r.blob(), false, true));
  }
  /** Where a thing's frames lie in its sheets. ahead: needed later, its request gives way to the others. */
  places(t: number, ahead = false): Asked<Places> {
    return (this.lists[t] ??= this.ask(`wear/${WEAR[t].id}.json`, (r) => r.json() as Promise<Places>, ahead));
  }
  /** All of a thing's frames at half the size. */
  small(t: number, ahead = false): Asked<Blob> {
    return (this.smalls[t] ??= this.ask(`wear/${WEAR[t].id}-s.webp`, (r) => r.blob(), ahead));
  }
  hasSmall(t: number): boolean {
    return this.smalls[t] !== undefined;
  }
  /** The full-size sheet a thing's frame is in: only of a thing seen in that frame (Places.f), else there may be none. */
  full(t: number, f: FrameNo): Asked<Blob> {
    const k = fullOf(f);
    return (this.fulls[t * FULL + k] ??= this.ask(
      `wear/${WEAR[t].id}-${k ? ROBOT_SIDES[k - 1] : "stand"}.webp`,
      (r) => r.blob(),
      false,
    ));
  }

  private ask<T>(file: string, read: (r: Response) => Promise<T>, ahead: boolean, must = false): Asked<T> {
    const asked = new Asked<T>(file);
    void this.fetching(asked, read, ahead, must);
    return asked;
  }
  private async fetching<T>(asked: Asked<T>, read: (r: Response) => Promise<T>, ahead: boolean, must: boolean): Promise<void> {
    for (let tries = 0; ; tries++) {
      try {
        const r = await this.o.fetch(this.o.address(asked.file), ahead ? { priority: "low" } : undefined);
        // (the host's own "there is none": a thing that is not there, the robot without it)
        if (!r.ok && !must) return asked.set("gone");
        if (!r.ok) throw new Error(`${asked.file}: ${r.status}`);
        return asked.set("here", await read(r));
      } catch {
        if (tries === AGAIN.length) return asked.set("gone");
        asked.set("late");
        await this.o.wait(AGAIN[tries]);
      }
    }
  }
}
/** The page's own: the map and the wardrobe ask for the same files. */
export const sheets = new Sheets();
