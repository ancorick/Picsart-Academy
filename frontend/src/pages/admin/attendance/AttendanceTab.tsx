import { tr } from "../../../config/lang";
import { useEffect, useRef, useState } from "react";
import { type DayLesson, dayOf, hhmm } from "../../../config/schedule";
import { useEvery, useLatest } from "../hooks";
import { api } from "../session";
import { told } from "../tell";
import { MarkForm } from "./MarkForm";
import { groupsOfDay } from "./mark";

const today = (): string => dayOf(new Date());

export function AttendanceTab({ visit }: { visit: number }) {
  /** null: not read yet */
  const [groups, setGroups] = useState<ReadonlyMap<string, DayLesson> | null>(null),
    [picked, setPicked] = useState({ group: "", day: "", asking: 0 }),
    date = useRef<HTMLInputElement>(null),
    /** the day that was today when the field was last put to it */
    todayThen = useRef(today()),
    /** changed on the screen and not saved */
    unsaved = useRef(false);
  const load = useLatest(
    (day: string) => Promise.all([api.courses(true), api.day(day)]),
    ([mine, { lessons }], day) => {
      const found = groupsOfDay(mine, lessons);
      setGroups(found);
      setPicked(p => ({
        group: found.has(p.group) ? p.group : ([...found.keys()][0] ?? ""),
        day,
        asking: p.asking + 1,
      }));
    },
  );
  // (an emptied field is today)
  const read = (): void => told(load(date.current?.value || today()));
  /** The page left open over midnight: a field that stood at today goes on to the new one. */
  function newDay(): boolean {
    const was = todayThen.current,
      now = today();
    todayThen.current = now;
    if (was === now || date.current?.value !== was) return false;
    date.current.value = now;
    return true;
  }
  useEffect(() => {
    if (!visit) return;
    newDay();
    read();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit]);
  useEvery(60_000, () => {
    if (visit && !unsaved.current && newDay()) read();
  });

  return (
    <>
      <div className="bar">
        <input type="date" id="a-date" ref={date} defaultValue={today()} onChange={read} />
        <select
          id="a-group"
          value={picked.group}
          onChange={e => {
            const group = e.target.value;
            setPicked(p => ({ ...p, group, asking: p.asking + 1 }));
          }}
        >
          {[...(groups ?? [])].map(([key, l]) => (
            <option key={key} value={key}>
              {`${hhmm(l.from)}–${hhmm(l.to)} · ${key} · ${l.room}`}
            </option>
          ))}
        </select>
      </div>
      <p className="note" id="a-note">
        {groups?.size === 0 ? tr("В этот день у ваших групп нет занятий.") : ""}
      </p>
      <MarkForm hidden={!groups?.size} group={picked.group} day={picked.day} asking={picked.asking} unsaved={unsaved} />
    </>
  );
}
