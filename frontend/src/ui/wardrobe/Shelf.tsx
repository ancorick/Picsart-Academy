import { tr } from "../../config/lang";
import { Fragment, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { fullName } from "../../config/profile";
import { isOffered } from "../../config/wear";
import { useOffice } from "../../view/store";
import { act, inSight } from "./dom";
import { LOOKS, TABS, draft, idOf, openTab, shelfOf, useDraft } from "./draft";
import { LookTile, ThingTile } from "./Tile";

/** The right of the panel: whole looks, then the things one by one, by tabs. */
export function Shelf() {
  const tab = useDraft((s) => s.tab),
    round = useDraft((s) => s.round),
    kept = useDraft((s) => s.kept),
    account = useOffice((s) => (s.member ? fullName(s.member) : "")),
    offered = (id: string): boolean => isOffered(id, account, kept?.wear ?? []),
    tabs = useRef<HTMLDivElement>(null),
    shelf = useRef<HTMLDivElement>(null);
  const button = (): HTMLElement | null => tabs.current?.querySelector<HTMLElement>("[aria-selected=true]") ?? null;
  const go = (id: string): void => {
    act(() => openTab(id));
    // (the open one pressed again too: to its beginning)
    if (shelf.current) shelf.current.scrollTop = 0;
  };
  useLayoutEffect(() => {
    const b = button();
    if (tabs.current && b) inSight(tabs.current, b);
    if (shelf.current) shelf.current.scrollTop = 0;
  }, [tab, round]);
  const onKey = (e: KeyboardEvent): void => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const k = TABS.findIndex(([id]) => id === draft().tab),
      next = TABS[(k + d + TABS.length) % TABS.length];
    if (next) go(next[0]);
    button()?.focus();
  };
  return (
    <div className="wd-main">
      <div className="wd-tabs" role="tablist" aria-label={tr("Гардероб")} ref={tabs} onKeyDown={onKey}>
        {TABS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            className="wd-tab"
            role="tab"
            id={`wd-tab-${id}`}
            data-tab={id}
            aria-controls="wd-shelf"
            aria-selected={id === tab}
            tabIndex={id === tab ? 0 : -1}
            onClick={() => go(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="wd-shelf" id="wd-shelf" role="tabpanel" aria-labelledby={`wd-tab-${tab}`} ref={shelf}>
        {/* (nothing is made before the panel is first opened) */}
        {round > 0 && tab === "looks" && LOOKS.filter(([, wear]) => wear.every((w) => offered(idOf(w)))).map(([name, wear]) => <LookTile key={name} name={name} wear={wear} />)}
        {round > 0 &&
          shelfOf(tab).map(({ heading, things }) => (
            <Fragment key={things[0]?.on}>
              {heading && <h3 className="wd-part">{heading}</h3>}
              {things.filter((t) => offered(t.id)).map((t) => (
                <ThingTile key={t.id} t={t} />
              ))}
            </Fragment>
          ))}
      </div>
    </div>
  );
}
