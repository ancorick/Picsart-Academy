// The people the site's visitors made: one's own, at most one here, and those of the others, let in by the office's
// service. They live as anybody, only no lesson takes them but
// one they give: the schedule's teacher is whoever made themselves under that name (lessons.ts). Added while people look they come in at
// the main door, the others' one after another; before that they are somewhere inside.
// One of the staff who made themselves is not there twice: the office's one of that name puts on what they chose, and
// lives on as before.
import { GUEST_COLOR, ME_COLOR } from "../config/people";
import { FLOORS } from "../config/types";
import { nameKey } from "../config/words";
import { wanderPlace } from "./choose";
import { atDoor } from "./flight";
import { newVisitor } from "./people";
import { between, isVisitors, rename, roomName, say, snap, type Soul, type World } from "./state";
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
function dress(w: World, p: Soul, own: Own): void {
  const { person, wear } = own;
  if (p.own?.person === person && p.teacher === !!own.teacher && p.wear.join() === wear.join()) return;
  p.own = { ...own, wear: [...wear] };
  p.teacher = !!own.teacher;
  if (isVisitors(p)) p.person = p.plain = person;
  p.wear = p.own.wear;
  w.version++;
}
const paint = (p: Soul): void => void (p.color = p.me ? ME_COLOR : isVisitors(p) ? GUEST_COLOR : p.hue);

/** The name the office itself has for them. */
const officeName = (p: Soul): string => nameKey(p.staff?.name ?? "");
/** The office's own one of this name, nobody's yet. */
function sameName(w: World, person: string): Soul | undefined {
  const key = nameKey(person);
  return key ? w.people.find((p) => !p.own && officeName(p) === key) : undefined;
}
function claim(w: World, p: Soul, own: Own, me: boolean): Soul {
  p.me = me;
  p.guest = own.id ?? "";
  dress(w, p, own);
  paint(p);
  return p;
}
/** Nobody's again: in the clothes and the colour the office gave them. */
function release(w: World, p: Soul): void {
  p.me = false;
  p.guest = "";
  p.own = null;
  p.teacher = false;
  paint(p);
  rename(p);
  w.version++;
}
/** After names changed, the office's or the visitors': who is one and the same becomes one, who is not any more two. */
export function meet(w: World): void {
  for (const p of [...w.people]) {
    const { own, me } = p;
    if (!own) continue;
    if (!isVisitors(p)) {
      if (officeName(p) === nameKey(own.person)) continue;
      release(w, p);
      add(w, own, me, w.seen);
      continue;
    }
    const same = sameName(w, own.person);
    if (!same) continue;
    remove(w, p);
    claim(w, same, own, me);
  }
}
function add(w: World, own: Own, me: boolean, byDoor: boolean): Soul {
  const same = sameName(w, own.person);
  if (same) return claim(w, same, own, me);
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
  if (!isVisitors(p)) return release(w, p);
  if (p.lessonId) w.dirty = true;
  const { floor } = p.now,
    list = floor ? w.floors[floor].robots : w.flyers;
  if (floor) w.floors[floor].places.release(p);
  list.splice(list.indexOf(p), 1);
  w.people.splice(w.people.indexOf(p), 1);
  p.gone = true; // (whoever still looks at them sees it)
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
  dress(w, there, own);
  paint(there);
  meet(w);
  return ownOf(w)!;
}
/** One's own is one of the others from now on: another is to be one's own. */
export function freeOwn(w: World): void {
  const p = ownOf(w);
  if (!p) return;
  if (!p.guest) return remove(w, p); // (nobody else knows of them)
  p.me = false;
  paint(p);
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
    else if (w.seen && !sameName(w, g.person)) w.coming.push(g);
    else add(w, g, false, false);
  }
  meet(w);
}
/** Every step: the next of those who wait at the door. true: somebody came. */
export function letIn(w: World): boolean {
  if (!w.coming.length || w.time < w.doorAt) return false;
  add(w, w.coming.shift()!, false, true);
  return true;
}
