// The feed of the logs: what people did since the page was opened, the newest first. It is kept whether or not anybody
// looks; those who look are told at most twice a second.
import type { FloorNo } from "../config/types";
import { whoOf, type Who } from "../sim/roomStats";
import type { LifeEvent, OfficeSim } from "../sim/types";

/** Names as they were then: a student who takes a lesson's place is called otherwise the next minute. */
export interface LogEntry {
  /** grows by one with every event: the row's key */
  seq: number;
  /** ms, Date.now() */
  at: number;
  floor: FloorNo;
  type: LifeEvent["type"];
  from: string;
  to: string;
  why: string;
  who: Who;
}
export const KEPT = 400;
export const TELL_MS = 500;

export class LifeLog {
  /** +1 with every event, on past the 400 kept */
  version = 0;
  private kept: LogEntry[] = [];
  private shown: readonly LogEntry[] = [];
  private shownAt = 0;
  private readonly listeners = new Set<() => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private life: { sim: Pick<OfficeSim, "onEvent">; stop: () => void } | null = null;

  push(floor: FloorNo, e: LifeEvent, at = Date.now()): void {
    this.version++;
    this.kept.unshift({ seq: this.version, at, floor, type: e.type, from: e.from, to: e.to, why: e.why, who: whoOf(e.who) });
    if (this.kept.length > KEPT) this.kept.length = KEPT;
    if (this.listeners.size && this.timer === null)
      this.timer = setTimeout(() => {
        this.timer = null;
        for (const fn of this.listeners) fn();
      }, TELL_MS);
  }
  /** The newest first; the same array until something happens. */
  readonly items = (): readonly LogEntry[] => {
    if (this.shownAt !== this.version) {
      this.shown = this.kept.slice();
      this.shownAt = this.version;
    }
    return this.shown;
  };
  readonly subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
      if (this.listeners.size || this.timer === null) return;
      clearTimeout(this.timer);
      this.timer = null;
    };
  };
  /** Writes down this building's life from now on. Asked again for the same one: nothing changes. Gives the undo. */
  follow(sim: Pick<OfficeSim, "onEvent">): () => void {
    if (this.life?.sim === sim) return () => {};
    this.life?.stop();
    const mine = { sim, stop: sim.onEvent((floor, e) => this.push(floor, e)) };
    this.life = mine;
    return () => {
      mine.stop();
      if (this.life === mine) this.life = null;
    };
  }
}
export const lifeLog = new LifeLog();
