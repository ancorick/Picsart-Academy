// A floor made anew by the editor, with its people on it: whoever sits or stands stays, if the place is still there;
// those on their way find a new one to the same place; the others walk on from where they are. Nobody is moved, and who is
// at which lesson stays as it was.
import type { FloorModel } from "../office/types";
import { roomAt } from "./grid";
import { FloorPlaces } from "./places";
import { postOf } from "./roster";
import { SPEED, type Soul, type World, stop } from "./state";
import { poseOf, setOff } from "./walk";

export function rebuild(w: World, L: FloorModel): void {
  const f = w.floors[L.n],
    walkers: Soul[] = [];
  f.L = L;
  f.places = new FloorPlaces(L, L.n);
  for (const p of f.robots) {
    p.room = roomAt(L, p.now.i, p.now.j)?.id ?? p.room;
    if (p.gone) continue;
    const old = p.place,
      wasPost = !!old && old === p.post;
    if (p.post) p.post = postOf(f);
    // (about to take the stairs: they stand at the same end of them)
    if (p.next) {
      p.place = f.places.stairs;
      continue;
    }
    if (p.moving) {
      walkers.push(p);
      continue;
    }
    p.place = p.sitAt = null;
    const at = wasPost ? p.post : old && f.places.again(old);
    if (at && at.by < 0) {
      f.places.hold(p, at);
      // (a hair's breadth away at most: again())
      p.now.i = at.i;
      p.now.j = at.j;
      if (at.kind === "desk") p.sitAt = at;
    } else {
      stop(p);
      p.wait = 0;
    }
    p.now.z = L.heightAt(p.now.i, p.now.j);
    p.now.pose = poseOf(p);
  }
  for (const p of walkers) {
    const { trip, called, turnBack } = p,
      old = p.place,
      at = old?.stay ? p.post : old && f.places.again(old);
    p.place = null;
    if (at && at.by < 0 && setOff(w, f, p, at, p.speed / SPEED, p.why)) {
      p.trip = trip;
      p.called = called;
      p.turnBack = turnBack;
    } else {
      stop(p);
      p.wait = 0;
      p.now.pose = poseOf(p);
    }
  }
  w.dirty = true;
  w.version++;
}
