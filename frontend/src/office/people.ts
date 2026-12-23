// The plan's own furniture, the people of a floor and the free places, as the plan has them: before the rooms' models take
// their part (setups.ts) and before the editor's changes are looked at (places.ts).
import type { FloorSource, Look, PlanPiece, Who } from "../config/plan/types";
import { m } from "../config/plan/units";
import { roomAt } from "./geometry";
import type { Place, PlanObject, PlanPerson, Room, Seat } from "./types";

const TEACHER = "#FACC15";
/** the sitter is a little nearer to the desk than the chair's middle, metres along the way they look */
export const sitAhead = (back: boolean): number => (back ? -0.04 : 0.15);
export const wayOf = (look: Look): { flip: boolean; back: boolean } => ({ flip: look[1] === "i", back: look[0] === "-" });

/** mulberry32: who sits where goes by it. The order of the calls is data. */
export function dice(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** k of the numbers 0..n-1 */
export function pick(rng: () => number, n: number, k: number): Set<number> {
  const ids = Array.from({ length: n }, (_, a) => a);
  for (let a = n - 1; a > 0; a--) {
    const b = Math.floor(rng() * (a + 1)), t = ids[a]!;
    ids[a] = ids[b]!;
    ids[b] = t;
  }
  return new Set(ids.slice(0, k));
}

export interface PlanLife {
  objects: PlanObject[];
  seats: Seat[];
  /** free places */
  spots: Place[];
}
interface Somebody {
  who: Who;
  room: string;
  i: number;
  j: number;
  flip: boolean;
  back: boolean;
  standing: boolean;
  stay: boolean;
  patrol: boolean;
}

const placeOf = (kind: Place["kind"], room: string, i: number, j: number, flip = false, back = false): Place => ({ id: -1, kind, room, i, j, flip, back, teacher: false, standing: false, sofa: false, laptops: [] });

/** rooms: the plan's own (buildRooms), without the landing's change. Place.id is given when all places are known. */
export function planLife(source: Pick<FloorSource, "furnish" | "items">, rooms: readonly Room[]): PlanLife {
  const { seed, draws, chairsOfItems, steps } = source.furnish;
  const rng = dice(seed), objects: PlanObject[] = [], people: Somebody[] = [], spots: Place[] = [];
  const sit = (x: number, y: number, look: Look, who: Who | null, room: string, stay = false): void => {
    const { flip, back } = wayOf(look), k = sitAhead(back);
    const i = m(flip ? x + k : x), j = m(flip ? y : y + k);
    if (who) people.push({ who, room, i, j, flip, back, standing: false, stay, patrol: false });
    else spots.push(placeOf("desk", room, i, j, flip, back));
  };
  const taken = draws.map(d => pick(rng, d.of, d.take));
  if (chairsOfItems) seatItems(source.items, rooms, rng, sit);
  for (const s of steps) {
    const room = roomAt(rooms, m(s.x), m(s.y))?.id;
    if (!room) throw new Error(`nothing at ${s.x},${s.y}`);
    if (s.k === "piece") objects.push(pieceOf(s, room));
    else if (s.k === "spot") spots.push(placeOf(s.kind, room, m(s.x), m(s.y)));
    else if (s.k === "person") people.push({ who: s.who, room, i: m(s.x), j: m(s.y), flip: false, back: false, standing: true, stay: true, patrol: s.patrol });
    else {
      if (!s.item) objects.push(chairAt(s.x + (s.tuck?.[0] ?? 0), s.y + (s.tuck?.[1] ?? 0), wayOf(s.look).flip, room));
      const drawn = s.draw && taken[s.draw[0]]!.has(s.draw[1]) ? draws[s.draw[0]]!.who : null;
      sit(s.x, s.y, s.look, s.who ?? drawn, room);
    }
  }
  return { objects, seats: numbered(people, rooms), spots };
}

/** The items' chairs: each looks at the nearest table; a teacher's desk and the head's have a teacher, half of the others a student. */
function seatItems(items: FloorSource["items"], rooms: readonly Room[], rng: () => number, sit: (x: number, y: number, look: Look, who: Who | null, room: string, stay: boolean) => void): void {
  const tables = items.filter(i => i.type === "table" || i.type === "cowork" || i.type === "boss");
  for (const c of items) {
    if (c.type !== "chair") continue;
    const room = roomAt(rooms, m(c.x), m(c.y))?.id;
    if (!room) continue;
    let t = tables[0], best = Infinity;
    for (const q of tables) {
      const far = Math.max(0, Math.abs(c.x - q.x) - q.L / 2) + Math.max(0, Math.abs(c.y - q.y) - q.D / 2);
      if (far < best) [t, best] = [q, far];
    }
    if (!t) throw new Error("chairs without a table");
    // the side of the table the chair is on says which way they look
    const dx = Math.abs(c.x - t.x) - t.L / 2, dy = Math.abs(c.y - t.y) - t.D / 2;
    const look: Look = dx > dy ? (t.x > c.x ? "+i" : "-i") : t.y > c.y ? "+j" : "-j";
    const lead = t.type === "boss" || (t.type === "table" && Math.min(t.L, t.D) === 0.5 && Math.max(t.L, t.D) === 1);
    sit(c.x, c.y, look, lead ? "teacher" : rng() < 0.5 ? "student" : null, room, lead);
  }
}

/** Numbered in the plan's order: Student 1, 2 .., Teacher 1, 2 .. */
function numbered(people: readonly Somebody[], rooms: readonly Room[]): Seat[] {
  let students = 0, teachers = 0;
  return people.map(({ who, room, i, j, flip, back, standing, stay, patrol }): Seat => {
    const teacher = who === "teacher", no = teacher ? ++teachers : ++students;
    const person: PlanPerson = {
      id: `${who}-${no}`,
      label: `${teacher ? "Teacher" : "Student"} ${no}`,
      teacher,
      standing,
      stay,
      patrol,
      color: teacher ? TEACHER : rooms.find(r => r.id === room)!.color,
    };
    return { ...placeOf(standing ? "stand" : "desk", room, i, j, flip, back), teacher, standing, person };
  });
}

const thingAt = (piece: string, x: number, y: number, L: number, D: number, room: string): PlanObject => ({ piece, id: null, custom: false, ci: m(x), cj: m(y), L: m(L), D: m(D), room, H: 0, z: 0, flip: false, flat: false, wallLike: false, glass: false, passable: false, seat: false, drawn: true, solid: true });
const chairAt = (x: number, y: number, flip: boolean, room: string): PlanObject => ({ ...thingAt("chair", x, y, 0.38, 0.38, room), flip, seat: true, solid: false });
/** (the plan's boxes are Ada Lovelace's tables: the room's own model takes their place, so no more is kept of them) */
const pieceOf = (s: PlanPiece, room: string): PlanObject => ({ ...thingAt(s.piece, s.x, s.y, s.L, s.D, room), flip: !!s.flip, H: s.table?.H ?? 0 });
