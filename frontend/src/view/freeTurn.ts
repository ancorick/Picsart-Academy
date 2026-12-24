// The map turned to any angle, not only by quarters: an admin's, by a switch in the settings, on till they turn it off.
// The right button of a mouse held and moved turns it (scene/input/gestures.ts), two fingers do, and it stays as it was left.
import { read, store } from "./kept";
import { setOffice, type OfficeState } from "./store";

const KEY = "office-v2-quarters-only";

/** The choice kept in this browser: asked once, as the page opens. */
export const freeTurnKept = (): boolean => read(KEY) === null;
export function setFreeTurn(on: boolean): void {
  store(KEY, on ? null : { on: true });
  setOffice({ freeTurn: on });
}
export const turnsFreely = (s: Pick<OfficeState, "admin" | "freeTurn">): boolean => s.admin && s.freeTurn;
