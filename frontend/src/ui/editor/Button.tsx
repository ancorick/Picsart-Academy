import type { ReactNode } from "react";
import { flushSync } from "react-dom";

/** A button of the panel. What it does is on the screen before the press is over: a script that presses and reads sees it. */
export function Button({ act, danger, children }: { act: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button type="button" className={danger ? "ha-btn danger" : "ha-btn"} onClick={() => flushSync(act)}>
      {children}
    </button>
  );
}
