import { tr } from "../../../config/lang";
import { useEffect, useState } from "react";
import type { Account, Meta, Person, TeacherRow } from "../../../events/api/types";
import { useLatest } from "../hooks";
import { api } from "../session";
import { told } from "../tell";
import { AccountForm } from "./AccountForm";
import { MembersList } from "./MembersList";

/** Who signs in to this page. One's own account (`meId`) stands apart: it is neither deleted nor turned off here. */
export function AccountsTab({ visit, meta, meId }: { visit: number; meta: Meta; meId: string }) {
  const [accounts, setAccounts] = useState<readonly Account[]>([]),
    /** a login made or gone: the accounts of the map are read anew */
    [changes, setChanges] = useState(0),
    [people, setPeople] = useState<readonly Person[]>([]),
    [teachers, setTeachers] = useState<readonly TeacherRow[]>([]);
  const load = useLatest(
    () => Promise.all([api.accounts(), api.people({ kind: "staff", all: true }), api.teachers()]),
    ([list, staff, table]) => {
      setAccounts(list);
      setPeople(staff);
      // (those who have not one yet)
      const has = new Set(list.map(a => a.personName || a.name));
      setTeachers(table.filter(t => !has.has(t.name)));
    },
  );
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);

  const reload = async (): Promise<void> => {
    setChanges(n => n + 1);
    await load();
  };
  function newPassword(a: Account): void {
    const password = prompt(tr("Новый пароль для {0} (от 8 символов):", a.login));
    if (password) told(api.changeAccount(a.id, { password }).then(() => alert(tr("Пароль изменён"))));
  }
  const turn = (a: Account): void => told(api.changeAccount(a.id, { active: !a.active }).then(() => load()));
  function drop(a: Account): void {
    if (confirm(tr("Удалить аккаунт {0}?{1}", a.login, a.role === "teacher" ? ` ${tr("Вход на карту и персонаж учителя тоже исчезнут.")}` : ""))) told(api.dropAccount(a.id).then(reload));
  }

  const own = accounts.find(a => a.id === meId),
    rest = accounts.filter(a => a.id !== meId);
  return (
    <>
      <div className="card own-account">
        <p>
          {tr("Аккаунт — это логин и пароль учителя или администратора для входа на эту страницу. Учитель с тем же паролем входит и на карту, по имени и фамилии: все, кто есть на карте, — в первом списке, логины для панели — под ним.")}
        </p>
        {own && (
          <div className="row">
            <span>
              {tr("Вы вошли как")} <b>{own.login}</b>
            </span>
            <button type="button" className="ghost small" id="u-own" onClick={() => newPassword(own)}>
              {tr("Сменить пароль")}
            </button>
          </div>
        )}
      </div>
      <MembersList visit={visit && visit + changes} onChanged={() => told(reload())} />
      <details className="logins" id="u-logins">
        <summary>{tr("Логины для входа в панель (")}{accounts.length})</summary>
        <AccountForm people={people} teachers={teachers} meta={meta} onCreated={reload} />
        <table className="list">
          <thead>
            <tr>
              <th>{tr("Логин")}</th>
              <th>{tr("Роль")}</th>
              <th>{tr("Человек")}</th>
              <th>{tr("Статус")}</th>
              <th />
            </tr>
          </thead>
          <tbody id="u-list">
            {rest.map(a => (
              <tr key={a.id} className={a.active ? "" : "off"}>
                <td>
                  <b>{a.login}</b>
                </td>
                <td>{a.role === "admin" ? tr("Администратор") : tr("Учитель")}</td>
                <td>{a.personName || a.name || "—"}</td>
                <td>
                  <span className={`tag ${a.active ? "on" : ""}`}>{a.active ? tr("активен") : tr("выключен")}</span>
                </td>
                <td className="act">
                  <button type="button" className="ghost small" onClick={() => newPassword(a)}>
                    {tr("Новый пароль")}
                  </button>{" "}
                  <button type="button" className="ghost small" onClick={() => turn(a)}>
                    {a.active ? tr("Выключить") : tr("Включить")}
                  </button>{" "}
                  <button type="button" className="danger small" onClick={() => drop(a)}>
                    {tr("Удалить")}
                  </button>
                </td>
              </tr>
            ))}
            {own && rest.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  {tr("Других аккаунтов нет. Создайте вход для учителя в форме выше.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </details>
    </>
  );
}
