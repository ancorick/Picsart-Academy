import { useEffect, useState } from "react";
import type { MemberRow } from "../../../events/api/types";
import { useLatest } from "../hooks";
import { api } from "../session";
import { told } from "../tell";

const when = new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", year: "numeric" });
const nameOf = (m: MemberRow): string => `${m.first} ${m.last}`;

/** The accounts people made themselves on the map: a forgotten password is given anew here, there is no other way. */
export function MembersList({ visit }: { visit: number }) {
  const [members, setMembers] = useState<readonly MemberRow[] | null>(null);
  const load = useLatest(() => api.members(), setMembers);
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);

  function newPassword(m: MemberRow): void {
    const password = prompt(`Новый пароль для «${nameOf(m)}» (от 4 символов):`);
    if (password) told(api.newMemberPassword(m.id, password).then(() => alert("Пароль изменён. Передайте его владельцу аккаунта.")));
  }
  function drop(m: MemberRow): void {
    const more = m.characters ? " Его персонаж тоже исчезнет с карты." : "";
    if (confirm(`Удалить аккаунт «${nameOf(m)}»?${more}`)) told(api.dropMember(m.id).then(() => load()));
  }
  return (
    <section className="members">
      <h2>Аккаунты на карте</h2>
      <table className="list">
        <thead>
          <tr>
            <th>Имя</th>
            <th>Персонажей</th>
            <th>Создан</th>
            <th />
          </tr>
        </thead>
        <tbody id="m-list">
          {members?.map(m => (
            <tr key={m.id}>
              <td>
                <b>{nameOf(m)}</b> {m.teacher && <span className="tag gold">учитель</span>}
              </td>
              <td>{m.characters}</td>
              <td>{when.format(new Date(m.createdAt))}</td>
              <td className="act">
                <button type="button" className="ghost small" onClick={() => newPassword(m)}>
                  Новый пароль
                </button>{" "}
                <button type="button" className="danger small" onClick={() => drop(m)}>
                  Удалить
                </button>
              </td>
            </tr>
          ))}
          {members?.length === 0 && (
            <tr>
              <td colSpan={4} className="muted">
                Пока никого. Человек сам создаёт аккаунт на карте: «Настройки» → «Войти в аккаунт».
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
