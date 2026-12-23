// What the buttons at the bottom do besides opening the panels (../panels.ts).
import type { FloorNo } from "../../config/types";
import { commands } from "../../view/commands";
import { office, setOffice } from "../../view/store";

/** Whoever is looked at closely is let go first: the camera would bring their floor back. */
export function pressFloor(n: FloorNo): void {
  commands.letGo();
  if (office().both) commands.leaveBoth(n);
  else commands.setFloor(n);
}
/** Both floors at once, and back to the one they were entered from. */
export function pressBoth(): void {
  commands.letGo();
  if (office().both) commands.leaveBoth();
  else commands.showBoth();
}
export function pressFit(): void {
  commands.letGo();
  commands.fit();
}
export function pressSearch(): void {
  if (office().search) setOffice({ search: false });
  else commands.openSearch();
}
