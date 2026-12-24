// The hand on the map: a drag (it glides on when let go), two fingers (pinch, and turned: the building turns with them),
// one finger's zoom (a tap, then a second one held and dragged), the wheel, a double click, a tap; an admin's right button
// turns the building to any angle (view/freeTurn.ts). Everything that moves
// the camera goes to CameraModel in the event itself; what is under the hand and what a tap does is asked of `acts`.
import { FEATURES } from "../../config/features";
import { EDGE, makePull } from "../../view/both";
import type { CameraModel } from "../../view/camera/model";

/** The furniture editor, asked before the map (view/editor.ts through MapInput). Points: CSS px. */
export interface EditorHook {
  /** open: the map is the editor's, a tap chooses nothing else */
  readonly open: boolean;
  /** an item of it is chosen */
  readonly chosen: boolean;
  /** true: the press is taken, this pointer is the editor's till it is up */
  down(sx: number, sy: number): boolean;
  move(sx: number, sy: number): void;
  up(sx: number, sy: number): void;
  cancel(): void;
  /** the pointer over the map with nothing pressed */
  hover(sx: number, sy: number): void;
  leave(): void;
}
export interface GestureActs {
  readonly editor: EditorHook;
  /** both floors at once are asked for: a tap goes to a floor, no zoom by one finger or a double click */
  readonly both: boolean;
  /** the map is pressed: the tip goes; by a finger: where a mouse was left is forgotten too */
  press(finger: boolean): void;
  /** the pointer over the map; look: nothing is pressed, what is under it is to be shown */
  hover(sx: number, sy: number, look: boolean): void;
  /** the mouse has left the map */
  leave(): void;
  /** hadChosen: the editor had an item chosen as the map was pressed */
  tap(sx: number, sy: number, hadChosen: boolean): void;
  /** nobody and nothing is looked at closely any more */
  letGo(): void;
  /** the wheel turned on out past the furthest zoom */
  enterBoth(): void;
}
export interface Gestures {
  /** a hand has the map: nothing is looked at under a mouse meanwhile */
  readonly busy: boolean;
  detach(): void;
}
/** What is needed of the map's element: a real one, or the tests' own. */
export type GestureElement = Pick<HTMLElement, "addEventListener" | "removeEventListener" | "setPointerCapture" | "classList">;

/** px moved in all: less is a tap */
const STILL = 6;
/** a glide only if the hand moved this lately (ms) and this fast (px a second) */
const THROW_MS = 60;
const THROW_SPEED = 60;
/** the second tap of one finger's zoom: this soon after the first (ms), this near to it (px) */
const AGAIN_MS = 320;
const AGAIN_PX = 40;
/** ln of the zoom for one px of that finger */
const ONE_FINGER = 0.01;
/** ms after it in which the browser's double tap is not one more zoom */
const ZOOMED_MS = 600;
/** Radians two fingers turn before the building goes with them; more once they have pinched (ln of how far they went
 *  apart or together): a pinch always turns the fingers a little. */
const TURN_AT = 0.2;
const TURN_AT_ZOOM = 0.45;
const PINCHED = 0.22;
/** radians for one px of the right button's way: a quarter in 260 px */
const SPIN = Math.PI / 520;
/** ln of the zoom for one px of the wheel; a trackpad's pinch comes as a wheel with ctrl held */
const WHEEL = 0.0018;
const WHEEL_PINCH = 0.01;
const LINE_PX = 16;

const wrap = (a: number): number => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const far = (x: number, y: number): number => Math.sqrt(x * x + y * y);
/** a phone that can tells the quarter by a touch; an iPhone cannot, and says nothing */
function buzz(ms: number): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not allowed here */
  }
}

