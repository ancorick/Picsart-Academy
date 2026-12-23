// The things of a floor for the graphics card: a record each in uThings, written once when the floor is made (where it
// grows from, when, how), and what begins now and then in uLive (a hop, a lit screen). thingChunk.ts reads both.
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from "three";
import { M, type FloorNo, type Rect } from "../../config/types";
import { GROW, type ThingRecord } from "../../office/geom/types";
import { FLIGHT } from "../../office/storeys";
import type { FloorModel } from "../../office/types";
import { floorReach, introStart, PLAN, stairStart, type FloorReach } from "../../view/timeline";
import { storeyU } from "../shared";
import { HOPS, IN_PART, LIVE_ROW, THING_ROW } from "./thingChunk";

/** What the shader needs of a thing; geom/types.ts ThingRecord has it all. */
export type ThingLike = Pick<ThingRecord, "x" | "y" | "z" | "grow" | "inPart" | "hops">;
/** a hop that never was */
const NEVER = -1e4;

/** A sheet of n points, RGBA32F, read by texelFetch. */
function sheet(width: number, n: number): DataTexture {
  const w = Math.max(1, Math.min(width, n)),
    // (a sheet of more than one row is as wide as the shader reckons with)
    h = Math.ceil(n / w) || 1;
  const t = new DataTexture(new Float32Array(w * h * 4), w, h, RGBAFormat, FloatType);
  t.minFilter = t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
const data = (t: DataTexture): Float32Array => t.image.data as Float32Array;

/** A part of a flight of stairs: its steps stand over one another inside the well. They come from the bottom up. */
export function isStair(n: FloorNo, t: Pick<ThingLike, "x" | "z">): boolean {
  const w = n === 1 ? STAIR_WELLS[1] : STAIR_WELLS[2];
  return t.x > w[0] && t.x < w[1] && t.z > w[2] && t.z < w[3];
}
// tiles of each floor's plan: x0, x1, z0, z1. Floor 1's own flight and the one it has as the part under floor 2 are in
// one place (90-gaps-contradictions.md 3.3)
const STAIR_WELLS: Readonly<Record<FloorNo, readonly [number, number, number, number]>> = {
  1: [16.4 * M, 18.1 * M, 12.1 * M, 16.5 * M],
  2: [(FLIGHT.x0 - 0.1) * M, (FLIGHT.x1 + 0.1) * M, (FLIGHT.top - 0.1) * M, (FLIGHT.top + FLIGHT.run) * M],
};

const reaches = new WeakMap<object, FloorReach>();
/** The middle of a floor and how far its furthest corner is: what is nearer to it comes first. Kept: asked in frames. */
export function reachOf(floor: Pick<FloorModel, "rooms" | "centre">): FloorReach {
  const kept = reaches.get(floor);
  if (kept) return kept;
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of floor.rooms) {
    box[0] = Math.min(box[0], r.i0);
    box[1] = Math.min(box[1], r.j0);
    box[2] = Math.max(box[2], r.i0 + r.w);
    box[3] = Math.max(box[3], r.j0 + r.d);
  }
  const reach = floorReach(box satisfies Rect, floor.centre);
  reaches.set(floor, reach);
  return reach;
}

/** ms of the intro's clock a thing begins at */
export function startOf(t: ThingLike, floor: FloorReach, stair: boolean): number {
  if (stair) return stairStart(t.y);
  return introStart(t.grow === GROW.wall ? "wall" : "thing", t.x, t.z, floor);
}

/** The records; [0] is nobody: the floor's own middle and reach stand in it. */
export function packThings(list: readonly ThingLike[], floor: FloorReach, stair: (t: ThingLike) => boolean): DataTexture {
  const tex = sheet(THING_ROW * 2, Math.max(1, list.length) * 2),
    d = data(tex);
  d.set([floor.centre[0], 0, floor.centre[1], GROW.never, floor.reach, 1, 1, 0], 0);
  for (let k = 1; k < list.length; k++) {
    const t = list[k]!,
      kind = PLAN[t.grow === GROW.wall ? "wall" : "thing"];
    d.set(
      [t.x, t.y, t.z, t.grow + (t.inPart ? IN_PART : 0) + (t.hops ? HOPS : 0), startOf(t, floor, stair(t)), kind.time, kind.damp, 0],
      k * 8,
    );
  }
  return tex;
}

/** What begins now and then: hops, lit screens. Sent to the card by flush(), once a frame at most. */
export class LiveThings {
  readonly texture: DataTexture;
  private readonly d: Float32Array;
  private changed = false;
  constructor(readonly n: number) {
    this.texture = sheet(LIVE_ROW, Math.max(1, n));
    this.d = data(this.texture);
    for (let k = 0; k < this.d.length; k += 4) this.d[k] = NEVER;
  }
  /** The shaders' clock was put back by so many seconds. */
  back(by: number): void {
    for (let k = 0; k < this.d.length; k += 4) if (this.d[k]! > NEVER) this.d[k] = Math.max(NEVER, this.d[k]! - by);
    this.changed = true;
  }
  /** at: seconds of SHARED.uTime, may be ahead */
  hop(id: number, at: number): void {
    if (id <= 0 || id >= this.n) return;
    this.d[id * 4] = at;
    this.changed = true;
  }
  lit(id: number, on: boolean): void {
    const v = on ? 1 : 0;
    if (id < 0 || id >= this.n || this.d[id * 4 + 1] === v) return;
    this.d[id * 4 + 1] = v;
    this.changed = true;
  }
  /** true: it went */
  flush(): boolean {
    if (!this.changed) return false;
    this.changed = false;
    this.texture.needsUpdate = true;
    return true;
  }
  dispose(): void {
    this.texture.dispose();
  }
}

/** The things of a floor as it stands now: the list the meshes' aThing counts in, and what is live of it. */
export interface FloorThings {
  readonly list: readonly ThingLike[];
  readonly live: LiveThings;
}
const floors = new Map<FloorNo, FloorThings>();
/** of a floor taken away: one point, nobody */
const none = packThings([], { centre: [0, 0], reach: 1 }, () => false);
/** null: this floor's meshes are not made yet */
export const thingsOf = (n: FloorNo): FloorThings | null => floors.get(n) ?? null;

/**
 * A floor's meshes are made (again, by the editor): its records go into storeyU[n]. list: FloorBuffers.things. What is
 * given back takes them away again. A floor made anew: put the new one, then take the old one away.
 */
export function putThings(n: FloorNo, list: readonly ThingLike[], floor: Pick<FloorModel, "rooms" | "centre">): () => void {
  const u = storeyU[n],
    things = packThings(list, reachOf(floor), (t) => isStair(n, t)),
    mine: FloorThings = { list, live: new LiveThings(list.length) };
  floors.set(n, mine);
  u.uThings.value = things;
  u.uLive.value = mine.live.texture;
  return () => {
    if (floors.get(n) === mine) {
      floors.delete(n);
      u.uThings.value = none;
      u.uLive.value = none;
    }
    things.dispose();
    mine.live.dispose();
  };
}
