import { useCallback, useSyncExternalStore } from "react";

/** Does the window answer this media query now? Follows it. */
export function useMedia(query: string): boolean {
  const listen = useCallback(
    (fn: () => void): (() => void) => {
      const list = matchMedia(query);
      list.addEventListener("change", fn);
      return () => list.removeEventListener("change", fn);
    },
    [query],
  );
  return useSyncExternalStore(listen, () => matchMedia(query).matches);
}
