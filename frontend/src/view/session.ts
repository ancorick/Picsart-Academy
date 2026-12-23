// The one building of this page: both floors' models, the sim over them, its clock. Made once at the start by app/.
// Everybody asks here, nobody keeps a model of their own: the editor makes a floor anew.
import type { FloorNo } from "../config/types";
import type { FurnitureItem } from "../config/plan/items";
import { buildFloor } from "../office/floor";
import type { FloorModel } from "../office/types";
import type { OfficeSim } from "../sim/types";
import type { SimClock } from "../sim/clock";
import { setOffice } from "./store";

export interface Session {
  readonly sim: OfficeSim;
  readonly clock: SimClock;
  readonly floors: Record<FloorNo, FloorModel>;
}
let session: Session | null = null;

export function startSession(s: Session): void {
  session = s;
}
/** The building, or null before app/ has made it. */
export function sessionNow(): Session | null {
  return session;
}
/** The building; asked for before app/ made it: a fault of the caller. */
export function theOffice(): Session {
  if (!session) throw new Error("view/session.ts: the building is not made yet");
  return session;
}
/** A floor made anew of the editor's items: the people live by it at once, the scene sees floorRev. */
export function remakeFloor(n: FloorNo, items: readonly FurnitureItem[]): void {
  const s = theOffice();
  const model = buildFloor(n, items);
  s.floors[n] = model;
  s.sim.setFloor(model);
  setOffice((o) => ({ floorRev: { ...o.floorRev, [n]: o.floorRev[n] + 1 } }));
}
