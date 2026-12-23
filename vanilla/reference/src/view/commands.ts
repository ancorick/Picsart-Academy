// The only way the panels tell the map what to do, and the map the panels: each command is made by whoever does it
// (provide) and called by whoever wants it (commands.goRoom("Laguna")). Called before it is provided, it does nothing
// and gives back undefined.
import type { FloorNo, PlanItem } from "../office/types";
import type { Person } from "../sim/types";

export interface Commands {
  // ---------- the scene's ----------
  /** The other floor shown. From both floors at once: back to one. */
  setFloor(n: FloorNo): void;
  /** Both floors at once, or back; without a word: the other way round. */
  showBoth(on?: boolean): void;
  /** One floor again at once, no way back shown (a panel that is one floor's opens). */
  endBoth(): void;
  /** The building turned by a quarter: -1 left, 1 right. */
  turn(dir: -1 | 1): void;
  /** Closer (more than 1) or further, round the screen's middle. */
  zoom(by: number): void;
  /** The whole floor in the screen. */
  fit(): void;
  /** Whatever is looked at closely is let go. */
  letGo(): void;
  /** The camera to a room, the rest of the floor dimmed. false: no such room. */
  goRoom(name: string): boolean;
  /** The camera to a person of that name, and with them. false: nobody by it. */
  goPerson(name: string): boolean;
  /** The camera to this very person, and with them. */
  followPerson(rb: Person): boolean;
  /** (a person taken off the map) let go if they are the one looked at */
  forget(rb: Person): void;
  /** So much of the screen's bottom is under a sheet: the camera looks at the middle of what is left. */
  cover(px: number): void;
  /** The shown floor made anew of these items. quick: one is being dragged, the people keep the old floor's places. */
  applyItems(items: PlanItem[], quick: boolean): void;
  /** The pictures of a piece about to be placed asked for ahead. */
  loadPiece(piece: string): void;
  /** The loading card is gone: the pictures held back till now are asked for, the map comes piece by piece. */
  reveal(): void;
  /** The people's things on a floor asked for ahead of need. */
  loadWorn(people: Person[]): void;

  // ---------- the app's ----------
  /** The moment the lessons are shown at (null: now). */
  setMoment(at: Date | null): void;

  // ---------- the panels' ----------
  /** The editor open or shut on the shown floor. */
  toggleAdmin(on?: boolean): void;
  /** A tap on the map beside an open panel, on a phone: what it shut has used the tap (true). */
  tapBeside(hadSelected: boolean): boolean;
}

type Known = { [K in keyof Commands]?: Commands[K] };
const known: Known = {};

/** These commands are done so from now on. */
export function provide(some: Known): void {
  Object.assign(known, some);
}

export const commands: Commands = new Proxy({} as Commands, {
  get: (_, name) => known[name as keyof Commands] ?? (() => undefined),
});
