import { type FormEvent, useEffect, useRef } from "react";
import type { Kind, Meta } from "../../../events/api/types";
import { firstRole, type PersonDraft, rolesFor } from "./person";

interface Props {
  readonly hidden: boolean;
  readonly title: string;
  /** the name and the kind are not to be changed here */
  readonly fixed: boolean;
  readonly draft: PersonDraft;
  readonly meta: Meta;
  readonly error: string;
  /** another number at each opening: the cursor goes to the first field that can be edited */
  readonly opening: number;
  onChange(d: PersonDraft): void;
  onSave(): void;
  onCancel(): void;
}

// Stays in the page, only hidden, so that it folds away with what was in it.
export function PersonForm({ hidden, title, fixed, draft, meta, error, opening, onChange, onSave, onCancel }: Props) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!opening) return;
    const fields = form.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select") ?? [];
    [...fields].find(f => !f.disabled && !f.closest("label[hidden]"))?.focus();
  }, [opening]);
  const set = (part: Partial<PersonDraft>): void => onChange({ ...draft, ...part });
  function submit(e: FormEvent): void {
    e.preventDefault();
    onSave();
  }
  return (
    <form className="card form" id="p-form" ref={form} hidden={hidden} onSubmit={submit}>
      <h3 id="p-form-title">{title}</h3>
      <div className="grid">
        <label>
          Имя{" "}
          <input
            name="name"
            required
            disabled={fixed}
            maxLength={120}
            value={draft.name}
            onChange={e => set({ name: e.target.value })}
          />
        </label>
        <label>
          Тип{" "}
          <select
            name="kind"
            disabled={fixed}
            value={draft.kind}
            onChange={e => {
              const kind = e.target.value as Kind;
              set({ kind, role: firstRole(kind, meta) });
            }}
          >
            <option value="staff">Персонал</option>
            <option value="teacher">Учитель</option>
            <option value="student">Студент</option>
          </select>
        </label>
        <label className="role" hidden={draft.kind !== "staff"}>
          Роль{" "}
          <select name="role" value={draft.role} onChange={e => set({ role: e.target.value })}>
            {rolesFor(draft.role, meta).map(([key, text]) => (
              <option key={key} value={key}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <label>
          Этаж{" "}
          <select
            name="floor"
            value={draft.floor}
            onChange={e => set({ floor: e.target.value as PersonDraft["floor"] })}
          >
            <option value="">—</option>
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
        </label>
        <label>
          Почта{" "}
          <input
            name="email"
            type="email"
            maxLength={120}
            value={draft.email}
            onChange={e => set({ email: e.target.value })}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            name="active"
            checked={draft.active}
            onChange={e => set({ active: e.target.checked })}
          />{" "}
          Активен (на месте)
        </label>
        <label className="wide">
          Заметка <input name="note" maxLength={500} value={draft.note} onChange={e => set({ note: e.target.value })} />
        </label>
        {fixed && <p className="note wide">Имя и тип берутся из расписания Академии</p>}
      </div>
      <div className="row">
        <button type="submit">Сохранить</button>
        <button type="button" className="ghost" id="p-cancel" onClick={onCancel}>
          Отмена
        </button>
      </div>
      <p className="error" role="alert">
        {error}
      </p>
    </form>
  );
}
