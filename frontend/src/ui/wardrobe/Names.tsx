import { tr } from "../../config/lang";
import { useLayoutEffect, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import { NAME_MAX, tidy } from "../../config/profile";
import { act } from "./dom";
import { useOffice } from "../../view/store";
import { draft, say, useDraft, type NameField } from "./draft";

type InputRef = RefObject<HTMLInputElement | null>;
interface Props {
  first: InputRef;
  last: InputRef;
  onSave(): void;
  onShow(): void;
  onDelete(): void;
}
// The fields hold what is typed themselves: a script that fills them in, and a browser that does, are heard too.
function Field({ id, label, auto, next, input, onKeyDown }: {
  id: NameField;
  label: string;
  auto: string;
  next: "next" | "done";
  input: InputRef;
  onKeyDown?(e: KeyboardEvent): void;
}) {
  const error = useDraft((s) => s.errors[id]);
  return (
    <div className="wd-field">
      <label htmlFor={`wd-${id}`}>{label}</label>
      <small className="wd-err" id={`wd-${id}-err`} role="alert">
        {error}
      </small>
      <input
        ref={input}
        id={`wd-${id}`}
        name={id}
        type="text"
        required
        maxLength={NAME_MAX}
        autoComplete={auto}
        spellCheck={false}
        enterKeyHint={next}
        aria-describedby={`wd-${id}-err`}
        aria-invalid={error !== ""}
        onInput={() => act(() => say({ [id]: "" }))}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
/** The name and the surname, in the colours' place. */
export function Names({ first, last, onSave, onShow, onDelete }: Props) {
  const naming = useDraft((s) => s.naming),
    round = useDraft((s) => s.round),
    kept = useDraft((s) => s.kept),
    approval = useOffice((s) => s.approval),
    away = useOffice((s) => s.mine === "pending" || s.mine === "declined");
  // (shut without Save: as they were. Without a profile or an account what was typed stays, for the next time too)
  useLayoutEffect(() => {
    const p = draft().kept ?? draft().named;
    if (naming || !p || !first.current || !last.current) return;
    first.current.value = p.first;
    last.current.value = p.last;
  }, [naming, round, first, last]);
  const submit = (e: FormEvent): void => {
      e.preventDefault();
      onSave();
    },
    onKey = (e: KeyboardEvent): void => {
      if (e.key !== "Enter" || tidy(last.current?.value)) return;
      e.preventDefault(); // (on to the surname, not saved yet)
      last.current?.focus();
    };
  return (
    <form className="wd-names" id="wd-form" noValidate onSubmit={submit}>
      <Field id="first" label={tr("Имя")} auto="given-name" next="next" input={first} onKeyDown={onKey} />
      <Field id="last" label={tr("Фамилия")} auto="family-name" next="done" input={last} />
      <p className="wd-note" hidden={!!kept}>
        {approval ? `${tr("Заявку рассмотрит администратор.")} ` : ""}{tr("На карте все увидят имя и первую букву фамилии.")}
      </p>
      <div className="wd-more" hidden={!kept}>
        <button type="button" className="wd-quiet" disabled={away} onClick={onShow}>
          {tr("Показать на карте")}
        </button>
        <small>{tr("Другое имя — ещё один персонаж")}</small>
        <button type="button" className="wd-quiet wd-danger" onClick={onDelete}>
          {tr("Удалить")}
        </button>
      </div>
    </form>
  );
}
