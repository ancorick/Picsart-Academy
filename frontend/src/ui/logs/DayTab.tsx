// The logs' second page: the lessons of the day shown, room by room.
import { hhmm } from "../../config/schedule";
import { ru } from "../../config/words";
import { useOffice } from "../../view/store";
import { useLessonsNow } from "../lib/useLessonsNow";
import { byRoom, countText, span, stateOf } from "./logText";

export function DayTab() {
  // (a room's name on both floors is the shown one's here)
  const floor = useOffice((s) => s.floor),
    data = useLessonsNow(floor);
  if (!data) return <p className="lg-note">Расписание ещё загружается…</p>;
  const { day, minutes, list } = data,
    rooms = byRoom(list, minutes);
  return (
    <>
      <p className="lg-note">
        {`${day}, ${ru(list.length, "занятие", "занятия", "занятий")} в ${ru(rooms.length, "комнате", "комнатах", "комнатах")}. Время ереванское; отмечено то, что идёт в ${hhmm(minutes)}.`}
      </p>
      {list.length === 0 && <p className="lg-note">В этот день занятий нет.</p>}
      {rooms.map((r) => (
        <article className={r.busy ? "lg-day on" : "lg-day"} key={r.room}>
          <div className="lg-row">
            <span className="lg-name">{r.room}</span>
            <small>{`${r.floor} этаж · ${r.busy ? "занята" : "свободна"}`}</small>
          </div>
          <ol>
            {r.lessons.map((l, k) => {
              const state = stateOf(l, minutes);
              return (
                <li className={state === "now" ? "lg-now" : state} key={k}>
                  <time>{span(l)}</time> <b>{l.group || "—"}</b>
                  {l.teacher && ` · ${l.teacher}`}
                  {countText(l.numbers, state)}
                </li>
              );
            })}
          </ol>
        </article>
      ))}
    </>
  );
}
