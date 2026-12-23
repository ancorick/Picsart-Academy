// A person's turn in a step: they walk on, or wait, or it is time to go somewhere else. A few ways are looked for on a
// floor in a step (starts): whoever comes after them asks again in the next.
import { freeDesk, frontPlace, homeOf, lessonPlace, nearestPlace, teacherDesk, wanderPlace } from "./choose";
import { toFlight } from "./flight";
import { AT_DESK, DT, type FloorState, MAX_STARTS, PACE, PAUSE, RUSH, type Soul, type Spot, type World } from "./state";
import { between, isGuest, isVisitors, mayTravel, roomName, say, stop } from "./state";
import type { Why } from "./types";
import { poseOf, setOff, settleAt, turnRound, walk } from "./walk";

/** the chance of a trip to the other floor whenever somebody free chooses */
const TRIP = 0.035;
/** the floors stay within so many people of what they began with */
const DRIFT = 5;
/** people on the flight a free trip waits for */
const ON_FLIGHT = 3;
/** who has no room at their lesson asks again so often, seconds */
const NO_ROOM = 5;

export function stepFloor(w: World, f: FloorState): void {
  const { robots } = f,
    n = robots.length;
  w.starts = MAX_STARTS;
  if (!n) return;
  f.turn = (f.turn + 1) % n;
  for (let k = 0; k < n; k++) {
    const p = robots[(f.turn + k) % n]!;
    if (p.next) continue;
    turn(w, f, p);
    if (!p.moving && !p.gone) p.now.pose = poseOf(p);
  }
}

function turn(w: World, f: FloorState, p: Soul): void {
  if (p.gone) {
    // (absent: away while marked so; then in at the main door, once the lists are not gone over)
    if (!p.absent) p.next = "in";
    return;
  }
  if (p.moving && !(p.turnBack && w.starts > 0)) {
    if (walk(w, f, p)) arrive(w, f, p);
    return;
  }
  const walking = p.moving;
  if (p.turnBack) {
    p.turnBack = false;
    p.wait = 0;
  }
  turnRound(p);
  decide(w, f, p);
  // (turned round on their way: no step is lost standing)
  if (walking && p.moving && !p.next && walk(w, f, p)) arrive(w, f, p);
}

/** Somebody whose way or wait is over: where to now. */
function decide(w: World, f: FloorState, p: Soul): void {
  if (p.post && !p.absent && p.lesson === null) {
    // (a resident: there for good)
    if (p.place === p.post && !p.moving) return;
    if (!ready(w, p)) return;
    if (!start(w, f, p, p.post, 1, "walk")) p.wait = 2;
    return;
  }
  // a teacher in a classroom with no lesson of theirs there goes out soon
  if (p.lesson === null && p.teacher && p.place && f.places.isClass(p.place.room) && p.wait > 1) {
    p.wait = 0.3 + w.rng();
    p.leaving = true;
  }
  if (!ready(w, p)) return;
  if (p.absent) leave(w, f, p);
  else if (p.of !== f.n) goBack(w, f, p);
  else if (p.lesson !== null) attend(w, f, p, p.lesson);
  else wander(w, f, p);
}
function ready(w: World, p: Soul): boolean {
  p.wait -= DT;
  return p.wait <= 0 && w.starts > 0;
}
/** One way of this step is spent on it, found or not. */
function start(w: World, f: FloorState, p: Soul, to: Spot | null, speed: number, why: Why): boolean {
  w.starts--;
  return !!to && setOff(w, f, p, to, speed, why);
}
const later = (w: World, p: Soul): void => {
  p.wait = 1 + w.rng() * 2;
};
/** To the stairs, to go on along the flight. */
export function toStairs(w: World, f: FloorState, p: Soul, speed: number, why: Why, called = false): boolean {
  if (!start(w, f, p, f.places.stairs, speed, why)) return false;
  p.trip = true;
  p.called = called;
  return true;
}

/** Absent: out of the building, hurrying; of the second floor, down the stairs first. */
function leave(w: World, f: FloorState, p: Soul): void {
  const out = f.n === 1 ? f.places.door : f.places.stairs;
  // (no way out at all: gone as the step ends, the floor's list is being gone over)
  if (!out) p.next = "away";
  else if (f.n === 1 ? !start(w, f, p, out, RUSH, "absent") : !toStairs(w, f, p, RUSH, "absent")) later(w, p);
}
/** Not on their own floor (the mark taken back): up the stairs again. No way there: they are this floor's now. */
function goBack(w: World, f: FloorState, p: Soul): void {
  if (toStairs(w, f, p, RUSH, "absent")) return;
  p.of = f.n;
  p.lesson = null;
  p.lessonId = "";
  w.dirty = true;
  w.version++;
}

