import { useLayoutEffect, useRef, type RefObject } from "react";
import { createMorph, type Morph, type MorphHow as Core } from "../dom/morph";

export interface MorphHow extends Omit<Core, "pane"> {
  /** what grows, where it is not the holder itself (the search: .sr-card) */
  pane?: RefObject<HTMLElement | null>;
}

/**
 * The panel grows out of its button and goes back into it (dom/morph.ts). The holder stays mounted and is hidden by its
 * `hidden` or its class, set in the same render as `open`; one mounted open grows at once.
 */
export function useMorph(holder: RefObject<HTMLElement | null>, open: boolean, how: MorphHow): void {
  const latest = useRef(how),
    morph = useRef<Morph | null>(null);
  useLayoutEffect(() => {
    latest.current = how;
  });
  useLayoutEffect(() => {
    const el = holder.current;
    if (!el) return;
    const made = createMorph(el, false, {
      from: () => latest.current.from(),
      pane: latest.current.pane?.current ?? null,
      when: () => latest.current.when?.() ?? true,
      gone: () => latest.current.gone?.(),
    });
    morph.current = made;
    return () => {
      morph.current = null;
      made.dispose();
    };
  }, [holder]);
  useLayoutEffect(() => morph.current?.set(open), [open]);
}
