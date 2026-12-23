// Both floors of the building as the old site made them, packed: only what the sim reads of a FloorModel. So its tests
// ask nothing of the making of a floor (office/floor.ts), and the numbers measured on the old site hold for them.
import type { FloorNo } from "../../config/types";
import type { Bench, FloorModel, Place, PlanObject, Room, Seat } from "../../office/types";
import one from "./floor1.json";
import two from "./floor2.json";

type Row = readonly (string | number)[];
interface Packed {
  rooms: readonly object[];
  objects: readonly Row[];
  seats: readonly Row[];
  spots: readonly Row[];
  benches: readonly object[];
  bySofa: { i: number; j: number; face: readonly number[] } | null;
  heights: { y0: number; y1: number; steps: readonly (readonly number[])[] } | null;
}
const PACKED: Readonly<Record<FloorNo, Packed>> = { 1: one, 2: two };
const has = (bits: number, bit: number): boolean => (bits & bit) !== 0;

function objectOf(row: Row): PlanObject {
  const [piece, ci, cj, L, D] = row as [string, number, number, number, number],
    bits = Number(row[5]);
  return {
    ...{ piece, ci, cj, L, D, id: null, custom: false, room: "", H: 0, z: 0, flip: false, wallLike: false, glass: false, seat: false },
    ...{ flat: has(bits, 1), passable: has(bits, 2), drawn: has(bits, 4), solid: has(bits, 8) },
  };
}
function placeOf(row: Row, id: number): Place {
  const [kind, room, i, j] = row as [Place["kind"], string, number, number],
    bits = Number(row[4]);
  return {
    ...{ id, kind, room, i, j, laptops: [] },
    ...{ flip: has(bits, 1), back: has(bits, 2), teacher: has(bits, 4), standing: has(bits, 8), sofa: has(bits, 16) },
  };
}
function seatOf(row: Row, k: number): Seat {
  const at = placeOf(row, k),
    { teacher, standing } = at;
  return {
    ...at,
    person: { id: String(row[5]), label: String(row[6]), color: String(row[7]), teacher, standing, stay: false, patrol: has(Number(row[8]), 1) },
  };
}

/** without: leaves out the objects and the places it says (a floor changed in the editor). */
export function fixtureFloor(n: FloorNo, without?: (o: { i: number; j: number; piece: string }) => boolean, add: readonly PlanObject[] = []): FloorModel {
  const f = PACKED[n],
    keep = (i: number, j: number, piece: string): boolean => !without?.({ i, j, piece }),
    rooms = f.rooms as readonly Room[],
    objects = [...f.objects.map(objectOf).filter((o) => keep(o.ci, o.cj, o.piece)), ...add],
    seats = f.seats.map(seatOf).filter((s) => keep(s.i, s.j, "place")),
    spots = f.spots.map((row, k) => placeOf(row, k)).filter((s) => keep(s.i, s.j, "place"));
  seats.forEach((s, k) => (s.id = k));
  spots.forEach((s, k) => (s.id = seats.length + k));
  const h = f.heights;
  return {
    ...{ n, rooms, byId: new Map(rooms.map((r) => [r.id, r])), objects, seats, spots, places: [...seats, ...spots] },
    benches: f.benches as readonly Bench[],
    bySofa: f.bySofa && { i: f.bySofa.i, j: f.bySofa.j, face: [f.bySofa.face[0]!, f.bySofa.face[1]!] },
    ...{ walls: [], things: [], flats: [], laptops: [], leaves: [], steam: [], closed: [], signs: [], plates: [] },
    ...{ bounds: [0, 0, 50, 32], centre: [25, 16] },
    heightAt: (i, j) => (h && j >= h.y0 && j <= h.y1 && h.steps.find(([a, b]) => i >= a! && i < b!)?.[2]) || 0,
  };
}
