// How the wardrobe's dialog opens and shuts: by the settings' row, by its address, by its own buttons and by the browser.
// The dialog itself is asked whether it is open, never the store: the browser shuts it by itself (Escape), and its word of
// it comes late. The store's `wardrobe` follows the dialog; set by somebody else, it opens and shuts it too.
import { flushSync } from "react-dom";
import { isLocked } from "../../view/member";
import { askApproval } from "../../view/profile";
import { forgetPictures } from "../../view/robots/picture";
import { office, setOffice, useOffice } from "../../view/store";
import { createMorph } from "../dom/morph";
import { guardMap } from "./deaf";
import { begin } from "./draft";
import { stopDrawing } from "./drawRobot";
import { createRoute } from "./route";

/** ms after it is shut the dressed pictures are let go: opened again soon, it has them */
const REST = 30_000;

export interface Control {
  /** shut by a press on something in it */
  leave(): void;
  dispose(): void;
}
export function controlWardrobe(dialog: HTMLDialogElement): Control {
  const off = new AbortController(),
    isOpen = (): boolean => dialog.open;
  let rest: ReturnType<typeof setTimeout> | undefined;
  const follow = (): void => {
    if (office().wardrobe !== dialog.open) setOffice({ wardrobe: dialog.open });
  };
  const open = (): void => {
    // (led here by its address: one signs in first, and comes here from there)
    if (isLocked()) return setOffice({ wardrobe: false, door: "login" });
    dialog.inert = false; // (opened again while it still goes back into its button: ui/dom/morph.ts)
    dialog.showModal();
    follow();
    flushSync(() => begin(office().profile, office().others, null, office().member));
    void askApproval();
    dialog.focus();
  };
  const shut = (): void => {
    dialog.close();
    follow();
  };
  const route = createRoute({ history, href: () => location.href, isOpen, open, shut }),
    guard = guardMap(isOpen),
    morph = createMorph(dialog, dialog.open, { from: () => document.getElementById("settings-btn") });
  const leave = (): void => {
    guard.leaving();
    shut();
  };
  // (however it was opened or shut; shut and opened in one step: nothing has happened)
  const eye = new MutationObserver(() => {
    follow();
    morph.set(dialog.open);
    clearTimeout(rest);
    if (dialog.open) return;
    stopDrawing();
    rest = setTimeout(forgetPictures, REST);
  });
  eye.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  dialog.addEventListener("close", route.closed, { signal: off.signal });
  addEventListener("popstate", route.popped, { signal: off.signal });
  const forget = useOffice.subscribe((s, was) => {
    if (s.wardrobe === was.wardrobe || s.wardrobe === dialog.open) return;
    if (s.wardrobe) route.go();
    else shut();
  });
  // the page opened with its address: once the loading card goes
  let wait: (() => void) | undefined;
  if (route.arrive()) {
    if (office().boot !== "on") route.up();
    else
      wait = useOffice.subscribe((s) => {
        if (s.boot === "on") return;
        wait?.();
        route.up();
      });
  }
  return {
    leave,
    dispose() {
      wait?.();
      forget();
      off.abort();
      eye.disconnect();
      guard.dispose();
      clearTimeout(rest);
      stopDrawing();
      morph.dispose();
      if (dialog.open) shut();
    },
  };
}
