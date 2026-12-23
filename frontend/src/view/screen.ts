// Where the picture is now: one plain object, written by scene/FrameDriver once a frame after the camera is placed,
// read by labels, picking, the small map, the viewers' dots, snow. Nothing of it goes into the store.
// "Camera px": the old map's own space (03-camera-input.md 2.1): x right, y down, not yet zoomed.
import type { FloorNo, Vec2 } from "../config/types";

export const screen = {
  /** the camera, camera px, zoom, turn now and turning to (radians) */
  x: 0,
  y: 0,
  z: 1,
  a: 0,
  aTo: 0,
  /** CSS px of the picture: canvas.width / dpr */
  W: 1,
  H: 1,
  dpr: 1,
  /** CSS px of the foot taken by the buttons or a sheet: max(76, covered) */
  hud: 76,
  floor: 1 as FloorNo,
  /** both floors on the screen, coming or going too */
  both: false,
  /** tiles between the floors now, over the storey's own height */
  gap: 0,
  /** the shown floor's box, camera px: x0, y0, x1, y1 */
  bb: new Float64Array(4),
  /** +1 on any change of the above */
  version: 0,
};

/** The scene's part: put in by FrameDriver. */
export interface Projector {
  /** a point of a floor's plan (tiles) at height h -> CSS px; false: that floor is not drawn now */
  project(i: number, j: number, h: number, floor: FloorNo, out: Vec2): boolean;
  /** CSS px -> the plan's point of the shown floor, h = 0; false: no map */
  groundUnder(sx: number, sy: number, out: Vec2): boolean;
}
let projector: Projector | null = null;
export function provideProjector(p: Projector | null): void {
  projector = p;
}
export function project(i: number, j: number, h: number, floor: FloorNo, out: Vec2): boolean {
  return projector !== null && projector.project(i, j, h, floor, out);
}
export function groundUnder(sx: number, sy: number, out: Vec2): boolean {
  return projector !== null && projector.groundUnder(sx, sy, out);
}

type FrameListener = (now: number, dt: number) => void;
const listeners = new Set<FrameListener>();
/** Called once a frame after the camera, the people and the labels are placed. For the DOM that goes with the map. */
export function onFrame(fn: FrameListener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const callAll = { now: 0, dt: 0 };
const call = (fn: FrameListener): void => fn(callAll.now, callAll.dt);
/** Only the scene calls it. */
export function emitFrame(now: number, dt: number): void {
  callAll.now = now;
  callAll.dt = dt;
  listeners.forEach(call);
}

/** The lessons' panel on the screen, written by ui/now: a room's card keeps clear of it. */
export const panelRect = { on: false, left: 0, top: 0, right: 0, bottom: 0 };
/** Where the pointer's label stands, CSS px; its words are in the store. */
export const tipAt = { x: 0, y: 0 };
