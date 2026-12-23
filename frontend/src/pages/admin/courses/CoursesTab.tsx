import { tr } from "../../../config/lang";
import { useEffect, useRef, useState } from "react";
import type { Course } from "../../../events/api/types";
import { useLatest } from "../hooks";
import { api } from "../session";
import { told } from "../tell";
import { ExpectedInput } from "./ExpectedInput";
import { Roster } from "./Roster";

export function CoursesTab({ visit }: { visit: number }) {
  const [courses, setCourses] = useState<readonly Course[]>([]),
    [typed, setTyped] = useState(""),
    [roster, setRoster] = useState({ open: false, group: "", opening: 0 }),
    /** those whose lessons are over too */
    all = useRef(false);
  const load = useLatest(() => api.courses(all.current), setCourses);
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);

  const t = typed.trim().toLowerCase(),
    shown = courses.filter(c => !t || [c.key, ...c.teachers, ...c.rooms].some(x => x.toLowerCase().includes(t)));
  return (
    <>
      <div className="bar">
        <input
          id="c-q"
          type="search"
          placeholder={tr("Поиск группы, учителя, комнаты")}
          value={typed}
          onChange={e => setTyped(e.target.value)}
        />
        <label className="check">
          <input
            type="checkbox"
            id="c-all"
            onChange={e => {
              all.current = e.target.checked;
              told(load());
            }}
          />{" "}
          {tr("и закончившиеся")}
        </label>
      </div>
      <p className="note">
        {tr("Группы берутся из расписания. «Студентов» — сколько их в группе: число вручную или список поимённо (тогда число по списку, если его не задать).")}
      </p>
      <table className="list">
        <thead>
          <tr>
            <th>{tr("Группа")}</th>
            <th>{tr("Учитель")}</th>
            <th>{tr("Комнаты")}</th>
            <th>{tr("Студентов")}</th>
            <th>{tr("Сегодня")}</th>
            <th />
          </tr>
        </thead>
        <tbody id="c-list">
          {shown.map(c => (
            <tr key={c.key} className={c.active ? "" : "off"}>
              <td>
                <b>{c.key}</b>
                <div className="muted">{c.kinds.join(", ")}</div>
              </td>
              <td>{c.teachers.join(", ") || "—"}</td>
              <td>{c.rooms.join(", ")}</td>
              <td>
                <ExpectedInput course={c} onSaved={load} />
                <div className="muted">{tr("по списку: {0}", c.enrolled)}</div>
              </td>
              <td>
                {c.today.expected === null ? (
                  "—"
                ) : (
                  <span className={`tag ${c.today.marked ? "on" : ""}`}>
                    {`${c.today.present}/${c.today.expected}`}
                  </span>
                )}
              </td>
              <td className="act">
                <button
                  type="button"
                  className="ghost small"
                  onClick={() => setRoster(r => ({ open: true, group: c.key, opening: r.opening + 1 }))}
                >
                  {tr("Студенты")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Roster
        hidden={!roster.open}
        group={roster.group}
        opening={roster.opening}
        onChanged={() => told(load())}
        onClose={() => setRoster(r => ({ ...r, open: false }))}
      />
    </>
  );
}
