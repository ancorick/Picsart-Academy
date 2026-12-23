import { LOCALE, tr } from "../../../config/lang";
import { useEffect, useState } from "react";
import { asWorn } from "../../../config/wear";
import { SessionEnded } from "../../../events/api/client";
import type { Character, Characters, CharacterStatus } from "../../../events/api/types";
import { useCurrent, useEvery, useLatest } from "../hooks";
import { makeOnce } from "../once";
import { api } from "../session";
import { tell, tellIn, told } from "../tell";
import { DressForm } from "./DressForm";
import { Robot } from "./Robot";

/** new applications come by themselves */
const LOOK_MS = 20_000;
const STATUS: Readonly<Record<CharacterStatus, string>> = {
  pending: tr("ждёт решения"),
  approved: tr("разрешён"),
  declined: tr("отклонён"),
};
const nameOf = (c: Character): string => `${c.first} ${c.last}`;
const when = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The students' own characters: who wants one, who has one, whether an admin is asked at all.
 *  `onPending`: how many wait, for the tab's name. */
export function CharactersTab({ visit, onPending }: { visit: number; onPending(n: number): void }) {
  /** null: not read yet */
  const [got, setGot] = useState<Characters | null>(null),
    [form, setForm] = useState<{ readonly of: Character; readonly wear: readonly string[]; readonly error: string } | null>(null),
    [once] = useState(makeOnce),
    formNow = useCurrent(form);
  const load = useLatest(
    () => api.characters(),
    list => {
      setGot(list);
      onPending(list.characters.filter(c => c.status === "pending").length);
    },
  );
  // (asked by itself, no answer is no news: the next time will do)
  const look = (): void => void load().catch((e: unknown) => e instanceof SessionEnded && tell(e));
  useEffect(look, [load]);
  useEffect(() => {
    if (visit) told(load());
  }, [visit, load]);
  useEvery(LOOK_MS, look);

  const work = (key: string, ask: () => Promise<unknown>): void =>
    told(
      once(key, async () => {
        try {
          await ask();
        } finally {
          look(); // (refused too: it may be gone meanwhile)
        }
      }),
    );
  const waiting = got?.characters.filter(c => c.status === "pending").length ?? 0;
  const decide = (c: Character, status: CharacterStatus): void => work(c.id, () => api.changeCharacter(c.id, { status }));
  function drop(c: Character): void {
    if (!confirm(tr("Удалить персонажа «{0}»? Он исчезнет и у самого студента.", nameOf(c)))) return;
    setForm(f => (f?.of.id === c.id ? null : f));
    work(c.id, () => api.dropCharacter(c.id));
  }
  function setApproval(on: boolean): void {
    if (!on && waiting && !confirm(tr("Отключить заявки? Те, кто ждёт решения ({0}), будут разрешены сразу.", waiting))) return;
    work("approval", () => api.setApproval(on));
  }
  function letAllIn(): void {
    if (confirm(tr("Разрешить всех, кто ждёт решения ({0})? Их имена увидят все посетители карты.", waiting))) work("all", () => api.letAllIn());
  }
  async function save(): Promise<void> {
    if (!form) return;
    const { of, wear } = form,
      there = (): boolean => formNow.current?.of === of;
    setForm({ of, wear, error: "" });
    try {
      await api.changeCharacter(of.id, { wear });
    } catch (e) {
      tellIn(error => setForm(f => f && { ...f, error }), e, there());
      return;
    }
    setForm(f => (f?.of === of ? null : f));
    await load();
  }

  return (
    <>
      <label className="card switch">
        <input
          type="checkbox"
          role="switch"
          id="c-approval"
          checked={got?.approval ?? true}
          disabled={!got}
          onChange={e => setApproval(e.target.checked)}
        />
        <span>
          <b>{tr("Создание персонажей по заявкам")}</b>
          <small>
            {got?.approval === false
              ? tr("Выключено: каждый создаёт персонажа сразу, без проверки. Его видят все.")
              : tr("Включено: новый персонаж появится на карте у всех после вашего разрешения.")}
          </small>
        </span>
      </label>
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
      {waiting > 1 && (
        <p className="all-in">
          <button type="button" onClick={letAllIn}>
            {tr("Разрешить всех (")}{waiting})
          </button>
        </p>
      )}
      <table className="list characters">
        <thead>
          <tr>
            <th>{tr("Персонаж")}</th>
            <th>{tr("Статус")}</th>
            <th>{tr("Создан")}</th>
            <th />
          </tr>
        </thead>
        <tbody id="c-list">
          {got?.characters.map(c => (
            <tr key={c.id}>
              <td>
                <div className="who-is">
                  <Robot wear={asWorn(c.wear)} w={48} h={64} label="" />
                  <b>{nameOf(c)}</b>
                </div>
              </td>
              <td>
                <span className={`tag ${c.status}`}>{STATUS[c.status]}</span>
              </td>
              <td>{when.format(new Date(c.createdAt))}</td>
              <td className="act">
                {c.status !== "approved" && (
                  <button type="button" className="small" onClick={() => decide(c, "approved")}>
                    {tr("Разрешить")}
                  </button>
                )}
                {c.status === "pending" && (
                  <button type="button" className="ghost small" onClick={() => decide(c, "declined")}>
                    {tr("Отклонить")}
                  </button>
                )}
                <button
                  type="button"
                  className="ghost small"
                  onClick={() => setForm({ of: c, wear: asWorn(c.wear), error: "" })}
                >
                  {tr("Переодеть")}
                </button>
                <button type="button" className="danger small" onClick={() => drop(c)}>
                  {tr("Удалить")}
                </button>
              </td>
            </tr>
          ))}
          {got?.characters.length === 0 && (
            <tr>
              <td colSpan={4} className="muted">
                {tr("Пока никого. Студент входит в аккаунт на карте и создаёт персонажа: «Настройки» → «Мой персонаж».")}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
