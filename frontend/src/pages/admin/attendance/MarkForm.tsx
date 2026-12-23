import { tr } from "../../../config/lang";
import { type FormEvent, type RefObject, useEffect, useRef, useState } from "react";
import type { Mark } from "../../../events/api/types";
import { useCurrent, useLatest } from "../hooks";
import { api } from "../session";
import { tellIn, told } from "../tell";
import { countText, presentField } from "./mark";

interface Props {
  readonly hidden: boolean;
  readonly group: string;
  readonly day: string;
  /** another number each time the mark is to be read anew */
  readonly asking: number;
  /** told to the tab: what is on the screen is changed and not saved */
  readonly unsaved: RefObject<boolean>;
}
/** The mark on the screen: whose it is goes with it, the one just picked may still be on its way. */
interface Shown {
  readonly group: string;
  readonly day: string;
  readonly mark: Mark;
}

/** Who of a group is here on a day: by ticks, or simply how many came (the number wins: a list may hold only some). */
export function MarkForm({ hidden, group, day, asking, unsaved }: Props) {
  const [shown, setShown] = useState<Shown | null>(null),
    [absent, setAbsent] = useState<ReadonlySet<string>>(new Set()),
    [present, setPresent] = useState(""),
    [error, setError] = useState(""),
    picked = useCurrent({ group, day }),
    saves = useRef(0);
  const load = useLatest(
    (key: string, date: string) => api.mark(key, date),
    (mark, key, date) => {
      setShown({ group: key, day: date, mark });
      setAbsent(new Set(mark.absent));
      setPresent(presentField(mark));
      setError("");
      unsaved.current = false;
    },
  );
  useEffect(() => {
    if (asking && group) told(load(group, day));
  }, [asking, group, day, load]);

  /** (another group or day may have been picked while the answer was on its way) */
  const still = (s: Shown): boolean => picked.current.group === s.group && picked.current.day === s.day;

  async function save(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (!shown) return;
    const { mark } = shown,
      mine = ++saves.current;
    setError("");
    try {
      const got = await api.putMark(shown.group, shown.day, {
        absent: mark.roster.filter(p => absent.has(p.id)).map(p => p.id),
        present: present === "" ? null : +present,
      });
      if (mine === saves.current) {
        unsaved.current = false;
        setShown(s => (s?.group === shown.group && s.day === shown.day ? { ...s, mark: { ...s.mark, ...got } } : s));
      }
    } catch (err) {
      tellIn(setError, err, still(shown));
    }
  }
  async function reset(): Promise<void> {
    if (!shown) return;
    try {
      await api.dropMark(shown.group, shown.day);
      if (still(shown)) await load(shown.group, shown.day);
    } catch (err) {
      tellIn(setError, err, still(shown));
    }
  }
  function tick(id: string, here: boolean): void {
    const next = new Set(absent);
    if (here) next.delete(id);
    else next.add(id);
    setAbsent(next);
    unsaved.current = true;
  }

  const roster = shown?.mark.roster ?? [];
  return (
    <form className="card" id="a-form" hidden={hidden} onSubmit={e => void save(e)}>
      <h3 id="a-title">{shown && `${shown.group} · ${shown.day}`}</h3>
      <p className="big" id="a-count">
        {shown && countText(shown.mark)}
      </p>
      <div id="a-roster">
        {roster.map(p => (
          <label key={p.id} className={absent.has(p.id) ? "absent" : ""}>
            <input
              type="checkbox"
              value={p.id}
              checked={!absent.has(p.id)}
              onChange={e => tick(p.id, e.target.checked)}
            />
            <span>{p.name}</span>
          </label>
        ))}
      </div>
      <label className="row" id="a-num">
        <span id="a-num-text">{roster.length ? tr("Или просто число пришедших") : tr("Пришло студентов")}</span>{" "}
        <input
          type="number"
          name="present"
          min={0}
          max={1000}
          placeholder={shown && shown.mark.expected !== null ? String(shown.mark.expected) : ""}
          value={present}
          onChange={e => {
            setPresent(e.target.value);
            unsaved.current = true;
          }}
        />
      </label>
      <div className="row">
        <button type="submit">{tr("Сохранить")}</button>
        <button type="button" className="ghost" id="a-reset" onClick={() => void reset()}>
          {tr("Сбросить (все на месте)")}
        </button>
      </div>
      <p className="error" role="alert">
        {error}
      </p>
    </form>
  );
}
