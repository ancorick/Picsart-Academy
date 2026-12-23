// "Reduce motion" of the visitor's system: one question for the whole page. Asked at the moment of need, not kept: it
// may be switched while the page is open. In node (tests) there is no such thing: motion as usual.
const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

export const isCalm = (): boolean => query !== null && query.matches;

/** Told of every change; gives back what takes the listener away. */
export function onCalm(fn: (calm: boolean) => void): () => void {
  if (!query) return () => {};
  const tell = (): void => fn(query.matches);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
}
