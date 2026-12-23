// What everybody wears, as rows of the shader's table, and who may be seen already: nobody half dressed. One whose
// things are on their way is not drawn; one changing clothes stays in the old ones until all the new ones are here. But
// nobody is waited for without end: after PATIENCE they are seen in what has come, the rest is put on as it comes.
import type { FloorNo } from "../../config/types";
import type { OfficeSim, Person } from "../../sim/types";
import { liftOf, NO_THING, thingsOf, writeOutfit } from "../../view/robots/tables";
import { OUTFIT_MAX, THING, type RobotFeed } from "../../view/robots/types";
import type { RobotTextures } from "./textures";

type Things = Pick<RobotTextures, "states" | "outfits" | "roomFor"> & { uniforms: { uOutfits: { value: { needsUpdate: boolean } } } };

/** ms */
const PATIENCE = 5000;

export class Outfits {
  /** by uid: 1: all they wear is here (or cannot be had): draw them */
  ready = new Uint8Array(256);
  /** by uid: px of the robot's pictures they stand higher by, on wheels */
  lift = new Float32Array(256);
  private readonly wants: (readonly string[] | null)[] = [];
  /** by uid: whose it is; the number of one who left goes to the next who comes */
  private readonly whose: Person[] = [];
  /** by uid: since when what they wear is waited for; 0: it is not */
  private readonly since: number[] = [];
  /** when somebody's patience is over next */
  private due = Infinity;
  private readonly row = new Uint16Array(OUTFIT_MAX);
  private readonly has = (t: number): boolean => this.textures.states[t] === THING.here;
  private people: readonly Person[] = [];
  private stale = true;
  private version = -1;
  private shown: FloorNo | 0 = 0;
  private all = false;

  constructor(
    private readonly textures: Things,
    private readonly feed: Pick<RobotFeed, "need">,
    /** what somebody wears is another thing now: their close cells are of no use */
    private readonly changed: (uid: number) => void,
  ) {}

  /** A thing came or went: the rows are looked over in the next frame. */
  thing(): void {
    this.stale = true;
  }
  /**
   * Once a frame. shown: the floor looked at; all: the other one's things too, now. ahead: the other one's may be asked
   * for quietly.
   */
  tick(sim: OfficeSim, shown: FloorNo, all: boolean, ahead: boolean): void {
    let other = sim.people !== this.people || sim.version !== this.version || shown !== this.shown || all !== this.all;
    for (let k = 0; k < sim.people.length; k++) {
      const p = sim.people[k]!;
      if (this.wants[p.uid] === p.wear) continue;
      this.roomFor(p.uid);
      // (somebody new is not seen in the clothes of who had the number before them)
      if (this.whose[p.uid] !== p) this.ready[p.uid] = 0;
      this.whose[p.uid] = p;
      this.wants[p.uid] = p.wear;
      this.since[p.uid] = 0;
      other = this.stale = true;
    }
    if (other) {
      this.people = sim.people;
      this.version = sim.version;
      this.shown = shown;
      this.all = all;
      this.ask(ahead);
    }
    if (this.stale || performance.now() >= this.due) {
      this.stale = false;
      this.due = Infinity;
      for (const p of sim.people) this.dress(p);
    }
  }
  /** The other floor's things are asked for from now on. */
  askAhead(): void {
    this.ask(true);
  }
  /** Things of the people of a floor and of those on the flight; those they still have on too. */
  private worn(on: (p: Person) => boolean): number[] {
    const out = new Set<number>();
    for (const p of this.people) {
      if (!on(p)) continue;
      for (const t of thingsOf(p.wear)) out.add(t);
      const at = p.uid * OUTFIT_MAX;
      for (let k = at; k < at + OUTFIT_MAX && this.textures.outfits[k] !== NO_THING; k++) out.add(this.textures.outfits[k]! & 255);
    }
    return [...out];
  }
  /** For the loading card: what the first picture needs. */
  first(people: readonly Person[], shown: FloorNo): number[] {
    this.people = people;
    this.shown = shown;
    return this.worn((p) => this.isNow(p));
  }
  private isNow(p: Person): boolean {
    return this.all || p.now.floor === this.shown || p.now.floor === 0 || p.of === this.shown;
  }
  private ask(ahead: boolean): void {
    this.feed.need(this.worn((p) => this.isNow(p)));
    if (ahead) this.feed.need(this.worn((p) => !this.isNow(p)), true);
  }
  private roomFor(uid: number): void {
    this.textures.roomFor(uid);
    if (uid < this.ready.length) return;
    const ready = new Uint8Array(uid * 2),
      lift = new Float32Array(uid * 2);
    ready.set(this.ready);
    lift.set(this.lift);
    this.ready = ready;
    this.lift = lift;
  }
  /** Is there still time to wait for what one of the shown floor wears? (The other floor's may not be asked for yet.) */
  private waits(p: Person): boolean {
    if (!this.isNow(p)) {
      this.since[p.uid] = 0;
      return true;
    }
    const now = performance.now(),
      over = (this.since[p.uid] ||= now) + PATIENCE;
    if (now >= over) return false;
    this.due = Math.min(this.due, over);
    return true;
  }
  private dress(p: Person): void {
    const { uid, wear } = p,
      { states, outfits, uniforms } = this.textures,
      at = uid * OUTFIT_MAX,
      coming = thingsOf(wear).some((t) => states[t] === THING.none || states[t] === THING.asked);
    if (!coming) this.since[uid] = 0;
    else if (this.waits(p)) {
      // (what they have on may have been let go of meanwhile)
      for (let k = at; k < at + OUTFIT_MAX && outfits[k] !== NO_THING; k++) if (!this.has(outfits[k]! & 255)) this.ready[uid] = 0;
      return;
    }
    writeOutfit(wear, this.has, this.row);
    let same = true;
    for (let k = 0; k < OUTFIT_MAX; k++)
      if (outfits[at + k] !== this.row[k]) {
        outfits[at + k] = this.row[k]!;
        same = false;
      }
    this.ready[uid] = 1;
    if (same) return;
    // (skates that did not come lift nobody)
    this.lift[uid] = liftOf(wear.filter((w) => this.has(thingsOf([w])[0] ?? -1)));
    uniforms.uOutfits.value.needsUpdate = true;
    this.changed(uid);
  }
}
