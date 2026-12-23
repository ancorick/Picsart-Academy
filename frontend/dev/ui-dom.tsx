// The real buttons and time box, and plain stand-ins for the panels others write: each is one element with the old site's
// classes and whatever is put into it (window.uiDom.fill), so that its boxes can be laid beside the old page's.
import { StrictMode, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useMedia } from "../src/ui/hooks/useMedia";
import { useMorph } from "../src/ui/hooks/useMorph";
import { useSheet } from "../src/ui/hooks/useSheet";
import { Hud } from "../src/ui/Hud";
import { buttonOf, listenForPanels, panelEl, panelRef, PHONE, providePanels, shutPanel, tapBeside, togglePanel } from "../src/ui/panels";
import { canShare, shareOrCopy } from "../src/ui/share";
import { TimeBox } from "../src/ui/TimeBox";
import { provide } from "../src/view/commands";
import { office, setOffice, useOffice, type Panel } from "../src/view/store";

const GRIP = `<div class="sh-grip sh-handle" aria-hidden="true"></div>`,
  rows = (n: number): string => Array.from({ length: n }, (_, k) => `<p style="margin:0;padding:8px 16px">Строка ${k + 1}</p>`).join("");
const html: Record<string, string> = {
  logs: `${GRIP}<div class="lg-head sh-handle"><b>Логи</b><button type="button" class="lg-close">×</button></div><div class="lg-body">${rows(30)}</div>`,
  now: `${GRIP}<button type="button" class="nw-head sh-handle"><span class="nw-title">Сейчас идут</span><span class="nw-fold">▾</span></button><div class="nw-body">${rows(30)}</div>`,
  settings: `<div class="st-page" data-page="list"><div class="st-head">Настройки</div>${rows(2)}</div>`,
  admin: `<div class="ha-head"><b>Админ</b></div><div class="ha-body">${rows(10)}</div>`,
  search: `<div class="sr-card"><label class="sr-field"><input type="text"></label><ul class="sr-list">${rows(4)}</ul></div>`,
};
const covers: number[] = [],
  gone: string[] = [];
let redraw = (): void => {};
declare global {
  interface Window {
    uiDom: object;
  }
}
window.uiDom = {
  office,
  setOffice,
  covers,
  gone,
  canShare,
  shareOrCopy,
  tapBeside,
  fill(name: string, inner: string) {
    html[name] = inner;
    redraw();
  },
};

/** What is inside comes as text, so its handles are looked for once it is there. */
function useParts(p: Panel | "now", selectors: readonly string[]) {
  const refs = [useRef<HTMLElement>(null), useRef<HTMLElement>(null)],
    el = useRef<HTMLElement>(null),
    of = p === "now" ? el : panelEl(p);
  useLayoutEffect(() => {
    selectors.forEach((s, k) => {
      const ref = refs[k];
      if (ref) ref.current = of.current?.querySelector<HTMLElement>(s) ?? null;
    });
  });
  return { el, refs };
}
function Card({ panel, className }: { panel: "settings" | "admin"; className: string }) {
  const open = useOffice((s) => s.panel === panel);
  useMorph(panelEl(panel), open, { from: () => buttonOf(panel), gone: () => gone.push(panel) });
  return (
    <section className={className} ref={panelRef(panel)} hidden={!open} dangerouslySetInnerHTML={{ __html: html[panel] ?? "" }}
      onClick={(e) => (e.target as Element).closest(".ha-close") && shutPanel("close")} />
  );
}
function Logs() {
  const open = useOffice((s) => s.panel === "logs"),
    { refs } = useParts("logs", [".sh-grip", ".lg-head"]);
  useMorph(panelEl("logs"), open, { from: () => buttonOf("logs"), gone: () => gone.push("logs") });
  useSheet(panelEl("logs"), { open, shut: () => shutPanel("swap"), handles: refs, tall: true });
  return (
    <section className="logs sheet" id="logs" ref={panelRef("logs")} hidden={!open} dangerouslySetInnerHTML={{ __html: html["logs"] ?? "" }}
      onClick={(e) => (e.target as Element).closest(".lg-close") && shutPanel("close")} />
  );
}
function Now() {
  const open = useOffice((s) => s.lessons),
    phone = useMedia(PHONE),
    [full, setFull] = useState(false),
    { el, refs } = useParts("now", [".sh-grip", ".nw-head"]);
  const sheet = useSheet(el, { open, shut: () => setOffice({ lessons: false }), handles: refs, tall: true, onFull: setFull });
  useLayoutEffect(() => {
    Object.assign(window.uiDom, { lower: () => sheet.current?.lower() });
  });
  return (
    <>
      <div className="nw-shade" hidden={!(phone && open && full)} />
      <section className={`now sheet${open ? " open" : ""}${full ? " full" : ""}`} ref={el} dangerouslySetInnerHTML={{ __html: html["now"] ?? "" }}
        onClick={(e) => (e.target as Element).closest(".nw-head") && setOffice({ lessons: !open })} />
    </>
  );
}
function Search() {
  const open = useOffice((s) => s.search),
    holder = useRef<HTMLDivElement>(null),
    pane = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    pane.current = holder.current?.querySelector<HTMLElement>(".sr-card") ?? null;
  });
  useMorph(holder, open, {
    pane,
    from: () =>
      [...document.querySelectorAll(".hud [data-act=search], #more-btn")].find((b) => b.getClientRects().length > 0),
  });
  return <div className="search" ref={holder} hidden={!open} onClick={(e) => e.target === holder.current && setOffice({ search: false })} dangerouslySetInnerHTML={{ __html: html["search"] ?? "" }} />;
}
function Page() {
  const [key, setKey] = useState(0);
  redraw = () => setKey((k) => k + 1);
  return (
    <>
      <Hud />
      <TimeBox />
      <Card key={`a${key}`} panel="admin" className="house-admin" />
      <Search key={`s${key}`} />
      <Logs key={`l${key}`} />
      <Now key={`n${key}`} />
      <button type="button" className="settings-btn" id="settings-btn" onClick={() => togglePanel("settings")}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
        </svg>
      </button>
      <Card key={`c${key}`} panel="settings" className="settings" />
    </>
  );
}
providePanels();
listenForPanels();
provide({ cover: (px) => void covers.push(px), openSearch: () => setOffice({ search: true }) });
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
