import { tr } from "../../../config/lang";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { Meta, Say, SayNow } from "../../../events/api/types";
import { useEvery, useLatest } from "../hooks";
import { api } from "../session";
import { tellIn } from "../tell";
import { NameCombo } from "./NameCombo";
import { lower, type Named, sayNote } from "./say";
import { SayNowList } from "./SayNowList";

const HOURS = 2;

/** The line over one's character on the map: a teacher's own, an admin's anybody's, by name. */
export function SayCard({ admin, meta }: { admin: boolean; meta: Meta }) {
  const [name, setNameShown] = useState(""),
    [text, setText] = useState(""),
    [max, setMax] = useState(80),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [says, setSays] = useState<readonly SayNow[]>([]),
    [people, setPeople] = useState<readonly Named[]>([]);
  const field = useRef<HTMLInputElement>(null),
    /** the name as it is now: the field is left while the press that filled it is still being handled */
    nameNow = useRef(""),
    /** whose line was asked for last: picking a name and leaving the field are one question */
    asked = useRef<string | null>(null),
    /** typed since the question: a slow answer must not wipe it */
    edited = useRef(false),
    /** another number at each question and each change made: an answer from before it is old news */
    turn = useRef(0);
  const failed = (e: unknown): void => tellIn(setError, e);
  function setName(next: string): void {
    nameNow.current = next;
    setNameShown(next);
  }

  const ask = useLatest(
    (who: string, _turn: number) => api.say(who),
    (got: Say, _who, asking) => {
      if (asking !== turn.current) return;
      if (admin && !nameNow.current) {
        setName(got.name);
        asked.current = got.name;
      }
      if (!edited.current) setText(got.text);
      setMax(got.max);
      setNote(sayNote(got));
    },
  );
  function load(who: string): void {
    asked.current = who;
    edited.current = false;
    ask(who, ++turn.current).catch((e: unknown) => {
      asked.current = null;
      failed(e);
    });
  }
  const loadSays = useLatest(() => api.says(), setSays);
  const loadPeople = useLatest(
    async (): Promise<Named[]> => {
      const [teachers, staff] = await Promise.all([api.teachers(), api.people({ kind: "staff" })]);
      return [...teachers.map(t => ({ id: t.key, name: t.name, role: null })), ...staff];
    },
    all => setPeople(all.sort((a, b) => a.name.localeCompare(b.name))),
  );
  const quietly = (work: Promise<void>): void => void work.catch(() => {});

  // once: whose card this is does not change while it is in the page (Panel's key)
  useEffect(() => {
    load("");
    quietly(loadSays());
    if (admin) quietly(loadPeople());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // (the time left, the lines that ran out)
  useEvery(60_000, () => quietly(loadSays()));

  function take(who: string): void {
    setName(who);
    load(who);
    field.current?.focus();
  }
  function leave(): void {
    const who = nameNow.current.trim();
    if (who && who !== asked.current) load(who);
  }
  async function save(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError("");
    const mine = turn.current;
    try {
      const got = await api.putSay(text, admin ? name : undefined);
      // (somebody else picked meanwhile: the form is theirs now)
      if (mine === turn.current) {
        turn.current++;
        setText(t => (t === text ? got.text : t));
        setNote(sayNote(got, got.text ? tr("Показано на карте на {0} часа", got.hours) : tr("Надпись убрана")));
      }
      await loadSays();
    } catch (err) {
      failed(err);
    }
  }
  async function drop(s: SayNow): Promise<void> {
    setError("");
    try {
      await api.dropSay(s.name);
      if (!admin || lower(nameNow.current) === s.name.toLowerCase()) {
        turn.current++;
        setText("");
        setNote(sayNote({ name: s.name, text: "", until: null, max, hours: HOURS }, tr("Надпись убрана")));
      }
      await loadSays();
    } catch (err) {
      failed(err);
    }
  }

  return (
    <form className="card form say" id="say" autoComplete="off" onSubmit={e => void save(e)}>
      <h3>{tr("Надпись над персонажем на карте")}</h3>
      <div className="row">
        {admin && (
          <NameCombo
            value={name}
            people={people}
            roles={meta.roles}
            showing={new Set(says.map(s => s.name.toLowerCase()))}
            onType={setName}
            onPick={take}
            onLeave={leave}
          />
        )}
        <input
          ref={field}
          name="text"
          maxLength={max}
          placeholder={tr("Например: «Сегодня без домашки» или «Консультации после 16:00»")}
          aria-label={tr("Текст надписи")}
          value={text}
          onChange={e => {
            edited.current = true;
            setText(e.target.value);
          }}
        />
        <button type="submit">{tr("Показать")}</button>
      </div>
      <p className="note" id="say-note">
        {note}
      </p>
      <p className="error" role="alert">
        {error}
      </p>
      <SayNowList says={says} onEdit={admin ? s => take(s.name) : null} onDrop={s => void drop(s)} />
    </form>
  );
}
