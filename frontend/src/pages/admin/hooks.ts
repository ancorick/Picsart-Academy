import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { SessionEnded } from "../../events/api/client";

/** `value` as of the last render, for handlers that outlive the one they were made in. */
export function useCurrent<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Only the answer asked for last is taken: an earlier one that comes late, or one for a component gone, is dropped with
 *  its error. The end of the session is thrown always: whoever asked tells it. */
export function useLatest<A extends unknown[], T>(
  ask: (...a: A) => Promise<T>,
  take: (got: T, ...a: A) => void,
): (...a: A) => Promise<void> {
  const now = useCurrent({ ask, take }),
    turn = useRef(0),
    here = useRef(false);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  return useCallback(
    async (...a: A) => {
      const mine = ++turn.current,
        wanted = (): boolean => mine === turn.current && here.current;
      let got: T;
      try {
        got = await now.current.ask(...a);
      } catch (e) {
        if (wanted() || e instanceof SessionEnded) throw e;
        return;
      }
      if (wanted()) now.current.take(got, ...a);
    },
    [now],
  );
}

/** The browser's own "change": on leaving the field, on Enter, on the arrows. React's onChange is every key. */
export function useNativeChange(ref: RefObject<HTMLInputElement | null>, then: (el: HTMLInputElement) => void): void {
  const now = useCurrent(then);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const changed = (): void => now.current(el);
    el.addEventListener("change", changed);
    return () => el.removeEventListener("change", changed);
  }, [ref, now]);
}

export function useEvery(ms: number, then: () => void): void {
  const now = useCurrent(then);
  useEffect(() => {
    const timer = setInterval(() => now.current(), ms);
    return () => clearInterval(timer);
  }, [ms, now]);
}
