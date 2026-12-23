// What the hand on the map does, given to the gestures; and all of it put on the map's element at once.
import { both } from "../../view/both";
import { commands } from "../../view/commands";
import { editor } from "../../view/editor";
import { unfocus } from "../../view/focus";
import { onFrame } from "../../view/screen";
import { adminOpen, office } from "../../view/store";
import { camera } from "../camera/mapCamera";
import { attachGestures, type EditorHook, type GestureActs } from "./gestures";
import { handOn, hideTip, left, look, lookAgain, pointer, setCursor } from "./hover";
import { attachKeys } from "./keys";
import { planPoint } from "./pick";
import { tap } from "./tap";

const editorHook: EditorHook = {
  get open() {
    return adminOpen(office());
  },
  get chosen() {
    return editor.hasSelected();
  },
  down: (sx, sy) => editor.down(planPoint(sx, sy, true)),
  move: (sx, sy) => editor.move(planPoint(sx, sy, false)),
  up: (sx, sy) => editor.up(planPoint(sx, sy, false)),
  cancel: () => editor.cancel(),
  hover(sx, sy) {
    setCursor(editor.cursor());
    editor.hover(planPoint(sx, sy, false));
  },
  leave: () => editor.hover(null),
};
const acts: GestureActs = {
  editor: editorHook,
  get both() {
    return both.on;
  },
  press(finger) {
    if (finger) pointer.on = false;
    hideTip();
  },
  hover(sx, sy, looking) {
    pointer.on = true;
    pointer.x = sx;
    pointer.y = sy;
    if (looking) look(sx, sy);
    else hideTip();
  },
  leave: left,
  tap,
  letGo: unfocus,
  enterBoth: () => commands.showBoth(true),
};

/** The hand, the keyboard and the look under a standing mouse; the function given back takes them off. */
export function attachInput(el: HTMLElement): () => void {
  const gestures = attachGestures(el, camera, acts),
    keysOff = attachKeys(camera),
    looksOff = onFrame(lookAgain);
  handOn({
    el,
    get busy() {
      return gestures.busy;
    },
  });
  return () => {
    handOn(null);
    looksOff();
    keysOff();
    gestures.detach();
  };
}
