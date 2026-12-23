import { tr } from "../../../config/lang";
import { type CSSProperties, type FormEvent, useEffect, useRef, useState } from "react";
import { ROBOT_SIDES } from "../../../config/robotFrames";
import { COLORS, LOOKS, partsOf, putOn, shadeOf, SHELVES, WEAR } from "../../../config/wear";
import { Robot } from "./Robot";

interface Props {
  readonly name: string;
  readonly wear: readonly string[];
  readonly error: string;
  onChange(wear: readonly string[]): void;
  onSave(): void;
  onCancel(): void;
}
type Dot = CSSProperties & { "--c": string };
/** each shelf with its things, in the wardrobe's own order */
const PLACES = SHELVES.map(([id, name, places]) => ({
  id,
  name,
  things: places.flatMap(([place]) => WEAR.filter(t => t.on === place)),
}));

/** What a character has on, changed by an admin: a thing pressed is put on, pressed again taken off. */
export function DressForm({ name, wear, error, onChange, onSave, onCancel }: Props) {
  const form = useRef<HTMLFormElement>(null),
    [side, setSide] = useState(0),
    on = wear.flatMap(w => partsOf(w) ?? []),
    has = (id: string): boolean => on.some(p => p.id === id),
    said = on.map(p => p.t.name).join(", ") || tr("без вещей");
  useEffect(() => {
    form.current?.scrollIntoView({ block: "start" });
    form.current?.querySelector<HTMLElement>(".chip")?.focus({ preventScroll: true });
  }, []);
  function toggle(id: string, color: string): void {
    onChange(has(id) ? wear.filter(w => partsOf(w)?.id !== id) : putOn(wear, `${id}:${color}`));
  }
  function submit(e: FormEvent): void {
    e.preventDefault();
    onSave();
  }
  const turn = (d: number): void => setSide(s => (s + d + ROBOT_SIDES.length) % ROBOT_SIDES.length);
  return (
    <form className="card form dress" id="c-form" ref={form} onSubmit={submit}>
      <div className="dress-robot">
        <Robot side={ROBOT_SIDES[side]} wear={wear} w={190} h={270} label={`${name}: ${said}`} />
        <div className="row">
          <button type="button" className="ghost small" aria-label={tr("Повернуть влево")} onClick={() => turn(-1)}>
            ⟲
          </button>
          <button type="button" className="ghost small" aria-label={tr("Повернуть вправо")} onClick={() => turn(1)}>
            ⟳
          </button>
        </div>
      </div>
      <div className="dress-things">
        <h3>{tr("Переодеть:")} {name}</h3>
        <div className="dress-worn" role="group" aria-label={tr("Что надето")}>
          {on.map(({ t, id, color }) => (
            <div key={id} className="dress-on">
              <span>{t.name}</span>
              {t.colors.map(c => {
                const style: Dot = { "--c": shadeOf(t, c).split("*")[0] ?? "" };
                return (
                  <button
                    key={c}
                    type="button"
                    className="dot-of"
                    title={COLORS[c][0]}
                    aria-label={`${t.name}: ${COLORS[c][0]}`}
                    aria-pressed={c === color}
                    style={style}
                    onClick={() => onChange(putOn(wear, `${id}:${c}`))}
                  />
                );
              })}
            </div>
          ))}
          {!on.length && <p className="note">{tr("Ничего не надето. Выберите образ или вещи ниже.")}</p>}
        </div>
        <fieldset>
          <legend>{tr("Образы")}</legend>
          {LOOKS.map(([look, list]) => (
            <button
              key={look}
              type="button"
              className="chip"
              aria-pressed={list.join() === wear.join()}
              onClick={() => onChange(list)}
            >
              {look}
            </button>
          ))}
        </fieldset>
        {PLACES.map(p => (
          <fieldset key={p.id}>
            <legend>{p.name}</legend>
            {p.things.map(t => (
              <button
                key={t.id}
                type="button"
                className="chip"
                data-thing={t.id}
                aria-pressed={has(t.id)}
                onClick={() => toggle(t.id, t.colors[0] ?? "")}
              >
                {t.name}
              </button>
            ))}
          </fieldset>
        ))}
        <div className="row">
          <button type="submit">{tr("Сохранить")}</button>
          <button type="button" className="ghost" disabled={!wear.length} onClick={() => onChange([])}>
            {tr("Снять всё")}
          </button>
          <button type="button" className="ghost" onClick={onCancel}>
            {tr("Отмена")}
          </button>
        </div>
        <p className="error" role="alert">
          {error}
        </p>
      </div>
    </form>
  );
}
