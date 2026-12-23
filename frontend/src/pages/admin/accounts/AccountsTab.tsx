import { useEffect, useState } from "react";
import type { Account, Meta, Person } from "../../../events/api/types";
import { useLatest } from "../hooks";
import { api } from "../session";
import { told } from "../tell";
import { AccountForm } from "./AccountForm";

/** `meId`: one's own account cannot be deleted. */
export function AccountsTab({ visit, meta, meId }: { visit: number; meta: Meta; meId: string }) {
  const [accounts, setAccounts] = useState<readonly Account[]>([]),
    [people, setPeople] = useState<readonly Person[]>([]);
  const load = useLatest(
    () => Promise.all([api.accounts(), api.people({ all: true })]),
    ([list, all]) => {
      setAccounts(list);
      setPeople(all.filter(p => p.kind !== "student"));
    },
  );
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);

  function newPassword(a: Account): void {
    const password = prompt(`Новый пароль для ${a.login} (от 8 символов):`);
    if (password) told(api.changeAccount(a.id, { password }).then(() => alert("Пароль изменён")));
  }
  const turn = (a: Account): void => told(api.changeAccount(a.id, { active: !a.active }).then(() => load()));
  function drop(a: Account): void {
    if (confirm(`Удалить аккаунт ${a.login}?`)) told(api.dropAccount(a.id).then(() => load()));
  }

  return (
    <>
      <AccountForm people={people} meta={meta} onCreated={load} />
      <table className="list">
        <thead>
          <tr>
            <th>Логин</th>
            <th>Роль</th>
            <th>Человек</th>
            <th>Статус</th>
            <th />
          </tr>
        </thead>
        <tbody id="u-list">
          {accounts.map(a => (
            <tr key={a.id} className={a.active ? "" : "off"}>
              <td>
                <b>{a.login}</b>
              </td>
              <td>{a.role === "admin" ? "Администратор" : "Учитель"}</td>
              <td>{a.personName || a.name || "—"}</td>
              <td>
                <span className={`tag ${a.active ? "on" : ""}`}>{a.active ? "активен" : "выключен"}</span>
              </td>
              <td className="act">
                <button type="button" className="ghost small" onClick={() => newPassword(a)}>
                  Новый пароль
                </button>{" "}
                <button type="button" className="ghost small" onClick={() => turn(a)}>
                  {a.active ? "Выключить" : "Включить"}
                </button>{" "}
                <button type="button" className="danger small" disabled={a.id === meId} onClick={() => drop(a)}>
                  Удалить
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
