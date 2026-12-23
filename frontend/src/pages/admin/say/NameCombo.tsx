import { tr } from "../../../config/lang";
import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import type { Meta } from "../../../events/api/types";
import { lower, matches, type Named, stepMark } from "./say";

interface Props {
  readonly value: string;
  readonly people: readonly Named[];
  readonly roles: Meta["roles"];
  /** the names whose line is on the map now, in small letters */
  readonly showing: ReadonlySet<string>;
  onType(value: string): void;
  onPick(name: string): void;
  onLeave(): void;
}

/** Whose line it is: a field with a list of names of its own. A name that is not in the list may be left in it too. */
export function NameCombo({ value, people, roles, showing, onType, onPick, onLeave }: Props) {
  const [open, setOpen] = useState(false),
    [mark, setMark] = useState(-1),
    input = useRef<HTMLInputElement>(null),
    rows = useRef<HTMLUListElement>(null);
  const list = matches(people, value),
    at = Math.min(mark, list.length - 1),
    chosen = lower(value);

  // The row marked is kept in sight, the chosen one is in the middle when the list opens. (By scrollTop:
  // scrollIntoView would move the page too.)
  useLayoutEffect(() => {
    const box = rows.current;
    if (!open || !box) return;
    const marked = box.querySelector<HTMLElement>(".at"),
      on = marked ? null : box.querySelector<HTMLElement>(".on");
    if (marked) {
      // (rows are of a broken height: offsetTop would be a pixel off)
      const row = marked.getBoundingClientRect(),
        top = box.getBoundingClientRect().top + box.clientTop,
        over = row.bottom - top - box.clientHeight;
      if (row.top < top) box.scrollTop += row.top - top;
      else if (over > 0) box.scrollTop += over;
    } else if (on) box.scrollTop = on.offsetTop + on.offsetHeight / 2 - box.clientHeight / 2;
  }, [open, at]);

  function show(): void {
    if (open) return;
    setOpen(true);
    setMark(-1);
  }
  function shut(): void {
    setOpen(false);
    setMark(-1);
  }
  function pick(name: string): void {
    shut();
    onPick(name);
  }
  function key(e: KeyboardEvent): void {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setMark(stepMark(open ? at : -1, e.key, list.length));
    } else if (e.key === "Enter" && open && at >= 0) {
      e.preventDefault();
      pick(list[at].name);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      shut();
    } else if (e.key === "Enter") shut(); // (the form is sent)
  }
  // On the press and not on the click: the field must not lose the cursor before it.
  function arrow(e: PointerEvent): void {
    e.preventDefault();
    if (open) return shut();
    input.current?.focus();
    show();
  }

  return (
    <div className="combo say-name" id="say-who">
      <input
        ref={input}
        name="name"
        maxLength={120}
        placeholder={tr("Чья: начните писать имя")}
        role="combobox"
        aria-expanded={open}
        aria-controls="say-list"
        aria-autocomplete="list"
        aria-activedescendant={open && at >= 0 ? `say-opt-${at}` : ""}
        aria-label={tr("Чья надпись")}
        value={value}
        onChange={e => {
          onType(e.target.value);
          setOpen(true);
          setMark(e.target.value.trim() ? 0 : -1);
        }}
        onFocus={show}
        onClick={show}
        onKeyDown={key}
        onBlur={() => {
          shut();
          onLeave();
        }}
      />
      <button type="button" className="combo-arrow" tabIndex={-1} aria-label={tr("Показать список")} onPointerDown={arrow} />
      <ul className="combo-list" id="say-list" role="listbox" hidden={!open} ref={rows}>
        {open &&
          list.map((p, k) => (
            <li
              key={p.id}
              id={`say-opt-${k}`}
              role="option"
              aria-selected={k === at}
              className={`${k === at ? "at" : ""}${p.name.toLowerCase() === chosen ? " on" : ""}`}
              onPointerDown={e => {
                e.preventDefault();
                pick(p.name);
              }}
            >
              <span className="combo-name">{p.name}</span>
              {showing.has(p.name.toLowerCase()) && <i className="combo-dot" title={tr("Надпись сейчас на карте")} />}
              <small>{p.role === null ? tr("Учитель") : roles[p.role] || tr("Персонал")}</small>
            </li>
          ))}
        {open && !list.length && <li className="combo-none">{tr("Никого с таким именем")}</li>}
      </ul>
    </div>
  );
}
