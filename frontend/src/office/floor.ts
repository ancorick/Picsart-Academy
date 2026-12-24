// A floor made: its plan, the editor's items, the models of its rooms and halls, put together in the old order
// (10-floor-plan.md 2.7). Pure and synchronous: at the start and at every drop in the editor.
import { PLANS, defaultItems } from "../config/plan";
import type { FurnitureItem } from "../config/plan";
import type { FloorNo, Rect } from "../config/types";
import { closedRooms, lidThing } from "./closed";
import { clearHalls, isHallCooler, standHalls } from "./extras";
import { draftOf, placeItems } from "./items";
import type { DraftObject } from "./items";
import { keysOf, modelOf } from "./models";
import { lectureRoom } from "./models/lecture";
import { SOFA_RESIDENT } from "./models/sofa";
import { planLife } from "./people";
import { laptopsOf, layLaptops, placeSeats, turnChairs } from "./places";
import { platesOf } from "./plates";
import { buildRooms, withLanding } from "./rooms";
import { closeRooms, setUpRooms } from "./setups";
import type { Draft } from "./setups";
import { Assembly, addCooler, addCupboardWall, addGreenWall, addObject } from "./things";
import type { FloorModel, Place, PlanObject, Room, Seat } from "./types";
import { fitWalls, floorWalls, isCupboardWall, isGreenWall, panesIn } from "./walls";

/** items: the furniture in metres, the standard one by default. The result is never changed. */
export function buildFloor(n: FloorNo, items?: readonly FurnitureItem[]): FloorModel {
  const plan = PLANS[n], own = buildRooms(plan).rooms, { rooms, byId } = n === 2 ? withLanding(own) : { rooms: own, byId: new Map(own.map(r => [r.id, r])) };
  const life = planLife(plan, own), standard = defaultItems(n), placed = placeItems(items ?? standard, standard, own);
  const f: Draft = { n, rooms, objects: [...life.objects.map(o => draftOf(o)), ...placed.objects], seats: life.seats, spots: life.spots };

  clearHalls(f);
  setUpRooms(f);
  fitWalls(n, f.objects);
  closeRooms(f);
  layLaptops(f);
  const benches = placeSeats(f, placed);
  turnChairs(f);
  standHalls(f);

  const models = keysOf(n).filter(k => k !== "cooler").map(modelOf), marks = models.flatMap(k => k.marks), closed = closedRooms(rooms);
  const { walls, glass } = floorWalls(n, rooms, f.objects, panesIn(models.flatMap(k => k.things)));
  const all = new Assembly(rooms);
  for (const o of f.objects) {
    if (isHallCooler(f, o)) addCooler(all, o);
    else if (n === 1 && isGreenWall(o)) addGreenWall(all, o);
    else if (n === 1 && isCupboardWall(o)) addCupboardWall(all, o);
    else addObject(all, o, n, glass.get(o) ?? [], marks);
  }
  for (const k of models) all.add(k);
  all.things.push(...closed.map(lidThing));

  const seats = f.seats.map((s, k): Seat => ({ ...s, id: k, laptops: laptopsOf(s, all.laptops) }));
  const spots = f.spots.map((s, k): Place => ({ ...s, id: seats.length + k, laptops: laptopsOf(s, all.laptops) }));
  const bounds = boundsOf(rooms);
  return Object.freeze<FloorModel>({
    n,
    rooms,
    byId,
    objects: f.objects.map(plain),
    seats,
    spots,
    places: [...seats, ...spots],
    benches,
    bySofa: n === 1 ? SOFA_RESIDENT : null,
    walls,
    things: all.things,
    flats: all.flats,
    laptops: all.laptops,
    leaves: all.leaves,
    steam: all.steam,
    closed,
    signs: all.signs,
    plates: platesOf(n, rooms),
    bounds,
    centre: [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2],
    heightAt: n === 1 ? lectureRoom.extra.heightAt : () => 0,
  });
}

/** Without what only the making of the floor asks. */
const plain = ({ piece, id, custom, ci, cj, L, D, room, H, z, flip, flat, wallLike, glass, passable, seat, drawn, solid }: DraftObject): PlanObject => ({ piece, id, custom, ci, cj, L, D, room, H, z, flip, flat, wallLike, glass, passable, seat, drawn, solid });

function boundsOf(rooms: readonly Room[]): Rect {
  return [Math.min(...rooms.map(r => r.i0)), Math.min(...rooms.map(r => r.j0)), Math.max(...rooms.map(r => r.i0 + r.w)), Math.max(...rooms.map(r => r.j0 + r.d))];
}
