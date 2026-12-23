// For the tests of the ground only: a floor's rooms and what its models lay on them, without the rest of the building.
import { PLANS } from "../../config/plan";
import type { FloorNo } from "../../config/types";
import { keysOf, MODELS } from "../models";
import { makeRoom } from "../models/kit";
import { buildRooms, withLanding } from "../rooms";
import type { FloorModel, Flat, Thing } from "../types";

export type GroundFloor = Pick<FloorModel, "n" | "rooms" | "flats" | "objects" | "things">;
const made = new Map<FloorNo, GroundFloor>();
export function groundFloor(n: FloorNo): GroundFloor {
  const kept = made.get(n);
  if (kept) return kept;
  const flats: Flat[] = [], things: Thing[] = [];
  for (const k of keysOf(n)) {
    const m = makeRoom(MODELS[k].build);
    flats.push(...m.flats);
    things.push(...m.things);
  }
  const floor: GroundFloor = { n, rooms: withLanding(buildRooms(PLANS[n]).rooms).rooms, flats, objects: [], things };
  made.set(n, floor);
  return floor;
}
