// The rooms' cards opening out of their plates and shutting back: which there are, how far each is open, where it stands.
// The cards themselves are DOM (ui/map/RoomCards), told by the slots of view/cards.ts; here is no three.js.
import type { Vec2 } from "../../config/types";
import { cardSlots, type CardSlot } from "../../view/cards";
import { focusBox, focusedRoom } from "../../view/focus";
import { panelRect, screen } from "../../view/screen";
import { cardBeside, cardOver } from "./layout";

/** seconds a card takes to open, and to shut */
export const CARD_TIME = 0.18;

/** how far each slot is open, 0..1, even in time */
const far = new Float64Array(cardSlots.length);

/** The card of that room, opening, open or shutting; null: none. */
export function cardOf(room: string): CardSlot | null {
  for (let k = 0; k < cardSlots.length; k++) if (cardSlots[k]!.room === room) return cardSlots[k]!;
  return null;
}
function free(k: number): void {
  const c = cardSlots[k]!;
  c.room = "";
  c.on = false;
  c.e = c.w = c.h = 0;
  far[k] = 0;
}
/** All shut at once: another floor, both floors. true: there were some. */
export function dropCards(): boolean {
  let had = false;
  for (let k = 0; k < cardSlots.length; k++)
    if (cardSlots[k]!.room) {
      free(k);
      had = true;
    }
  return had;
}
/**
 * Once a frame. open: the room whose card is asked for (only one that has a plate which opens), null: none; hue: of its
 * plate. true: the rooms with a card are others now (`cards` of the store).
 */
export function tickCards(open: string | null, hue: string, dt: number, calm: boolean): boolean {
  let others = false;
  if (open !== null && !cardOf(open)) {
    let at = 0;
    for (let k = 0; k < cardSlots.length; k++) {
      if (!cardSlots[k]!.room) {
        at = k;
        break;
      }
      // (none free: the one most shut goes)
      if (far[k]! < far[at]!) at = k;
    }
    free(at);
    cardSlots[at]!.room = open;
    cardSlots[at]!.hue = hue;
    others = true;
  }
  const step = calm ? 1 : dt / CARD_TIME;
  for (let k = 0; k < cardSlots.length; k++) {
    const c = cardSlots[k]!;
    if (!c.room) continue;
    // (placed by placeCard if its plate is in the picture)
    c.on = false;
    // (not laid out yet: its size is not known, it waits as a plate)
    if (c.room === open) far[k] = c.w > 0 && c.h > 0 ? Math.min(1, far[k]! + step) : 0;
    else far[k] = far[k]! - step;
    const t = far[k]!;
    if (t <= 0 && c.room !== open) {
      free(k);
      others = true;
    } else c.e = t * t * (3 - 2 * t);
  }
  return others;
}

const at: Vec2 = [0, 0];
/** Its plate is drawn at (x, y), w by h, its middle at sx: the card over it, or beside the room looked at. */
export function placeCard(c: CardSlot, x: number, y: number, w: number, h: number, sx: number): void {
  c.on = true;
  c.px = x;
  c.py = y;
  c.pw = w;
  c.ph = h;
  if (!c.w) return;
  const { W, H, hud } = screen;
  if (!(focusBox.on && focusedRoom() === c.room && cardBeside(focusBox, W, H, hud, c.w, c.h, panelRect, at)))
    cardOver(W, H, hud, sx, y, c.w, c.h, at);
  c.x = at[0];
  c.y = at[1];
}
