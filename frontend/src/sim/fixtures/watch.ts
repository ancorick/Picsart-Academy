// What must hold at every step of the building's life, looked at from outside: nobody teleports, nobody walks through
// walls or furniture, no two people in one place, everybody on exactly one list.
import { FLOORS, type FloorNo } from "../../config/types";
import type { FloorModel, Room } from "../../office/types";
import { buildGrid, cellAt, inRoom } from "../grid";
import type { FloorState, Spot } from "../state";
import { SLOPE, FOOT, TOP, stairsEnd } from "../stairs";
import { type Lesson, type OfficeSim, type Person, POSE } from "../types";
import { fixtureFloor } from "./index";

/** hurrying, tiles in a step; on the steps, along the slope */
const FAR = 0.338 + 1e-9,
  FAR_UP = 0.286 + 1e-9;
/** the main door's cell, as measured on the old site */
export const DOOR = [29.25, 30.75] as const;

const at = (p: Person): string => `${p.born}/${p.id} (${p.why}) ${p.now.floor}: ${p.was.i.toFixed(2)},${p.was.j.toFixed(2)} > ${p.now.i.toFixed(2)},${p.now.j.toFixed(2)}`;

/** Is the step from outside a walled room to inside it (or back) made at one of its doors? */
function atADoor(r: Room, ai: number, aj: number, bi: number, bj: number): boolean {
  for (const d of r.doors) {
    const alongJ = d.side === "i0" || d.side === "i1",
      line = d.side === "i0" ? r.i0 : d.side === "i1" ? r.i0 + r.w : d.side === "j0" ? r.j0 : r.j0 + r.d,
      a = alongJ ? ai : aj,
      b = alongJ ? bi : bj;
    if ((a - line) * (b - line) > 1e-9 || a === b) continue;
    const t = (line - a) / (b - a),
      along = alongJ ? aj + (bj - aj) * t - r.j0 : ai + (bi - ai) * t - r.i0;
    if (Math.abs(along - d.at) <= d.half) return true;
  }
  return false;
}

export class Watch {
  readonly faults: string[] = [];
  steps = 0;
  private last = new Map<Person, { floor: number; i: number; j: number; s: number; out: boolean; way: number }>();
  private hard = new Map<FloorModel, Float64Array>();

  private models: Record<FloorNo, FloorModel | null> = { 1: null, 2: null };
  /** on a way over the furniture that shuts them in or out: by the number of the way */
  private readonly over = new Map<Person, number>();

  constructor(readonly sim: OfficeSim) {
    this.keep();
  }

  private keep(): void {
    for (const n of FLOORS) this.models[n] = this.sim.floors[n].L;
    for (const p of this.sim.people) {
      const { floor, i, j, s, way, pose } = p.now;
      this.last.set(p, { floor, i, j, s, way, out: pose === POSE.out });
    }
  }
  /** what one may never be inside of on the open part of a way */
  private things(L: FloorModel): Float64Array {
    let h = this.hard.get(L);
    if (!h) {
      const solid = L.objects.filter((o) => o.solid && !o.flat);
      // (a straight line may brush the very edge of a sofa's cushion)
      h = Float64Array.from(solid.flatMap((o) => {
        const pad = /sofa|armchair/.test(o.piece) ? 0.13 : 0.02;
        return [o.ci - o.L / 2 + pad, o.cj - o.D / 2 + pad, o.ci + o.L / 2 - pad, o.cj + o.D / 2 - pad];
      }));
      this.hard.set(L, h);
    }
    return h;
  }
  bad(what: string, p: Person): void {
    if (this.faults.length < 20) this.faults.push(`${this.sim.time / 1000} s, ${what}: ${at(p)}`);
  }

  run(seconds: number, each?: (second: number) => void): this {
    const n = Math.round(seconds * 10);
    for (let k = 1; k <= n; k++) {
      this.sim.step();
      this.look();
      if (each && k % 10 === 0) each(k / 10);
    }
    return this;
  }

  look(): void {
    const { sim } = this;
    this.steps++;
    for (const p of sim.people) this.one(p);
    if (this.steps % 10 === 0) this.crowd();
    this.keep();
  }

