// The life of the building: everybody on both floors and on the stairs between them, a step of 100 ms at a time, seen or
// not. The commands take effect between two steps; the lessons are dealt as the next one begins.
import { FLOORS, type FloorNo } from "../config/types";
import type { FloorModel } from "../office/types";
import { wanderPlace, workerPlace } from "./choose";
import { STEP_MS } from "./clock";
import { atDoor, climb, comeIn, cross, vanish } from "./flight";
import { roomAt } from "./grid";
import { assign, callOver, setLessons } from "./lessons";
import { PathFinder } from "./path";
import { newMe, populate } from "./people";
import { FloorPlaces } from "./places";
import { rebuild } from "./rebuild";
import { createRng } from "./rng";
import { placeStaff, setTeachers } from "./roster";
import { type FloorState, type Soul, type World, between, copyBody, roomName, say, snap } from "./state";
import { stepFloor } from "./turn";
import type { LifeEvent, OfficeSim, SimOptions } from "./types";
import { put } from "./walk";

/** a floor short of students looks for them on the other so often, the first time a little later */
const CALL_EVERY = 4000,
  CALL_FIRST = 6000;

function newFloor(n: FloorNo, L: FloorModel): FloorState {
  const f: FloorState = {
    n,
    L,
    robots: [],
    live: new Map(),
    places: new FloorPlaces(L, n),
    wanted: new Map(),
    homes: new Map(),
    began: 0,
    turn: 0,
    roomAt: (i, j) => roomAt(f.L, i, j),
  };
  return f;
}

export function createOfficeSim(o: SimOptions): OfficeSim {
  const rng = createRng(o.seed),
    w: World = {
      time: 0,
      version: 0,
      rng,
      finder: new PathFinder(),
      floors: { 1: newFloor(1, o.floors[1]), 2: newFloor(2, o.floors[2]) },
      people: [],
      flyers: [],
      seen: false,
      dirty: false,
      starts: 0,
      staff: [],
      staffShort: false,
      said: [],
    },
    listeners = new Set<(floor: FloorNo, e: LifeEvent) => void>();
  for (const n of FLOORS) populate(w.floors[n], w.people, { rng, wearAll: o.wearAll ?? null, times: o.times ?? 1 });
  for (const p of w.people) {
    const f = w.floors[p.of],
      at = p.worker ? workerPlace(w, f, p) : null;
    if (at) put(w, f, p, at);
  }
  placeStaff(w);

  function tellAll(): void {
    if (!w.said.length) return;
    const all = w.said.splice(0);
    for (const { floor, e } of all) for (const fn of listeners) fn(floor, e);
  }
  const own = (): Soul | null => {
    const last = w.people.at(-1);
    return last?.me ? last : null;
  };
  function dressMe(mine: { person: string; wear: readonly string[] }): void {
    const p = own();
    if (!p) return;
    p.person = p.plain = mine.person;
    p.wear = [...mine.wear];
    w.version++;
  }
  let callAt = CALL_FIRST;

  return {
    get time() {
      return w.time;
    },
    people: w.people,
    floors: w.floors,
    flyers: w.flyers,
    get version() {
      return w.version;
    },
    step() {
      w.time += STEP_MS;
      const { people } = w;
      for (let k = 0; k < people.length; k++) {
        const p = people[k]!;
        if (p.next) cross(w, p);
        copyBody(p.now, p.was);
      }
      if (w.dirty) assign(w);
      stepFloor(w, w.floors[1]);
      stepFloor(w, w.floors[2]);
      climb(w);
      for (let k = 0; k < people.length; k++) {
        const p = people[k]!;
        if (p.next === "away") vanish(w, p);
        else if (p.next === "in") comeIn(w, p);
      }
      if (w.time >= callAt) {
        callAt += CALL_EVERY;
        callOver(w);
        if (w.staffShort) placeStaff(w);
      }
      tellAll();
    },
    seen() {
      // (what was asked before is still put at once)
      if (w.dirty) assign(w);
      w.seen = true;
    },
    setFloor(model) {
      rebuild(w, model);
    },
    setLessons(live) {
      setLessons(w, live);
    },
    setTeachers(t) {
      setTeachers(w, t);
    },
    setStaff(list) {
      w.staff = list.map((p) => ({ ...p }));
      placeStaff(w);
    },
    me: own,
    putMe(mine, byDoor) {
      const there = own();
      if (there) {
        dressMe(mine);
        return there;
      }
      const p = newMe(w.people.length, mine),
        f = w.floors[1];
      w.people.push(p);
      p.now.floor = 1;
      const at = byDoor && f.places.door ? null : wanderPlace(w, f, p);
      if (at) put(w, f, p, at);
      else {
        atDoor(w, p);
        snap(p);
        p.wait = between(rng, [0, 0.4]);
        say(w, 1, "in", p, "", roomName(f.L, p.room), "");
        tellAll();
      }
      return p;
    },
    dressMe,
    removeMe() {
      const p = own();
      if (!p) return;
      const { floor } = p.now,
        list = floor ? w.floors[floor].robots : w.flyers;
      if (floor) w.floors[floor].places.release(p);
      list.splice(list.indexOf(p), 1);
      w.people.pop();
      w.version++;
    },
    onEvent(fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
  };
}
