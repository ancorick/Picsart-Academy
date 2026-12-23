import { tr } from "../../config/lang";
import { useLayoutEffect, useRef } from "react";
import { editor, type FloorEditor } from "../../view/editor";
import { Button } from "./Button";

/** The list as text, out and in. The field empties as soon as anything is changed: what stands in it is never old. */
export function Exchange({ stamp, open }: { stamp: FloorEditor; open: boolean }) {
  const io = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (io.current) io.current.value = "";
  }, [stamp, open]);
  const give = (): void => {
    const el = io.current;
    if (!el) return;
    el.value = editor.exportJson();
    el.select();
    // (not there on a page without https; refused: the text stands in the field, chosen)
    if ("clipboard" in navigator) navigator.clipboard.writeText(el.value).catch(() => {});
  };
  const take = (): void => {
    const el = io.current;
    if (el && !editor.importJson(el.value))
      el.value = tr("Не получилось: нужен JSON-список предметов с type, x, y, L, D.");
  };
  return (
    <>
      <div className="ha-row">
        <Button act={give}>{tr("Экспорт")}</Button>
        <Button act={take}>{tr("Импорт")}</Button>
      </div>
      <textarea
        ref={io}
        className="ha-io"
        rows={5}
        spellCheck={false}
        aria-label="JSON"
        placeholder={tr("JSON для импорта или результат экспорта")}
      />
    </>
  );
}
