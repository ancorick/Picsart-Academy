import { useEffect, useRef, useState } from "react";
import type { Kind, Meta, Person } from "../../../events/api/types";
import { useCurrent, useLatest } from "../hooks";
import { makeOnce } from "../once";
import { api } from "../session";
import { tellIn, told } from "../tell";
import { PersonForm } from "./PersonForm";
import { draftOf, inputOf, ofSchedule, roleName } from "./person";

const SOURCE: Readonly<Record<string, string>> = { manual: "вручную", classrooms: "из расписания", api: "по API" };
const SEARCH_MS = 250;

export function PeopleTab({ visit, meta }: { visit: number; meta: Meta }) {
  /** null: not read yet */
  const [people, setPeople] = useState<readonly Person[] | null>(null),
    [form, setForm] = useState(() => ({
      open: false,
      opening: 0,
      person: null as Person | null,
      draft: draftOf(null, "staff", meta),
      error: "",
    })),
    [once] = useState(makeOnce),
    formNow = useCurrent(form);
  // (the fields keep themselves; what is asked for is read when the question is sent)
  const filter = useRef<{ kind: Kind | ""; q: string; all: boolean }>({ kind: "staff", q: "", all: false }),
    typing = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useLatest(() => api.people(filter.current), setPeople);
  const reload = (): void => told(load());
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);
  useEffect(() => () => clearTimeout(typing.current), []);

  const openForm = (person: Person | null): void =>
    setForm(f => ({
      open: true,
      opening: f.opening + 1,
      person,
      draft: draftOf(person, filter.current.kind || "staff", meta),
      error: "",
    }));
  async function save(): Promise<void> {
    // (by the time of the answer the form may be shut, or open for somebody else)
    const { opening, person, draft } = form,
      there = (): boolean => formNow.current.open && formNow.current.opening === opening;
    setForm(f => ({ ...f, error: "" }));
    try {
      const body = inputOf(draft);
      await (person ? api.changePerson(person.id, body) : api.addPerson(body));
    } catch (e) {
      tellIn(error => setForm(f => ({ ...f, error })), e, there());
      return;
    }
    setForm(f => (f.opening === opening ? { ...f, open: false } : f));
    reload();
  }
  async function turn(p: Person): Promise<void> {
    const { active } = await api.changePerson(p.id, { active: !p.active });
    // (their form, if it is open, would put it back when saved)
    setForm(f => (f.person?.id === p.id ? { ...f, draft: { ...f.draft, active } } : f));
    await load();
  }
  function drop(p: Person): void {
    if (confirm(`Удалить «${p.name}» совсем? (Из групп и посещаемости тоже)`))
      told(api.dropPerson(p.id).then(() => load()));
  }

  return (
    <>
      <div className="bar">
        <select
          id="p-kind"
          defaultValue="staff"
          onChange={e => {
            filter.current.kind = e.target.value as Kind | "";
            reload();
          }}
        >
          <option value="">Все</option>
          <option value="staff">Персонал</option>
          <option value="teacher">Учителя</option>
          <option value="student">Студенты</option>
        </select>
        <input
          id="p-q"
          type="search"
          placeholder="Поиск по имени, роли, почте"
          onChange={e => {
            filter.current.q = e.target.value;
            clearTimeout(typing.current);
            typing.current = setTimeout(reload, SEARCH_MS);
          }}
        />
        <label className="check">
          <input
            type="checkbox"
            id="p-all"
            onChange={e => {
              filter.current.all = e.target.checked;
              reload();
            }}
          />{" "}
          и неактивные
        </label>
        <button type="button" id="p-new" onClick={() => openForm(null)}>
          + Добавить
        </button>
      </div>
      <PersonForm
        hidden={!form.open}
        title={form.person ? `Изменить: ${form.person.name}` : "Новый человек"}
        fixed={ofSchedule(form.person)}
        draft={form.draft}
        meta={meta}
        error={form.error}
        opening={form.opening}
        onChange={draft => setForm(f => ({ ...f, draft }))}
        onSave={() => void once(String(form.opening), save)}
        onCancel={() => setForm(f => ({ ...f, open: false }))}
      />
      <table className="list">
        <thead>
          <tr>
            <th>Имя</th>
            <th>Тип / роль</th>
            <th>Этаж</th>
            <th>Откуда</th>
            <th />
          </tr>
        </thead>
        <tbody id="p-list">
          {people?.map(p => (
            <tr key={p.id} className={p.active ? "" : "off"}>
              <td>
                <b>{p.name}</b>
                {p.email && <div className="muted">{p.email}</div>}
              </td>
              <td>{roleName(p, meta)}</td>
              <td>{p.floor ?? "—"}</td>
              <td>
                <span className="tag">{SOURCE[p.source] || p.source}</span>
              </td>
              <td className="act">
                <button type="button" className="ghost small" onClick={() => told(turn(p))}>
                  {p.active ? "Убрать с места" : "Вернуть"}
                </button>{" "}
                <button type="button" className="ghost small" onClick={() => openForm(p)}>
                  Изменить
                </button>
                {!ofSchedule(p) && (
                  <>
                    {" "}
                    <button type="button" className="danger small" onClick={() => drop(p)}>
                      Удалить
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
          {people?.length === 0 && (
            <tr>
              <td colSpan={5} className="muted">
                Никого. «+ Добавить» — новый человек.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
