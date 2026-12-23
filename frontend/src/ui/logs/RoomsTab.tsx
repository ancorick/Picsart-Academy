// The logs' first page: how full each room is now, who is in it, at which lesson. Looked at once a second.
import { tr } from "../../config/lang";
import { useLayoutEffect, useState } from "react";
import { dayOf, hhmm } from "../../config/schedule";
import type { FloorNo } from "../../config/types";
import { countOf } from "../../sim/lessonsNow";
import { roomStats, type FloorStat, type LessonStat, type RoomStat } from "../../sim/roomStats";
import { sessionNow } from "../../view/session";
import { useOffice } from "../../view/store";
import { byLife, people, span, whoText } from "./logText";

const LOOK_MS = 1000;

/** The floor shown first. */
function statsNow(floor: FloorNo): FloorStat[] {
  const sim = sessionNow()?.sim;
  if (!sim) return [];
  return [sim.floors[floor], sim.floors[floor === 1 ? 2 : 1]].map((f) => {
    const stat = roomStats(f);
    return { ...stat, rooms: stat.rooms.sort(byLife) };
  });
}
function useStats(floor: FloorNo): readonly FloorStat[] {
  // (there from the first: the panel opened again goes back to where it was scrolled to)
  const [stats, setStats] = useState<readonly FloorStat[]>(() => statsNow(floor));
  useLayoutEffect(() => {
    let shown = "";
    const look = (): void => {
      const now = statsNow(floor),
        key = JSON.stringify(now);
      if (key === shown) return;
      shown = key;
      setStats(now);
    };
    look();
    const timer = setInterval(look, LOOK_MS);
    return () => clearInterval(timer);
  }, [floor]);
  return stats;
}

function LessonLine({ lesson, there, expected }: { lesson: LessonStat; there: number; expected: number | null }) {
  return (
    <div className="lg-lesson">
      <b>{lesson.group || tr("Урок")}</b>
      {` · ${span(lesson)}`}
      {lesson.teacher && ` · ${lesson.teacher}`}
      <div>
        {tr("пришли {0} из {1}", lesson.came, expected ?? lesson.came + lesson.absent)}
        {lesson.absent > 0 && <span className="lg-off">{` · ${tr("отсутствуют {0}", lesson.absent)}`}</span>}
        {` · ${tr("уже в комнате {0}", there)}`}
      </div>
    </div>
  );
}
function RoomRow({ room, peak, expected }: { room: RoomStat; peak: number; expected: number | null }) {
  const who = whoText(room);
  return (
    <li className={room.lesson ? "on" : ""}>
      <div className="lg-row">
        <span className="lg-name">{room.name}</span>
        <span className="lg-num">{room.n}</span>
      </div>
      <div className="lg-bar">
        <i style={{ width: `${(room.n / peak) * 100}%` }} />
      </div>
      {who && <div className="lg-who">{who}</div>}
      {room.lesson && <LessonLine lesson={room.lesson} there={room.there} expected={expected} />}
    </li>
  );
}

export function RoomsTab() {
  const floor = useOffice((s) => s.floor),
    minute = useOffice((s) => s.minute),
    moment = useOffice((s) => s.moment),
    numbers = useOffice((s) => s.numbers),
    stats = useStats(floor);
  const today = dayOf(new Date()),
    day = moment ? dayOf(moment) : today;
  return (
    <>
      <p className="lg-note">
        {tr("На {0}{1}. Считаются люди на карте: кто стоит или сидит в комнате, включая проходящих.", hhmm(minute), day === today ? "" : `, ${day}`)}
      </p>
      {stats.map(({ n, inside, away, rooms }) => {
        const peak = Math.max(1, ...rooms.map((r) => r.n));
        // (no wrapper: the style knows the floors' headings as the body's own children)
        return [
          <h4 className="lg-floor" key={`h${n}`}>
            {tr("{0} этаж · {1} в здании", n, people(inside))}
            {away > 0 && <small>{` · ${tr("{0} ушли (отсутствуют на уроках)", away)}`}</small>}
          </h4>,
          <ul className="lg-rooms" key={`r${n}`}>
            {rooms.map((r) => (
              <RoomRow
                key={r.name}
                room={r}
                peak={peak}
                expected={(r.lesson && countOf(numbers, day, r.lesson.group)?.expected) ?? null}
              />
            ))}
          </ul>,
        ];
      })}
    </>
  );
}
