// The furniture panel ("Админ"): one for both floors, what is in it is the shown floor's. All it does is view/editor.ts.
import { tr } from "../../config/lang";
import { ITEM_TYPES } from "../../config/plan/items";
import { editor, useEditor } from "../../view/editor";
import { adminOpen, useOffice } from "../../view/store";
import { useMorph } from "../hooks/useMorph";
import { buttonOf, panelEl, panelRef, shutPanel } from "../panels";
import { Button } from "./Button";
import { Exchange } from "./Exchange";
import { ItemList } from "./ItemList";
import { Hint, Modes, TypeSelect } from "./Modes";
import { SelectedItem } from "./SelectedItem";
import { useEditorKeys } from "./useEditorKeys";

const from = (): HTMLElement | null => buttonOf("admin");
const ask = (): void => {
  if (confirm(tr("Вернуть стандартную расстановку? Ваши предметы пропадут."))) editor.reset();
};

export function Editor() {
  const open = useOffice(adminOpen),
    floor = useOffice((s) => s.floor),
    f = useEditor((s) => s.floors[floor]),
    chosen = f.selected === null ? undefined : f.items.find((i) => i.id === f.selected);
  useMorph(panelEl("admin"), open, { from });
  useEditorKeys(open);
  return (
    <section ref={panelRef("admin")} className="house-admin" aria-label={tr("Админ-панель")} hidden={!open}>
      <div className="ha-head">
        <b>{tr("Админ · {0} этаж", floor)}</b>
        <button type="button" className="ha-close" aria-label={tr("Закрыть админ-панель")} onClick={() => shutPanel("close")}>
          ×
        </button>
      </div>
      <div className="ha-body">
        <Modes mode={f.mode} />
        <TypeSelect type={f.type} />
        <Hint mode={f.mode} type={f.type} />
        {chosen ? (
          <SelectedItem key={`${floor}/${chosen.id}`} item={chosen} type={ITEM_TYPES[chosen.type]} />
        ) : (
          <p className="ha-hint">{tr("Ничего не выбрано.")}</p>
        )}
        <p className="ha-hint">{tr("Изменения временные: после перезагрузки страницы вернётся стандартная расстановка.")}</p>
        <div className="ha-list-head">
          <b>{tr("Предметы · {0}", f.items.length)}</b>
          <Button act={editor.undo}>{tr("Отменить")}</Button>
          <Button act={ask}>{tr("Сбросить")}</Button>
        </div>
        <ItemList key={floor} items={f.items} selected={f.selected} />
        <Exchange stamp={f} open={open} />
      </div>
    </section>
  );
}

