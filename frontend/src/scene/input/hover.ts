// What is under a mouse that stands or moves over the map: a room's plate opens into its card, a person's label comes
// up, with both floors that floor's plate lights up. Looked at anew eight times a second too: people walk under a mouse
// that stands still.
import { both } from "../../view/both";
import { focusedPerson, focusedRoom, unfocus } from "../../view/focus";
import { tipAt } from "../../view/screen";
import { sessionNow } from "../../view/session";
import { adminOpen, office, setOffice, type Tip } from "../../view/store";
import { tipOf } from "../../view/texts";
import { floorAt, personAt, plateAt } from "./pick";

/** ms between two looks under a mouse that stands */
const AGAIN = 120;

/** Where the mouse is over the map, CSS px; on false: it is not over it, or a finger came. */
export const pointer = { on: false, x: 0, y: 0 };

/** The map as it is now, given by MapInput; null: there is none. */
export interface Hand {
  readonly el: HTMLElement;
  /** something is pressed on it: nothing is looked at meanwhile */
  readonly busy: boolean;
}
let hand: Hand | null = null;
export function handOn(h: Hand | null): void {
  hand = h;
  pointer.on = false;
}
export function setCursor(cursor: string): void {
  if (hand && hand.el.style.cursor !== cursor) hand.el.style.cursor = cursor;
}

function setTip(tip: Tip | null): void {
  const was = office().tip;
  if (was === tip || (was && tip && was.title === tip.title && was.text === tip.text && was.dot === tip.dot)) return;
  setOffice({ tip });
}
export const hideTip = (): void => setTip(null);
function setOpen(room: string | null): void {
  if (office().openRoom !== room) setOffice({ openRoom: room });
}

/** Looks at what is at that point. open: the room whose card was the open one in the last frame. */
export function look(sx: number, sy: number, open: string | null = office().openRoom): void {
  const session = sessionNow(),
    state = office();
  if (!session || !hand || hand.busy || adminOpen(state)) return;
  if (both.on) {
    hideTip();
    setOpen(null);
    both.over = floorAt(sx, sy);
    setCursor(both.over ? "pointer" : "");
    return;
  }
  const plate = plateAt(sx, sy, open);
  // (with none under the mouse the card of the room looked at closely stays)
  setOpen(plate ? plate.key : focusedRoom());
  const who = plate ? null : personAt(sx, sy);
  setCursor(plate || who ? "pointer" : "");
  // (whoever the camera goes with has a plate over their head)
  if (!who || who === focusedPerson()) return hideTip();
  tipAt.x = sx;
  tipAt.y = sy;
  setTip(tipOf(who, (id) => session.floors[state.floor].byId.get(id)));
}

let looked = 0;
/** Once a frame, after the labels have their places; now: ms. */
export function lookAgain(now: number): void {
  if (!pointer.on || now - looked <= AGAIN) return;
  looked = now;
  look(pointer.x, pointer.y);
}

/** The mouse has left the map: only what is looked at closely keeps its card. */
export function left(): void {
  pointer.on = false;
  setOpen(focusedRoom());
  hideTip();
}

/**
 * What is looked at closely let go. Its card shuts with it, but for a mouse on the plate or on the card: looked at
 * anew at once, else the card would shut for a moment and open again.
 */
export function letGo(): void {
  const open = office().openRoom;
  unfocus();
  if (pointer.on) look(pointer.x, pointer.y, open);
}
