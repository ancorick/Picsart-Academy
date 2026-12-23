// Walking: setting off, a step of the way, the side one turns to and the moment of the step, sitting along a bench; and
// the body to draw between two steps.
import type { FloorNo } from "../config/types";
import { roomAt } from "./grid";
import { DT, type FloorState, SPEED, STAND, type Soul, type Spot, type World, WORK, SIT, near, facing } from "./state";
import { PAUSE, CUP, between, copyBody, roomName, say, shift, snap, stop } from "./state";
import { STEP_MS } from "./clock";
import { type Body, POSE, type Pose, type Why } from "./types";

/** tiles of floor in a cycle of the eight walk pictures (two steps); one sets off as the feet pass each other */
export const STRIDE = (0.8 * 181.3 * 80.625) / 465 / (30 * Math.SQRT2);
/** walking, they turn to a new way over about so many tiles */
const TURN = 0.16;
/** standing, an eighth of a turn in 70 ms */
const STAND_TURN = ((Math.PI / 4) * STEP_MS) / 70;

export function poseOf(p: Soul): Pose {
  if (p.gone) return POSE.out;
  if (p.moving) return p.bench >= 0 ? POSE.slide : POSE.walk;
  if (p.sitAt) return p.sitAt.sofa ? POSE.sofa : POSE.sit;
  return p.cup ? POSE.cup : POSE.stand;
}

/** The bench under a point: a place in its middle is come to along the bench itself, sitting. */
function benchAt(f: FloorState, i: number, j: number): number {
  const all = f.L.benches;
  for (let k = 0; k < all.length; k++) {
    const r = all[k]!.rect;
    if (i > r[0] && i < r[2] && j > r[1] && j < r[3]) return k;
  }
  return -1;
}
function onBench(f: FloorState, p: Soul): void {
  p.bench = benchAt(f, p.now.i, p.now.j);
  if (p.bench >= 0) p.now.way = facing(f.L.benches[p.bench]!);
  // (it sets off anew from the moment its feet pass each other, the nearest to standing)
  else if (p.now.pose !== POSE.walk) p.now.gone = STRIDE / 4;
}

/** Sends a person to a place; false, and nothing changed, if there is no way there. */
export function setOff(w: World, f: FloorState, p: Soul, to: Spot, speed: number, why: Why): boolean {
  const b = p.now,
    at = p.place,
    from = !p.moving && at && at.i === b.i && at.j === b.j ? at.cell : -1;
  if (!w.finder.find(f.places.grid, b.i, b.j, to.i, to.j, from, to.cell)) return false;
  const { pts, n } = w.finder;
  if (p.path.length < n * 2) p.path = new Float64Array(Math.max(n * 2, p.path.length * 2));
  for (let k = 0; k < n * 2; k++) p.path[k] = pts[k]!;
  f.places.hold(p, to);
  stop(p);
  p.pathN = n;
  p.pathRev++;
  p.speed = SPEED * speed;
  p.why = why;
  p.moving = true;
  onBench(f, p);
  b.pose = poseOf(p);
  return true;
}

/** Turns the way a piece of the walk goes, d tiles long. */
export function turnTo(b: Body, to: number, d: number): void {
  b.way = near(b.way + near(to - b.way) * (1 - Math.exp(-d / TURN)));
}

/** A step of the way; true: they are there. */
export function walk(w: World, f: FloorState, p: Soul): boolean {
  const b = p.now,
    path = p.path;
  let left = p.speed * DT;
  while (left > 0 && p.pathAt < p.pathN) {
    const ti = path[p.pathAt * 2]!,
      tj = path[p.pathAt * 2 + 1]!,
      di = ti - b.i,
      dj = tj - b.j,
      d = Math.sqrt(di * di + dj * dj),
      go = Math.min(d, left);
    if (go > 1e-5) {
      if (p.bench < 0) turnTo(b, Math.atan2(dj, di), go);
      b.gone += go;
    }
    if (d <= left) {
      // (exactly there: a person at a place is at its very point)
      b.i = ti;
      b.j = tj;
      p.pathAt++;
      left -= d;
    } else {
      b.i += (di / d) * left;
      b.j += (dj / d) * left;
      left = 0;
    }
  }
  b.z = f.L.heightAt(b.i, b.j);
  const r = roomAt(f.L, b.i, b.j);
  if (r && r.id !== p.room) {
    const from = roomName(f.L, p.room);
    if (!p.worker && r.name !== from) say(w, f.n, "move", p, from, r.name, p.why || "walk");
    p.room = r.id;
  }
  onBench(f, p);
  b.pose = poseOf(p);
  return p.pathAt >= p.pathN;
}

/** a cup in hand: always at a coffee point or in a kitchen, elsewhere now and then */
const cupAt = (w: World, p: Soul, at: Spot): boolean =>
  !p.worker && !p.lesson && at.kind !== "desk" && (at.kind === "coffee" || /kitchen/i.test(at.name) || w.rng() < CUP);
/** Sits or stands at the place they hold, from now on. */
export function settleAt(w: World, p: Soul, at: Spot): void {
  p.moving = false;
  p.bench = -1;
  p.sitAt = at.kind === "desk" ? at : null;
  p.wait = between(w.rng, p.worker ? WORK : p.sitAt ? SIT : STAND);
  p.cup = cupAt(w, p, at);
  if (p.sitAt) p.now.way = facing(at);
  p.now.pose = poseOf(p);
}
/** Standing before a class, or a resident at their place, they turn round to it side by side; others stay as they came. */
export function turnRound(p: Soul): void {
  const at = p.place;
  if (p.moving || !at || !(at.front || at.stay)) return;
  const by = near(facing(at) - p.now.way);
  if (by) p.now.way = near(p.now.way + Math.max(-STAND_TURN, Math.min(STAND_TURN, by)));
}

/** Puts somebody at a place at once. Only while nobody is seen, or for one who was not there at all. */
export function put(w: World, f: FloorState, p: Soul, at: Spot): void {
  const b = p.now;
  moveTo(w, p, f.n);
  f.places.hold(p, at);
  stop(p);
  p.gone = false;
  b.i = at.i;
  b.j = at.j;
  b.z = f.L.heightAt(at.i, at.j);
  b.s = 0;
  p.room = at.room;
  settleAt(w, p, at);
  if (at.front || at.stay) b.way = facing(at);
  if (p.lesson) p.wait = p.lessonTeacher ? between(w.rng, PAUSE) : 2;
  snap(p);
}
/** On that floor's list now, wherever they were. Not while a floor's people are gone over. */
export function moveTo(w: World, p: Soul, n: FloorNo): void {
  const was = p.gone ? p.of : p.now.floor;
  if (was !== n || !w.floors[n].robots.includes(p)) shift(w, p, was, n);
  p.now.floor = n;
  p.next = "";
}

/**
 * The body to draw between the last two steps, a = 0..1 (the clock's alpha). Where they are goes from the one to the
 * other; what they do is the first one's: every pose begins at the end of a step.
 */
export function bodyAt(p: { readonly was: Body; readonly now: Body }, a: number, out: Body): Body {
  const { was, now } = p;
  copyBody(was, out);
  out.i += (now.i - was.i) * a;
  out.j += (now.j - was.j) * a;
  out.z += (now.z - was.z) * a;
  out.s += (now.s - was.s) * a;
  out.gone += (now.gone - was.gone) * a;
  if (now.way !== was.way) out.way += near(now.way - was.way) * a;
  return out;
}
