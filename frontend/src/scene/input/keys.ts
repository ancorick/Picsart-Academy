// The map's keys, by where they are on the keyboard (e.code): so they work in the Armenian and the Russian layout too.
import type { CameraModel } from "../../view/camera/model";
import type { PanKey } from "../../view/camera/rules";
import { both } from "../../view/both";
import { commands } from "../../view/commands";
import { FEATURES } from "../../config/features";
import { office } from "../../view/store";
import { letGo } from "./hover";

const PAN: Readonly<Record<string, PanKey>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
};
const ZOOM = 1.5;

/** The digit, the top row's or the number pad's; a keyboard with codes of its own: what it writes. */
const digitOf = (e: KeyboardEvent): string =>
  /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(e.key) ? e.key : "");
const typing = (at: EventTarget | null): boolean =>
  typeof Element !== "undefined" && at instanceof Element && at.closest("input, textarea, select") !== null;

export function attachKeys(
  model: Pick<CameraModel, "keys" | "stopPan">,
  on: Pick<Window, "addEventListener" | "removeEventListener"> = window,
): () => void {
  const down = (e: KeyboardEvent): void => {
    // (used already: the editor's arrows move its item; the wardrobe covers the map)
    if (e.defaultPrevented || office().wardrobe) return;
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    const pan = PAN[e.code];
    if (pan) {
      model.keys.add(pan);
      model.stopPan();
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    const d = digitOf(e),
      esc = e.key === "Escape",
      home = d === "0" || e.code === "KeyF",
      floor = d === "1" ? 1 : d === "2" ? 2 : 0;
    if (esc || home || floor) letGo();
    if (FEATURES.both && (d === "3" || e.code === "KeyB")) commands.showBoth(!both.on);
    else if (both.on && esc) commands.leaveBoth();
    else if (both.on && floor) commands.leaveBoth(floor);
    else if (e.code === "KeyQ") commands.turn(-1);
    else if (e.code === "KeyE") commands.turn(1);
    else if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd") commands.zoom(ZOOM);
    else if (e.key === "-" || e.key === "_" || e.code === "NumpadSubtract") commands.zoom(1 / ZOOM);
    else if (home) commands.fit();
    else if (floor) commands.setFloor(floor);
  };
  const up = (e: KeyboardEvent): void => {
    const pan = PAN[e.code];
    if (pan) model.keys.delete(pan);
  };
  // (the window left with a key held: its keyup never comes)
  const blur = (): void => model.keys.clear();
  on.addEventListener("keydown", down);
  on.addEventListener("keyup", up);
  on.addEventListener("blur", blur);
  return () => {
    on.removeEventListener("keydown", down);
    on.removeEventListener("keyup", up);
    on.removeEventListener("blur", blur);
    model.keys.clear();
  };
}
