import type { SayNow } from "../../../events/api/types";
import { left } from "./say";

interface Props {
  readonly says: readonly SayNow[];
  /** an admin takes a line into the form by its name */
  readonly onEdit: ((s: SayNow) => void) | null;
  onDrop(s: SayNow): void;
}

export function SayNowList({ says, onEdit, onDrop }: Props) {
  return (
    <ul className="say-now" id="say-now" aria-label="Надписи, которые сейчас на карте">
      {says.map(s => (
        <li key={s.name}>
          {onEdit ? (
            <b
              tabIndex={0}
              title="Изменить эту надпись"
              onClick={() => onEdit(s)}
              onKeyDown={e => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onEdit(s);
              }}
            >
              {s.name}
            </b>
          ) : (
            <b>{s.name}</b>
          )}
          <span className="say-text">{`«${s.text}»`}</span>
          <small>{`ещё ${left(s.until)}`}</small>
          <button
            type="button"
            className="say-del"
            title="Убрать надпись"
            aria-label={`Убрать надпись: ${s.name}`}
            onClick={() => onDrop(s)}
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}
