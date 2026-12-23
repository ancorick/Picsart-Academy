// People between the floors: on to the flight, along it, off it; out of the building at the main door and in again. One
// person all the way: an absent student of the second floor walks down, across the first floor and out, and stays the
// second floor's (`of`); whoever takes the stairs on their own or called becomes the other floor's.
import { tr } from "../config/lang";
import type { FloorNo } from "../config/types";
import { roomAt } from "./grid";
import { FOOT, RUN_TILES, SLOPE, TOP, endOf, flightPoint, stairsEnd } from "./stairs";
import { DT, SPEED, type Soul, type World, between, otherFloor, roomName, say, shift, stop } from "./state";
import { POSE } from "./types";
import { moveTo, turnTo } from "./walk";

/** the pace on the steps, and of those in a hurry */
const CLIMB = 0.85,
  HURRY = 2.2;
/** off the flight they look about for so long, seconds */
const LANDED = [0, 0.4] as const;

/** At the stairs' end, about to go on along the flight: what the logs say of it. */
export function toFlight(w: World, p: Soul): void {
  const n = p.now.floor as FloorNo,
    from = roomName(w.floors[n].L, p.room) || tr("{0} этаж", n);
  p.next = "board";
  if (p.absent) say(w, n, "out", p, from, "", p.yields ? "home" : "absent");
  else say(w, n, "move", p, from, tr("лестница, на {0} этаж", otherFloor(n)), p.called ? "lesson" : p.of === n ? "walk" : "absent");
}

/** On to the flight, or off it on to a floor: the first thing of a step, from the very point the last one ended at. */
export function cross(w: World, p: Soul): void {
  const b = p.now;
  if (p.next === "board") {
    const n = b.floor as FloorNo;
    shift(w, p, n, 0);
    p.hurry = p.called || p.absent || p.of !== n;
    p.moves = p.of === n && !p.absent;
    if (p.moves) p.of = otherFloor(n);
    p.dir = n === 1 ? 1 : -1;
    p.rate = (SPEED * (p.hurry ? HURRY : CLIMB)) / SLOPE;
    w.floors[n].places.release(p);
    stop(p);
    p.moving = true;
    p.room = "";
    b.floor = 0;
    b.s = endOf(n);
    flightPoint(b.s, false, b);
    b.pose = POSE.walk;
  } else {
    const n: FloorNo = p.dir > 0 ? 2 : 1,
      at = stairsEnd(n),
      f = w.floors[n];
    shift(w, p, 0, n);
    stop(p);
    b.floor = n;
    b.i = at.i;
    b.j = at.j;
    b.z = f.L.heightAt(at.i, at.j);
    b.s = 0;
    p.room = roomAt(f.L, at.i, at.j)?.id ?? "";
    // (called to a lesson, absent, or on the way back to the stairs: on at once)
    const on = p.absent || p.of !== n || (p.hurry && p.moves);
    p.wait = on ? 0 : between(w.rng, LANDED);
    p.leaving = p.hurry && p.moves;
    if (p.moves) w.dirty = true;
    p.moves = false;
  }
  p.next = "";
}

/** A step of those on the flight. */
export function climb(w: World): void {
  for (const p of w.flyers) {
    if (p.next) continue;
    const b = p.now,
      was = b.s;
    b.s = Math.max(FOOT, Math.min(TOP, was + p.dir * p.rate * DT));
    flightPoint(b.s, false, b);
    const d = Math.abs(b.s - was) * RUN_TILES;
    b.gone += d;
    turnTo(b, p.dir > 0 ? -Math.PI / 2 : Math.PI / 2, d);
    if (b.s === FOOT || b.s === TOP) p.next = "land";
  }
}

/** Out of the building: nobody sees them any more, wherever they are. */
export function vanish(w: World, p: Soul): void {
  const { floor } = p.now;
  if (floor) w.floors[floor].places.release(p);
  stop(p);
  if (floor !== p.of) shift(w, p, floor, p.of);
  p.now.floor = p.of;
  p.gone = true;
  p.next = "";
  w.version++;
  p.now.pose = POSE.out;
}
/** In at the main door, back from having been away. */
export function comeIn(w: World, p: Soul): void {
  const f = w.floors[1],
    { door } = f.places;
  p.next = "";
  if (!door) return;
  atDoor(w, p);
  p.wait = 0;
  say(w, 1, "in", p, "", roomName(f.L, p.room), "");
}
export function atDoor(w: World, p: Soul): void {
  const f = w.floors[1],
    door = f.places.door!,
    b = p.now;
  moveTo(w, p, 1);
  stop(p);
  p.gone = false;
  w.version++;
  p.place = p.sitAt = null;
  p.room = door.room;
  b.i = door.i;
  b.j = door.j;
  b.z = f.L.heightAt(door.i, door.j);
  b.s = 0;
  b.pose = POSE.stand;
}
