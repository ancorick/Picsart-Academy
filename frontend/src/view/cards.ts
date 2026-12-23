// The open rooms' cards: a small fixed pool between the scene (which places them every frame) and ui/map/RoomCards
// (which draws them as DOM and says how large they are). No allocation, no React.
export interface CardSlot {
  /** the plate's key (PlateInfo.key) */
  room: string;
  on: boolean;
  /** "#rrggbb" */
  hue: string;
  /** 0 the pill .. 1 the card, already smoothed */
  e: number;
  /** the pill it grows from, CSS px */
  px: number;
  py: number;
  pw: number;
  ph: number;
  /** the card's corner, written by the scene */
  x: number;
  y: number;
  /** the card's size, written by ui after its layout; 0: not laid out yet, the scene waits with e = 0 */
  w: number;
  h: number;
}
const slot = (): CardSlot => ({ room: "", on: false, hue: "#ffffff", e: 0, px: 0, py: 0, pw: 0, ph: 0, x: 0, y: 0, w: 0, h: 0 });
export const cardSlots: readonly CardSlot[] = [slot(), slot(), slot(), slot()];