  private one(p: Person): void {
    const { was, now } = p,
      { sim } = this,
      old = this.last.get(p),
      out = now.pose === POSE.out;
    if (![now.i, now.j, now.z, now.s, now.way, now.gone].every(Number.isFinite)) this.bad("no number", p);
    if (!old) return;
    // (the editor may have moved it a little)
    const door = (this.sim.floors[1] as FloorState).places.door ?? { i: DOOR[0], j: DOOR[1] },
      byDoor = (i: number, j: number): boolean => i === door.i && j === door.j;
    if (out || old.out) {
      // (the way to the door is still drawn to its end)
      if (out && !old.out && !byDoor(now.i, now.j)) this.bad("vanished", p);
      if (!out && !byDoor(now.i, now.j)) this.bad("came from nowhere", p);
      return;
    }
    // the last step's end is where this one begins: the same point, or the same end of the stairs in the other's plan
    if (was.floor === old.floor) {
      // (the floor made anew: at the same place, a hair's breadth away at most)
      const made = was.floor && this.models[was.floor] !== sim.floors[was.floor].L,
        moved = Math.abs(was.i - old.i) + Math.abs(was.j - old.j);
      if (moved > (made ? 0.08 : 0) || was.s !== old.s) this.bad("jumped between steps", p);
    } else if (!old.floor || !was.floor) {
      const n = (was.floor || old.floor) as FloorNo,
        end = stairsEnd(n),
        [on, up] = was.floor ? [was, old] : [old, was];
      if (Math.abs(on.i - end.i) + Math.abs(on.j - end.j) > 1e-9 || up.s !== (n === 1 ? FOOT : TOP)) this.bad("the stairs' end missed", p);
    } else this.bad("from floor to floor", p);
    if (was.floor !== now.floor) return this.bad("changed floor in a step", p);
    const far = Math.sqrt((now.i - was.i) ** 2 + (now.j - was.j) ** 2);
    if (!now.floor) {
      if (Math.abs(now.s - was.s) * SLOPE > FAR_UP) this.bad("flew up the stairs", p);
      return;
    }
    if (far > FAR) this.bad("teleported " + far.toFixed(2), p);
    if (far === 0) return;
    const f = this.sim.floors[now.floor],
      { L } = f;
    if (!L.rooms.some((r) => inRoom(r, now.i, now.j))) this.bad("outside", p);
    for (const r of L.rooms)
      if (r.walls && inRoom(r, was.i, was.j) !== inRoom(r, now.i, now.j) && !atADoor(r, was.i, was.j, now.i, now.j)) this.bad("through a wall of " + r.name, p);
    // (the first and the last leg may cross the chair or the bench one leaves or takes)
    if (!p.moving || p.pathAt < 1 || p.pathAt >= p.pathN - 1 || this.shutIn(p)) return;
    const h = this.things(L);
    for (let k = 0; k < h.length; k += 4)
      if (now.i > h[k]! && now.i < h[k + 2]! && now.j > h[k + 1]! && now.j < h[k + 3]!) this.bad("in a thing", p);
  }

  /** Is there no way but over the furniture (a thing across a door)? */
  private shutIn(p: Person): boolean {
    const known = this.over.get(p);
    if (known !== undefined && Math.abs(known) === p.pathRev) return known < 0;
    const { grid } = (this.sim.floors[p.now.floor as FloorNo] as FloorState).places,
      part = (k: number): number => grid.part[cellAt(grid, p.path[k * 2]!, p.path[k * 2 + 1]!)] ?? -1;
    let over = false;
    for (let k = 0; k < p.pathN - 1; k++) if (part(k) < 0) over = true;
    const end = (p.place as Spot | null)?.cell ?? -1;
    if (end < 0 || grid.part[end] !== part(0)) over = true;
    this.over.set(p, over ? -p.pathRev : p.pathRev);
    return over;
  }

  private crowd(): void {
    const { floors, flyers, people } = this.sim,
      on = new Map<Person, number>();
    for (const list of [floors[1].robots, floors[2].robots, flyers]) for (const p of list) on.set(p, (on.get(p) ?? 0) + 1);
    for (const p of people) {
      if (on.get(p) !== 1) this.bad(`on ${on.get(p) ?? 0} lists`, p);
      if (!p.now.floor ? !flyers.includes(p) : !floors[p.now.floor].robots.includes(p)) this.bad("on a wrong list", p);
    }
    for (const n of FLOORS) {
      const still = floors[n].robots.filter((p) => !p.moving && !p.gone && p.place);
      still.forEach((p, k) => {
        for (const q of still.slice(k + 1)) if (Math.hypot(p.now.i - q.now.i, p.now.j - q.now.j) < 0.3) this.bad(`in one place with ${q.id}`, p);
      });
    }
  }
}
const kept = new Map<FloorNo, FloorModel>();
/** a floor of the fixture, made once */
export function floorOf(n: FloorNo): FloorModel {
  const f = kept.get(n) ?? fixtureFloor(n);
  kept.set(n, f);
  return f;
}
export const gridOf = (n: FloorNo): ReturnType<typeof buildGrid> => buildGrid(floorOf(n));

/** a lesson of an hour from ten */
export function lesson(room: string, group: string, teacher: string, more: Partial<Lesson> = {}): Lesson {
  return { room, group, teacher, roomType: "", kind: "", from: 600, to: 660, once: false, ...more };
}
export const lessonsOf = (...all: Lesson[]): Map<string, Lesson> => new Map(all.map((l) => [l.room, l]));
/** the resident's place, tiles */
export const SOFA = [33.308, 25.241] as const;
