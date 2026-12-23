import { tr } from "../../../config/lang";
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
    <ul className="say-now" id="say-now" aria-label={tr("Надписи, которые сейчас на карте")}>
      {says.map(s => (
        <li key={s.name}>
          {onEdit ? (
            <b
              tabIndex={0}
              title={tr("Изменить эту надпись")}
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
          <small>{tr("ещё {0}", left(s.until))}</small>
          <button
            type="button"
            className="say-del"
            title={tr("Убрать надпись")}
            aria-label={tr("Убрать надпись: {0}", s.name)}
            onClick={() => onDrop(s)}
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}
