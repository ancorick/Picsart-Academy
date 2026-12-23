// «Мой персонаж»: a panel over the whole screen. At the left the robot, large, as it would be, with what it has on by name
// and in what colours; at the right what there is to put on, each on the robot itself. Nothing changes on the map before
// Save; shut without it, all is as it was. Opened by the store's `wardrobe` (the settings' row) or by ?wardrobe.
import { tr } from "../../config/lang";
import { useEffect, useRef, type SyntheticEvent } from "react";
import { controlWardrobe, type Control } from "./control";
import { act } from "./dom";
import { draft, nameIt } from "./draft";
import { ICONS, IconButton } from "./Icon";
import { Shelf } from "./Shelf";
import { Side } from "./Side";

export function Wardrobe() {
  const dialog = useRef<HTMLDialogElement>(null),
    control = useRef<Control>(null),
    save = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!dialog.current) return;
    const c = (control.current = controlWardrobe(dialog.current));
    return () => c.dispose();
  }, []);
  const leave = (): void => control.current?.leave();
  // (Escape, the names being written: back to the colours, not out of the panel)
  const onCancel = (e: SyntheticEvent): void => {
    if (!draft().naming) return;
    e.preventDefault();
    act(() => nameIt(false));
    save.current?.focus();
  };
  // `open`, `inert` and `style` are not React's here: control.ts and the morph write them.
  // (the map's keys are not for what is typed or pressed here)
  return (
    <dialog className="wardrobe" id="wardrobe" aria-labelledby="wd-title" tabIndex={-1} ref={dialog} onKeyDown={(e) => e.stopPropagation()} onCancel={onCancel}>
      <div className="wd-body">
        <Side save={save} leave={leave} />
        <Shelf />
      </div>
      <IconButton name={tr("Закрыть")} d={ICONS.shut} className="wd-shut" onClick={leave} />
    </dialog>
  );
}
