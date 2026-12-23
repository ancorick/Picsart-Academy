// What the rooms with models of their own do to the plan: the model's furniture takes the place of the plan's, the room's
// people come to its places. A table of the rooms and one loop (10-floor-plan.md 2.7, 2.10); what stands in the halls is
// in extras.ts. The order of the rooms, and of what each of them puts, is the old one: who gets which place goes by it.
import type { FloorNo, Rect } from "../config/types";
import { M } from "../config/types";
import { draftOf } from "./items";
import type { DraftObject } from "./items";
import { modelOf } from "./models";
import type { ModelKey } from "./models";
import { BAY } from "./models/bay";
import { DARTHVADER } from "./models/darthvader";
import { HACK } from "./models/hack";
import { HOPPER } from "./models/hopper";
import { kitchenRoom } from "./models/kitchen";
import type { ChairSpec, PlaceSpec } from "./models/kit";
import { knuthRoom } from "./models/knuth";
import { lectureRoom } from "./models/lecture";
import { LIBRARY } from "./models/library";
import { PROXIMA } from "./models/proxima";
import { shannonRoom } from "./models/shannon";
import { SHOCKLEY } from "./models/shockley";
import { SIRIUS } from "./models/sirius";
import { STUDIO } from "./models/studio";
import { TURING } from "./models/turing";
import { WORKSPACE2E } from "./models/workspace2e";
import { WORKSPACE2W } from "./models/workspace2w";
import type { Place, PlanObject, Room, Seat } from "./types";

/** A floor while it is being made, in tiles; it never leaves buildFloor. */
export interface Draft {
  n: FloorNo;
  rooms: readonly Room[];
  objects: DraftObject[];
  seats: Seat[];
  spots: Place[];
}
/** The room of what a model puts at that j. */
type RoomOf = (j: number) => string;

const far = (i: number, j: number, [x, y]: readonly [number, number]): number => Math.sqrt((i - x) * (i - x) + (j - y) * (j - y));
/** Strictly inside one of them. */
export const within = (rects: readonly Rect[], i: number, j: number): boolean => rects.some(([x0, y0, x1, y1]) => i > x0 && i < x1 && j > y0 && j < y1);

// ---------------------------------------------------------------- what the models bring, as objects and places
const objectOf = (piece: string, room: string, [x0, y0, x1, y1]: Rect, more: Partial<PlanObject> = {}): PlanObject => ({ piece, id: null, custom: false, ci: (x0 + x1) / 2, cj: (y0 + y1) / 2, L: x1 - x0, D: y1 - y0, room, H: 0, z: 0, flip: false, flat: false, wallLike: false, glass: false, passable: false, seat: false, drawn: true, solid: true, ...more });
/** Keeps people out where a model stands; the model draws itself. */
export const blockOf = (piece: string, room: string, rect: Rect): DraftObject => draftOf(objectOf(piece, room, rect, { drawn: false }));
export const chairOf = (c: ChairSpec, room: string): DraftObject => {
  const h = c.size / 2;
  return draftOf(objectOf("chair", room, [c.i - h, c.j - h, c.i + h, c.j + h], { z: c.z, seat: true, solid: false }), { chair: c });
};
/** (ids are given when all the places are known) */
export const spotOf = (p: PlaceSpec, room: string): Place => ({ id: -1, kind: p.kind === "spot" ? "desk" : p.kind, room, i: p.i, j: p.j, flip: p.flip, back: p.back, teacher: p.teacher, standing: false, sofa: p.sofa, laptops: [] });

// ---------------------------------------------------------------- the people
type Where = Pick<Place, "i" | "j" | "flip" | "back">;
function sit(s: Seat, { i, j, flip, back }: Where): void {
  Object.assign(s, { i, j, flip, back, standing: false, kind: "desk", person: { ...s.person, standing: false } });
}
function stand(s: Seat, at: Partial<Where> = {}): void {
  Object.assign(s, { ...at, standing: true, kind: "stand", person: { ...s.person, standing: true } });
}

interface Setup {
  model: ModelKey;
  /** the plan's furniture in them goes, but what the editor put there */
  rects: readonly Rect[];
  /** the room of what the model brings; two: the first north of y, the second south of it */
  room: string | { north: string; south: string; y: number };
  /** a chair of the plan in the rects that goes too; without it all of them go */
  chairGoes?: (i: number, j: number) => boolean;
  /** the plan's own glass on this line is drawn by the model: it only keeps people out, its door lets them through */
  glass?: { ax: 0 | 1; c: number; lo: number; hi: number };
  /** without it everyone stays where the plan has them: the model's chairs stand there */
  people?: (f: Draft, places: readonly PlaceSpec[], inside: (p: Pick<Place, "i" | "j">) => boolean, room: RoomOf) => void;
}
type People = NonNullable<Setup["people"]>;

