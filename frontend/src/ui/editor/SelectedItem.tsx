// The item chosen: its numbers and what can be done with it. The order of the three buttons is known to the checks.
import { tr, trAny } from "../../config/lang";
import type { FurnitureItem, ItemType } from "../../config/plan/items";
import { editor } from "../../view/editor";
import { Button } from "./Button";
import { NumberField } from "./NumberField";

export function SelectedItem({ item, type }: { item: FurnitureItem; type: ItemType }) {
  return (
    <div className="ha-sel">
      <b>{trAny(type.name)}</b>
      <div className="ha-fields">
        <NumberField label={tr("X, м")} field="x" value={item.x} />
        <NumberField label={tr("Y, м")} field="y" value={item.y} />
        <NumberField label={tr("Длина, м")} field="L" value={item.L} />
        <NumberField label={tr("Ширина, м")} field="D" value={item.D} />
        {type.seats !== undefined && (
          <NumberField label={tr("Ноутбуков с каждой стороны")} field="seats" value={item.seats} step={1} placeholder={type.seats} />
        )}
        {type.mode !== "sprite" ? (
          <NumberField label={tr("Высота")} field="H" value={item.H} step={1} placeholder={type.H} />
        ) : (
          type.wall && <NumberField label={tr("Подъём")} field="lift" value={item.lift} step={1} placeholder={type.lift} />
        )}
      </div>
      <div className="ha-row">
        <Button act={editor.rotate}>{tr("Повернуть")}</Button>
        <Button act={editor.duplicate}>{tr("Дублировать")}</Button>
        <Button act={editor.remove} danger>
          {tr("Удалить")}
        </Button>
      </div>
    </div>
  );
}
