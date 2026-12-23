import { useLayoutEffect, useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import { createSheet, type Sheet, type SheetHandle, type SheetHow as Core } from "../dom/sheet";

export type { SheetHandle } from "../dom/sheet";
export interface SheetHow extends Omit<Core, "handles"> {
  open: boolean;
  /** the grip (the panel's first child) and the head: refs of what stays mounted */
  handles: readonly RefObject<HTMLElement | null>[];
}

/**
 * On a phone the panel is a sheet pulled by its handles (dom/sheet.ts). The classes `sheet`, `sh-grip` and `sh-handle`
 * are the component's; `full`, `pull`, `settle` and the inline height are put here: a `className` that changes while the
 * sheet is open must hold `full` too (onFull).
 */
export function useSheet(holder: RefObject<HTMLElement | null>, how: SheetHow): RefObject<SheetHandle | null> {
  const latest = useRef(how),
    sheet = useRef<Sheet | null>(null),
    { open } = how;
  useLayoutEffect(() => {
    latest.current = how;
  });
  useLayoutEffect(() => {
    const el = holder.current;
    if (!el) return;
    const made = createSheet(el, {
      handles: latest.current.handles.flatMap((h) => h.current ?? []),
      tall: latest.current.tall ?? false,
      // (hidden in the same step its shift is cleared, or it flashes back)
      shut: () => flushSync(() => latest.current.shut()),
      onFull: (full) => latest.current.onFull?.(full),
    });
    sheet.current = made;
    return () => {
      sheet.current = null;
      made.dispose();
    };
  }, [holder]);
  useLayoutEffect(() => sheet.current?.set(open), [open]);
  return sheet;
}
