import { tr } from "../../../config/lang";
import { useState } from "react";
import type { AccountRole, Meta, Person, TeacherRow } from "../../../events/api/types";
import { roleName } from "../people/person";
import { makeOnce } from "../once";
import { api } from "../session";
import { tellIn } from "../tell";

interface Props {
  /** the staff */
  readonly people: readonly Person[];
  /** the table of teachers: a teacher's account is one of theirs */
  readonly teachers: readonly TeacherRow[];
  readonly meta: Meta;
  onCreated(): Promise<void>;
}

export function AccountForm({ people, teachers, meta, onCreated }: Props) {
  const [error, setError] = useState(""),
    [role, setRole] = useState<AccountRole>("teacher"),
    [once] = useState(makeOnce);
  async function create(form: HTMLFormElement): Promise<void> {
    const of = new FormData(form),
      field = (name: string): string => String(of.get(name) ?? "");
    setError("");
    try {
      await api.addAccount({
        login: field("login"),
        password: field("password"),
        role,
        ...(role === "teacher" ? { name: field("teacher") } : { personId: field("personId") || null }),
      });
      form.reset();
      await onCreated();
    } catch (err) {
      tellIn(setError, err);
    }
  }
  return (
    <form
      className="card form"
      id="u-form"
      onSubmit={e => {
        e.preventDefault();
        const form = e.currentTarget;
        void once("create", () => create(form));
      }}
    >
      <h3>{tr("Новый аккаунт")}</h3>
      <div className="grid">
        <label>
          {tr("Логин")} <input name="login" required pattern="[\w.@\-]{3,60}" autoComplete="off" />
        </label>
        <label>
          {tr("Пароль")} <input name="password" type="text" required minLength={8} autoComplete="off" />
        </label>
        <label>
          {tr("Роль")}{" "}
          <select name="role" value={role} onChange={e => setRole(e.target.value as AccountRole)}>
            <option value="teacher">{tr("Учитель")}</option>
            <option value="admin">{tr("Администратор")}</option>
          </select>
        </label>
        {role === "teacher" ? (
          <label>
            {tr("Учитель из базы")}{" "}
            <select name="teacher" required>
              <option value="">—</option>
              {teachers.map(t => (
                <option key={t.key} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            {tr("Человек")}{" "}
            <select name="personId">
              <option value="">—</option>
              {people.map(p => (
                <option key={p.id} value={p.id}>{`${p.name} (${roleName(p, meta)})`}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="row">
        <button type="submit">{tr("Создать")}</button>
      </div>
      <p className="error" role="alert">
        {error}
      </p>
    </form>
  );
}
