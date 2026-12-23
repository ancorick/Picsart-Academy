// A lesson beginning: a wave runs along its room, tables, chairs and people hopping one after another from end to end,
// and the room's plate jumps. Only for a lesson that begins while its floor is looked at. And a person tapped: one hop.
// Which rooms, and how far along a thing stands; the hop itself is in view/timeline.ts and in the shaders.
import type { FloorNo, Rect } from "../config/types";
import type { FloorModel } from "../office/types";
import { hopOf, plateBounce, TAP_AGAIN, TAP_HIGH, TAP_HOP, WAVE_AGAIN, WAVE_HIGH, WAVE_HOP, WAVE_RUN } from "./timeline";

export interface Wave {
  floor: FloorNo;
  room: string;
  /** when it began, ms of the caller's clock */
  at: number;
  rects: Rect[];
  /** along the longer side: from lo, len tiles */
  alongX: boolean;
  lo: number;
  len: number;
}
/** ms from its beginning to the last thing's last hop */
export const WAVE_END = WAVE_RUN + WAVE_HOP * 1.6;
/** tiles: what stands on the room's very edge is a neighbour's */
const EDGE = 0.25;

/** The wave of a room by its name (one of several pieces: along all of them). null: no such room there. */
export function waveOf(floor: Pick<FloorModel, "n" | "rooms">, room: string, at: number): Wave | null {
  const rects: Rect[] = [];
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const r of floor.rooms) {
    if (r.name !== room) continue;
    rects.push([r.i0, r.j0, r.i0 + r.w, r.j0 + r.d]);
    x0 = Math.min(x0, r.i0);
    y0 = Math.min(y0, r.j0);
    x1 = Math.max(x1, r.i0 + r.w);
    y1 = Math.max(y1, r.j0 + r.d);
  }
  if (!rects.length) return null;
  const alongX = x1 - x0 >= y1 - y0;
  return { floor: floor.n, room, at, rects, alongX, lo: alongX ? x0 : y0, len: Math.max(1, alongX ? x1 - x0 : y1 - y0) };
}
/** Seconds after the wave's beginning at which what stands at (i, j) hops; null: it is not in the room. */
export function waveDelay(w: Wave, i: number, j: number): number | null {
  for (let k = 0; k < w.rects.length; k++) {
    const r = w.rects[k]!;
    if (i > r[0] + EDGE && i < r[2] - EDGE && j > r[1] + EDGE && j < r[3] - EDGE)
      return ((((w.alongX ? i : j) - w.lo) / w.len) * WAVE_RUN) / 1000;
  }
  return null;
}

/** The waves going, for the people and the plates: the things' hops go to the graphics card once, when a wave begins. */
export class LessonWaves {
  private readonly going: Wave[] = [];
  start(w: Wave): void {
    this.going.push(w);
  }
  /** Once a frame: those over are let go. Is one going? */
  tick(now: number): boolean {
    const list = this.going;
    let n = 0;
    for (let k = 0; k < list.length; k++) if (now - list[k]!.at < WAVE_END) list[n++] = list[k]!;
    list.length = n;
    return n > 0;
  }
  /** Tiles of height over the floor at (i, j) now. */
  lift(floor: FloorNo, i: number, j: number, now: number): number {
    for (let k = 0; k < this.going.length; k++) {
      const w = this.going[k]!;
      if (w.floor !== floor) continue;
      const after = waveDelay(w, i, j);
      if (after !== null) return hopOf((now - w.at - after * 1000) / WAVE_HOP, WAVE_AGAIN) * WAVE_HIGH;
    }
    return 0;
  }
  /** How large the room's plate is now, 1: as it is. */
  plate(floor: FloorNo, room: string, now: number): number {
    for (let k = 0; k < this.going.length; k++) {
      const w = this.going[k]!;
      if (w.floor === floor && w.room === room) return plateBounce(now - w.at);
    }
    return 1;
  }
}
/** the page's own */
export const lessonWaves = new LessonWaves();

/** rooms at once from which a jump in time is no lesson beginning, but another hour looked at */
const TOO_MANY = 3;
export interface LessonWatch {
  /**
   * At each new list of the lessons on a floor (rooms' names); gives back the rooms whose lesson has just begun.
   * loaded: the schedule has come (before it the list is empty, and then every room would jump). shown: this floor is
   * the one looked at, and no intro is going; else it is only remembered. picked: another moment was chosen by hand.
   */
  look(floor: FloorNo, live: Iterable<string>, loaded: boolean, shown: boolean, picked?: boolean): string[];
}
export function createLessonWatch(): LessonWatch {
  const seen = new Map<FloorNo, Set<string>>();
  return {
    look(floor, live, loaded, shown, picked = false) {
      if (!loaded) return [];
      const had = seen.get(floor),
        names = new Set(live);
      seen.set(floor, names);
      if (!had || !shown) return [];
      const begun = [...names].filter((room) => !had.has(room));
      return picked && begun.length > TOO_MANY ? [] : begun;
    },
  };
}

/** People tapped, by uid: one or two at a time, so a short list. */
export class TapHops {
  private readonly who: number[] = [];
  private readonly since: number[] = [];
  /** They hop; again, if they do already. */
  start(uid: number, now: number): void {
    const k = this.who.indexOf(uid);
    if (k < 0) {
      this.who.push(uid);
      this.since.push(now);
    } else this.since[k] = now;
  }
  /** Once a frame: those down again are let go. Does anybody hop? */
  tick(now: number): boolean {
    let n = 0;
    for (let k = 0; k < this.who.length; k++)
      if (now - this.since[k]! < TAP_HOP * 1.5) {
        this.who[n] = this.who[k]!;
        this.since[n++] = this.since[k]!;
      }
    this.who.length = this.since.length = n;
    return n > 0;
  }
  /** Tiles of height over where they stand now. */
  lift(uid: number, now: number): number {
    const k = this.who.indexOf(uid);
    return k < 0 ? 0 : hopOf((now - this.since[k]!) / TAP_HOP, TAP_AGAIN) * TAP_HIGH;
  }
}
/** the page's own */
export const tapHops = new TapHops();