function attend(w: World, f: FloorState, p: Soul, room: string): void {
  p.fresh = false;
  // (the strip before the class is its teacher's: who gave the last lesson and is a student at this one leaves it)
  const there = !p.moving && p.place?.name === room && (p.lessonTeacher || !p.place.front);
  if (there && p.lessonTeacher) {
    // on to another spot in front of the class, now and then a while at their desk
    const own = p.sitAt ? null : teacherDesk(f, p, room),
      to = own && w.rng() < 0.2 ? own : frontPlace(w, f, p, room);
    if (!to) p.wait = 5;
    else if (!start(w, f, p, to, PACE, "walk")) later(w, p);
    return;
  }
  if (there) {
    p.wait = 2;
    // (they came while the group before them was still getting up: a chair is free now)
    const desk = p.sitAt ? null : freeDesk(w, f, p, room);
    if (desk) start(w, f, p, desk, 1, "lesson");
    return;
  }
  const to = lessonPlace(w, f, p, room);
  if (to) {
    if (!start(w, f, p, to, RUSH, "lesson")) later(w, p);
    return;
  }
  // no room for one more: they stay where they are, out of everybody's way, at a place of their own, and ask again
  p.wait = NO_ROOM;
  if (!p.place || p.place.front || f.live.has(p.place.name)) start(w, f, p, nearestPlace(f, p), RUSH, "lesson");
}

function wander(w: World, f: FloorState, p: Soul): void {
  let speed = 1,
    why: Why = "walk";
  // out of a room with a lesson on at once, otherwise when they have sat or stood long enough
  if (p.leaving || f.live.has(p.place ? p.place.name : roomName(f.L, p.room))) {
    speed = RUSH;
    why = p.leaving ? "lesson-end" : "clear";
  }
  p.leaving = false;
  // (a teacher of the other floor goes home after their lesson, or after a while here, not as soon as they came)
  const guest = isGuest(p),
    home = guest && !p.fresh;
  p.fresh = false;
  if (f.places.stairs && mayTravel(p) && (home || (!guest && !homeOf(f, p) && w.rng() < TRIP && mayLeave(w, f, p)))) {
    if (!toStairs(w, f, p, speed, why)) later(w, p);
  } else if (!start(w, f, p, wanderPlace(w, f, p), speed, why)) later(w, p);
}
/** A trip only while the floors stay about as full as they began, and the flight is not crowded. The visitors' people
 * are not among those counted: with many of them a floor would lose its own. */
function mayLeave(w: World, f: FloorState, who: Soul): boolean {
  if (w.flyers.length >= ON_FLIGHT) return false;
  if (isVisitors(who)) return true;
  let stay = 0;
  for (const p of f.robots) if (!isVisitors(p)) stay++;
  for (const p of w.flyers) if ((p.dir > 0 ? 1 : 2) === f.n && !isVisitors(p)) stay--;
  return stay > f.began - DRIFT;
}

/** The end of a way: they sit down or stand there; at the door or the stairs they go on. */
function arrive(w: World, f: FloorState, p: Soul): void {
  const at = p.place;
  if (!at || at.exit || at.stairs) {
    if (at?.exit && p.absent) {
      say(w, f.n, "out", p, roomName(f.L, p.room), "", p.yields ? "home" : "absent");
      p.next = "away";
      return;
    }
    if (at?.stairs && p.trip && (p.absent || p.of !== f.n || mayTravel(p))) {
      toFlight(w, p);
      return;
    }
    // (not wanted there any more: it is nobody's place to stand, they choose at once)
    f.places.release(p);
    stop(p);
    p.wait = 0;
    return;
  }
  settleAt(w, p, at);
  if (p.lesson !== null) {
    if (at.name !== p.lesson) p.wait = NO_ROOM;
    else if (p.lessonTeacher) p.wait = between(w.rng, p.sitAt ? AT_DESK : PAUSE);
    else if (!p.sitAt) p.wait = 2;
  }
  // (came in just as a lesson began there: goes out)
  else if (f.live.has(at.name)) p.wait = w.rng() * 2;
}
