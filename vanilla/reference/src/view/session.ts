// The one map of the page: the life of its building and its camera, made once. The scene reads both at every frame, the
// panels when they are asked; both change them by commands only (commands.ts).
import { createOfficeSim } from "../sim/office";
import type { LifeEvent } from "../sim/types";
import type { FloorNo } from "../office/types";

const heard = new Set<(floor: FloorNo, e: LifeEvent) => void>();
/** What the people do, told as they do it (the logs). Gives back how to stop listening. */
export function onLife(fn: (floor: FloorNo, e: LifeEvent) => void): () => void {
  heard.add(fn);
  return () => heard.delete(fn);
}

export const sim = createOfficeSim({
  onEvent: (floor, e) => {
    for (const fn of heard) fn(floor, e);
  },
});

/**
 * The camera. x, y: the screen's middle in camera space (pixels at zoom 1); a: the turn, aTo: where it is turning to
 * (camera.ts moves it).
 */
export interface Cam {
  x: number;
  y: number;
  z: number;
  a: number;
  aTo: number;
}
export const cam: Cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 };
