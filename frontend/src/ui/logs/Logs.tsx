// The logs: how full the rooms are, the day's lessons, what people do. All of it is read from the map itself at the moment
// it shows. The page chosen and its tick live as long as the site's page does; what is in it, only while it is seen.
import { tr } from "../../config/lang";
import { useLayoutEffect, useRef, useState } from "react";
import { useOffice } from "../../view/store";
import { useMorph } from "../hooks/useMorph";
import { useSheet } from "../hooks/useSheet";
import { buttonOf, panelEl, panelRef, shutPanel } from "../panels";
import { DayTab } from "./DayTab";
import { FeedTab } from "./FeedTab";
import { RoomsTab } from "./RoomsTab";

const TABS = [
  ["rooms", tr("Комнаты")],
  ["day", tr("Расписание")],
  ["feed", tr("Лента")],
] as const;
type Tab = (typeof TABS)[number][0];
const close = (): void => shutPanel("close");

export function Logs() {
  const open = useOffice((s) => s.panel === "logs"),
    [tab, setTab] = useState<Tab>("rooms"),
    [onlyFloor, setOnlyFloor] = useState(false),
    /** seen still: shut, it goes back into its button with all that is in it */
    [seen, setSeen] = useState(open);
  const grip = useRef<HTMLDivElement>(null),
    head = useRef<HTMLDivElement>(null),
    body = useRef<HTMLDivElement>(null),
    /** how far it is scrolled: what is in it goes when it is shut, and comes back to the same place */
    top = useRef(0);
  if (open && !seen) setSeen(true);
  useMorph(panelEl("logs"), open, { from: () => buttonOf("logs"), gone: () => setSeen(false) });
  useSheet(panelEl("logs"), { open, shut: close, handles: [grip, head], tall: true });
  useLayoutEffect(() => {
    if (open && body.current) body.current.scrollTop = top.current;
  }, [open]);
  return (
    <section className="logs sheet" id="logs" aria-label={tr("Логи")} hidden={!open} ref={panelRef("logs")}>
      <div className="sh-grip sh-handle" aria-hidden="true" ref={grip} />
      <div className="lg-head sh-handle" ref={head}>
        <b>{tr("Логи")}</b>
        <div className="lg-tabs" role="tablist">
          {TABS.map(([id, text]) => (
            <button
              key={id}
              type="button"
              role="tab"
              className="lg-tab"
              data-tab={id}
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              {text}
            </button>
          ))}
        </div>
        <button type="button" className="lg-close" aria-label={tr("Закрыть логи")} onClick={close}>
          ×
        </button>
      </div>
      <div className="lg-body" ref={body} onScroll={(e) => (top.current = e.currentTarget.scrollTop)}>
        {seen && tab === "rooms" && <RoomsTab />}
        {seen && tab === "day" && <DayTab />}
        {seen && tab === "feed" && <FeedTab onlyFloor={onlyFloor} onOnlyFloor={setOnlyFloor} />}
      </div>
    </section>
  );
}
