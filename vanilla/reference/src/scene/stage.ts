// What the scene's modules share: the screen drawn on, the floor shown and its shapes for the camera's turn now, and a
// few numbers of the frame. The scene's own, nobody outside of it reads it: the panels have the store (view/store.ts).
import { LQ } from "../config/features";
import { setTurn as turnTo } from "../office/projection";
import type { World } from "../sim/types";
import { cam } from "../view/session";

/** A canvas drawn on: its size in CSS pixels and how many device pixels one of them is. */
export interface Surface {
  cv: HTMLCanvasElement | OffscreenCanvas;
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  dpr: number;
}
/** the sky round the house */
export const SKY = "#16233b";
/** the buttons at the bottom of the screen, px */
export const HUD = 76;
export const Z_MAX = 5;
const asked = new URLSearchParams(location.search);
/** the map drawn by WebGL; ?old in the address: by the 2D canvas (and where WebGL does not work) */
export const GL_ON = !asked.has("old");
export const TEST = asked.has("test");

const cv = document.getElementById("map") as HTMLCanvasElement,
  tip = document.querySelector(".tip") as HTMLElement;

export const stage = {
  cam,
  /** the camera's own doings: view/camera.ts, set by start.ts */
  camera: null as any,
  // (the light version: the floor is a picture of its own under this canvas, which then holds only the names; WebGL's
  // canvas lies under it too)
  screen: { cv, ctx: cv.getContext("2d", { alpha: LQ || GL_ON })!, W: 0, H: 0, dpr: 1 } as Surface,
  /** a canvas drawn on in place of the screen's for a while */
  target: null as Surface | null,
  get cv() {
    return (this.target ?? this.screen).cv as HTMLCanvasElement;
  },
  get ctx() {
    return (this.target ?? this.screen).ctx;
  },
  get W() {
    return (this.target ?? this.screen).W;
  },
  get H() {
    return (this.target ?? this.screen).H;
  },
  get dpr() {
    return (this.target ?? this.screen).dpr;
  },
  /** px of the screen's bottom taken: the buttons, or a phone's sheet open */
  get HUD(): number {
    return Math.max(HUD, this.camera.covered);
  },
  tip,
  /** the floor shown, its shapes for the camera's turn now */
  world: null as World | null,
  view: null as any,
  /** counts the frames */
  frameNo: 0,
  /** the camera's place in the last frame, as a line */
  camWas: "",
  /** the camera's transform: scale, shift x, shift y (device pixels) */
  base: [1, 0, 0] as [number, number, number],
  /** a few new copies of pictures per frame at most, so a zoom or a first frame does not stall */
  budget: 0,
  /** ms of painting pictures this frame may still take; more: the camera stood still since the last frame */
  bakeLeft: 0,
  bakeMore: false,
  /**
   * the first floor drawn as seen from the second: its flight between the floors in place of its own, the walls round
   * the void standing up to the second floor (views made so are kept apart)
   */
  lowerMode: false,
  /** the room whose plate is under the pointer: its card is open */
  plateHover: null as string | null,
  /** the pointer, where a mouse is over the map */
  hoverAt: null as [number, number] | null,
  /** the editor's change, the floor made anew with it at the next frame */
  pendingItems: null as { items: any[]; quick: boolean } | null,
  /** a quarter turn (the light version is one picture of the floor: not turned) */
  turn(dir: -1 | 1): void {
    if (!LQ) this.camera.turn(dir);
  },
  /** the map turned round the shown floor's centre */
  setTurn(a: number): void {
    turnTo(a, this.world!.centre);
  },
};
