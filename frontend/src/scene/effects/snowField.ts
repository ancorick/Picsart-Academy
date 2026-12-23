// The snow as numbers, no three.js: every flake falls to a point of the floor from a little over the walls, lands, and
// comes again from the top to another point. Nothing of it is walked in a frame: the vertex shader (Snow.tsx) has each
// flake's numbers and a table of points, and works out the rest from two clocks. flakeAt() is the same sums in
// TypeScript, for the tests and the site's checks: change both.
import { M, type FloorNo } from "../../config/types";
import { FLOOR2_AT, HEIGHT_SCALE, LOWER_PART, STRETCH } from "../../office/storeys";
import type { Room } from "../../office/types";
import { WORLD_ZOOM, ZPX } from "../../view/camera/projection";
import { FIRST, snowStartAt } from "../../view/intro";
import { placeOf, type BuildingPoint, type FrameMode } from "../../view/storeys";
import type { FloorReach } from "../../view/timeline";

/** never more flakes than this: the buffers are made for it */
export const MOST = 400;
const LEAST = 150;
/** A phone's small screen gets more for its size: by the area alone it had too few to read as snow. CSS px. */
export const flakesFor = (W: number, H: number): number => Math.max(LEAST, Math.min(MOST, Math.round((W * H) / 3800)));

/** numbers a flake: k, cell, from, offset | sway, ph, f, row | rot, spin, tum, tumV */
export const STRIDE = 12;
/** k: how near, 0 far .. 1. Under this a soft speck, over it a six-armed flake that turns and tumbles */
export const FAR = 0.3;
/** camera px a second */
const FALL = [11, 22] as const;
export const speedOf = (k: number): number => FALL[0] + FALL[1] * k;
/** rows of the table of landing points, and how many a flake goes on by with each fall */
export const LAND = 1024;
export const NEXT = 613;
/** in the last of its way it is swayed less and less: it comes down on its point. Camera px */
export const STRAIGHT = 40;

export function makeFlakes(n: number, random: () => number): Float32Array {
  const out = new Float32Array(n * STRIDE),
    rnd = (a: number, b: number): number => a + random() * (b - a),
    round = 2 * Math.PI;
  for (let i = 0; i < n; i++) {
    // (most are far, a few near)
    const k = random() ** 1.9,
      from = rnd(110, 250);
    out.set(
      [
        k,
        k < FAR ? 0 : 1 + Math.floor(random() * 3),
        from,
        rnd(0, from),
        rnd(3, 9) * (0.5 + k),
        rnd(0, round),
        rnd(0.25, 0.7),
        Math.floor(random() * LAND),
        rnd(0, round),
        rnd(-0.5, 0.5),
        rnd(0, round),
        rnd(0.4, 1.3),
      ],
      i * STRIDE,
    );
  }
  return out;
}
/** The first n of them into `out`, the far ones first: the near ones are drawn over them. */
export function farFirst(flakes: Float32Array, n: number, out: Float32Array): void {
  const order = Array.from({ length: n }, (_, i) => i).sort((p, q) => flakes[p * STRIDE]! - flakes[q * STRIDE]!);
  order.forEach((i, at) => out.set(flakes.subarray(i * STRIDE, (i + 1) * STRIDE), at * STRIDE));
}
/** s of either clock after which they are put into the flakes themselves: a screen on a wall is on for weeks */
export const REBASE = 3600;
/** Everything as it is, with both clocks at 0 again. */
export function rebase(flakes: Float32Array, fall: number, clock: number): void {
  for (let o = 0; o < flakes.length; o += STRIDE) {
    const from = flakes[o + 2]!,
      gone = speedOf(flakes[o]!) * fall + flakes[o + 3]!,
      turns = Math.floor(gone / from);
    flakes[o + 3] = gone - turns * from;
    flakes[o + 5] = (flakes[o + 5]! + flakes[o + 6]! * clock) % (2 * Math.PI);
    flakes[o + 7] = (flakes[o + 7]! + turns * NEXT) % LAND;
    flakes[o + 8] = (flakes[o + 8]! + flakes[o + 9]! * clock) % (2 * Math.PI);
    flakes[o + 10] = (flakes[o + 10]! + flakes[o + 11]! * clock) % (2 * Math.PI);
  }
}

/** Two slow waves: now to one side, now to the other, now still. Camera px for the nearest. c: seconds of snow. */
export const windAt = (c: number): number => 5 * Math.sin(0.11 * c) + 4 * Math.sin(0.037 * c + 1.3);
/** the fall goes a little faster and slower */
export const gustAt = (c: number): number => 1 + 0.18 * Math.sin(0.19 * c + 0.6);
/** the flakes grow with the zoom, less than the map does */
export const bigAt = (zoom: number): number => Math.max(0.55, Math.min(1.9, Math.sqrt(zoom)));

/** The floors as the snow sees them. */
export interface SnowFloor {
  rooms: readonly Pick<Room, "i0" | "j0" | "w" | "d">[];
  reach: FloorReach;
}
/** tiles round the building where it snows too, over the dark; on the part under floor 2: within it */
const ROUND = 3.5;
const ROUND_PART = 0.6;
/** how much of the snow falls on the part under floor 2, for its size */
const PART_SHARE = 0.7;
const TRIES = 6;

