// A tap or a click on the map: a panel beside it shuts, a floor of the two is gone to, a room by its plate, a person.
import { FEATURES } from "../../config/features";
import { both } from "../../view/both";
import { isCalm } from "../../view/calm";
import { CLOSE_TAPPED } from "../../view/camera/places";
import { commands } from "../../view/commands";
import { focusedRoom } from "../../view/focus";
import { tapHops } from "../../view/lessonWaves";
import { adminOpen, office } from "../../view/store";
import { hopClock } from "../effects/clock";
import { hideTip, letGo, look } from "./hover";
import { floorAt, personAt, plateAt } from "./pick";

/** hadChosen: the editor had an item chosen as the map was pressed. */
export function tap(sx: number, sy: number, hadChosen: boolean): void {
  // (a phone: a tap beside what is open shuts it, and only that)
  if (commands.tapBeside(hadChosen) || adminOpen(office())) return;
  // (the press hid the label: a click brings it back)
  look(sx, sy);
  if (both.on) {
    const n = floorAt(sx, sy);
    if (n) commands.leaveBoth(n);
    return;
  }
  const plate = plateAt(sx, sy);
  if (plate) {
    if (focusedRoom() !== plate.key) commands.goRoom(plate.key);
    // (the same plate again; its card may be tapped with nothing coming of it)
    else if (!plate.card) letGo();
    return;
  }
  const who = personAt(sx, sy);
  if (!who) return letGo();
  if (FEATURES.tapHop && !isCalm()) tapHops.start(who.uid, hopClock());
  commands.followPerson(who, CLOSE_TAPPED);
  hideTip();
}
