// Where to next: a free place anywhere on the floor, a worker's next spot, the teacher's in front of the class, a place
// at a lesson. The lists gone over are kept and used again: a choice makes nothing new.
import type { Spot, FloorState, Soul, World } from "./state";
import { APART, apart } from "./state";
import { M } from "../config/types";
import type { Rng } from "./rng";

/** so many of the places chosen are chairs */
const SIT_SHARE = 0.8;
/** places looked at for one choice, a worker's */
const DRAWS = 8,
  WORKER_DRAWS = 6;
/** a place so many tiles away counts as much worse as a room full to the last chair */
const FAR = 160;
/** one does not stand right beside somebody standing, tiles */
const BESIDE = 1.4 * M;
/** two spots nearer than this are one place */
const SAME = 0.6;

const some: Spot[] = [],
  fewer: Spot[] = [];
const oneOf = (rng: Rng, list: readonly Spot[]): Spot | null => list[Math.floor(rng() * list.length)] ?? null;

/** the room named after a teacher of this floor, theirs between lessons */
export function homeOf(f: FloorState, p: Soul): string | null {
  for (const [room, who] of f.homes) if (who === p) return room;
  return null;
}
const isFree = (q: Spot, p: Soul): boolean => q.by < 0 || q.by === p.uid;
/** nobody stands on a spot of open floor (a worker, somebody at a lesson) that is this place too */
const isClear = (f: FloorState, q: Spot): boolean => q.kind === "desk" || !f.places.crowded(q.i, q.j, SAME);

/**
 * A free place to wander to: anywhere but a room with a lesson on or somebody's own; a teacher keeps out of the
 * classrooms too. Of a handful picked at random the one in the emptiest room, near rather than far, not right beside
 * somebody standing: so people spread over the rooms instead of gathering in the hall they all pass through.
 */
export function wanderPlace(w: World, f: FloorState, p: Soul): Spot | null {
  if (p.worker) return workerPlace(w, f, p);
  const { places } = f,
    home = homeOf(f, p);
  if (home && !f.live.has(home)) {
    some.length = 0;
    for (const q of places.list) if (q.name === home && isFree(q, p) && q !== p.place && isClear(f, q)) some.push(q);
    if (some.length) return oneOf(w.rng, some);
  }
  some.length = 0;
  for (const q of places.list) if (mayWander(f, p, q)) some.push(q);
  if (!some.length) return null;
  const sit = w.rng() < SIT_SHARE;
  fewer.length = 0;
  for (const q of some) if ((q.kind === "desk") === sit) fewer.push(q);
  const list = fewer.length ? fewer : some;
  let best: Spot | null = null,
    least = Infinity;
  for (let k = 0; k < DRAWS; k++) {
    const q = oneOf(w.rng, list)!,
      held = places.heldIn(q.name),
      // (a worker on the open floor right before a bench: nobody sits down into them)
      taken = q.kind === "desk" && places.crowded(q.i, q.j, SAME, true);
    let s = (taken ? Infinity : 0) + held.length / places.sizeOf(q.name) + apart(q, p.now) / FAR + w.rng() * 0.08;
    if (q.kind !== "desk")
      for (const o of held)
        if (o.kind !== "desk" && o.room === q.room && apart(o, q) < BESIDE) {
          s += 0.5;
          break;
        }
    if (s < least) {
      least = s;
      best = q;
    }
  }
  return best;
}
function mayWander(f: FloorState, p: Soul, q: Spot): boolean {
  if (q.by >= 0 || q.teacher || q.shut || f.live.has(q.name) || (p.teacher && f.places.isClass(q.room))) return false;
  const owner = f.homes.get(q.name);
  return (!owner || owner === p) && isClear(f, q);
}
/** The nearest place one may wander to: for who came to a lesson and found no room in it. */
export function nearestPlace(f: FloorState, p: Soul): Spot | null {
  let best: Spot | null = null,
    least = Infinity;
  for (const q of f.places.list) {
    const d = apart(q, p.now);
    if (d >= least || !mayWander(f, p, q)) continue;
    least = d;
    best = q;
  }
  return best;
}

