// The small label at the pointer: who is under it. Its words come from the store, its place from tipAt: the pointer moves
// (and somebody walks under it) far more often than the words change.
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { onFrame, screen, tipAt } from "../view/screen";
import { useOffice } from "../view/store";

export function Tip() {
  const tip = useOffice((s) => s.tip),
    el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = el.current;
    if (!tip || !box) return;
    let x = NaN,
      y = NaN;
    const place = (): void => {
      if (tipAt.x === x && tipAt.y === y) return;
      x = tipAt.x;
      y = tipAt.y;
      const w = box.offsetWidth,
        h = box.offsetHeight;
      box.style.left = `${Math.max(4, Math.min(x + 14, screen.W - w - 6))}px`;
      // (near the bottom, where the buttons or a sheet are: over the pointer)
      box.style.top = `${y + 14 + h > screen.H - screen.hud ? Math.max(4, y - h - 10) : y + 14}px`;
    };
    place();
    return onFrame(place);
  }, [tip]);
  return (
    <div className="tip" hidden={!tip} ref={el} style={tip ? ({ "--dot": tip.dot } as CSSProperties) : undefined}>
      {tip && (
        <>
          <b>{tip.title}</b>
          <span>{tip.text}</span>
        </>
      )}
    </div>
  );
}
