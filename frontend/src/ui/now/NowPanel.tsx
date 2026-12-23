// The lessons on at the moment shown and the next ones of the next two hours: a row takes the camera to its room, a
// teacher's name to the teacher, and what the camera was taken to from here is in the address (view/address.ts). Folded to
// a pill by its head, kept so in this browser. On a phone it is a sheet over a shade.
import { tr } from "../../config/lang";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { hhmm } from "../../config/schedule";
import { onAndSoon, type LessonsNow, type MapLesson } from "../../sim/lessonsNow";
import { openAsked, remember } from "../../view/address";
import { isCalm } from "../../view/calm";
import { commands, provide } from "../../view/commands";
import { panelRect } from "../../view/screen";
import { office, setOffice, useOffice } from "../../view/store";
import { useMedia } from "../hooks/useMedia";
import { useSheet } from "../hooks/useSheet";
import { useLessonsNow } from "../lib/useLessonsNow";
import { PHONE, shutPanel } from "../panels";
import { LessonRow } from "./LessonRow";
import { rowKeys } from "./rowText";

const KEY = "office-now-open",
  /** a phone's sheet slides down before it is a pill again (style.css: .now.open.shut) */
  SLIDE_MS = 200;

function keepOpen(open: boolean): void {
  try {
    localStorage.setItem(KEY, open ? "1" : "0");
  } catch {
    // (the storage is shut to us)
  }
}
/** What the panel's place on the screen is, for the open room's card to keep clear of it. */
function tellRect(el: HTMLElement): void {
  const r = el.getBoundingClientRect();
  panelRect.on = r.width > 0;
  panelRect.left = r.left;
  panelRect.top = r.top;
  panelRect.right = r.right;
  panelRect.bottom = r.bottom;
}

export function NowPanel() {
  const open = useOffice((s) => s.lessons),
    phone = useMedia(PHONE),
    data = useLessonsNow();
  const panel = useRef<HTMLElement>(null),
    grip = useRef<HTMLDivElement>(null),
    head = useRef<HTMLButtonElement>(null);
  const [wasOpen, setWasOpen] = useState(open),
    /** shut already, and on the screen still: it slides down */
    [leaving, setLeaving] = useState(false),
    /** a finger has slid it away itself */
    [flung, setFlung] = useState(false),
    [full, setFull] = useState(false);
  if (wasOpen !== open) {
    setWasOpen(open);
    setLeaving(!open && phone && !flung && !isCalm());
    setFlung(false);
  }
  const shown = open || leaving,
    { now, next } = useMemo(() => (data ? onAndSoon(data) : { now: [], next: [] }), [data]),
    quiet = data !== null && now.length === 0;

  // by hand, not by className: the sheet keeps classes of its own on this element
  useLayoutEffect(() => {
    const list = panel.current?.classList;
    list?.toggle("open", shown);
    list?.toggle("quiet", quiet);
    list?.toggle("shut", leaving);
  }, [shown, quiet, leaving]);
  const sheet = useSheet(panel, {
    open: shown,
    shut: () => {
      setFlung(true);
      setOffice({ lessons: false });
    },
    handles: [grip, head],
    tall: true,
    onFull: setFull,
  });
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);
  // one sheet at a time (a panel opened while this one is open cannot be: the sheet lies over the buttons)
  useEffect(() => {
    const p = office().panel;
    // (a step later: it is shut at once, and React is at work here)
    if (open && phone && (p === "time" || p === "logs" || p === "admin")) queueMicrotask(() => shutPanel("beside"));
  }, [open, phone]);

  useEffect(() => useOffice.subscribe((s, was) => s.lessons !== was.lessons && keepOpen(s.lessons)), []);
  useEffect(() => openAsked(), []);
  useEffect(() => provide({ openNow: () => setOffice({ lessons: true }) }), []);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const tell = (): void => tellRect(el),
      size = new ResizeObserver(tell);
    size.observe(el);
    addEventListener("resize", tell);
    return () => {
      size.disconnect();
      removeEventListener("resize", tell);
      panelRect.on = false;
    };
  }, []);
  useLayoutEffect(() => {
    if (panel.current) tellRect(panel.current);
  }, [shown, phone]);

  /** The camera is on its way: the place into the address, a phone's sheet down to let it be seen. */
  const went = (kind: "room" | "who", name: string | null): boolean => {
    if (name === null) return false;
    remember({ kind, name });
    sheet.current?.lower();
    return true;
  };
  const toRoom = (l: MapLesson): void => void went("room", commands.goRoom(l.room, l.floor));
  const toTeacher = (name: string, l: MapLesson): void => {
    if (!went("who", commands.goPerson(name))) toRoom(l);
  };
  const rows = (list: readonly MapLesson[], live: boolean, minutes: number, keys = rowKeys(list)) => (
    <ul className="nw-list">
      {list.map((l, k) => (
        <LessonRow
          key={keys[k]}
          lesson={l}
          live={live}
          minutes={minutes}
          onRoom={toRoom}
          onTeacher={toTeacher}
        />
      ))}
    </ul>
  );
  const body = ({ minutes, picked }: LessonsNow) => (
    <>
      {now.length > 0 ? (
        rows(now, true, minutes)
      ) : (
        <p className="nw-note">{picked ? tr("В это время уроков нет.") : tr("Сейчас уроков нет.")}</p>
      )}
      {next.length > 0 && (
        <>
          <p className="nw-sec">{tr("Скоро")}</p>
          {rows(next, false, minutes)}
        </>
      )}
    </>
  );
  return (
    <>
      <div
        className={leaving ? "nw-shade shut" : "nw-shade"}
        aria-hidden="true"
        hidden={!(phone && shown && full)}
        onClick={() => setOffice({ lessons: false })}
      />
      <section className="now sheet" aria-label={tr("Уроки сейчас")} ref={panel}>
        <div className="sh-grip sh-handle" aria-hidden="true" ref={grip} />
        <button
          type="button"
          className="nw-head sh-handle"
          aria-expanded={shown}
          aria-controls="now-list"
          ref={head}
          onClick={() => setOffice((s) => ({ lessons: !s.lessons }))}
        >
          <i className="nw-live" aria-hidden="true" />
          <span className="nw-title">{data?.picked ? tr("В {0} идёт", hhmm(data.minutes)) : tr("Сейчас идёт")}</span>
          <span className="nw-count">{data ? String(now.length) : ""}</span>
          <span className="nw-fold" aria-hidden="true">
            ▾
          </span>
        </button>
        <div className="nw-body" id="now-list">
          {shown && (data ? body(data) : <p className="nw-note">{tr("Расписание ещё загружается…")}</p>)}
        </div>
      </section>
    </>
  );
}
