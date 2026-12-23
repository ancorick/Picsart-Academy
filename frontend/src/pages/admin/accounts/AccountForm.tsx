import { useState } from "react";
import type { AccountRole, Meta, Person } from "../../../events/api/types";
import { roleName } from "../people/person";
import { makeOnce } from "../once";
import { api } from "../session";
import { tellIn } from "../tell";

interface Props {
  readonly people: readonly Person[];
  readonly meta: Meta;
  onCreated(): Promise<void>;
}

export function AccountForm({ people, meta, onCreated }: Props) {
  const [error, setError] = useState(""),
    [once] = useState(makeOnce);
  async function create(form: HTMLFormElement): Promise<void> {
    const of = new FormData(form),
      field = (name: string): string => String(of.get(name) ?? "");
    setError("");
    try {
      await api.addAccount({
        login: field("login"),
        password: field("password"),
        role: field("role") as AccountRole,
        personId: field("personId") || null,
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
      <h3>Новый аккаунт</h3>
      <div className="grid">
        <label>
          Логин <input name="login" required pattern="[\w.@\-]{3,60}" autoComplete="off" />
        </label>
        <label>
          Пароль <input name="password" type="text" required minLength={8} autoComplete="off" />
        </label>
        <label>
          Роль{" "}
          <select name="role">
            <option value="teacher">Учитель</option>
            <option value="admin">Администратор</option>
          </select>
        </label>
        <label>
          Человек{" "}
          <select name="personId">
            <option value="">—</option>
            {people.map(p => (
              <option key={p.id} value={p.id}>{`${p.name} (${roleName(p, meta)})`}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        <button type="submit">Создать</button>
      </div>
      <p className="error" role="alert">
        {error}
      </p>
    </form>
  );
}
