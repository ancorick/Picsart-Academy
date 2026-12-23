import { tr } from "../../config/lang";
import { Fragment, memo, type CSSProperties } from "react";
import type { Room, ScheduleItem } from "../../config/schedule";
import { countText, kindOf, shortDate, weekHint, weekOf, weekPlace } from "./board";

interface Props {
  readonly items: readonly ScheduleItem[];
  readonly rooms: readonly Room[];
  readonly shown: string;
  readonly today: string;
}
/** The week of the day shown: rooms down, days across, each cell a small track of the day's hours. */
export const WeekGrid = memo(function WeekGrid({ items, rooms, shown, today }: Props) {
  const week = weekOf(items, shown);
  return (
    <>
      <div />
      {week.map(({ day }) => (
        <div key={day} className={day === today ? "dh today" : "dh"}>
          {shortDate(day)}
        </div>
      ))}
      {rooms.map(room => (
        <Fragment key={room.name}>
          <div className="rn">{room.name}</div>
          {week.map(({ day, lessons }) => {
            const mine = lessons.filter(l => l.room === room.name);
            return (
              <div key={day} className={day === today ? "cell today" : "cell"}>
                <div className="mini">
                  {mine.map((l, k) => {
                    const left = weekPlace(l.from),
                      style = { "--c": kindOf(l.kind).colour, left: `${left}%`, width: `${weekPlace(l.to) - left}%` };
                    return <i key={k} style={style as CSSProperties} title={weekHint(l)} />;
                  })}
                </div>
                <span className="n">{mine.length ? countText(mine.length) : tr("свободна")}</span>
              </div>
            );
          })}
        </Fragment>
      ))}
    </>
  );
});
