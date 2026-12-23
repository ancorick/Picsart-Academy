import { useEffect, useRef, useState } from "react";
import type { TeacherRow } from "../../../events/api/types";
import { useLatest } from "../hooks";
import { api } from "../session";
import { told } from "../tell";
import { AddForm } from "./AddForm";

const stateOf = (t: TeacherRow): string => (t.onMap ? "на карте" : t.account ? "аккаунт есть, персонажа на карте нет" : "нет на карте");

/** The teachers' names out of the schedule, and who of them is on the map; anybody is put there by hand. */
export function TeachersTab({ visit }: { visit: number }) {
  const [teachers, setTeachers] = useState<readonly TeacherRow[] | null>(null),
    [chosen, setChosen] = useState({ name: "", turn: 0 }),
    top = useRef<HTMLDivElement>(null);
  const load = useLatest(() => api.teachers(), setTeachers);
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);

  // (one with an account has a password already: nothing to fill in)
  function put(t: TeacherRow): void {
    if (t.account) return told(api.putTeacher(t.key).then(() => load()));
    setChosen(c => ({ name: t.name, turn: c.turn + 1 }));
    top.current?.scrollIntoView({ block: "nearest" });
  }
  function drop(t: TeacherRow): void {
    if (confirm(`Удалить «${t.name}» из списка учителей? Золотая табличка на карте пропадёт, аккаунт останется.`))
      told(api.dropTeacher(t.key).then(() => load()));
  }
  return (
    <>
      <div className="card" ref={top}>
        <p>
          Список собирается сам из расписания Академии: все, у кого есть занятия с группой сегодня или в
          будущие дни. Новый учитель сам получает аккаунт и появляется на карте. Имя аккаунта на карте совпало с именем отсюда — это учитель, и его имя на золотой табличке.
        </p>
      </div>
      <AddForm key={chosen.turn} name={chosen.name} names={(teachers ?? []).filter(t => !t.account).map(t => t.name)} onAdded={load} />
      <table className="list">
        <thead>
          <tr>
            <th>Имя</th>
            <th>На карте</th>
            <th>Курсы</th>
            <th>По расписанию</th>
            <th />
          </tr>
        </thead>
        <tbody id="t-list">
          {teachers?.map(t => (
            <tr key={t.key}>
              <td>
                <b>{t.name}</b>
              </td>
              <td>
                <span className={`tag ${t.onMap ? "gold" : ""}`}>{stateOf(t)}</span>
              </td>
              <td className="courses">{t.courses.join(", ")}</td>
              <td>{t.fits ? "подходит" : "больше не подходит"}</td>
              <td className="act">
                {!t.onMap && (
                  <button type="button" className="ghost small" onClick={() => put(t)}>
                    Добавить на карту
                  </button>
                )}{" "}
                {!t.fits && (
                  <button type="button" className="danger small" onClick={() => drop(t)}>
                    Удалить
                  </button>
                )}
              </td>
            </tr>
          ))}
          {teachers?.length === 0 && (
            <tr>
              <td colSpan={5} className="muted">
                Пока никого: расписание ещё не получено или под условия никто не подходит.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
