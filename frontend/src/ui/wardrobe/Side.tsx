import { useRef, type RefObject } from "react";
import { fullName, nameError, tidy } from "../../config/profile";
import { removeProfile, saveProfile, showMe } from "../../view/profile";
import { act } from "./dom";
import { canRedo, canUndo, draft, forgetKept, nameIt, put, say, step, useDraft, worn } from "./draft";
import { ICONS, Icon, IconButton } from "./Icon";
import { Names } from "./Names";
import { Stage } from "./Stage";
import { Worn } from "./Worn";

/** The left of the panel: the robot, whose it is, its colours or its names, Save. */
export function Side({ save, leave }: { save: RefObject<HTMLButtonElement | null>; leave(): void }) {
  const undo = useRef<HTMLButtonElement>(null),
    redo = useRef<HTMLButtonElement>(null),
    first = useRef<HTMLInputElement>(null),
    last = useRef<HTMLInputElement>(null),
    back = useDraft(canUndo),
    ahead = useDraft(canRedo),
    bare = useDraft((s) => worn(s).length === 0),
    naming = useDraft((s) => s.naming),
    kept = useDraft((s) => s.kept);

  const go = (d: -1 | 1): void => {
    act(() => step(d));
    // (no further that way: the button is off, and the focus goes to the other one, not lost to the map under the panel)
    if (undo.current?.disabled && !redo.current?.disabled) redo.current?.focus();
    else if (redo.current?.disabled && !undo.current?.disabled) undo.current?.focus();
  };
  const strip = (): void => {
    act(() => put([])); // (a step as any other: the step back puts it all on again)
    undo.current?.focus();
  };
  const ask = (on: boolean): void => {
    act(() => nameIt(on));
    if (on) first.current?.focus();
  };
  const keep = (): void => {
    if (!first.current || !last.current) return;
    if (!draft().naming && !draft().kept) return ask(true);
    const a = nameError(first.current.value, "first"),
      b = nameError(last.current.value, "last");
    act(() => say({ first: a, last: b }));
    if (a || b) return (a ? first : last).current?.focus();
    saveProfile({ first: tidy(first.current.value), last: tidy(last.current.value), wear: worn(draft()) });
    leave();
    showMe();
  };
  const show = (): void => {
    leave();
    showMe();
  };
  const away = (): void => {
    removeProfile(); // (the draft stays: taken away by mistake, they are one Save from being back)
    act(forgetKept);
    first.current?.focus();
  };
  return (
    <div className={naming ? "wd-side naming" : "wd-side"}>
      <header className="wd-head">
        <h2 id="wd-title">Мой персонаж</h2>
        <div className="wd-steps">
          <IconButton name="Снять всё" d={ICONS.strip} className="wd-strip" disabled={bare} onClick={strip} />
          <IconButton name="Отменить" d={ICONS.undo} ref={undo} disabled={!back} onClick={() => go(-1)} />
          <IconButton name="Вернуть" d={ICONS.redo} ref={redo} disabled={!ahead} onClick={() => go(1)} />
        </div>
      </header>
      <Stage />
      <button type="button" className="wd-quiet wd-who" aria-expanded={naming} aria-controls="wd-form" hidden={!kept} onClick={() => ask(!naming)}>
        <span>{kept && fullName(kept)}</span>
        <Icon d={ICONS.pencil} size={16} />
      </button>
      <div className="wd-foot">
        <Worn />
        <Names first={first} last={last} onSave={keep} onShow={show} onDelete={away} />
      </div>
      <div className="wd-send">
        <button
          type="button"
          className="wd-quiet wd-back"
          onClick={() => {
            ask(false);
            save.current?.focus();
          }}
        >
          Назад
        </button>
        <button type="submit" form="wd-form" className="wd-save" ref={save}>
          Сохранить
        </button>
      </div>
    </div>
  );
}
