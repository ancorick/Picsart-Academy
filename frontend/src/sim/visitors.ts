// The people the site's visitors made: one's own, at most one here, and those of the others, let in by the office's
// service. They live as anybody, only no lesson, post or trip to one takes them. Added while people look they come in at
// the main door, the others' one after another; before that they are somewhere inside.
import { GUEST_COLOR, ME_COLOR } from "../config/people";
import { FLOORS } from "../config/types";
import { wanderPlace } from "./choose";
import { atDoor } from "./flight";
import { newVisitor } from "./people";
import { between, roomName, say, snap, type Soul, type World } from "./state";
import type { Guest, Own } from "./types";
import { put } from "./walk";

/** ms between two who come in at the door: they do not walk in one another */
const DOOR_MS = 1500;

export const ownOf = (w: World): Soul | null => w.people.find((p) => p.me) ?? null;
const byId = (w: World, id: string): Soul | undefined => (id ? w.people.find((p) => p.guest === id) : undefined);

/** The least number nobody has: whoever left has let go of theirs. */
function freeUid({ people }: World): number {
  const taken = new Set(people.map((p) => p.uid));
  let uid = 0;
  while (taken.has(uid)) uid++;
  return uid;
}
export function dress(w: World, p: Soul, { person, wear }: Own): void {
  if (p.person === person && p.wear.join() === wear.join()) return;
  p.person = p.plain = person;
  p.wear = [...wear];
  w.version++;
}
function add(w: World, own: Own, me: boolean, byDoor: boolean): Soul {
  const p = newVisitor(freeUid(w), own, me),
    door = w.floors[1].places.door;
  // (the others' are on both floors from the start, each always on the same)
  if (!me && !byDoor) p.of = FLOORS[p.id.charCodeAt(p.id.length - 1) % 2]!;
  const f = w.floors[p.of];
  w.people.push(p);
  p.now.floor = p.of;
  const at = byDoor && door ? null : wanderPlace(w, f, p);
  if (at) put(w, f, p, at);
  else {
    p.of = p.now.floor = 1;
    w.doorAt = w.time + DOOR_MS;
    atDoor(w, p);
    snap(p);
    p.wait = between(w.rng, [0, 0.4]);
    say(w, 1, "in", p, "", roomName(w.floors[1].L, p.room), "");
  }
  return p;
}
export function remove(w: World, p: Soul): void {
  const { floor } = p.now,
    list = floor ? w.floors[floor].robots : w.flyers;
  if (floor) w.floors[floor].places.release(p);
  list.splice(list.indexOf(p), 1);
  w.people.splice(w.people.indexOf(p), 1);
  w.version++;
}

/** One's own: there already, among the others too, they are dressed where they are. */
export function putOwn(w: World, own: Own, byDoor: boolean): Soul {
  const id = own.id ?? "",
    there = ownOf(w) ?? byId(w, id);
  w.coming = w.coming.filter((g) => g.id !== id);
  if (!there) return add(w, own, true, byDoor);
  there.guest = id;
  there.me = true;
  there.color = ME_COLOR;
  dress(w, there, own);
  return there;
}
/** One's own is one of the others from now on: another is to be one's own. */
export function freeOwn(w: World): void {
  const p = ownOf(w);
  if (!p) return;
  if (!p.guest) return remove(w, p); // (nobody else knows of them)
  p.me = false;
  p.color = GUEST_COLOR;
  w.version++;
}
/** All the others', by the service's ids: who is not among them any more is gone, who is new comes in. */
export function setGuests(w: World, list: readonly Guest[]): void {
  const wanted = new Set(list.map((g) => g.id));
  for (const p of [...w.people]) if (p.guest && !p.me && !wanted.has(p.guest)) remove(w, p);
  w.coming = [];
  for (const g of list) {
    const p = byId(w, g.id);
    if (p?.me) continue;
    if (p) dress(w, p, g);
    else if (w.seen) w.coming.push(g);
    else add(w, g, false, false);
  }
}
/** Every step: the next of those who wait at the door. true: somebody came. */
export function letIn(w: World): boolean {
  if (!w.coming.length || w.time < w.doorAt) return false;
  add(w, w.coming.shift()!, false, true);
  return true;
}
