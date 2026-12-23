// The day and time chooser: the map shows the office at the moment picked, Yerevan's time. Its fields are the browser's
// own (uncontrolled): a day half typed is "" for a while, and a field React writes would lose it.
import { tr } from "../config/lang";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { dayOf, hhmm, minutesOf } from "../config/schedule";
import { commands } from "../view/commands";
import { sessionNow } from "../view/session";
import { office, useOffice } from "../view/store";
import { useMorph } from "./hooks/useMorph";
import { useSheet } from "./hooks/useSheet";
import { buttonOf, panelEl, panelRef, shutPanel } from "./panels";
import { lessonsNote, momentAt, SLIDER, sliderAt } from "./shell/moment";

const GROW = { from: () => buttonOf("time") };
/** the note follows what the map shows: a change of floor, lessons that begin */
const LOOK_MS = 1500;

const close = (): void => shutPanel("close");
/** the rooms with a lesson on, of the floor shown */
function liveRooms(): string[] | null {
  const { schedule, floor } = office(),
    s = sessionNow();
  return schedule && s ? [...s.sim.floors[floor].live.keys()] : null;
}

export function TimeBox() {
  const open = useOffice((s) => s.panel === "time"),
    moment = useOffice((s) => s.moment),
    floor = useOffice((s) => s.floor),
    schedule = useOffice((s) => s.schedule);
  const date = useRef<HTMLInputElement>(null),
    slider = useRef<HTMLInputElement>(null),
    grip = useRef<HTMLDivElement>(null),
    head = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState("12:00"),
    [note, setNote] = useState("");

  useMorph(panelEl("time"), open, GROW);
  useSheet(panelEl("time"), { open, shut: close, handles: [grip, head] });

  /** The two fields at a moment. */
  const show = useCallback((at: Date): void => {
    if (date.current) date.current.value = dayOf(at);
    if (slider.current) slider.current.value = String(sliderAt(at));
  }, []);
  const pick = useCallback((at: Date | null): void => {
    if (at) commands.setMoment(at);
  }, []);

  useLayoutEffect(() => {
    if (open || moment) show(moment ?? new Date());
  }, [open, moment, show]);
  useLayoutEffect(() => {
    if (!open) return;
    const look = (): void => {
      setTime(hhmm(minutesOf(office().moment ?? new Date())));
      setNote(lessonsNote(liveRooms()));
    };
    look();
    const timer = setInterval(look, LOOK_MS);
    return () => clearInterval(timer);
  }, [open, moment, floor, schedule]);
  // React's onChange is the browser's "input": every part of a day typed would send the people about
  useEffect(() => {
    const field = date.current,
      onPick = (): void => pick(momentAt(field?.value ?? "", Number(slider.current?.value)));
    field?.addEventListener("change", onPick);
    return () => field?.removeEventListener("change", onPick);
  }, [pick]);

  const slide = (): void => pick(momentAt(date.current?.value || dayOf(new Date()), Number(slider.current?.value)));
  const step = (minutes: number): void => {
    const at = new Date((office().moment ?? new Date()).getTime() + minutes * 60_000);
    pick(momentAt(dayOf(at), minutesOf(at)));
  };
  const backToNow = (): void => {
    commands.setMoment(null);
    show(new Date());
  };
  return (
    <section className="timebox sheet" id="timebox" aria-label={tr("День и время")} hidden={!open} ref={panelRef("time")}>
      <div className="sh-grip sh-handle" aria-hidden="true" ref={grip} />
      <div className="tb-head sh-handle" ref={head}>
        <b>{tr("День и время")}</b>
        <button type="button" className="tb-close" aria-label={tr("Закрыть")} onClick={close}>
          ×
        </button>
      </div>
      <label className="tb-row">
        <span>{tr("День")}</span>
        <input type="date" id="tb-date" ref={date} />
      </label>
      <label className="tb-row">
        <span>{tr("Время")}</span>
        <output id="tb-time">{time}</output>
      </label>
      <input
        type="range"
        id="tb-slider"
        min={SLIDER.from}
        max={SLIDER.to}
        step={SLIDER.step}
        defaultValue={720}
        aria-label={tr("Время суток")}
        ref={slider}
        onInput={slide}
      />
      <div className="tb-ticks" aria-hidden="true">
        <span>6:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00</span>
      </div>
      <p className="tb-note" id="tb-note">
        {note}
      </p>
      <div className="tb-actions">
        <button type="button" className="tb-step" data-step="-30" onClick={() => step(-30)}>
          {tr("−30 мин")}
        </button>
        <button type="button" className="tb-step" data-step="30" onClick={() => step(30)}>
          {tr("+30 мин")}
        </button>
        <button type="button" className="tb-now" onClick={backToNow}>
          {tr("Сейчас")}
        </button>
      </div>
    </section>
  );
}
