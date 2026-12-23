import { tr } from "../../config/lang";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { dayOf, minutesOf, onDay, roomsOf, type ScheduleItem } from "../../config/schedule";
import { loadSchedule } from "../../events/schedule";
import { boardOf, headline, KINDS, nowText, shortDate, shownDay } from "./board";
import { DayBoard } from "./DayBoard";
import { WeekGrid } from "./WeekGrid";

const MINUTE_MS = 60_000;
type Loaded = { readonly items: readonly ScheduleItem[] } | { readonly error: string } | null;

function useSchedule(): Loaded {
  const [loaded, setLoaded] = useState<Loaded>(null);
  useEffect(() => {
    let gone = false;
    loadSchedule().then(
      ({ items }) => gone || setLoaded({ items }),
      (e: unknown) => gone || setLoaded({ error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      gone = true;
    };
  }, []);
  return loaded;
}
/** The present moment, a new one every minute. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}
/** On a narrow screen the board opens at the present minute, or at the first lesson there is on it. */
function scrollToNow(wrap: HTMLElement): void {
  if (wrap.scrollWidth <= wrap.clientWidth + 4) return;
  const line = wrap.querySelector<HTMLElement>(".nowline"),
    first = wrap.querySelector(".slot"),
    board = wrap.firstElementChild;
  if (!board || !first) return;
  const at = line ? line.offsetLeft : first.getBoundingClientRect().left - board.getBoundingClientRect().left;
  wrap.scrollLeft = Math.max(0, at - wrap.clientWidth / 2);
}

/** asked: the address's ?date= */
export function SchedulesPage({ asked }: { asked: string | null }) {
  const loaded = useSchedule(),
    moment = useNow(),
    today = dayOf(moment),
    shown = shownDay(asked, today),
    isToday = shown === today,
    now = isToday ? minutesOf(moment) : null;
  const items = loaded && "items" in loaded ? loaded.items : null,
    rooms = useMemo(() => (items ? roomsOf(items) : []), [items]),
    lessons = items ? onDay(items, shown) : [],
    board = useMemo(() => (items ? boardOf(rooms, onDay(items, shown)) : null), [items, rooms, shown]);

  const wrap = useRef<HTMLDivElement>(null);
  // (once, when the lessons have come: later the board stays where it was put by hand)
  useLayoutEffect(() => {
    if (items && wrap.current) scrollToNow(wrap.current);
  }, [items]);

  const told = items && now !== null ? nowText(now, lessons, rooms.length) : null;
  return (
    <main>
      <header className="top">
        <h1>{tr("Расписание аудиторий")}</h1>
        <p className="when" id="when">
          {items ? (
            headline(shown, rooms.length, lessons.length)
          ) : loaded && "error" in loaded ? (
            <span className="error">
              {tr("Не удалось загрузить расписание с classrooms.picsartacademy.am ({0}). Обновите страницу.", loaded.error)}
            </span>
          ) : (
            tr("Загружаю расписание…")
          )}
        </p>
      </header>

      <section className="day" aria-labelledby="day-title">
        <div className="day-head">
          <h2 id="day-title">{!items || isToday ? tr("Сегодня") : shortDate(shown)}</h2>
          <p className="now" id="now">
            {told && (
              <>
                <b>{told.time}</b>
                {told.rest}
              </>
            )}
          </p>
        </div>
        {items ? <DayBoard board={board} now={now} wrap={wrap} /> : <EmptyBoard className="board" id="board" />}
      </section>

      <section className="week" aria-labelledby="week-title">
        <h2 id="week-title">{tr("Неделя")}</h2>
        {items ? (
          <div className="board-wrap">
            <div className="weekgrid" id="week">
              <WeekGrid items={items} rooms={rooms} shown={shown} today={today} />
            </div>
          </div>
        ) : (
          <EmptyBoard className="weekgrid" id="week" />
        )}
      </section>

      <footer className="foot">
        <ul className="legend" id="legend">
          {Object.values(KINDS).map(({ label, colour }) => (
            <li key={label} style={{ "--c": colour } as CSSProperties}>
              {label}
            </li>
          ))}
        </ul>
        <p className="source">
          {tr("Данные:")} <a href="https://classrooms.picsartacademy.am/api/schedules">classrooms.picsartacademy.am</a>{tr(". Время ереванское. Другой день: добавьте к адресу")} <code>?date=2026-12-01</code>.
        </p>
      </footer>
    </main>
  );
}

const EmptyBoard = (props: { className: string; id: string }) => (
  <div className="board-wrap">
    <div {...props} />
  </div>
);