export function attachGestures(el: GestureElement, model: CameraModel, acts: GestureActs): Gestures {
  const { cam, env } = model;
  // the pointers pressed on the map, in the order they came down: the first two pinch
  const ids: number[] = [],
    xs: number[] = [],
    ys: number[] = [];
  /** the pointer the editor has taken; -1: none (a mouse may well be 0) */
  let editing = -1,
    hadChosen = false;
  const drag = { on: false, x: 0, y: 0, t: 0, vx: 0, vy: 0, moved: 0 };
  const pinch = { on: false, a: 0, b: 0, d: 1, z: 1, ang: 0, rot: 0, seen: false, mx: 0, my: 0 };
  /** the building turning with the fingers: from the camera's turn `from`, at the fingers' `rot0`; to: the quarter near */
  const twist = { on: false, from: 0, rot0: 0, to: 0 };
  /** the right button held turns the map round the point it came down at, from the turn it had then */
  const spin = { on: false, x: 0, y: 0, from: 0 };
  /** the last tap of a finger, and the second one held: the zoom it began at, the height it came down at */
  const first = { on: false, t: 0, x: 0, y: 0 };
  const one = { on: false, y: 0, z: 1, sx: 0, sy: 0 };
  let zoomedAt = -Infinity;
  const pull = makePull();

  const startDrag = (x: number, y: number, moved: number): void => {
    drag.on = true;
    drag.x = x;
    drag.y = y;
    drag.t = performance.now();
    drag.vx = drag.vy = 0;
    drag.moved = moved;
  };
  /** Two fingers from here on: how far apart they are now is the zoom now. */
  const startPinch = (): void => {
    const dx = xs[1]! - xs[0]!,
      dy = ys[1]! - ys[0]!;
    pinch.on = true;
    pinch.a = ids[0]!;
    pinch.b = ids[1]!;
    pinch.d = far(dx, dy) || 1;
    pinch.z = cam.z;
    pinch.ang = Math.atan2(dy, dx);
    pinch.rot = twist.rot0 = 0;
    twist.from = cam.a;
    pinch.seen = false;
  };
  const capture = (id: number): void => {
    try {
      el.setPointerCapture(id);
    } catch {
      /* gone already: a press made by a script */
    }
  };

  const down = (e: PointerEvent): void => {
    const finger = e.pointerType === "touch",
      { editor } = acts;
    // (one finger is at the editor's item: the others are not looked at)
    if (editing >= 0) return;
    hadChosen = editor.open && editor.chosen;
    acts.press(finger);
    // the editor: a press picks or draws; with Shift or by the right button it drags the map, always
    if (editor.open && e.button === 0 && !e.shiftKey && !ids.length && editor.down(e.clientX, e.clientY)) {
      acts.letGo();
      editing = e.pointerId;
      capture(e.pointerId);
      model.stop();
      return;
    }
    capture(e.pointerId);
    let k = ids.indexOf(e.pointerId);
    if (k < 0) k = ids.push(e.pointerId) - 1;
    xs[k] = e.clientX;
    ys[k] = e.clientY;
    model.stop();
    model.hold(true);
    if (ids.length === 2) {
      startPinch();
      twist.on = false;
      drag.on = one.on = spin.on = false;
    } else if (env.free && e.button === 2 && e.pointerType === "mouse" && !editor.open) {
      acts.letGo();
      spin.on = true;
      spin.x = e.clientX;
      spin.y = e.clientY;
      spin.from = cam.a;
    } else {
      startDrag(e.clientX, e.clientY, 0);
      one.on =
        FEATURES.twist &&
        finger &&
        ids.length === 1 &&
        !editor.open &&
        !acts.both &&
        first.on &&
        drag.t - first.t < AGAIN_MS &&
        far(e.clientX - first.x, e.clientY - first.y) < AGAIN_PX;
      one.y = e.clientY;
      one.z = cam.z;
      one.sx = first.x;
      one.sy = first.y;
    }
    el.classList.add("drag");
  };

  const movePinch = (): void => {
    // (a third finger was down and one of the first two is up: the zoom goes on from here, with no jump)
    if (pinch.a !== ids[0] || pinch.b !== ids[1]) startPinch();
    const dx = xs[1]! - xs[0]!,
      dy = ys[1]! - ys[0]!,
      d = far(dx, dy),
      mx = (xs[0]! + xs[1]!) / 2,
      my = (ys[0]! + ys[1]!) / 2;
    model.pinch((pinch.z * d) / pinch.d, mx, my, pinch.seen ? mx - pinch.mx : 0, pinch.seen ? my - pinch.my : 0);
    pinch.seen = true;
    pinch.mx = mx;
    pinch.my = my;
    if (!FEATURES.twist || ids.length !== 2 || acts.editor.open) return;
    const ang = Math.atan2(dy, dx);
    pinch.rot += wrap(ang - pinch.ang);
    pinch.ang = ang;
    if (!twist.on) {
      const pinched = Math.abs(Math.log(d / pinch.d)) > PINCHED;
      if (Math.abs(pinch.rot) <= (pinched ? TURN_AT_ZOOM : TURN_AT)) return;
      twist.on = true;
      twist.rot0 = pinch.rot;
      twist.from = cam.a;
      twist.to = cam.aTo;
    }
    model.twist(twist.from + pinch.rot - twist.rot0, mx, my);
    // (into the next quarter's half: that is where it goes when let go)
    if (!env.free && cam.aTo !== twist.to) buzz(8);
    twist.to = cam.aTo;
  };
  const moveDrag = (x: number, y: number): void => {
    const now = performance.now(),
      dx = x - drag.x,
      dy = y - drag.y,
      dt = Math.max(4, now - drag.t);
    drag.x = x;
    drag.y = y;
    drag.t = now;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (one.on) {
      // the place tapped stays where it is
      if (drag.moved < STILL) return;
      model.setZoomAt(one.z * Math.exp((y - one.y) * ONE_FINGER), one.sx, one.sy);
      zoomedAt = now;
      return;
    }
    model.pull(-dx / cam.z, -dy / cam.z);
    // the hand's speed, px a second, smoothed
    drag.vx = (drag.vx + (dx / dt) * 1000) / 2;
    drag.vy = (drag.vy + (dy / dt) * 1000) / 2;
  };
  const move = (e: PointerEvent): void => {
    const { editor } = acts,
      x = e.clientX,
      y = e.clientY;
    if (editing >= 0) {
      if (e.pointerId === editing && editor.open) editor.move(x, y);
      return;
    }
    const k = ids.indexOf(e.pointerId);
    if (k < 0) {
      const look = !ids.length && !editor.open;
      if (editor.open && !ids.length) {
        // (the editor has the map: nothing is looked at closely)
        acts.letGo();
        editor.hover(x, y);
      }
      acts.hover(x, y, look);
      return;
    }
    xs[k] = x;
    ys[k] = y;
    if (pinch.on && ids.length >= 2) movePinch();
    else if (spin.on) model.twist(spin.from - (x - spin.x) * SPIN, spin.x, spin.y);
    else if (drag.on) moveDrag(x, y);
  };

  const up = (e: PointerEvent): void => {
    const lifted = e.type === "pointerup";
    if (editing >= 0) {
      if (e.pointerId !== editing) return;
      editing = -1;
      if (!acts.editor.open) return;
      if (lifted) acts.editor.up(e.clientX, e.clientY);
      else acts.editor.cancel();
      return;
    }
    const k = ids.indexOf(e.pointerId);
    if (k < 0) return;
    ids.splice(k, 1);
    xs.splice(k, 1);
    ys.splice(k, 1);
    const now = performance.now(),
      last = !ids.length,
      tap = drag.on && last && lifted && drag.moved < STILL;
    if (drag.on && last && drag.moved > STILL && now - drag.t < THROW_MS && far(drag.vx, drag.vy) > THROW_SPEED)
      model.glide(drag.vx, drag.vy);
    if (spin.on) model.untwist();
    drag.on = one.on = spin.on = false;
    // (kept for the next one; a tap that has zoomed is not a first one)
    first.on = tap && e.pointerType === "touch";
    first.t = now;
    first.x = e.clientX;
    first.y = e.clientY;
    if (ids.length < 2) {
      if (twist.on) model.untwist();
      pinch.on = twist.on = false;
    }
    // (one of two fingers is up: the other drags on, and is never a tap)
    if (ids.length === 1) startDrag(xs[0]!, ys[0]!, 99);
    if (last) {
      el.classList.remove("drag");
      model.hold(false);
    }
    if (tap) acts.tap(e.clientX, e.clientY, hadChosen);
  };
  // (a finger lifted leaves the map too: what its tap opened stays open till a tap elsewhere)
  const leave = (e: PointerEvent): void => {
    if (ids.length || e.pointerType !== "mouse") return;
    acts.leave();
    if (acts.editor.open) acts.editor.leave();
  };
  const dblclick = (e: MouseEvent): void => {
    // (the second tap was held and dragged: its zoom is made)
    if (performance.now() - zoomedAt < ZOOMED_MS) return;
    if (!acts.editor.open && !acts.both) model.zoomAt(2, e.clientX, e.clientY);
  };
  // (the right button turns: no menu of the browser over the map then)
  const menu = (e: Event): void => {
    if (env.free) e.preventDefault();
  };
  const wheel = (e: WheelEvent): void => {
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? env.H : 1);
    const atEdge =
      FEATURES.both && dy > 0 && !e.ctrlKey && !acts.both && !acts.editor.open && cam.z <= model.minZ() * EDGE;
    const to = pull(dy, performance.now(), atEdge);
    if (to === "enter") acts.enterBoth();
    else if (to === "zoom") model.zoomAt(Math.exp(-dy * (e.ctrlKey ? WHEEL_PINCH : WHEEL)), e.clientX, e.clientY);
  };

  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("pointerleave", leave);
  el.addEventListener("dblclick", dblclick);
  el.addEventListener("contextmenu", menu);
  el.addEventListener("wheel", wheel, { passive: false });
  return {
    get busy() {
      return ids.length > 0 || editing >= 0;
    },
    detach() {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("dblclick", dblclick);
      el.removeEventListener("contextmenu", menu);
      el.removeEventListener("wheel", wheel);
      if (editing >= 0) acts.editor.cancel();
      if (!ids.length) return;
      if (twist.on || spin.on) model.untwist();
      model.hold(false);
      el.classList.remove("drag");
    },
  };
}
