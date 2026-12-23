// A room or a person looked at closely: which, since when, and how far the rest of the floor is dimmed for it.
// A room: the camera has gone to it (commands.goRoom), the rest of its floor dims, its card stays open. A person: the
// camera goes with them (commands.followPerson), a ring lies under their feet, their way is dotted on the floor.
// One of the two at most. Left by Escape, a click elsewhere, the same plate again; a person also by a drag, the arrows
// and when they leave the building; a room when another floor is shown.
//
// Here is the state alone. The commands ask (focusRoom, followPerson, unfocus), FrameDriver lets the time go (tick, once
// a frame after CameraModel.settle), scene/focus and scene/labels draw what is said here.
import type { FloorNo } from "../config/types";
import { POSE, type Person } from "../sim/types";
import { isCalm } from "./calm";
import { office, setOffice } from "./store";

/** how dark the rest of the floor goes, 0..1, and in how many seconds (and back) */
export const DIM = 0.5;
export const DIM_TIME = 0.22;

/** What of the camera (CameraModel) is needed: does it go with somebody, and let go of them. */
export interface FollowingCamera {
  readonly tracking: boolean;
  stopPan(): void;
}
let camera: FollowingCamera | null = null;
/** The scene's camera, given once; null: gone. Without one whoever is followed is let go only by hand. */
export function focusCamera(c: FollowingCamera | null): void {
  camera = c;
}

/** Read by the scene in every frame; changed only by the functions below. */
export const focus = {
  /** the room looked at, or just left while the dimming goes; "": none */
  room: "",
  floor: 1 as FloorNo,
  /** still looked at (false: on its way out) */
  on: false,
  /** 0..1, even in time: dim() below is what is drawn */
  v: 0,
  person: null as Person | null,
};
/**
 * Where the room looked at is on the screen, CSS px (scene/focus writes it before the labels are placed): its card
 * stands beside it. on false: there is no such room in the picture now.
 */
export const focusBox = { on: false, x0: 0, y0: 0, x1: 0, y1: 0 };

/** The room looked at (its name), or null; a room being left is none. */
export const focusedRoom = (): string | null => (focus.on ? focus.room : null);
export const focusedPerson = (): Person | null => focus.person;
/** How far the floor is dimmed for a room now, 0..1, gently: times DIM for the floor, .55 for the other rooms' plates. */
export const dim = (): number => focus.v * focus.v * (3 - 2 * focus.v);

/** A room looked at, by its own name; it is on floor n (the shown one). Its card is opened by who asks. */
export function focusRoom(name: string, n: FloorNo): void {
  focus.person = null;
  // (the same room again: the dimming goes on from where it is)
  if (focus.room !== name || focus.floor !== n) focus.v = 0;
  focus.room = name;
  focus.floor = n;
  focus.on = true;
  setOffice({ focusRoom: name });
}
/** Its card is no longer kept open: it was open for being looked at, and a finger has no hover to shut it by. */
function leaveRoom(): void {
  if (!focus.on) return;
  focus.on = false;
  setOffice(office().openRoom === focus.room ? { focusRoom: null, openRoom: null } : { focusRoom: null });
}
/** Somebody followed: the camera is set on them already. */
export function followPerson(p: Person): void {
  leaveRoom();
  focus.person = p;
}
/** Nothing looked at closely any more: the camera stays where it is and lets go of whoever it went with. */
export function unfocus(): void {
  leaveRoom();
  if (!focus.person) return;
  focus.person = null;
  if (camera?.tracking) camera.stopPan();
}

/** Once a frame, dt in seconds, after the camera has settled. */
export function tick(dt: number): void {
  if (focus.room) {
    if (focus.floor !== office().floor) leaveRoom();
    const step = isCalm() ? 1 : Math.min(0.1, Math.max(0, dt)) / DIM_TIME;
    focus.v = Math.max(0, Math.min(1, focus.v + (focus.on ? step : -step)));
    if (!focus.on && focus.v <= 0) focus.room = "";
  }
  const p = focus.person;
  if (p && (p.gone || p.now.pose === POSE.out || (camera && !camera.tracking))) focus.person = null;
}
