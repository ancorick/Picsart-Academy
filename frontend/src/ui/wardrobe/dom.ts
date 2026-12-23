// Small things the wardrobe's parts share.
import { flushSync } from "react-dom";

/**
 * A press done to its end at once: the focus may be moved to a button this very press has switched on, and a script that
 * presses and reads (the checks) sees what it has done.
 */
export const act = (f: () => void): void => flushSync(f);

/** One of a row in its middle, by the row's own scroll: scrollIntoView would move the whole panel. */
export function inSight(row: HTMLElement, one: HTMLElement): void {
  row.scrollLeft = one.offsetLeft - row.offsetLeft - (row.clientWidth - one.offsetWidth) / 2;
}

// (what is scrolled is the shelf, or on a phone the whole panel; the types do not know the option yet)
const NEARLY: IntersectionObserverInit & { scrollMargin: string } = { scrollMargin: "150px" };
const unseen = new Map<Element, () => void>();
let eye: IntersectionObserver | null = null;
/** Once, when it is scrolled to, or nearly. Gives back what takes the wish off. */
export function whenSeen(el: Element, then: () => void): () => void {
  eye ??= new IntersectionObserver((all, me) => {
    for (const { target, isIntersecting } of all) {
      if (!isIntersecting) continue;
      const go = unseen.get(target);
      me.unobserve(target);
      unseen.delete(target);
      go?.();
    }
  }, NEARLY);
  unseen.set(el, then);
  eye.observe(el);
  return () => {
    unseen.delete(el);
    eye?.unobserve(el);
  };
}