const areaOf = (rooms: SnowFloor["rooms"]): number => rooms.reduce((s, r) => s + r.w * r.d, 0);
const within = (r: Pick<Room, "i0" | "j0" | "w" | "d">, i: number, j: number): boolean =>
  i > r.i0 && i < r.i0 + r.w && j > r.j0 && j < r.j0 + r.d;

/**
 * Where flakes land, LAND of them, anywhere on what is shown, on the screen or not: the snow is the floor's, not the
 * window's. out, LAND * 8: x, y, z (world units), 1: it goes up with floor 2; then, in a second row, the ms of the
 * first moments at which the snow over that point begins.
 */
export function landing(
  mode: FrameMode,
  shown: FloorNo,
  floors: Readonly<Record<FloorNo, SnowFloor>>,
  random: () => number,
  out: Float32Array,
): void {
  const rooms = { 1: floors[1].rooms.filter((r) => r.w > 0 && r.d > 0), 2: floors[2].rooms.filter((r) => r.w > 0 && r.d > 0) },
    part = LOWER_PART[0]!,
    size = {
      1: mode === "both" || shown === 1 ? areaOf(rooms[1]) : (part[2] - part[0]) * (part[3] - part[1]) * M * M * PART_SHARE,
      2: mode === "both" || shown === 2 ? areaOf(rooms[2]) : 0,
    },
    spot: [number, number] = [0, 0],
    at: BuildingPoint = [0, 0, 0];
  /** a room by its size, then a point in it */
  const inRooms = (n: FloorNo): FloorNo => {
    let left = random() * areaOf(rooms[n]);
    const room = rooms[n].find((r) => (left -= r.w * r.d) <= 0) ?? rooms[n].at(-1);
    if (room) {
      spot[0] = room.i0 + random() * room.w;
      spot[1] = room.j0 + random() * room.d;
    }
    return n;
  };
  const inPart = (): FloorNo => {
    for (let k = 0; k < TRIES; k++) {
      spot[0] = (part[0] + random() * (part[2] - part[0])) * M;
      spot[1] = (part[1] + random() * (part[3] - part[1])) * M;
      // (not under a room of floor 2: it would be seen on its floor)
      const u = STRETCH(spot[0]) - FLOOR2_AT[0],
        v = spot[1] - FLOOR2_AT[1];
      if (!rooms[2].some((r) => within(r, u, v))) return 1;
    }
    return inRooms(2);
  };
  for (let k = 0; k < LAND; k++) {
    const first = random() * (size[1] + size[2]) < size[1],
      n = !first ? inRooms(2) : mode === "two" ? inPart() : inRooms(1),
      round = mode === "two" && n === 1 ? ROUND_PART : ROUND,
      i = spot[0] + (random() * 2 - 1) * round,
      j = spot[1] + (random() * 2 - 1) * round;
    placeOf(n, i, j, 0, mode === "two" ? 1 : 0, 0, at);
    out[k * 4] = at[0];
    out[k * 4 + 1] = at[1] * HEIGHT_SCALE;
    out[k * 4 + 2] = at[2];
    out[k * 4 + 3] = n === 2 ? 1 : 0;
    out[(LAND + k) * 4] = snowStartAt(FIRST, i, j, floors[n].reach);
  }
}

/** The snow's own clocks and what goes with the camera: the shader's uniforms. */
export interface Sky {
  /** seconds of falling, faster in a gust; seconds; both since the last rebase() */
  fall: number;
  clock: number;
  wind: number;
  /** floor 2 over its own place, world units */
  upper: number;
  /** the screen's right in the world */
  right: { readonly x: number; readonly z: number };
}
/** world units in a camera px: across the screen, and up */
export const ACROSS = 1 / WORLD_ZOOM;
export const UP = HEIGHT_SCALE / ZPX;

/** Where flake i is now: x, y, z in the world, and how high over its point, camera px. ground: where it will land. */
export function flakeAt(flakes: Float32Array, i: number, sky: Sky, land: Float32Array, ground: boolean, out: number[]): number[] {
  const o = i * STRIDE,
    k = flakes[o]!,
    from = flakes[o + 2]!,
    gone = speedOf(k) * sky.fall + flakes[o + 3]!,
    turn = Math.floor(gone / from),
    up = from - (gone - turn * from),
    row = ((flakes[o + 7]! + turn * NEXT) % LAND) * 4,
    high = ground ? 0 : up,
    side = (Math.sin(sky.clock * flakes[o + 6]! + flakes[o + 5]!) * flakes[o + 4]! + sky.wind * (0.5 + 0.5 * k)) * Math.min(1, high / STRAIGHT) * ACROSS;
  out[0] = land[row]! + sky.right.x * side;
  out[1] = land[row + 1]! + land[row + 3]! * sky.upper + high * UP;
  out[2] = land[row + 2]! + sky.right.z * side;
  out[3] = up;
  return out;
}
