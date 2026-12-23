// The search: Ctrl+K (or its button) opens a field at the top of the screen; what is typed finds the rooms of both floors
// and the people with names (view/find.ts). The arrows go through them, Enter or a press takes the camera there; Escape or
// a press beside the card shuts it.
import { tr } from "../../config/lang";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { commands, provide } from "../../view/commands";
import { find, findables, type Found } from "../../view/find";
import { sessionNow } from "../../view/session";
import { adminOpen, office, setOffice, useOffice } from "../../view/store";
import { useMorph } from "../hooks/useMorph";

/** The button on the screen now: at the bottom, or "⋯" where it sits in that menu on a phone. */
const from = (): Element | undefined =>
  [...document.querySelectorAll(".hud [data-act=search], #more-btn")].find((b) => b.getClientRects().length > 0);

function openSearch(): void {
  const s = office();
  if (sessionNow() && !adminOpen(s) && !s.wardrobe) setOffice({ search: true });
}
const shut = (): void => setOffice({ search: false });

export function Search() {
  const open = useOffice((s) => s.search);
  const holder = useRef<HTMLDivElement>(null),
    card = useRef<HTMLDivElement>(null),
    field = useRef<HTMLInputElement>(null),
    list = useRef<HTMLUListElement>(null),
    /** where the focus was: it goes back there, but not when the camera is sent somewhere */
    before = useRef<Element | null>(null);
  const [{ found, at }, setLook] = useState<{ found: readonly Found[]; at: number }>({ found: [], at: 0 });
  const mark = (k: number): void => setLook((s) => (s.at === k ? s : { ...s, at: k }));

  useMorph(holder, open, { from, pane: card });
  useLayoutEffect(() => {
    const input = field.current;
    if (!input) return;
    const look = (): void => {
      const sim = sessionNow()?.sim;
      setLook({ found: sim ? find(findables(sim), input.value) : [], at: 0 });
    };
    if (open) {
      before.current = document.activeElement;
      input.value = "";
      look();
      input.focus();
    } else {
      if (before.current instanceof HTMLElement) before.current.focus();
      before.current = null;
    }
    // (the field is the browser's own, not React's, and the list is there when the event has passed: whoever types by a
    // script reads it at once, tools/check.mjs of the old site)
    const typed = (): void => flushSync(look);
    input.addEventListener("input", typed);
    return () => input.removeEventListener("input", typed);
  }, [open]);
  useLayoutEffect(() => {
    if (open) list.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [open, at, found]);

  useEffect(() => provide({ openSearch }), []);
  useEffect(() => {
    // (from anywhere, a text field too, and before anybody else: Escape here is not to let go of the room looked at)
    const onKey = (e: globalThis.KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === "KeyK") {
        e.preventDefault();
        if (office().search) shut();
        else openSearch();
      } else if (e.key === "Escape" && office().search) {
        e.preventDefault();
        e.stopPropagation();
        shut();
      }
    };
    addEventListener("keydown", onKey, true);
    return () => removeEventListener("keydown", onKey, true);
  }, []);

  const pick = (k: number): void => {
    const what = found[k];
    if (!what) return;
    before.current = null;
    // (at once: the camera looks at what of the screen is free)
    flushSync(shut);
    if ("person" in what.go) commands.followPerson(what.go.person);
    else commands.goRoom(what.go.room, what.go.floor);
  };
  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (found.length) mark((at + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(at);
    }
  };
  return (
    <div className="search" ref={holder} hidden={!open} onPointerDown={(e) => e.target === e.currentTarget && shut()}>
      <div className="sr-card" role="dialog" aria-label={tr("Поиск по офису")} ref={card}>
        <label className="sr-field">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
          <input
            ref={field}
            type="text"
            placeholder={tr("Комната или человек…")}
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-expanded="true"
            aria-controls="sr-list"
            aria-autocomplete="list"
            aria-activedescendant={found.length ? `sr-${at}` : ""}
            onKeyDown={onKeyDown}
          />
          <kbd>Esc</kbd>
        </label>
        <ul className="sr-list" id="sr-list" role="listbox" ref={list}>
          {found.map((o, k) => {
            const dot: CSSProperties & { "--dot": string } = { "--dot": o.color };
            return (
              <li
                key={`${o.kind}|${o.name}`}
                id={`sr-${k}`}
                role="option"
                aria-selected={k === at}
                style={dot}
                onPointerDown={(e) => e.preventDefault()} // (the field keeps the keys)
                onClick={() => pick(k)}
                onPointerMove={() => mark(k)}
              >
                <b>{o.name}</b>
                <span>{o.sub}</span>
              </li>
            );
          })}
          {found.length === 0 && <li className="sr-none">{tr("Ничего не нашлось")}</li>}
        </ul>
      </div>
    </div>
  );
}
