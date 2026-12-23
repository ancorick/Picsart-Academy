// The wardrobe shut by a press: the second one of a double press, in the same place, is not for what is under the panel on
// the map, nor what comes after it, the finger's way and its letting go.

/** ms after the shutting, and px from the press before */
const SOON = 500,
  NEAR = 40;
/** Told by the time the press itself was made: a phone busy with the shutting hears of it late. */
export const isSecond = (at: number, x: number, y: number, left: number, spot: readonly [number, number]): boolean =>
  at - left < SOON && Math.sqrt((x - spot[0]) ** 2 + (y - spot[1]) ** 2) < NEAR;

export interface Guard {
  /** the panel is being shut by a press, now */
  leaving(): void;
  dispose(): void;
}
export function guardMap(isOpen: () => boolean): Guard {
  const off = new AbortController(),
    how = { capture: true, signal: off.signal };
  let left = -Infinity,
    spot: [number, number] = [0, 0], // where it was pressed last
    deaf = false, // the last press is not the map's
    finger = -1; // ... and its pointer, while it is down
  const hush = (e: Event): void => {
    e.stopPropagation();
    e.preventDefault();
  };
  addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isTrusted) return;
      deaf = !isOpen() && isSecond(e.timeStamp, e.clientX, e.clientY, left, spot);
      finger = deaf ? e.pointerId : -1;
      if (deaf) hush(e);
      else if (isOpen()) spot = [e.clientX, e.clientY];
    },
    how,
  );
  for (const t of ["pointermove", "pointerup", "pointercancel"] as const)
    addEventListener(
      t,
      (e) => {
        if (e.pointerId !== finger) return;
        hush(e);
        if (t !== "pointermove") finger = -1;
      },
      how,
    );
  // (by a key, or by a script: no place of its own, detail 0)
  for (const t of ["click", "dblclick"] as const) addEventListener(t, (e) => deaf && e.isTrusted && e.detail && hush(e), how);
  return { leaving: () => void (left = performance.now()), dispose: () => off.abort() };
}
