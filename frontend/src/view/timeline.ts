// When each thing of the first moments begins and how it grows, and how things hop: the numbers alone, no clock. A
// thing grows from nothing a little past its size and springs back, the ones nearer to the floor's middle first.
// The shaders (scene/effects, the labels) do the same sums: change both.
import { M, type Rect, type Vec2 } from "../config/types";

/**
 * at: when the first one begins (ms); spread: how much later the furthest from the middle begins; time: how long one
 * takes; damp: how fast its spring dies (the lower, the further past its size).
 */
export interface Growth {
  readonly at: number;
  readonly spread: number;
  readonly time: number;
  readonly damp: number;
}
export type GrowKind = "floor" | "wall" | "thing" | "person" | "plate" | "snow";
export const PLAN: Readonly<Record<GrowKind, Growth>> = {
  // a moment after the card begins to fade: it is seen coming from nothing
  floor: { at: 320, spread: 0, time: 850, damp: 5.2 },
  wall: { at: 720, spread: 420, time: 620, damp: 4.6 },
  thing: { at: 1060, spread: 680, time: 560, damp: 4.4 },
  person: { at: 1600, spread: 480, time: 520, damp: 4.2 },
  plate: { at: 2060, spread: 320, time: 460, damp: 4.6 },
  snow: { at: 2200, spread: 420, time: 480, damp: 4.4 },
};
/** the flight's lowest steps, ms after the first things; and later by this for every tile a part of it is higher */
export const STAIR_AT = 140;
export const STAIR_STEP = 150;
/** ms: things as far from the middle do not all begin on one beat */
export const JITTER = 80;
/** the floor's height behind its width, of its time: it wobbles */
export const LAG = 0.07;
/** a plate this far from the middle of the floor (camera px) is the last */
export const PLATE_REACH = 840;
/** a shade on the floor is there in this part of the time its thing takes */
export const SHADE_PART = 0.6;
/** ms of the intro's clock: everything stands */
export const INTRO_END =
  Math.max(...Object.values(PLAN).map((p: Growth) => p.at + p.spread + p.time * (1 + LAG))) + JITTER;
/** the start of what stands from the first */
export const AT_ONCE = -1e9;

/** the middle of a floor and how far its furthest corner is from it, tiles */
export interface FloorReach {
  readonly centre: Readonly<Vec2>;
  readonly reach: number;
}
/** rooms: the box round all of the floor's rooms */
export function floorReach(rooms: Rect, centre: Readonly<Vec2>): FloorReach {
  return { centre, reach: Math.max(1, Math.hypot(rooms[2] - rooms[0], rooms[3] - rooms[1]) / 2) };
}

/** 0 to 1, past it and back; at p = 1 the cosine is 0, so it ends on 1 by itself. */
export function spring(p: number, damp: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return 1 - Math.exp(-damp * p) * Math.cos(2.5 * Math.PI * p);
}
/** ms, the same for the same place every time */
export function beat(i: number, j: number): number {
  const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
  return (v - Math.floor(v)) * JITTER;
}
/** 0 the floor's middle .. 1 its furthest corner */
export function farOf(i: number, j: number, floor: FloorReach): number {
  const di = i - floor.centre[0],
    dj = j - floor.centre[1];
  return Math.min(1, Math.sqrt(di * di + dj * dj) / floor.reach);
}
export function introStart(kind: "wall" | "thing" | "person" | "snow", i: number, j: number, floor: FloorReach): number {
  const p = PLAN[kind];
  return p.at + p.spread * farOf(i, j, floor) + beat(i, j);
}
/** The stairs are built from the bottom up: a part of the flight by the height of its foot, tiles. */
export const stairStart = (footTiles: number): number => PLAN.thing.at + STAIR_AT + footTiles * STAIR_STEP;

/** How large something is by now: 0 not there yet, 1 as it is, a little more on the way. */
export const grown = (kind: GrowKind, clock: number, start: number): number =>
  spring((clock - start) / PLAN[kind].time, PLAN[kind].damp);
/** The floor's width and height on the screen, from its middle. What lies on it (rugs) takes the width for both. */
export const floorWide = (clock: number): number => grown("floor", clock, PLAN.floor.at);
export const floorHigh = (clock: number): number =>
  spring((clock - PLAN.floor.at) / PLAN.floor.time - LAG, PLAN.floor.damp);
/** A plate or a name over the map; px: camera px from the floor's middle to its place. */
export const plateGrown = (clock: number, px: number): number =>
  grown("plate", clock, PLAN.plate.at + PLAN.plate.spread * Math.min(1, px / PLATE_REACH));
/** The alpha of a shade painted on the floor, coming with the wall or the thing that throws it. */
export const shadeGrown = (kind: "wall" | "thing", clock: number, start: number): number =>
  Math.max(0, Math.min(1, (clock - start) / (PLAN[kind].time * SHADE_PART)));
/** The strength of a storey's cast shadows: they are all taken at once, so they come in together, with the furniture. */
export function castGrown(clock: number): number {
  const p = Math.max(0, Math.min(1, (clock - 1500) / 1200));
  return p * p * (3 - 2 * p);
}

/** ms a wave takes from one end of the room to the other, one hop in it, a tapped person's hop */
export const WAVE_RUN = 650;
export const WAVE_HOP = 400;
export const TAP_HOP = 460;
/** how high, tiles: .28 m and .6 m */
export const WAVE_HIGH = 0.28 * M;
export const TAP_HIGH = 0.6 * M;
/** the small second hop: of the first one's height */
export const WAVE_AGAIN = 0.22;
export const TAP_AGAIN = 0.25;
/** Up and down, then a small one after it; p: 0 .. 1.5 of a hop's time. */
export function hopOf(p: number, second: number): number {
  if (p <= 0 || p >= 1.5) return 0;
  return p < 1 ? Math.sin(Math.PI * p) : second * Math.sin(2 * Math.PI * (p - 1));
}
/** A room's plate as its lesson begins: how large, ms after it. */
export function plateBounce(ms: number): number {
  const p = ms / 520;
  return p <= 0 || p >= 1 ? 1 : 1 + 0.32 * Math.exp(-3.5 * p) * Math.sin(2.5 * Math.PI * p);
}
