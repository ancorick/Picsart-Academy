import { memo } from "react";
import { flushSync } from "react-dom";
import { trAny } from "../../config/lang";
import { ITEM_TYPES, type FurnitureItem } from "../../config/plan/items";
import { editor } from "../../view/editor";

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** Everything on the floor, some 200 rows: a choice draws two of them anew. The camera stays where it is. */
export const ItemList = memo(function ItemList({ items, selected }: { items: readonly FurnitureItem[]; selected: string | null }) {
  return (
    <ol className="ha-list">
      {items.map((i, n) => (
        <Row key={i.id} id={i.id} text={`${n + 1}. ${trAny(ITEM_TYPES[i.type].name)} · ${r2(i.x)}, ${r2(i.y)}`} current={i.id === selected} />
      ))}
    </ol>
  );
});
const Row = memo(function Row({ id, text, current }: { id: string; text: string; current: boolean }) {
  return (
    <li>
      <button type="button" className="ha-item" aria-current={current} onClick={() => flushSync(() => editor.select(id))}>
        {text}
      </button>
    </li>
  );
});
