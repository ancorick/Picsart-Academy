// What can be asked of the map and of the page. The one who can do a thing provides it (`provide`), everybody calls
// `commands.x()`. Before it is provided a command does nothing: the panels live without the map (no WebGL 2, tests).
import type { FloorNo } from "../config/types";
import type { Person } from "../sim/types";

export interface Commands {
  // ---- the map (scene/FrameDriver, scene/camera)
  setFloor(n: FloorNo): void;
  /** the way back from both floors, to `n` or to the one gone from: with its animation */
  leaveBoth(n?: FloorNo): void;
  /** at once, without a way back */
  endBoth(): void;
  showBoth(on?: boolean): void;
  turn(k: -1 | 1): void;
  zoom(by: number): void;
  fit(): void;
  /** nobody and nothing is looked at any more */
  letGo(): void;
  /** the room's own name, null: none such. Changes the floor when it must */
  goRoom(name: string, floor?: FloorNo): string | null;
  goPerson(name: string): string | null;
  /** the camera to somebody and with them; close: the zoom at least (2.2; a tap: 1.8) */
  followPerson(p: Person, close?: number): boolean;
  /** somebody is leaving the building's list: let go of them if they are followed */
  forget(p: Person): void;
  /** camera px (view/screen.ts), not a floor point: the small map */
  lookAt(X: number, Y: number): void;
  /** CSS px of the window's foot covered by a sheet */
  cover(px: number): void;
  /** the loading card goes: the first intro begins */
  reveal(): void;

  // ---- the page (app/, ui/)
  setMoment(at: Date | null): void;
  /** a tap on the map's empty place while a panel is open on a phone: true: it only shut the panel */
  tapBeside(hadSelected: boolean): boolean;
  toggleAdmin(on?: boolean): void;
  openSearch(): void;
  openNow(): void;
}

const nothing: Commands = {
  setFloor() {},
  leaveBoth() {},
  endBoth() {},
  showBoth() {},
  turn() {},
  zoom() {},
  fit() {},
  letGo() {},
  goRoom: () => null,
  goPerson: () => null,
  followPerson: () => false,
  forget() {},
  lookAt() {},
  cover() {},
  reveal() {},
  setMoment() {},
  tapBeside: () => false,
  toggleAdmin() {},
  openSearch() {},
  openNow() {},
};
export const commands: Commands = { ...nothing };

/** Puts some of them in; the function given back takes them out again (only its own). */
export function provide(some: Partial<Commands>): () => void {
  Object.assign(commands, some);
  return () => {
    for (const key of Object.keys(some) as (keyof Commands)[])
      if (commands[key] === some[key]) Object.assign(commands, { [key]: nothing[key] });
  };
}
