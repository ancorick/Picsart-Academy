import { useEffect } from "react";
import { flushSync } from "react-dom";
import { editor } from "../../view/editor";
import { office } from "../../view/store";

const FIELDS = "input, textarea, select";

/** Ctrl+Z in a number of the item with nothing typed since it was taken (NumberField): there is nothing of its own to undo. */
const undoIn = (field: Element, e: KeyboardEvent): boolean =>
  e.ctrlKey &&
  (e.code === "KeyZ" || e.key.toLowerCase() === "z") &&
  field instanceof HTMLInputElement &&
  field.closest(".ha-fields") !== null &&
  field.value === field.defaultValue &&
  !field.validity.badInput;

/**
 * The editor's keys while its panel is open: before the map's own (the capture phase; the map leaves alone what is
 * prevented), so an arrow moves the chosen item and not the camera. Not while a field of the page has the focus, but for
 * the undo after a number was given: the focus stays in its field.
 */
export function useEditorKeys(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    const down = (e: KeyboardEvent): void => {
      const field = e.target instanceof Element ? e.target.closest(FIELDS) : null;
      if (office().wardrobe || (field && !undoIn(field, e))) return;
      if (flushSync(() => editor.key(e))) e.preventDefault();
    };
    const up = (): void => editor.released();
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", up);
    };
  }, [open]);
}
