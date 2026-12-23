// The card at the bottom left (style.css, .hello): the first visit's (Hello) and "no WebGL" (NoWebGl). Slid in from the
// left a while after it is made, slid away by its button, its cross, Escape, or by itself.
import { tr } from "../../config/lang";
import { useCallback, useEffect, useRef, useState, type ReactNode, type TransitionEvent } from "react";

/** longer than its way out in style.css: gone by then whatever the transition's end says */
const GONE_MS = 600;

interface Props {
  title: string;
  /** what its button says, and does besides shutting the card */
  ok: string;
  onOk?(): void;
  /** ms till it slides in */
  after: number;
  /** ms it stays when nobody shuts it; none: it stays */
  stay?: number;
  /** true: something else asks it to leave */
  leave?: boolean;
  /** it is on its way out / it is out */
  onShut?(): void;
  onGone(): void;
  children: ReactNode;
}
export function CornerCard({ title, ok, onOk, after, stay, leave = false, onShut, onGone, children }: Props) {
  const [state, setState] = useState<"coming" | "on" | "off">("coming"),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined),
    said = useRef({ onShut, onGone });
  useEffect(() => {
    said.current = { onShut, onGone };
  });
  const shut = useCallback(() => setState("off"), []);
  const wait = useCallback(
    (ms: number): void => {
      clearTimeout(timer.current);
      if (stay !== undefined) timer.current = setTimeout(shut, ms);
    },
    [stay, shut],
  );
  useEffect(() => {
    const slide = setTimeout(() => setState((s) => (s === "coming" ? "on" : s)), after);
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") shut();
    };
    addEventListener("keydown", onKey);
    if (stay !== undefined) wait(stay);
    return () => {
      clearTimeout(slide);
      clearTimeout(timer.current);
      removeEventListener("keydown", onKey);
    };
  }, [after, stay, shut, wait]);
  useEffect(() => {
    if (leave) shut();
  }, [leave, shut]);
  useEffect(() => {
    if (state !== "off") return;
    said.current.onShut?.();
    const gone = setTimeout(() => said.current.onGone(), GONE_MS);
    return () => clearTimeout(gone);
  }, [state]);
  const onEnd = (e: TransitionEvent): void => {
    if (state === "off" && e.target === e.currentTarget) onGone();
  };
  return (
    <section
      className={state === "on" ? "hello on" : "hello"}
      role="status"
      aria-label={title}
      // (the pointer on it: it waits while it is read)
      onPointerEnter={() => clearTimeout(timer.current)}
      onPointerLeave={() => stay !== undefined && state !== "off" && wait(stay / 2)}
      onTransitionEnd={onEnd}
    >
      <div className="hl-head">
        <b>{title}</b>
        <button type="button" className="hl-x" aria-label={tr("Закрыть")} onClick={shut}>
          ×
        </button>
      </div>
      {children}
      <button
        type="button"
        className="hl-ok"
        onClick={() => {
          onOk?.();
          shut();
        }}
      >
        {ok}
      </button>
    </section>
  );
}
