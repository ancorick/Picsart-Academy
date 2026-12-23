// A floor for the page of the solids: buildFloor's when it is there, else the rooms' models and the plan's bare walls.
import { PLANS } from "../src/config/plan";
import type { FloorNo } from "../src/config/types";
import { M } from "../src/config/types";
import { keysOf, MODELS } from "../src/office/models";
import { makeRoom } from "../src/office/models/kit";
import { buildRooms, withLanding } from "../src/office/rooms";
import type { FloorModel } from "../src/office/types";
import { floorWalls, panesIn } from "../src/office/walls";

const real = import.meta.glob<{ buildFloor?: (n: FloorNo) => FloorModel }>("../src/office/floor.ts");

export async function testFloor(n: FloorNo): Promise<FloorModel> {
  const build = (await Object.values(real)[0]?.())?.buildFloor;
  if (build) return build(n);
  const plain = buildRooms(PLANS[n]),
    { rooms, byId } = n === 2 ? withLanding(plain.rooms) : plain,
    models = keysOf(n).map((k) => makeRoom(MODELS[k].build));
  let at = 0;
  const parts = models.map((m) => {
    const first = at;
    at += m.things.length;
    const own = (t: number): number => (t < 0 ? t : t + first);
    return { ...m, laptops: m.laptops.map((l) => ({ ...l, thing: own(l.thing) })), leaves: m.leaves.map((l) => ({ ...l, thing: own(l.thing) })) };
  });
  const things = parts.flatMap((m) => m.things),
    { walls } = floorWalls(n, rooms, [], panesIn(things));
  return {
    n, rooms, byId, walls, things,
    laptops: parts.flatMap((m) => m.laptops),
    leaves: parts.flatMap((m) => m.leaves),
    signs: parts.flatMap((m) => m.signs),
    closed: n === 1 ? [[2.55, 14.849], [27.844, 7.76]].map(([x, y]) => ({ room: "", lid: [0, 0, 0, 0], lock: { i: x! * M, j: y! * M, z: M } })) : [],
    centre: [20, 16], objects: [], seats: [], spots: [], places: [], benches: [], bySofa: null, flats: [], steam: [], plates: [],
    bounds: [0, 0, 40, 32],
    heightAt: () => 0,
  } as unknown as FloorModel;
}
