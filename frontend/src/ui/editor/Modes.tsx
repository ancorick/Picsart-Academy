// How the hand works on the map, what it draws, and the words about it.
import { tr, trAny } from "../../config/lang";
import { flushSync } from "react-dom";
import { ITEM_TYPES, type ItemTypeId } from "../../config/plan/items";
import { editor, type EditorMode } from "../../view/editor";

const MODES: readonly (readonly [id: EditorMode, name: string, tip: string])[] = [
  ["select", tr("Выбрать и двигать"), tr("Клик по предмету выбирает его, перетаскивание двигает")],
  ["draw", tr("Рисовать"), tr("Тяните мышью по карте")],
];
export function Modes({ mode }: { mode: EditorMode }) {
  return (
    <div className="ha-modes">
      {MODES.map(([id, name, tip]) => (
        <button
          key={id}
          type="button"
          className="ha-btn"
          aria-pressed={mode === id}
          title={tip}
          onClick={() => flushSync(() => editor.setMode(id))}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

const TYPES = Object.entries(ITEM_TYPES);
const GROUPS: readonly (readonly [group: string, readonly (readonly [id: string, name: string])[]])[] = [
  ...new Set(TYPES.map(([, t]) => t.group)),
].map((group) => [trAny(group), TYPES.filter(([, t]) => t.group === group).map(([id, t]) => [id, trAny(t.name)] as const)] as const);

/** The list lets the focus go once a type is chosen: with it there, the arrows, Delete and Ctrl+Z would be the list's, not the item's. */
export function chooseType(list: Pick<HTMLSelectElement, "value" | "blur">): void {
  flushSync(() => editor.setType(list.value));
  list.blur();
}
export function TypeSelect({ type }: { type: ItemTypeId }) {
  return (
    <label className="ha-type">
      <span>{tr("Тип")}</span>
      <select aria-label={tr("Тип")} value={type} onChange={(e) => chooseType(e.target)}>
        {GROUPS.map(([group, types]) => (
          <optgroup key={group} label={group}>
            {types.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

/** What the hand does on the map now, in words. */
export function hintOf(mode: EditorMode, type: ItemTypeId): string {
  if (mode === "select")
    return tr("Клик по предмету выбирает его, тянуть можно мышью, стрелки двигают на 0.1 м (Shift ×5). Пустое место тянет карту. Shift или правая кнопка тянут карту всегда.");
  const t = ITEM_TYPES[type];
  if (t.mode === "line")
    return tr("Тяните мышью по карте: появится полоса нужной длины. Направление выбирается по большему сдвигу.");
  if (t.mode === "rect") return tr("Клик ставит предмет стандартного размера, перетаскивание рисует прямоугольник.");
  return t.wall
    ? tr("Клик ставит декор на стену. Повернуть переключает северную и западную стену, подъём меняется в панели.")
    : tr("Клик ставит предмет. Размер, поворот и положение меняются в панели.");
}
export function Hint({ mode, type }: { mode: EditorMode; type: ItemTypeId }) {
  return <p className="ha-hint">{hintOf(mode, type)}</p>;
}