/** A worker's next stop: open floor in any room without a lesson, nobody's place. */
export function workerPlace(w: World, f: FloorState, p: Soul): Spot | null {
  const { rooms, shut } = f.places,
    open = (name: string): boolean => !f.live.has(name) && !shut.has(name);
  let n = 0;
  for (const name of rooms) if (open(name)) n++;
  let best: Spot | null = null,
    least = Infinity;
  for (let k = 0; k < WORKER_DRAWS && n; k++) {
    let at = Math.floor(w.rng() * n),
      room = "";
    for (const name of rooms)
      if (open(name) && at-- === 0) {
        room = name;
        break;
      }
    const c = oneOf(w.rng, f.places.roomFloor(room));
    if (!c || c === p.place || f.places.crowded(c.i, c.j, APART)) continue;
    const s = apart(c, p.now) / FAR + w.rng() * 0.3;
    if (s < least) {
      least = s;
      best = c;
    }
  }
  return best;
}

/** farther than d from everybody's place in the room (own: whose place there does not count) */
function clearOf(held: readonly Spot[], c: Spot, d: number, own = -1): boolean {
  for (const q of held) if (q.by !== own && apart(q, c) <= d) return false;
  return true;
}
/** The next stop of a teacher in front of the class: not right where they stand. */
export function frontPlace(w: World, f: FloorState, p: Soul, room: string): Spot | null {
  const held = f.places.heldIn(room);
  // (little of it clear: a step or two)
  for (const off of [1.2 * M, 0.5 * M]) {
    some.length = 0;
    for (const c of f.places.front(room)) if (apart(c, p.now) > off && clearOf(held, c, APART, p.uid)) some.push(c);
    if (some.length) return oneOf(w.rng, some);
  }
  return null;
}
/** The teacher's desk of a room, if it is free or theirs. */
export function teacherDesk(f: FloorState, p: Soul, room: string): Spot | null {
  for (const q of f.places.list) if (q.teacher && q.name === room && isFree(q, p)) return q;
  return null;
}

/** A free chair of the class: for who came when there was none. */
export function freeDesk(w: World, f: FloorState, p: Soul, room: string): Spot | null {
  some.length = 0;
  for (const q of f.places.list) if (q.name === room && q.kind === "desk" && !q.teacher && isFree(q, p)) some.push(q);
  return some.length ? oneOf(w.rng, some) : null;
}
/** Where somebody at a lesson goes in its room; null: no room for them. */
export function lessonPlace(w: World, f: FloorState, p: Soul, room: string): Spot | null {
  const { places } = f,
    held = places.heldIn(room);
  if (p.lessonTeacher) {
    const own = teacherDesk(f, p, room);
    if (own && (w.rng() < 0.35 || !places.front(room).length)) return own;
    const front = frontPlace(w, f, p, room) ?? own;
    if (front) return front;
    if (p.place?.name === room) return p.place;
    some.length = 0;
    for (const q of places.list)
      if (q.name === room && q.kind !== "desk" && isFree(q, p) && clearOf(held, q, APART, p.uid)) some.push(q);
    if (some.length) return oneOf(w.rng, some);
  } else {
    const desk = freeDesk(w, f, p, room);
    if (desk) return desk;
  }
  // no chair left: on the room's floor, away from the others and from the teacher; out of the
  // strip before the class too, where the teacher walks about, while there is other floor
  const front = p.lessonTeacher ? NONE : places.front(room);
  let far: Spot | null = null,
    most = -1;
  some.length = 0;
  for (const c of places.roomFloor(room)) {
    if (!clearOf(held, c, APART, p.uid)) continue;
    let d = Infinity;
    for (const q of front) d = Math.min(d, apart(q, c));
    if (d > APART) some.push(c);
    if (d > most) {
      most = d;
      far = c;
    }
  }
  return some.length ? oneOf(w.rng, some) : far;
}
const NONE: readonly Spot[] = [];
