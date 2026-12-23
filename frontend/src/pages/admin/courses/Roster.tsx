import { tr } from "../../../config/lang";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { Person } from "../../../events/api/types";
import { useCurrent, useLatest } from "../hooks";
import { makeOnce } from "../once";
import { api } from "../session";
import { tellIn, told } from "../tell";

interface Props {
  readonly hidden: boolean;
  readonly group: string;
  /** another number at each opening, the same group's too: it is read anew and scrolled to */
  readonly opening: number;
  onChanged(): void;
  onClose(): void;
}

/** A group's students by name. Stays in the page, only hidden, so that it folds away with what was in it. */
export function Roster({ hidden, group, opening, onChanged, onClose }: Props) {
  const [lists, setLists] = useState<{
      readonly group: string;
      readonly students: readonly Person[];
      readonly known: readonly Person[];
    } | null>(null),
    [error, setError] = useState(""),
    [once] = useState(makeOnce),
    open = useCurrent(hidden ? "" : group),
    card = useRef<HTMLElement>(null),
    name = useRef<HTMLInputElement>(null);

  const load = useLatest(
    (key: string) => Promise.all([api.students(key), api.people({ kind: "student" })]),
    ([students, known], key) => setLists({ group: key, students, known }),
  );
  useEffect(() => {
    if (!opening) return;
    setError("");
    told(load(group));
  }, [opening, group, load]);
  useEffect(() => {
    if (lists) card.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [lists]);

  /** (another group may have been opened since: its list is not to be replaced) */
  async function changed(key: string): Promise<void> {
    onChanged();
    if (open.current === key) await load(key);
  }
  async function add(typed: string): Promise<void> {
    setError("");
    try {
      const known = lists?.known ?? (await api.people({ kind: "student" })),
        same = known.find(p => p.name.toLowerCase() === typed.toLowerCase());
      await api.addStudent(group, same ? { personId: same.id } : { name: typed });
      // (the next name may be being typed already)
      if (name.current?.value.trim() === typed) name.current.value = "";
      await changed(group);
    } catch (err) {
      tellIn(setError, err, open.current === group);
    }
  }
  function submit(e: FormEvent): void {
    e.preventDefault();
    const typed = (name.current?.value ?? "").trim();
    void once(`${group}/${typed.toLowerCase()}`, () => add(typed));
  }
  async function drop(p: Person): Promise<void> {
    setError("");
    await api.dropStudent(group, p.id);
    await changed(group);
  }

  // (never one group's students under another's name)
  const students = lists?.group === group ? lists.students : null,
    inGroup = new Set(students?.map(p => p.id));
  return (
    <section className="card" id="roster" hidden={hidden} ref={card}>
      <h3>
        {tr("Студенты группы")} <span id="r-group">{group}</span>
      </h3>
      <form className="row" id="r-add" onSubmit={submit}>
        <input
          ref={name}
          name="name"
          list="r-known"
          placeholder={tr("Имя студента (новый или из списка)")}
          required
          maxLength={120}
        />
        <datalist id="r-known">
          {lists?.known
            .filter(p => !inGroup.has(p.id))
            .map(p => (
              <option key={p.id} value={p.name} />
            ))}
        </datalist>
        <button type="submit">{tr("Добавить в группу")}</button>
        <button type="button" className="ghost" id="r-close" onClick={onClose}>
          {tr("Закрыть")}
        </button>
      </form>
      <p className="error" role="alert">
        {error}
      </p>
      <ul className="people" id="r-list">
        {students?.map(p => (
          <li key={p.id}>
            <span>{p.name + (p.active ? "" : ` ${tr("(неактивен)")}`)}</span>
            <button type="button" className="danger small" onClick={() => told(drop(p))}>
              {tr("Убрать")}
            </button>
          </li>
        ))}
        {students?.length === 0 && <li className="muted">{tr("Список пуст: добавьте студентов по имени.")}</li>}
      </ul>
    </section>
  );
}
