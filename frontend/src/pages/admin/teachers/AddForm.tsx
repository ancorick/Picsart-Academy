import { tr } from "../../../config/lang";
import { useEffect, useRef, useState } from "react";
import { makeOnce } from "../once";
import { api } from "../session";
import { tellIn } from "../tell";
import { splitName } from "./name";

interface Props {
  /** already typed: the one chosen in the list */
  readonly name: string;
  /** offered while one types */
  readonly names: readonly string[];
  onAdded(): Promise<void>;
}
/** Somebody put on the map by hand: an account and its person. Whether it is a teacher the service tells by the name. */
export function AddForm({ name, names, onAdded }: Props) {
  const [error, setError] = useState(""),
    [done, setDone] = useState(""),
    [once] = useState(makeOnce),
    first = useRef<HTMLInputElement>(null),
    pass = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (name) pass.current?.focus();
  }, [name]);
  async function add(form: HTMLFormElement): Promise<void> {
    const of = new FormData(form),
      who = splitName(String(of.get("name") ?? ""));
    setError("");
    setDone("");
    if (!who.last) return setError(tr("Напишите имя и фамилию"));
    try {
      const { characters } = await api.addMember({ ...who, password: String(of.get("password") ?? "") });
      // (the name chosen in the list is what a reset would bring back)
      form.reset();
      if (first.current) first.current.value = "";
      setDone(tr("{0} {1}: на карте, {2}", who.first, who.last, characters[0]?.teacher ? tr("учитель (имя есть в базе)") : tr("обычный пользователь (имени нет в базе учителей)")));
      await onAdded();
    } catch (err) {
      tellIn(setError, err);
    }
  }
  return (
    <form
      className="card form"
      id="t-form"
      onSubmit={e => {
        e.preventDefault();
        const form = e.currentTarget;
        void once("add", () => add(form));
      }}
    >
      <h3>{tr("Добавить на карту")}</h3>
      <div className="grid">
        <label>
          {tr("Имя и фамилия")} <input name="name" required maxLength={49} list="t-names" defaultValue={name} ref={first} autoComplete="off" />
        </label>
        <datalist id="t-names">
          {names.map(n => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <label>
          {tr("Пароль для входа на карту")} <input name="password" type="text" required minLength={4} maxLength={100} ref={pass} autoComplete="off" />
        </label>
      </div>
      <div className="row">
        <button type="submit">{tr("Добавить")}</button>
      </div>
      <p className="note" role="status">
        {done}
      </p>
      <p className="error" role="alert">
        {error}
      </p>
    </form>
  );
}
