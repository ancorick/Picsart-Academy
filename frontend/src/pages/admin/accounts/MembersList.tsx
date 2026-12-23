import { useEffect, useState } from "react";
import { asWorn } from "../../../config/wear";
import type { Character, MemberRow } from "../../../events/api/types";
import { DressForm } from "../characters/DressForm";
import { Robot } from "../characters/Robot";
import { useCurrent, useLatest } from "../hooks";
import { makeOnce } from "../once";
import { api } from "../session";
import { tellIn, told } from "../tell";

const when = new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", year: "numeric" });
const nameOf = (m: Pick<MemberRow, "first" | "last">): string => `${m.first} ${m.last}`;

/** Everybody's accounts on the map, the teachers' too: a forgotten password is given anew here, their characters are
 *  dressed. `onChanged`: one that opens the panel as well is gone. */
export function MembersList({ visit, onChanged }: { visit: number; onChanged(): void }) {
  const [members, setMembers] = useState<readonly MemberRow[] | null>(null),
    [characters, setCharacters] = useState<readonly Character[]>([]),
    [form, setForm] = useState<{ readonly of: Character; readonly wear: readonly string[]; readonly error: string } | null>(null),
    [once] = useState(makeOnce),
    formNow = useCurrent(form);
  const load = useLatest(
    () => Promise.all([api.members(), api.characters()]),
    ([all, got]) => {
      setMembers(all);
      setCharacters(got.characters);
    },
  );
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);

  function newPassword(m: MemberRow): void {
    const password = prompt(`Новый пароль для «${nameOf(m)}» (от ${m.accountId ? 8 : 4} символов):`);
    if (password) told(api.newMemberPassword(m.id, password).then(() => alert("Пароль изменён. Передайте его владельцу аккаунта.")));
  }
  function drop(m: MemberRow): void {
    const more = m.characters ? " Его персонаж тоже исчезнет с карты." : "",
      panel = m.accountId ? " И логин для входа в панель." : "";
    if (!confirm(`Удалить аккаунт «${nameOf(m)}»?${more}${panel}`)) return;
    setForm(f => (f?.of.memberId === m.id ? null : f));
    // (one account for the panel and the map: they go together)
    told(m.accountId ? api.dropAccount(m.accountId).then(onChanged) : api.dropMember(m.id).then(() => load()));
  }
  async function save(): Promise<void> {
    if (!form) return;
    const { of, wear } = form;
    setForm({ of, wear, error: "" });
    try {
      await api.changeCharacter(of.id, { wear });
    } catch (e) {
      tellIn(error => setForm(f => f && { ...f, error }), e, formNow.current?.of === of);
      return;
    }
    setForm(f => (f?.of === of ? null : f));
    await load();
  }
  const personsOf = (m: MemberRow): readonly Character[] => characters.filter(c => c.memberId === m.id);
  return (
    <section className="members">
      <h2>Аккаунты на карте</h2>
      {form && (
        <DressForm
          key={form.of.id}
          name={nameOf(form.of)}
          wear={form.wear}
          error={form.error}
          onChange={wear => setForm({ ...form, wear })}
          onSave={() => told(once(`dress ${form.of.id}`, save))}
          onCancel={() => setForm(null)}
        />
      )}
      <table className="list">
        <thead>
          <tr>
            <th>Имя</th>
            <th>Персонаж</th>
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
              <td>
                {personsOf(m).map(c => (
                  <div key={c.id} className="who-is">
                    <Robot wear={asWorn(c.wear)} w={36} h={48} label={nameOf(c)} />
                    <button type="button" className="ghost small" onClick={() => setForm({ of: c, wear: asWorn(c.wear), error: "" })}>
                      Переодеть{m.characters > 1 && `: ${nameOf(c)}`}
                    </button>
                  </div>
                ))}
                {!m.characters && <span className="muted">нет</span>}
              </td>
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