/**
 * The people of the room take its places one after another, the places left over are free. standing: those who stand take
 * places too, or stay as they are. left: who finds no place stands where they are, or stays as they are.
 */
const fill =
  (standing: "move" | "skip", left: "stand" | "stay"): People =>
  (f, places, inside, room) => {
    const free = places.filter(p => p.kind === "desk");
    for (const s of f.seats) {
      if (!inside(s) || (standing === "skip" && s.standing)) continue;
      const p = free.shift();
      if (p) sit(s, p);
      else if (left === "stand") stand(s);
    }
    f.spots = [...f.spots.filter(p => !inside(p)), ...[...free, ...places.filter(p => p.kind !== "desk")].map(p => spotOf(p, room(p.j)))];
  };
/** The places in the room are the model's. */
const replaceSpots: People = (f, places, inside, room) => {
  f.spots = [...f.spots.filter(p => !inside(p)), ...places.map(p => spotOf(p, room(p.j)))];
};

/** Ada Lovelace: her students spread over the rows, the teacher before the board. By the room, not by the rectangle. */
const lecturePeople: People = (f, desks) => {
  const { front, teacherSeat, stands } = lectureRoom.extra, used = new Set<PlaceSpec>();
  const order = desks.map((_, k) => k).sort((p, q) => ((p * 7919) % 101) - ((q * 7919) % 101));
  let k = 0;
  for (const s of f.seats) {
    if (s.room !== "lecture") continue;
    if (s.teacher) {
      stand(s, { i: front[0], j: front[1], flip: false, back: false });
      continue;
    }
    const p = desks[order[k++ % order.length]!]!;
    used.add(p);
    sit(s, p);
  }
  f.spots = [...f.spots.filter(p => p.room !== "lecture"), ...[...desks.filter(p => !used.has(p)), teacherSeat, ...stands].map(p => spotOf(p, "lecture"))];
};
/** William Shockley: the teacher at the front table, each of the others at one of the desks still free, picked by where they sat. */
const shockleyPeople: People = (f, desks, inside) => {
  const free = [...desks];
  let teacher = false;
  for (const s of f.seats) {
    if (!inside(s)) continue;
    if (s.teacher && !teacher) {
      sit(s, SHOCKLEY.teacherSeat);
      teacher = true;
      continue;
    }
    const [p] = free.splice(((free.length * 0.618 * (s.i + s.j)) % free.length) | 0, 1);
    if (p) sit(s, p);
  }
  f.spots = [...f.spots.filter(p => !inside(p)), ...[...free, ...(teacher ? [] : [SHOCKLEY.teacherSeat])].map(p => spotOf(p, "c5"))];
};

/** nearer than this to where a chair of the plan stood: that chair */
const AT_CHAIR = 0.45 * M;
const chairGone = (i: number, j: number): boolean => WORKSPACE2E.noChair.some(p => far(i, j, p) < AT_CHAIR);
/** The Work Space's east rows: the plan's chairs stay with who sits on them; a row and a chair of it stand a little elsewhere. */
const workspacePeople: People = (f, places, inside, room) => {
  for (const s of f.seats) {
    if (!inside(s) || !chairGone(s.i, s.j)) continue;
    let near: Place | null = null;
    for (const p of f.spots)
      if (p.kind === "desk" && inside(p) && !chairGone(p.i, p.j) && (!near || far(p.i, p.j, [s.i, s.j]) < far(near.i, near.j, [s.i, s.j]))) near = p;
    if (!near) continue;
    sit(s, near);
    f.spots.splice(f.spots.indexOf(near), 1);
  }
  f.spots = f.spots.filter(p => !(inside(p) && chairGone(p.i, p.j)));
  const chairs = f.objects.filter(o => o.piece === "chair" && !o.placed), sitters = [...f.seats, ...f.spots];
  for (const { at, dy } of WORKSPACE2E.moved) {
    for (const o of chairs) if (far(o.ci, o.cj, at) < AT_CHAIR) o.cj += dy;
    for (const p of sitters) if (far(p.i, p.j, at) < AT_CHAIR) p.j += dy;
  }
  const { from, dx } = WORKSPACE2E.shift;
  for (const o of chairs) if (within([from], o.ci, o.cj)) o.ci += dx;
  for (const p of sitters) if (within([from], p.i, p.j)) p.i += dx;
  f.spots.push(...places.map(p => spotOf(p, room(p.j))));
};

// ---------------------------------------------------------------- the table
const SETUPS: Readonly<Record<FloorNo, readonly Setup[]>> = {
  1: [
    { model: "lecture", rects: [lectureRoom.extra.area], room: "lecture", people: lecturePeople },
    {
      model: "studio",
      rects: [STUDIO.area],
      room: "studio",
      people(f, places, inside, room) {
        f.seats = f.seats.filter(s => !inside(s));
        replaceSpots(f, places, inside, room);
      },
    },
    { model: "library", rects: [LIBRARY.area], room: "library", people: (f, places) => void f.spots.push(...places.map(p => spotOf(p, "library"))) },
    { model: "hopper", rects: [HOPPER.area], room: "meeting" },
    { model: "kitchen", rects: [kitchenRoom.extra.area], room: "kitchen", people: fill("move", "stay") },
    { model: "hack", rects: [HACK.area], room: "general-ln", people: replaceSpots },
  ],
  2: [
    { model: "knuth", rects: [knuthRoom.extra.area], room: "c3", glass: knuthRoom.extra.glassLine },
    {
      model: "shannon",
      rects: shannonRoom.extra.areas,
      room: { north: "c2", south: "hall2-ee", y: shannonRoom.extra.areas[1]![1] },
      glass: shannonRoom.extra.glassLine,
      people(f, _, inside) {
        const { i, j, flip, back } = shannonRoom.extra.teacherSeat;
        for (const p of [...f.seats, ...f.spots]) if (p.teacher && inside(p)) Object.assign(p, { i, j, flip, back });
      },
    },
    { model: "stairs2", rects: [], room: "hall2-st" },
    { model: "bay", rects: [BAY.area], room: { north: "hall2-e", south: "hall2-s", y: 8.93 * M }, people: fill("skip", "stand") },
    { model: "darthvader", rects: [DARTHVADER.area], room: "m2" },
    { model: "sirius", rects: [SIRIUS.area], room: "m3", people: fill("skip", "stand") },
    { model: "proxima", rects: [PROXIMA.area], room: "m1", people: fill("move", "stand") },
    { model: "turing", rects: [TURING.area], room: "c4" },
    { model: "shockley", rects: [SHOCKLEY.area], room: "c5", people: shockleyPeople },
    { model: "workspace2e", rects: [WORKSPACE2E.area], room: "staff", chairGoes: chairGone, people: workspacePeople },
    { model: "workspace2w", rects: [WORKSPACE2W.area], room: "staff", chairGoes: () => false },
  ],
};

export function setUpRooms(f: Draft): void {
  for (const s of SETUPS[f.n]) {
    const model = modelOf(s.model), { room: r, chairGoes, glass } = s, room: RoomOf = typeof r === "string" ? () => r : j => (j < r.y ? r.north : r.south);
    f.objects = f.objects.filter(o => o.wallLike || o.glass || !o.drawn || o.placed || !within(s.rects, o.ci, o.cj) || (!!chairGoes && o.piece === "chair" && !chairGoes(o.ci, o.cj)));
    f.objects.push(...model.chairs.map(c => chairOf(c, room(c.j))), ...model.blocks.map(b => blockOf(s.model, room((b[1] + b[3]) / 2), b)));
    if (glass)
      for (const o of f.objects) {
        const [across, along] = glass.ax ? [o.cj, o.ci] : [o.ci, o.cj];
        if (o.glass && !o.placed && Math.abs(across - glass.c) < 0.15 * M && along > glass.lo && along < glass.hi) o.drawn = false;
      }
    s.people?.(f, model.places, p => within(s.rects, p.i, p.j), room);
  }
}

/** The Staff Only rooms: nothing inside, no places, and the whole room keeps people out. */
export function closeRooms(f: Draft): void {
  const shut = f.rooms.filter(r => r.closed), rects = shut.map((r): Rect => [r.i0, r.j0, r.i0 + r.w, r.j0 + r.d]);
  f.objects = f.objects.filter(o => o.wallLike || o.glass || !within(rects, o.ci, o.cj));
  f.seats = f.seats.filter(p => !within(rects, p.i, p.j));
  f.spots = f.spots.filter(p => !within(rects, p.i, p.j));
  shut.forEach((r, k) => f.objects.push(blockOf("closed", r.id, rects[k]!)));
}
